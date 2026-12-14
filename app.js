/* جنينة التركيز — standalone app */
(function () {
    'use strict';

    var STORE_KEY = 'focus-garden.v1';
    var RUN_KEY = 'focus-run.v1';
    var DURATIONS = [15, 25, 45, 60];
    var BREAK_MINUTES = 5;
    var MILESTONES = [
        { count: 1, name: 'أول شتلة' },
        { count: 5, name: 'بستان صغير' },
        { count: 10, name: 'جنينة' },
        { count: 25, name: 'غابة صغيرة' },
        { count: 50, name: 'غابة' }
    ];
    var PLANT_NAMES = { sprout: 'شتلة', herb: 'نبته', tree: 'شجرة', bigtree: 'شجرة كبيرة' };
    var RING_R = 118;
    var RING_C = 2 * Math.PI * RING_R;

    var app = document.getElementById('app');
    var store = { tasks: [], sessions: [], missed: 0, selectedTaskId: null };
    var run = null;
    var notice = null;
    var draft = '';
    var editingId = null;
    var editText = '';
    var confirmDelete = null;
    var confirmAbandon = false;
    var openPlantId = null;
    var duration = 25;
    var storageOk = true;
    var ticker = null;

    /* ---------- storage ---------- */

    function load() {
        try {
            var raw = localStorage.getItem(STORE_KEY);
            if (raw) {
                var parsed = JSON.parse(raw);
                if (parsed && typeof parsed === 'object') {
                    store = {
                        tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
                        sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
                        missed: typeof parsed.missed === 'number' ? parsed.missed : 0,
                        selectedTaskId: parsed.selectedTaskId || null
                    };
                }
            }
        } catch (err) {
            storageOk = false;
        }
        try {
            var rawRun = localStorage.getItem(RUN_KEY);
            if (rawRun) run = JSON.parse(rawRun) || null;
        } catch (err) {
            storageOk = false;
        }
    }

    function save() {
        try {
            localStorage.setItem(STORE_KEY, JSON.stringify(store));
        } catch (err) {
            storageOk = false;
        }
        try {
            if (run) localStorage.setItem(RUN_KEY, JSON.stringify(run));
            else localStorage.removeItem(RUN_KEY);
        } catch (err) {
            storageOk = false;
        }
    }

    /* ---------- text helpers ---------- */

    function esc(value) {
        return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
        });
    }

    function minutesText(m) {
        if (m <= 0) return 'صفر دقيقة';
        if (m === 1) return 'دقيقة واحدة';
        if (m === 2) return 'دقيقتين';
        if (m <= 10) return m + ' دقايق';
        return m + ' دقيقة';
    }

    function durationText(total) {
        var hours = Math.floor(total / 60);
        var rest = total % 60;
        if (hours === 0) return minutesText(rest);
        var hoursText = hours === 1 ? 'ساعة' : hours === 2 ? 'ساعتين' : hours + ' ساعات';
        if (rest === 0) return hoursText;
        return hoursText + ' و' + minutesText(rest);
    }

    function dayCountText(n) {
        if (n <= 0) return 'لسه مفيش';
        if (n === 1) return 'يوم واحد';
        if (n === 2) return 'يومين';
        if (n <= 10) return n + ' أيام';
        return n + ' يوم';
    }

    function dateKey(date) {
        var month = String(date.getMonth() + 1).padStart(2, '0');
        var day = String(date.getDate()).padStart(2, '0');
        return date.getFullYear() + '-' + month + '-' + day;
    }

    function dayText(ts) {
        var date = new Date(ts);
        var today = new Date();
        var yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        var time = String(date.getHours()).padStart(2, '0') + ':' + String(date.getMinutes()).padStart(2, '0');
        if (dateKey(date) === dateKey(today)) return 'النهاردة ' + time;
        if (dateKey(date) === dateKey(yesterday)) return 'امبارح ' + time;
        return date.getDate() + '/' + (date.getMonth() + 1) + ' الساعة ' + time;
    }

    function clockText(ms) {
        var seconds = Math.ceil(ms / 1000);
        return String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0');
    }

    function uid() {
        return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
    }

    function plantForMinutes(minutes) {
        if (minutes >= 60) return 'bigtree';
        if (minutes >= 45) return 'tree';
        if (minutes >= 20) return 'herb';
        return 'sprout';
    }

    function streakOf(sessions) {
        var days = {};
        sessions.forEach(function (session) {
            days[dateKey(new Date(session.endedAt))] = true;
        });
        if (!Object.keys(days).length) return 0;
        var cursor = new Date();
        if (!days[dateKey(cursor)]) cursor.setDate(cursor.getDate() - 1);
        var streak = 0;
        while (days[dateKey(cursor)]) {
            streak += 1;
            cursor.setDate(cursor.getDate() - 1);
        }
        return streak;
    }

    function milestoneReached(previous, current) {
        var hit = MILESTONES.filter(function (item) {
            return item.count > previous && item.count <= current;
        });
        return hit.length ? hit[hit.length - 1].name : null;
    }

    function nextMilestone(count) {
        for (var i = 0; i < MILESTONES.length; i += 1) {
            if (MILESTONES[i].count > count) return MILESTONES[i];
        }
        return null;
    }

    /* ---------- plant art ---------- */

    function plantSVG(kind, size) {
        var pot = '<path d="M21 46h22l-3 12H24z" stroke="var(--ink-4)"/><path d="M18 46h28" stroke="var(--ink-4)"/>';
        var art = {
            sprout: '<path d="M32 46V36"/><path d="M32 40c-5.5 0-8-3.5-8-6.5 4.5 0 7 2.5 8 6.5z" fill="var(--teal)" stroke="none"/><path d="M32 42.5c5 0 7.5-3 7.5-6-4.5 0-6.7 2.5-7.5 6z" fill="var(--teal)" stroke="none"/>',
            herb: '<path d="M32 46V20"/><path d="M32 41c-7 0-10-4-10-8 6 0 9 3.5 10 8z" fill="var(--teal)" stroke="none"/><path d="M32 35c7 0 10-4 10-8-6 0-9 3.5-10 8z" fill="var(--teal)" stroke="none"/><path d="M32 29c-6 0-8.5-3.5-8.5-7 5.5 0 8 3 8.5 7z" fill="var(--teal)" stroke="none"/><path d="M32 23c5.5 0 8-3 8-6.5-5 0-7.5 3-8 6.5z" fill="var(--teal)" stroke="none"/>',
            tree: '<path d="M32 46V29"/><path d="M32 37l-5-4"/><path d="M32 34l5-4"/><path d="M32 12c3.5 0 6.5 1.8 8 4.4 3.2.6 5.5 3.2 5.5 6.4 0 3.6-3 6.5-6.8 6.5H25.3c-3.8 0-6.8-2.9-6.8-6.5 0-3.2 2.3-5.8 5.5-6.4 1.5-2.6 4.5-4.4 8-4.4z" fill="#fff"/>',
            bigtree: '<path d="M32 46V27"/><path d="M32 40l-6-5"/><path d="M32 37l6-5"/><path d="M32 6c4.5 0 8.2 2.2 10 5.4 4 .8 7 4 7 8 0 4.6-3.8 8.3-8.5 8.3H23.5C18.8 27.7 15 24 15 19.4c0-4 3-7.2 7-8C23.8 8.2 27.5 6 32 6z" fill="#fff"/><circle cx="26" cy="18" r="1.9" fill="var(--teal)" stroke="none"/><circle cx="37" cy="20" r="1.9" fill="var(--teal)" stroke="none"/><circle cx="32" cy="24" r="1.9" fill="var(--teal)" stroke="none"/>'
        };
        return '<svg viewBox="0 0 64 64" width="' + size + '" height="' + size + '" fill="none" stroke="var(--teal)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + pot + art[kind] + '</svg>';
    }

    /* ---------- derived state ---------- */

    function openTasks() {
        return store.tasks.filter(function (task) { return !task.done; });
    }

    function activeTask() {
        var list = openTasks();
        for (var i = 0; i < list.length; i += 1) {
            if (list[i].id === store.selectedTaskId) return list[i];
        }
        return null;
    }

    function todaySessions() {
        var key = dateKey(new Date());
        return store.sessions.filter(function (session) {
            return dateKey(new Date(session.endedAt)) === key;
        });
    }

    function sumMinutes(list) {
        return list.reduce(function (total, item) { return total + item.minutes; }, 0);
    }

    function taskStats(taskId) {
        var list = store.sessions.filter(function (session) { return session.taskId === taskId; });
        return { count: list.length, minutes: sumMinutes(list) };
    }

    /* ---------- run handling ---------- */

    function beginRun(kind, minutes, taskId, taskTitle) {
        var startedAt = Date.now();
        var ms = minutes * 60000;
        run = {
            kind: kind,
            minutes: minutes,
            endsAt: startedAt + ms,
            remainingMs: ms,
            paused: false,
            taskId: taskId,
            taskTitle: taskTitle,
            startedAt: startedAt
        };
        notice = null;
        confirmAbandon = false;
        save();
        render();
    }

    function pauseRun() {
        if (!run) return;
        var left = run.endsAt == null ? run.remainingMs : Math.max(0, run.endsAt - Date.now());
        run.paused = true;
        run.endsAt = null;
        run.remainingMs = left;
        save();
        render();
    }

    function resumeRun() {
        if (!run) return;
        run.paused = false;
        run.endsAt = Date.now() + run.remainingMs;
        save();
        render();
    }

    function abandonRun() {
        if (!run) return;
        var wasFocus = run.kind === 'focus';
        var minutes = run.minutes;
        run = null;
        confirmAbandon = false;
        if (wasFocus) {
            store.missed += 1;
            notice = { type: 'lost', minutes: minutes };
        } else {
            notice = null;
        }
        save();
        render();
    }

    function finishRun() {
        if (!run) return;
        var current = run;
        if (current.kind === 'break') {
            run = null;
            notice = { type: 'break' };
            save();
            render();
            return;
        }
        var already = store.sessions.some(function (session) {
            return session.startedAt === current.startedAt;
        });
        run = null;
        if (!already) {
            var kind = plantForMinutes(current.minutes);
            store.sessions.push({
                id: uid(),
                taskId: current.taskId,
                taskTitle: current.taskTitle,
                minutes: current.minutes,
                endedAt: current.endsAt || Date.now(),
                startedAt: current.startedAt,
                kind: kind
            });
            var count = store.sessions.length;
            notice = {
                type: 'done',
                plant: kind,
                minutes: current.minutes,
                taskTitle: current.taskTitle,
                count: count,
                milestone: milestoneReached(count - 1, count)
            };
        }
        save();
        render();
    }

    function tick() {
        if (!run || run.paused || run.endsAt == null) return;
        if (run.endsAt - Date.now() <= 0) {
            finishRun();
            return;
        }
        paint(Date.now());
    }

    function syncTicker() {
        var running = !!(run && !run.paused && run.endsAt != null);
        if (running && !ticker) ticker = setInterval(tick, 250);
        if (!running && ticker) {
            clearInterval(ticker);
            ticker = null;
        }
    }

    function paint(now) {
        var clock = document.getElementById('clock');
        var ring = document.getElementById('ring-progress');
        var grow = document.getElementById('grow-inner');
        if (!clock) return;
        var total = (run ? run.minutes : duration) * 60000;
        var left = run
            ? (run.paused || run.endsAt == null ? Math.max(0, run.remainingMs) : Math.max(0, run.endsAt - now))
            : total;
        var progress = run && total > 0 ? Math.min(1, Math.max(0, 1 - left / total)) : 0;
        clock.textContent = clockText(left);
        if (ring) ring.setAttribute('stroke-dashoffset', (RING_C * (1 - progress)).toFixed(1));
        if (grow) {
            var shown = 0.28 + 0.72 * progress;
            grow.style.clipPath = 'inset(' + ((1 - shown) * 100).toFixed(1) + '% 0 0 0)';
            grow.style.transform = 'scale(' + (0.86 + 0.14 * progress).toFixed(3) + ')';
        }
    }

    /* ---------- task actions ---------- */

    function addTask() {
        var title = draft.trim();
        if (!title) return;
        store.tasks.push({ id: uid(), title: title.slice(0, 80), done: false, createdAt: Date.now() });
        if (!store.selectedTaskId) store.selectedTaskId = store.tasks[store.tasks.length - 1].id;
        draft = '';
        save();
        render({ focus: 'new-task' });
    }

    function toggleTask(id) {
        store.tasks = store.tasks.map(function (task) {
            return task.id === id ? { id: task.id, title: task.title, done: !task.done, createdAt: task.createdAt } : task;
        });
        save();
        render();
    }

    function beginEdit(task) {
        editingId = task.id;
        editText = task.title;
        confirmDelete = null;
        render({ focus: 'edit-input' });
    }

    function saveEdit() {
        var title = editText.trim();
        if (!title || !editingId) return;
        var id = editingId;
        store.tasks = store.tasks.map(function (task) {
            return task.id === id ? { id: task.id, title: title.slice(0, 80), done: task.done, createdAt: task.createdAt } : task;
        });
        editingId = null;
        editText = '';
        save();
        render();
    }

    function deleteTask(id) {
        store.tasks = store.tasks.filter(function (task) { return task.id !== id; });
        if (store.selectedTaskId === id) store.selectedTaskId = null;
        if (editingId === id) {
            editingId = null;
            editText = '';
        }
        confirmDelete = null;
        save();
        render();
    }

    /* ---------- html ---------- */

    function headerHTML() {
        var streak = streakOf(store.sessions);
        var fact = streak > 0 ? dayCountText(streak) + ' في السلسلة' : 'لسه مفيش سلسلة';
        return '<header class="head">' +
            '<h1>جنينة التركيز</h1>' +
            '<p class="fact' + (streak > 0 ? ' is-known' : '') + '">' + esc(fact) + '</p>' +
            '<p class="intro">اختار مهمة، شغّل التايمر، وكل جلسة تخلصها بتزرع شتلة في الجنينة. الجلسة اللي تقفلها بدري، شتلتها بتضيع.</p>' +
            '</header>';
    }

    function noticeHTML() {
        if (!notice) return '';
        if (notice.type === 'done') {
            var body = minutesText(notice.minutes) + ' تركيز' +
                (notice.taskTitle ? ' على «' + esc(notice.taskTitle) + '»' : ' من غير مهمة') +
                (notice.milestone
                    ? '. وصلت لـ«' + esc(notice.milestone) + '»، والشتلة رقم ' + notice.count + ' في الجنينة.'
                    : '. دي الشتلة رقم ' + notice.count + ' في الجنينة.');
            return '<div class="notice is-done" role="status">' +
                '<span class="notice-art">' + plantSVG(notice.plant, 52) + '</span>' +
                '<div><p class="notice-title">زرعت ' + esc(PLANT_NAMES[notice.plant]) + ' في الجنينة</p>' +
                '<p class="notice-body">' + body + '</p></div>' +
                '<button class="btn" type="button" data-act="dismiss">تمام</button>' +
                '</div>';
        }
        if (notice.type === 'break') {
            return '<div class="notice" role="status">' +
                '<div><p class="notice-title">خلص البريك</p>' +
                '<p class="notice-body">ارجع لمهمة من اللي تحت وابدأ جلسة جديدة.</p></div>' +
                '<button class="btn" type="button" data-act="dismiss">تمام</button>' +
                '</div>';
        }
        return '<div class="notice" role="status">' +
            '<div><p class="notice-title">الشتلة ضاعت</p>' +
            '<p class="notice-body">لغيت جلسة ' + minutesText(notice.minutes) + ' قبل ما تخلص. الشتلة اللي كانت هتزرعها مش هتتحسب، ابدأ واحدة تانية.</p></div>' +
            '<button class="btn" type="button" data-act="dismiss">تمام</button>' +
            '</div>';
    }

    function panelHTML() {
        var html = '<section class="panel" aria-label="جلسة التركيز">';
        if (run) {
            html += '<div>' +
                '<p class="now-label">' + (run.kind === 'break' ? 'وقت راحة' : 'المهمة') + '</p>' +
                '<p class="now-title">' + (run.kind === 'break' ? 'بريك' : esc(run.taskTitle || 'من غير مهمة')) + '</p>' +
                '<p class="now-meta">' + minutesText(run.minutes) + '</p>' +
                '</div>';
        } else {
            var tasks = openTasks();
            html += '<div class="setup">';
            if (!tasks.length) {
                html += '<p class="note">مفيش مهام مفتوحة، الجلسة هتتحسب من غير مهمة. تقدر تضيف مهمة من تحت.</p>';
            } else {
                var current = activeTask();
                html += '<div><p class="control-label">المهمة</p><div class="chips">';
                tasks.forEach(function (task) {
                    var on = current && current.id === task.id;
                    html += '<button class="chip' + (on ? ' is-on' : '') + '" type="button" data-act="pick-task" data-value="' + esc(task.id) + '">' + esc(task.title) + '</button>';
                });
                html += '<button class="chip' + (current ? '' : ' is-on') + '" type="button" data-act="pick-task" data-value="none">من غير مهمة</button>';
                html += '</div></div>';
            }
            html += '<div><p class="control-label">مدة الجلسة بالدقايق</p><div class="chips">';
            DURATIONS.forEach(function (minutes) {
                html += '<button class="chip' + (minutes === duration ? ' is-on' : '') + '" type="button" data-act="pick-duration" data-value="' + minutes + '">' + minutes + '</button>';
            });
            html += '</div></div></div>';
        }

        var kind = plantForMinutes(run ? run.minutes : duration);
        html += '<div class="ring">' +
            '<svg class="ring-svg" viewBox="0 0 260 260" aria-hidden="true" focusable="false">' +
            '<circle cx="130" cy="130" r="' + RING_R + '" fill="none" stroke="var(--hairline)" stroke-width="8"/>' +
            '<circle id="ring-progress" cx="130" cy="130" r="' + RING_R + '" fill="none" stroke="var(--teal)" stroke-width="8" stroke-linecap="round" stroke-dasharray="' + RING_C.toFixed(1) + '" stroke-dashoffset="' + RING_C.toFixed(1) + '" transform="rotate(-90 130 130)"/>' +
            '</svg>' +
            '<div class="ring-center">' +
            (run && run.kind === 'break' ? '' : '<div class="grow"><div class="grow-inner" id="grow-inner">' + plantSVG(kind, 62) + '</div></div>') +
            '<div class="clock" id="clock">' + clockText((run ? run.minutes : duration) * 60000) + '</div>' +
            '<p class="clock-note" role="status">' + (run ? (run.paused ? (run.kind === 'break' ? 'البريك واقف' : 'الجلسة واقفة') : (run.kind === 'break' ? 'بريك' : 'الجلسة شغالة')) : 'جاهز تبدأ') + '</p>' +
            '</div></div>';

        if (confirmAbandon && run) {
            html += '<div><p class="confirm-text">' + (run.kind === 'break' ? 'هتلغي البريك؟' : 'لو لغيت الجلسة، الشتلة هتضيع ومش هتتحسب.') + '</p>' +
                '<div class="actions"><button class="btn is-danger" type="button" data-act="confirm-abandon">أيوه، الغي</button>' +
                '<button class="btn" type="button" data-act="cancel-abandon">لأ، كمّل</button></div></div>';
        } else {
            html += '<div class="actions">';
            if (!run) {
                html += '<button class="btn" data-variant="primary" type="button" data-act="start-focus">ابدأ التركيز</button>';
                html += '<button class="btn" type="button" data-act="start-break">بريك ' + minutesText(BREAK_MINUTES) + '</button>';
            } else if (!run.paused) {
                html += '<button class="btn" data-variant="primary" type="button" data-act="pause">إيقاف مؤقت</button>';
                html += '<button class="btn" type="button" data-act="ask-abandon">إلغاء</button>';
            } else {
                html += '<button class="btn" data-variant="primary" type="button" data-act="resume">كمّل</button>';
                html += '<button class="btn" type="button" data-act="ask-abandon">إلغاء</button>';
            }
            html += '</div>';
        }

        var hint;
        if (run) {
            hint = run.paused
                ? 'الوقت مش بيتحسب وهي واقفة. اضغط كمّل تكمل.'
                : run.kind === 'break'
                    ? 'البريك مش بيزرع شتلة، بس بيريّح دماغك للجلسة اللي بعدها.'
                    : 'سيب الموبايل، الشتلة بتكبر مع الوقت.';
        } else {
            hint = 'الشتلة بتكبر مع الجلسة. لو قفلتها بدري، بتضيع.';
        }
        html += '<p class="hint">' + hint + '</p></section>';
        return html;
    }

    function tasksHTML() {
        var ordered = store.tasks.slice().sort(function (a, b) {
            return Number(a.done) - Number(b.done) || a.createdAt - b.createdAt;
        });
        var html = '<section class="group" aria-label="المهام"><h2>المهام</h2>' +
            '<div class="add">' +
            '<input id="new-task" class="field" type="text" value="' + esc(draft) + '" placeholder="إيه اللي وراك؟" aria-label="مهمة جديدة" maxlength="80" enterkeyhint="done">' +
            '<button id="add-btn" class="btn" data-variant="primary" type="button" data-act="add-task"' + (draft.trim() ? '' : ' disabled') + '>إضافة</button>' +
            '</div>';

        if (!ordered.length) {
            html += '<p class="empty">مفيش مهام لسه. اكتب أول حاجة عايز تخلصها فوق، وابدأ عليها جلسة.</p>';
        } else {
            html += '<ul class="tasks">';
            ordered.forEach(function (task) {
                var stats = taskStats(task.id);
                var selected = !task.done && store.selectedTaskId === task.id;
                var meta = stats.count === 0
                    ? 'لسه مفيش تركيز عليها'
                    : stats.count + ' ' + (stats.count === 1 ? 'جلسة' : 'جلسات') + ' · ' + durationText(stats.minutes);
                html += '<li class="task' + (task.done ? ' is-done' : '') + (selected ? ' is-selected' : '') + '">' +
                    '<button class="check' + (task.done ? ' is-on' : '') + '" type="button" data-act="toggle-task" data-id="' + esc(task.id) + '" aria-pressed="' + (task.done ? 'true' : 'false') + '" aria-label="' + (task.done ? 'رجّع ' : 'خلصت ') + esc(task.title) + '">' +
                    (task.done ? '<svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true" focusable="false"><path d="M4 10.5l4 4 8-9" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>' : '') +
                    '</button>' +
                    '<div class="task-main">';

                if (editingId === task.id) {
                    html += '<div class="edit">' +
                        '<input id="edit-input" class="field" type="text" value="' + esc(editText) + '" aria-label="اسم المهمة" maxlength="80">' +
                        '<div class="actions is-compact">' +
                        '<button id="save-edit" class="btn is-compact" data-variant="primary" type="button" data-act="save-edit"' + (editText.trim() ? '' : ' disabled') + '>حفظ</button>' +
                        '<button class="btn is-compact" type="button" data-act="cancel-edit">إلغاء</button>' +
                        '</div></div>';
                } else {
                    html += '<p class="task-title">' + esc(task.title) + '</p>' +
                        '<p class="task-meta">' + meta + '</p>' +
                        '<div class="task-actions">';
                    if (!task.done) {
                        html += '<button class="btn is-compact" type="button" data-act="start-task" data-id="' + esc(task.id) + '">ابدأ</button>';
                    }
                    html += '<button class="btn is-compact" data-variant="ghost" type="button" data-act="edit-task" data-id="' + esc(task.id) + '">تعديل</button>';
                    if (confirmDelete === task.id) {
                        html += '<button class="btn is-compact is-danger-text" data-variant="ghost" type="button" data-act="delete-task" data-id="' + esc(task.id) + '">أكيد؟</button>' +
                            '<button class="btn is-compact" data-variant="ghost" type="button" data-act="cancel-delete">لأ</button>';
                    } else {
                        html += '<button class="btn is-compact" data-variant="ghost" type="button" data-act="ask-delete" data-id="' + esc(task.id) + '">حذف</button>';
                    }
                    html += '</div>';
                }
                html += '</div></li>';
            });
            html += '</ul>';
        }
        html += '<p class="note">حذف مهمة مش بيشيل الشتلات اللي زرعتها عليها.</p></section>';
        return html;
    }

    function gardenHTML() {
        var plants = store.sessions.slice().reverse();
        var html = '<section class="group" aria-label="الجنينة"><h2>الجنينة</h2>';
        if (!plants.length) {
            html += '<p class="empty">الجنينة فاضية. أول جلسة تخلصها بتزرع أول شتلة.</p>';
        } else {
            html += '<div class="garden">';
            plants.forEach(function (session) {
                html += '<button class="plant-cell' + (openPlantId === session.id ? ' is-open' : '') + '" type="button" data-act="open-plant" data-id="' + esc(session.id) + '" ' +
                    'aria-label="' + esc(PLANT_NAMES[session.kind] + '، ' + (session.taskTitle || 'من غير مهمة') + '، ' + minutesText(session.minutes) + '، ' + dayText(session.endedAt)) + '">' +
                    plantSVG(session.kind, 40) + '</button>';
            });
            html += '</div>';
        }
        if (openPlantId) {
            var found = null;
            store.sessions.forEach(function (session) {
                if (session.id === openPlantId) found = session;
            });
            if (found) {
                html += '<p class="plant-detail">' + esc(PLANT_NAMES[found.kind] + ' من جلسة ' + minutesText(found.minutes) +
                    (found.taskTitle ? ' على «' + found.taskTitle + '»' : ' من غير مهمة') + '، ' + dayText(found.endedAt)) + '.</p>';
            }
        }
        if (store.sessions.length > 0) {
            var upcoming = nextMilestone(store.sessions.length);
            var previousCount = 0;
            MILESTONES.forEach(function (item) {
                if (item.count <= store.sessions.length) previousCount = item.count;
            });
            var percent = upcoming ? Math.min(100, Math.round(((store.sessions.length - previousCount) / (upcoming.count - previousCount)) * 100)) : 100;
            var remaining = upcoming ? upcoming.count - store.sessions.length : 0;
            var word = remaining === 1 ? 'شتلة واحدة' : remaining === 2 ? 'شتلتين' : remaining <= 10 ? remaining + ' شتلات' : remaining + ' شتلة';
            var text = upcoming ? 'باقي ' + word + ' على «' + upcoming.name + '»' : 'وصلت لآخر مرحلة في الجنينة';
            html += '<div class="milestone"><p class="milestone-text">' + esc(text) + '</p>' +
                '<div class="track" role="img" aria-label="' + percent + '% من المرحلة الجاية"><div class="track-fill" style="width:' + percent + '%"></div></div></div>';
        }
        html += '</section>';
        return html;
    }

    function statsHTML() {
        var today = todaySessions();
        var todayMinutes = sumMinutes(today);
        var totalMinutes = sumMinutes(store.sessions);
        var streak = streakOf(store.sessions);
        var rows = [
            ['جلسات النهاردة', String(today.length)],
            ['تركيز النهاردة', todayMinutes === 0 ? 'لسه مفيش' : durationText(todayMinutes)],
            ['السلسلة', dayCountText(streak)],
            ['شتلات الجنينة', String(store.sessions.length)],
            ['إجمالي التركيز', totalMinutes === 0 ? 'لسه مفيش' : durationText(totalMinutes)]
        ];
        if (store.missed > 0) rows.push(['شتلات ضاعت', String(store.missed)]);
        var html = '<section class="group" aria-label="أرقامك"><h2>أرقامك</h2><dl class="facts">';
        rows.forEach(function (row) {
            html += '<div class="fact"><dt>' + esc(row[0]) + '</dt><dd>' + esc(row[1]) + '</dd></div>';
        });
        html += '</dl></section>';
        return html;
    }

    function closingHTML() {
        var note = storageOk
            ? ''
            : ' الصفحة دي مش قادرة تحفظ على الجهاز دلوقتي، فالمهام والشتلات هتفضل موجودة طول ما الصفحة مفتوحة بس.';
        return '<p class="closing">المهام والشتلات بتتحفظ على الجهاز ده لوحده، وبتفضل موجودة لما تفتح التطبيق تاني.' + note + '</p>';
    }

    /* ---------- render ---------- */

    function render(options) {
        var focusId = options && options.focus ? options.focus : null;
        app.innerHTML = '<div class="card">' + headerHTML() + noticeHTML() + panelHTML() + tasksHTML() + gardenHTML() + statsHTML() + closingHTML() + '</div>';
        paint(Date.now());
        syncTicker();
        if (focusId) {
            var field = document.getElementById(focusId);
            if (field) {
                field.focus();
                if (field.setSelectionRange && field.value) {
                    var end = field.value.length;
                    field.setSelectionRange(end, end);
                }
            }
        }
    }

    /* ---------- events ---------- */

    document.addEventListener('click', function (event) {
        var el = event.target.closest('[data-act]');
        if (!el) return;
        var act = el.getAttribute('data-act');
        var id = el.getAttribute('data-id');
        var value = el.getAttribute('data-value');

        if (act === 'dismiss') { notice = null; render(); return; }
        if (act === 'pick-task') {
            store.selectedTaskId = value === 'none' ? null : value;
            save();
            render();
            return;
        }
        if (act === 'pick-duration') { duration = Number(value); render(); return; }
        if (act === 'start-focus') {
            var task = activeTask();
            beginRun('focus', duration, task ? task.id : null, task ? task.title : '');
            return;
        }
        if (act === 'start-break') { beginRun('break', BREAK_MINUTES, null, ''); return; }
        if (act === 'pause') { pauseRun(); return; }
        if (act === 'resume') { resumeRun(); return; }
        if (act === 'ask-abandon') { confirmAbandon = true; render(); return; }
        if (act === 'cancel-abandon') { confirmAbandon = false; render(); return; }
        if (act === 'confirm-abandon') { abandonRun(); return; }
        if (act === 'add-task') { addTask(); return; }
        if (act === 'toggle-task') { toggleTask(id); return; }
        if (act === 'edit-task') {
            var found = null;
            store.tasks.forEach(function (task) { if (task.id === id) found = task; });
            if (found) beginEdit(found);
            return;
        }
        if (act === 'save-edit') { saveEdit(); return; }
        if (act === 'cancel-edit') { editingId = null; editText = ''; render(); return; }
        if (act === 'ask-delete') { confirmDelete = id; render(); return; }
        if (act === 'cancel-delete') { confirmDelete = null; render(); return; }
        if (act === 'delete-task') { deleteTask(id); return; }
        if (act === 'start-task') {
            var target = null;
            store.tasks.forEach(function (task) { if (task.id === id) target = task; });
            if (target && !target.done) {
                store.selectedTaskId = target.id;
                save();
                beginRun('focus', duration, target.id, target.title);
            }
            return;
        }
        if (act === 'open-plant') {
            openPlantId = openPlantId === id ? null : id;
            render();
        }
    });

    document.addEventListener('input', function (event) {
        var el = event.target;
        if (el.id === 'new-task') {
            draft = el.value;
            var button = document.getElementById('add-btn');
            if (button) button.disabled = !draft.trim();
        }
        if (el.id === 'edit-input') {
            editText = el.value;
            var saveButton = document.getElementById('save-edit');
            if (saveButton) saveButton.disabled = !editText.trim();
        }
    });

    document.addEventListener('keydown', function (event) {
        if (event.key === 'Enter' && event.target.id === 'new-task') {
            event.preventDefault();
            addTask();
        }
        if (event.key === 'Enter' && event.target.id === 'edit-input') {
            event.preventDefault();
            saveEdit();
        }
        if (event.key === 'Escape' && event.target.id === 'edit-input') {
            editingId = null;
            editText = '';
            render();
        }
    });

    /* ---------- init ---------- */

    load();
    if (run && !run.paused && run.endsAt != null && run.endsAt <= Date.now()) {
        finishRun();
    } else {
        render();
    }

    if ('serviceWorker' in navigator) {
        window.addEventListener('load', function () {
            navigator.serviceWorker.register('./sw.js').catch(function () { /* offline support is best effort */ });
        });
    }
})();
