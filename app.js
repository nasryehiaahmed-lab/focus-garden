/* جنينة التركيز — نسخة ٢ */
(function () {
  'use strict';

  var KEY = 'focus-garden';
  var LEGACY_KEYS = ['focus-garden-v2'];
  var DAY_MS = 86400000;

  /* ---------------------------------------------------------------- utils */

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function uid() { return 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function num(n) { return String(n); }

  function countLabel(n, one, two, few, many) {
    if (n === 1) return one;
    if (n === 2) return two;
    if (n >= 3 && n <= 10) return num(n) + ' ' + few;
    return num(n) + ' ' + many;
  }

  function sessionsLabel(n) { return countLabel(n, 'جلسة واحدة', 'جلستين', 'جلسات', 'جلسة'); }
  function plantsLabel(n) { return countLabel(n, 'شتلة واحدة', 'شتلتين', 'شتلات', 'شتلة'); }
  function tasksLabel(n) { return countLabel(n, 'مهمة واحدة', 'مهمتين', 'مهام', 'مهمة'); }

  var AR_DAYS = ['الحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت'];
  var AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

  function dayKey(ts) {
    var d = new Date(ts);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function clockOf(ts) {
    var d = new Date(ts);
    var h = d.getHours();
    var suffix = h < 12 ? 'ص' : 'م';
    var h12 = h % 12; if (h12 === 0) h12 = 12;
    return h12 + ':' + pad2(d.getMinutes()) + ' ' + suffix;
  }

  function shortDate(ts) {
    var d = new Date(ts);
    return d.getDate() + ' ' + AR_MONTHS[d.getMonth()];
  }

  function fmtDuration(min) {
    min = Math.max(0, Math.round(min));
    if (min === 0) return 'لسه مفيش';
    if (min < 1) return 'أقل من دقيقة';
    var h = Math.floor(min / 60);
    var m = min % 60;
    var parts = [];
    if (h > 0) {
      if (h === 1) parts.push('ساعة');
      else if (h === 2) parts.push('ساعتين');
      else if (h <= 10) parts.push(h + ' ساعات');
      else parts.push(h + ' ساعة');
    }
    if (m > 0) {
      if (m === 1) parts.push('دقيقة');
      else if (m === 2) parts.push('دقيقتين');
      else if (m <= 10) parts.push(m + ' دقايق');
      else parts.push(m + ' دقيقة');
    }
    return parts.join(' و');
  }

  function fmtShort(min) {
    min = Math.max(0, Math.round(min));
    if (min === 0) return '0';
    var h = Math.floor(min / 60);
    var m = min % 60;
    if (!h) return m + ' د';
    return h + ' س' + (m ? ' ' + m + ' د' : '');
  }

  function fmtClockMs(ms) {
    var total = Math.max(0, Math.ceil(ms / 1000));
    var m = Math.floor(total / 60);
    var s = total % 60;
    return pad2(m) + ':' + pad2(s);
  }

  /* ---------------------------------------------------------------- state */

  function defaultState() {
    return {
      version: 3,
      ui: { screen: 'focus' },
      settings: { sessionMin: 25, breakMin: 5, autoBreak: true, sound: true, dailyGoal: 4, themeName: 'forest', themeMode: 'system' },
      tasks: [],
      sessions: [],
      active: null
    };
  }

  function normSettings(raw, base) {
    var out = { sessionMin: 25, breakMin: 5, autoBreak: true, sound: true, dailyGoal: 4, themeName: 'forest', themeMode: 'system' };
    if (raw && typeof raw === 'object') {
      if (isFinite(raw.sessionMin)) out.sessionMin = clamp(Math.round(raw.sessionMin), 5, 90);
      if (isFinite(raw.breakMin)) out.breakMin = clamp(Math.round(raw.breakMin), 1, 30);
      if (typeof raw.autoBreak === 'boolean') out.autoBreak = raw.autoBreak;
      if (typeof raw.sound === 'boolean') out.sound = raw.sound;
      if (raw.themeName === 'forest' || raw.themeName === 'night' || raw.themeName === 'sand' || raw.themeName === 'bloom') out.themeName = raw.themeName;
      if (raw.themeMode === 'light' || raw.themeMode === 'dark' || raw.themeMode === 'system') out.themeMode = raw.themeMode;
      if (raw.theme === 'light' || raw.theme === 'dark' || raw.theme === 'system') out.themeMode = raw.theme;
      if (isFinite(raw.dailyGoal)) out.dailyGoal = clamp(Math.round(raw.dailyGoal), 1, 12);
    }
    return base ? Object.assign(base, out) : out;
  }

  function normTask(t) {
    if (!t || typeof t !== 'object') return null;
    var name = String(t.name == null ? '' : t.name).trim();
    if (!name) return null;
    return {
      id: typeof t.id === 'string' && t.id ? t.id : uid(),
      name: name.slice(0, 120),
      note: String(t.note == null ? '' : t.note).trim().slice(0, 400),
      done: !!t.done,
      createdAt: isFinite(t.createdAt) ? t.createdAt : Date.now()
    };
  }

  function normSession(s) {
    if (!s || typeof s !== 'object') return null;
    if (!isFinite(s.endedAt)) return null;
    return {
      id: typeof s.id === 'string' && s.id ? s.id : uid(),
      taskId: typeof s.taskId === 'string' ? s.taskId : null,
      taskName: String(s.taskName == null ? '' : s.taskName).slice(0, 120),
      startedAt: isFinite(s.startedAt) ? s.startedAt : s.endedAt,
      endedAt: s.endedAt,
      minutes: isFinite(s.minutes) ? clamp(Math.round(s.minutes), 0, 600) : 0,
      completed: !!s.completed
    };
  }

  function normActive(a) {
    if (!a || typeof a !== 'object') return null;
    if (a.phase !== 'focus' && a.phase !== 'break') return null;
    if (!isFinite(a.endsAt) || !isFinite(a.startedAt)) return null;
    var out = {
      phase: a.phase,
      taskId: typeof a.taskId === 'string' ? a.taskId : null,
      startedAt: a.startedAt,
      endsAt: a.endsAt,
      plannedMin: isFinite(a.plannedMin) ? a.plannedMin : 25,
      pausedAt: isFinite(a.pausedAt) ? a.pausedAt : null,
      remainingMs: isFinite(a.remainingMs) ? a.remainingMs : null
    };
    if (out.pausedAt && out.remainingMs == null) out.pausedAt = null;
    return out;
  }

  function hydrate(raw) {
    var s = defaultState();
    if (!raw || typeof raw !== 'object') return s;
    s.settings = normSettings(raw.settings);
    if (Array.isArray(raw.tasks)) s.tasks = raw.tasks.map(normTask).filter(Boolean);
    if (Array.isArray(raw.sessions)) s.sessions = raw.sessions.map(normSession).filter(Boolean);
    s.active = normActive(raw.active);
    if (raw.ui && typeof raw.ui.screen === 'string') {
      var ok = ['focus', 'tasks', 'garden', 'stats', 'settings'];
      if (ok.indexOf(raw.ui.screen) >= 0) s.ui.screen = raw.ui.screen;
    }
    return s;
  }

  function load() {
    var raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { raw = null; }
    if (!raw) {
      for (var i = 0; i < LEGACY_KEYS.length && !raw; i += 1) {
        try { raw = localStorage.getItem(LEGACY_KEYS[i]); } catch (e2) { raw = null; }
      }
    }
    if (!raw) return defaultState();
    try { return hydrate(JSON.parse(raw)); } catch (e) { return defaultState(); }
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage full or blocked */ }
  }

  var state = load();

  /* ------------------------------------------------------------- derived */

  function completedSessions() {
    return state.sessions.filter(function (s) { return s.completed; });
  }

  function plants() {
    return completedSessions().sort(function (a, b) { return b.endedAt - a.endedAt; });
  }

  function lostCount() {
    return state.sessions.filter(function (s) { return !s.completed; }).length;
  }

  function sessionsOn(key) {
    return state.sessions.filter(function (s) { return s.completed && dayKey(s.endedAt) === key; });
  }

  function minutesOn(key) {
    return sessionsOn(key).reduce(function (sum, s) { return sum + s.minutes; }, 0);
  }

  function todayKey() { return dayKey(Date.now()); }

  function streakDays() {
    var days = {};
    completedSessions().forEach(function (s) { days[dayKey(s.endedAt)] = true; });
    var count = 0;
    var d = new Date();
    if (!days[dayKey(d.getTime())]) d.setDate(d.getDate() - 1);
    while (days[dayKey(d.getTime())]) {
      count++;
      d.setDate(d.getDate() - 1);
    }
    return count;
  }

  function totalMinutes() {
    return completedSessions().reduce(function (sum, s) { return sum + s.minutes; }, 0);
  }

  function sessionsForTask(id) {
    return completedSessions().filter(function (s) { return s.taskId === id; }).length;
  }

  function taskById(id) {
    if (!id) return null;
    for (var i = 0; i < state.tasks.length; i++) if (state.tasks[i].id === id) return state.tasks[i];
    return null;
  }

  function pickedTask() { return taskById(state.ui.taskId); }

  function plantKind(min) {
    if (min >= 45) return 'tree';
    if (min >= 25) return 'flower';
    if (min >= 10) return 'sprout';
    return 'seed';
  }

  var KIND_LABEL = { tree: 'شجرة', flower: 'زهرة', sprout: 'برعم', seed: 'بذرة' };

  var CLOCK_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12.5" r="7.5"/><path d="M12 8.5v4l2.6 1.6M9.5 3h5"/></svg>';

  var KIND_ICON = {
    seed: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19.5v-5"/><circle cx="12" cy="12" r="2.4"/><path d="M5 19.5h14"/></svg>',
    sprout: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20v-8"/><path d="M12 14.5c-3.4 0-5.6-2.2-5.6-5.4 3.4 0 5.6 2 5.6 5.4z"/><path d="M12 12.4c3 0 5-2 5-4.8-3 0-5 1.8-5 4.8z"/><path d="M8 20h8"/></svg>',
    flower: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="2.2"/><circle cx="12" cy="7" r="2.2"/><circle cx="12" cy="17" r="2.2"/><circle cx="7" cy="12" r="2.2"/><circle cx="17" cy="12" r="2.2"/></svg>',
    tree: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.6" r="5.4"/><path d="M12 14v6.4"/><path d="M9 20.4h6"/></svg>'
  };

  var MILESTONES = [
    { at: 5, name: 'بستان صغير' },
    { at: 10, name: 'جنينة' },
    { at: 25, name: 'حديقة' },
    { at: 50, name: 'واحة' },
    { at: 100, name: 'غابة' }
  ];

  /* --------------------------------------------------------------- plants */

  function plantSvg(min) {
    var kind = plantKind(min);
    var a = 'var(--leaf-1)';
    var b = 'var(--leaf-2)';
    var soil = 'var(--soil)';

    if (kind === 'seed') {
      return '<svg viewBox="0 0 64 64" aria-hidden="true">' +
        '<ellipse cx="32" cy="54" rx="15" ry="3.6" fill="' + soil + '"/>' +
        '<path d="M32 54V45" stroke="' + a + '" stroke-width="2.6" stroke-linecap="round"/>' +
        '<path d="M32 47c-5.5 0-9-3.2-9-7.6 5.6 0 9 2.8 9 7.6z" fill="' + b + '"/>' +
        '</svg>';
    }
    if (kind === 'sprout') {
      return '<svg viewBox="0 0 64 64" aria-hidden="true">' +
        '<ellipse cx="32" cy="55" rx="15" ry="3.6" fill="' + soil + '"/>' +
        '<path d="M32 55V31" stroke="' + a + '" stroke-width="2.8" stroke-linecap="round"/>' +
        '<path d="M32 42c-7 0-11.5-4-11.5-10 7 0 11.5 3.6 11.5 10z" fill="' + b + '"/>' +
        '<path d="M32 36c6.4 0 10.5-3.6 10.5-9-6.4 0-10.5 3.2-10.5 9z" fill="' + a + '"/>' +
        '</svg>';
    }
    if (kind === 'flower') {
      return '<svg viewBox="0 0 64 64" aria-hidden="true">' +
        '<ellipse cx="32" cy="56" rx="15" ry="3.6" fill="' + soil + '"/>' +
        '<path d="M32 56V30" stroke="' + a + '" stroke-width="2.8" stroke-linecap="round"/>' +
        '<path d="M32 47c-7.5 0-12-4-12-10.5 7.5 0 12 3.8 12 10.5z" fill="' + b + '"/>' +
        '<path d="M32 41c6.6 0 10.6-3.6 10.6-9.4-6.6 0-10.6 3.2-10.6 9.4z" fill="' + a + '"/>' +
        '<circle cx="32" cy="22" r="4.6" fill="var(--gold)"/>' +
        '<circle cx="32" cy="13.5" r="4.4" fill="' + b + '"/>' +
        '<circle cx="40.5" cy="18" r="4.4" fill="' + b + '"/>' +
        '<circle cx="37.8" cy="28" r="4.4" fill="' + b + '"/>' +
        '<circle cx="26.2" cy="28" r="4.4" fill="' + b + '"/>' +
        '<circle cx="23.5" cy="18" r="4.4" fill="' + b + '"/>' +
        '</svg>';
    }
    return '<svg viewBox="0 0 64 64" aria-hidden="true">' +
      '<ellipse cx="32" cy="57" rx="16" ry="3.6" fill="' + soil + '"/>' +
      '<path d="M32 57V36" stroke="var(--gold)" stroke-width="4.2" stroke-linecap="round"/>' +
      '<circle cx="32" cy="24" r="14" fill="' + a + '"/>' +
      '<circle cx="22" cy="30" r="9.5" fill="' + b + '"/>' +
      '<circle cx="42" cy="30" r="9.5" fill="' + b + '"/>' +
      '<circle cx="32" cy="16" r="8.5" fill="' + b + '"/>' +
      '</svg>';
  }

  /* -------------------------------------------------------------- ui bits */

  var toastTimer = null;
  function toast(msg) {
    var t = $('#toast');
    t.textContent = msg;
    t.hidden = false;
    requestAnimationFrame(function () { t.classList.add('on'); });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      t.classList.remove('on');
      setTimeout(function () { t.hidden = true; }, 260);
    }, 2600);
  }

  var sheetState = { open: false, onClose: null };

  function openSheet(opts) {
    var backdrop = $('#backdrop');
    var sheet = $('#sheet');
    $('#sheetTitle').textContent = opts.title || '';
    var body = $('#sheetBody');
    body.innerHTML = opts.body || '';
    var actions = $('#sheetActions');
    actions.innerHTML = '';
    (opts.actions || []).forEach(function (act) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn ' + (act.kind === 'primary' ? 'btn-primary' : act.kind === 'danger' ? 'btn-danger' : 'btn-ghost');
      b.textContent = act.label;
      b.addEventListener('click', function () {
        if (act.onClick) act.onClick();
        if (act.keepOpen !== true) closeSheet();
      });
      actions.appendChild(b);
    });
    if (opts.onMount) opts.onMount(body);
    backdrop.hidden = false;
    sheet.hidden = false;
    requestAnimationFrame(function () {
      backdrop.classList.add('on');
      sheet.classList.add('on');
    });
    sheetState.open = true;
    sheetState.onClose = opts.onClose || null;
  }

  function closeSheet() {
    var backdrop = $('#backdrop');
    var sheet = $('#sheet');
    backdrop.classList.remove('on');
    sheet.classList.remove('on');
    setTimeout(function () {
      if (!sheetState.open) { backdrop.hidden = true; sheet.hidden = true; }
    }, 300);
    sheetState.open = false;
    if (sheetState.onClose) { var fn = sheetState.onClose; sheetState.onClose = null; fn(); }
  }

  /* ---------------------------------------------------------------- sound */

  var audioCtx = null;
  function chime() {
    if (!state.settings.sound) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      var now = audioCtx.currentTime;
      [523.25, 659.25, 783.99].forEach(function (freq, i) {
        var osc = audioCtx.createOscillator();
        var gain = audioCtx.createGain();
        var t = now + i * 0.13;
        osc.type = 'sine';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(0.12, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(t);
        osc.stop(t + 0.45);
      });
    } catch (e) { /* audio unavailable */ }
  }

  /* ---------------------------------------------------------------- theme */

  var THEMES = [
    { id: 'forest', name: 'غابة', light: '#edf0e3', dark: '#16261d', dot1: '#2c4d34', dot2: '#a7c39c' },
    { id: 'night', name: 'ليل', light: '#edf1f8', dark: '#0f1a2c', dot1: '#24406b', dot2: '#94b2d8' },
    { id: 'sand', name: 'رمل', light: '#f5eedf', dark: '#251c14', dot1: '#7a5a33', dot2: '#cfae7f' },
    { id: 'bloom', name: 'زهر', light: '#f4edf2', dark: '#1f1720', dot1: '#5b3350', dot2: '#c99dba' }
  ];

  var mqDark = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function themeById(id) {
    for (var i = 0; i < THEMES.length; i++) if (THEMES[i].id === id) return THEMES[i];
    return THEMES[0];
  }

  function resolvedMode() {
    var m = state.settings.themeMode;
    if (m === 'light' || m === 'dark') return m;
    return mqDark && mqDark.matches ? 'dark' : 'light';
  }

  function applyTheme() {
    var theme = themeById(state.settings.themeName);
    var mode = resolvedMode();
    var html = document.documentElement;
    html.setAttribute('data-theme', theme.id);
    html.setAttribute('data-mode', mode);
    var meta = $('#metaTheme');
    if (meta) meta.setAttribute('content', mode === 'dark' ? theme.dark : theme.light);
  }

  /* ---------------------------------------------------------------- timer */

  var tickTimer = null;

  function activeTotalMs() {
    return (state.active ? state.active.plannedMin : 25) * 60000;
  }

  function remainingMs() {
    var a = state.active;
    if (!a) return 0;
    if (a.pausedAt) return Math.max(0, a.remainingMs || 0);
    return Math.max(0, a.endsAt - Date.now());
  }

  function startFocus() {
    if (state.active) return;
    var now = Date.now();
    var mins = state.settings.sessionMin;
    state.active = {
      phase: 'focus',
      taskId: state.ui.taskId || null,
      startedAt: now,
      endsAt: now + mins * 60000,
      plannedMin: mins,
      pausedAt: null,
      remainingMs: null
    };
    save();
    renderAll();
    startTick();
  }

  function startBreak() {
    var now = Date.now();
    var mins = state.settings.breakMin;
    state.active = {
      phase: 'break',
      taskId: null,
      startedAt: now,
      endsAt: now + mins * 60000,
      plannedMin: mins,
      pausedAt: null,
      remainingMs: null
    };
    save();
    renderAll();
    startTick();
  }

  function pauseActive() {
    var a = state.active;
    if (!a || a.pausedAt) return;
    a.pausedAt = Date.now();
    a.remainingMs = Math.max(0, a.endsAt - a.pausedAt);
    save();
    renderAll();
    stopTick();
  }

  function resumeActive() {
    var a = state.active;
    if (!a || !a.pausedAt) return;
    var now = Date.now();
    a.endsAt = now + Math.max(1000, a.remainingMs || 0);
    a.pausedAt = null;
    a.remainingMs = null;
    save();
    renderAll();
    startTick();
  }

  function abandonActive() {
    var a = state.active;
    if (!a) return;
    if (a.phase === 'focus') {
      state.sessions.push({
        id: uid(),
        taskId: a.taskId || null,
        taskName: taskById(a.taskId) ? taskById(a.taskId).name : '',
        startedAt: a.startedAt,
        endedAt: Date.now(),
        minutes: 0,
        completed: false
      });
    }
    state.active = null;
    save();
    stopTick();
    renderAll();
    if (a.phase === 'focus') toast('الشتلة ضاعت، بس الجنينة مستنياك');
    else toast('قفلت الراحة');
  }

  function finishActive() {
    var a = state.active;
    if (!a) return;
    stopTick();
    if (a.phase === 'focus') {
      var t = taskById(a.taskId);
      state.sessions.push({
        id: uid(),
        taskId: a.taskId || null,
        taskName: t ? t.name : '',
        startedAt: a.startedAt,
        endedAt: Date.now(),
        minutes: a.plannedMin,
        completed: true
      });
      state.active = null;
      save();
      renderAll();
      chime();
      toast('كبرت ' + KIND_LABEL[plantKind(a.plannedMin)] + ' جديدة في الجنينة');
      if (state.settings.autoBreak && !state.active) {
        setTimeout(function () { if (!state.active) startBreak(); }, 700);
      }
    } else {
      state.active = null;
      save();
      renderAll();
      chime();
      toast('خلصت الراحة، يلا جلسة جديدة');
    }
  }

  function startTick() {
    if (tickTimer) return;
    tickTimer = setInterval(tick, 250);
  }

  function stopTick() {
    if (tickTimer) {
      clearInterval(tickTimer);
      tickTimer = null;
    }
  }

  function tick() {
    var a = state.active;
    if (!a || a.pausedAt) { stopTick(); updateTimerUI(); return; }
    var rem = remainingMs();
    updateTimerUI();
    if (rem <= 0) {
      stopTick();
      finishActive();
    }
  }

  /* --------------------------------------------------------------- render */

  var SCREEN_META = {
    focus: { title: 'التركيز', sub: '' },
    tasks: { title: 'المهام', sub: '' },
    garden: { title: 'الجنينة', sub: '' },
    stats: { title: 'أرقامي', sub: '' },
    settings: { title: 'الإعدادات', sub: '' }
  };

  function setScreen(name, silent) {
    if (!SCREEN_META[name]) name = 'focus';
    state.ui.screen = name;
    save();
    $$('.screen').forEach(function (el) {
      el.classList.toggle('is-active', el.getAttribute('data-screen') === name);
    });
    $$('.tab').forEach(function (el) {
      var on = el.getAttribute('data-tab') === name;
      el.classList.toggle('on', on);
      el.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    $('#screenTitle').textContent = SCREEN_META[name].title;
    $('#screens').scrollTop = 0;
    if (name === 'focus') renderFocus();
    if (name === 'tasks') renderTasks();
    if (name === 'garden') renderGarden();
    if (name === 'stats') renderStats();
    if (name === 'settings') renderSettings();
    if (!silent) updateSub();
  }

  function updateSub() {
    var name = state.ui.screen;
    var sub = '';
    if (name === 'focus') {
      var done = sessionsOn(todayKey()).length;
      sub = done ? 'خلصت ' + sessionsLabel(done) + ' النهاردة' : 'لسه مفيش جلسات النهاردة';
    } else if (name === 'tasks') {
      var open = state.tasks.filter(function (t) { return !t.done; }).length;
      sub = !state.tasks.length ? 'لسه مفيش مهام' : (open ? tasksLabel(open) + ' مستنياك' : 'كل المهام خلصت');
    } else if (name === 'garden') {
      var p = plants().length;
      sub = p ? plantsLabel(p) + ' في الجنينة' : 'الجنينة فاضية لسه';
    } else if (name === 'stats') {
      sub = 'إجمالي ' + fmtDuration(totalMinutes());
    } else if (name === 'settings') {
      sub = 'جلسة ' + num(state.settings.sessionMin) + ' دقيقة · راحة ' + num(state.settings.breakMin) + ' د';
    }
    $('#screenSub').textContent = sub;
  }

  function renderAll() {
    renderFocus();
    renderTasks();
    renderGarden();
    renderStats();
    renderSettings();
    updateSub();
    applyTheme();
  }

  /* ----- focus ----- */

  function updateTimerUI() {
    var a = state.active;
    var digits = $('#timerDigits');
    var phase = $('#timerPhase');
    var ring = $('#ringProgress');
    var wrap = $('.ring-wrap');

    var circumference = 2 * Math.PI * 86;
    ring.setAttribute('stroke-dasharray', String(circumference));

    if (!a) {
      digits.textContent = fmtClockMs(state.settings.sessionMin * 60000);
      phase.textContent = 'جاهز تبدأ';
      wrap.classList.remove('is-break');
      ring.setAttribute('stroke-dashoffset', String(circumference));
      ring.classList.add('is-empty');
      document.title = 'جنينة التركيز';
      return;
    }

    var rem = remainingMs();
    var total = activeTotalMs();
    var progress = clamp(1 - rem / total, 0, 1);
    digits.textContent = fmtClockMs(rem);
    wrap.classList.toggle('is-break', a.phase === 'break');
    ring.setAttribute('stroke-dashoffset', String(circumference * (1 - progress)));
    ring.classList.toggle('is-empty', progress < 0.004);

    if (a.phase === 'break') phase.textContent = a.pausedAt ? 'الراحة واقفة' : 'وقت الراحة';
    else phase.textContent = a.pausedAt ? 'الجلسة واقفة' : 'وقت التركيز';

    document.title = fmtClockMs(rem) + ' · جنينة التركيز';
  }

  function renderFocus() {
    var a = state.active;
    var pick = $('#taskPick');
    var actions = $('#timerActions');

    /* task picker */
    if (a) {
      var t = taskById(a.taskId);
      pick.innerHTML = '<span class="pick-label">' + (t ? esc(t.name) : 'من غير مهمة') + '</span><span class="pick-hint">' + (a.phase === 'break' ? 'وقت راحة' : 'الجلسة شغالة') + '</span>';
      pick.disabled = true;
    } else {
      var pt = pickedTask();
      if (!pt) {
        var firstOpen = state.tasks.filter(function (x) { return !x.done; })[0];
        if (firstOpen) { state.ui.taskId = firstOpen.id; pt = firstOpen; }
      }
      pick.innerHTML = '<span class="pick-label">' + (pt ? esc(pt.name) : 'اختار مهمة') + '</span><span class="pick-hint">' + (pt ? 'تغيير' : 'ابدأ') + '</span>';
      pick.disabled = false;
    }

    /* actions */
    actions.innerHTML = '';
    function addBtn(label, cls, fn) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn ' + cls;
      b.textContent = label;
      b.addEventListener('click', fn);
      actions.appendChild(b);
      return b;
    }

    if (!a) {
      addBtn('ابدأ جلسة تركيز', 'btn-primary btn-lg', startFocus);
    } else if (a.pausedAt) {
      addBtn('استكمال', 'btn-primary', resumeActive);
      addBtn('إلغاء الجلسة', 'btn-danger', confirmAbandon);
    } else if (a.phase === 'break') {
      addBtn('خلصت الراحة', 'btn-primary', finishBreakNow);
      addBtn('إلغاء', 'btn-ghost', confirmAbandon);
    } else {
      addBtn('إيقاف مؤقت', 'btn-primary', pauseActive);
      addBtn('إلغاء الجلسة', 'btn-danger', confirmAbandon);
    }

    /* session length presets */
    var chipHost = $('#lengthChips');
    if (chipHost) {
      var presets = [15, 25, 45, 60];
      chipHost.innerHTML = presets.map(function (m) {
        var on = !a && state.settings.sessionMin === m;
        return '<button class="chip-btn' + (on ? ' on' : '') + '" type="button" data-min="' + m + '"' + (a ? ' disabled' : '') + ' aria-pressed="' + (on ? 'true' : 'false') + '">' +
          '<span class="chip-ico">' + CLOCK_ICON + '</span>' +
          '<span class="chip-label">' + num(m) + ' د</span></button>';
      }).join('');
      $$('.chip-btn', chipHost).forEach(function (b) {
        b.addEventListener('click', function () {
          if (state.active) return;
          state.settings.sessionMin = parseInt(b.getAttribute('data-min'), 10);
          save();
          renderFocus();
          updateSub();
        });
      });
    }

    /* goal card */
    var done = sessionsOn(todayKey()).length;
    var goal = state.settings.dailyGoal;
    var pct = clamp(Math.round((done / goal) * 100), 0, 100);
    var goalCard = $('#goalCard');
    goalCard.innerHTML =
      '<div class="goal-top"><span class="goal-label">هدف النهاردة</span><span class="goal-value">' + num(done) + ' من ' + num(goal) + ' جلسات</span></div>' +
      '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
      (done >= goal ? '<div class="goal-done">وصلت لهدفك النهاردة 🌿</div>' : '<div class="goal-done muted">باقي ' + sessionsLabel(goal - done) + ' على الهدف</div>');

    /* today's sessions */
    var list = $('#todaySessions');
    var today = state.sessions.filter(function (s) { return dayKey(s.endedAt) === todayKey(); })
      .sort(function (x, y) { return y.endedAt - x.endedAt; });
    $('#todayCount').textContent = today.length ? fmtDuration(minutesOn(todayKey())) : '';
    list.innerHTML = '';
    if (!today.length) {
      list.appendChild(emptyBlock('clock', 'لسه مفيش جلسات النهاردة', 'أول جلسة بتزرع أول شتلة. ابدأ بـ ' + num(state.settings.sessionMin) + ' دقيقة.'));
    } else {
      today.forEach(function (s) {
        var row = document.createElement('div');
        row.className = 'row-item' + (s.completed ? '' : ' is-lost');
        var title = s.completed ? (s.taskName || 'تركيز حر') : 'جلسة ضاعت' + (s.taskName ? ' · ' + s.taskName : '');
        row.innerHTML =
          '<span class="dot' + (s.completed ? '' : ' lost') + '"></span>' +
          '<div class="row-main"><div class="row-title">' + esc(title) + '</div>' +
          '<div class="row-sub">' + clockOf(s.endedAt) + '</div></div>' +
          '<div class="row-end">' + (s.completed ? num(s.minutes) + ' د' : '—') + '</div>';
        list.appendChild(row);
      });
    }

    updateTimerUI();
  }

  function finishBreakNow() {
    if (!state.active) return;
    state.active = null;
    save();
    stopTick();
    renderAll();
    toast('تمام، يلا جلسة جديدة');
  }

  function confirmAbandon() {
    var a = state.active;
    if (!a) return;
    var isFocus = a.phase === 'focus';
    openSheet({
      title: isFocus ? 'هتسيب الجلسة؟' : 'تقفل الراحة؟',
      body: isFocus
        ? 'الشتلة اللي بتكبر دلوقتي هتضيع، ومش هتتحسب في أرقامك.'
        : 'الراحة هتقف، ومش هتتحسب حاجة.',
      actions: [
        { label: isFocus ? 'سيبها وتضيع' : 'اقفل الراحة', kind: 'danger', onClick: abandonActive },
        { label: 'كمّل تركيز', kind: 'ghost' }
      ]
    });
  }

  function openTaskPicker() {
    var items = state.tasks.filter(function (t) { return !t.done; });
    var body = '<div class="pick-list">';
    body += '<button class="pick-item' + (!state.ui.taskId ? ' on' : '') + '" type="button" data-pick="">من غير مهمة</button>';
    items.forEach(function (t) {
      body += '<button class="pick-item' + (state.ui.taskId === t.id ? ' on' : '') + '" type="button" data-pick="' + esc(t.id) + '">' +
        '<span>' + esc(t.name) + '</span><span class="pick-meta">' + num(sessionsForTask(t.id)) + ' جلسة</span></button>';
    });
    if (!items.length) body += '<p class="card-note" style="margin:6px 2px 0">مفيش مهام لسه، ضيف مهمة من تبويب المهام.</p>';
    body += '</div>';

    openSheet({
      title: 'هتشتغل على إيه؟',
      body: body,
      actions: [{ label: 'إلغاء', kind: 'ghost' }],
      onMount: function (root) {
        $$('.pick-item', root).forEach(function (b) {
          b.addEventListener('click', function () {
            state.ui.taskId = b.getAttribute('data-pick') || null;
            save();
            closeSheet();
            renderFocus();
            updateSub();
          });
        });
      }
    });
  }

  /* ----- tasks ----- */

  function renderTasks() {
    var list = $('#taskList');
    list.innerHTML = '';
    if (!state.tasks.length) {
      list.appendChild(emptyBlock('list', 'مفيش مهام لسه', 'اكتب أول حاجة عايز تخلصها، وبعدها ابدأ جلسة تركيز عليها.'));
      return;
    }
    var sorted = state.tasks.slice().sort(function (a, b) {
      if (a.done !== b.done) return a.done ? 1 : -1;
      return b.createdAt - a.createdAt;
    });
    sorted.forEach(function (t) {
      var row = document.createElement('div');
      row.className = 'task' + (t.done ? ' done' : '');
      var count = sessionsForTask(t.id);
      row.innerHTML =
        '<button class="check" type="button" aria-label="' + (t.done ? 'رجّع المهمة' : 'خلصت المهمة') + '">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7"/></svg></button>' +
        '<div class="task-body">' +
        '<div class="task-name">' + esc(t.name) + '</div>' +
        (t.note ? '<div class="task-note">' + esc(t.note) + '</div>' : '') +
        '<div class="task-meta">' + (count ? '<span class="chip accent">' + num(count) + ' جلسة</span>' : '<span class="chip">لسه مفيش جلسات</span>') + '</div>' +
        '</div>' +
        '<button class="task-more" type="button" aria-label="خيارات المهمة">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5.5" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="12" cy="18.5" r="1.4"/></svg></button>';

      $('.check', row).addEventListener('click', function () {
        t.done = !t.done;
        save();
        renderTasks();
        updateSub();
        if (t.done) toast('خلصت «' + t.name + '»');
      });
      $('.task-more', row).addEventListener('click', function () { openTaskMenu(t); });
      $('.task-name', row).addEventListener('click', function () { openTaskEditor(t); });
      list.appendChild(row);
    });
  }

  function openTaskMenu(t) {
    openSheet({
      title: t.name,
      body: '<p>' + (sessionsForTask(t.id) ? 'سجلت عليها ' + num(sessionsForTask(t.id)) + ' جلسة.' : 'لسه مسجلتش عليها جلسات.') + '</p>',
      actions: [
        { label: 'تعديل المهمة', kind: 'ghost', onClick: function () { setTimeout(function () { openTaskEditor(t); }, 60); } },
        { label: 'مسح المهمة', kind: 'danger', onClick: function () { setTimeout(function () { confirmDeleteTask(t); }, 60); } },
        { label: 'إلغاء', kind: 'ghost' }
      ]
    });
  }

  function confirmDeleteTask(t) {
    openSheet({
      title: 'هتمسح «' + t.name + '»؟',
      body: 'المهمة هتختفي من القايمة، والجلسات اللي سجلتها هتفضل في الجنينة وأرقامك.',
      actions: [
        {
          label: 'امسحها', kind: 'danger', onClick: function () {
            state.tasks = state.tasks.filter(function (x) { return x.id !== t.id; });
            if (state.ui.taskId === t.id) state.ui.taskId = null;
            save();
            renderAll();
            toast('اتمسحت');
          }
        },
        { label: 'إلغاء', kind: 'ghost' }
      ]
    });
  }

  function openTaskEditor(task) {
    var isNew = !task;
    var body =
      '<div class="field"><label for="taskName">اسم المهمة</label>' +
      '<input id="taskName" type="text" maxlength="120" placeholder="مثال: مراجعة الفصل التالت" value="' + (task ? esc(task.name) : '') + '"></div>' +
      '<div class="field"><label for="taskNote">ملاحظة (اختياري)</label>' +
      '<textarea id="taskNote" maxlength="400" placeholder="أي تفاصيل تساعدك">' + (task ? esc(task.note) : '') + '</textarea></div>';

    openSheet({
      title: isNew ? 'مهمة جديدة' : 'تعديل المهمة',
      body: body,
      actions: [
        {
          label: isNew ? 'ضيف المهمة' : 'احفظ التعديل', kind: 'primary', keepOpen: true, onClick: function () {
            var name = $('#taskName').value.trim();
            if (!name) { toast('اكتب اسم المهمة الأول'); return; }
            var note = $('#taskNote').value.trim();
            if (isNew) {
              var t = { id: uid(), name: name, note: note, done: false, createdAt: Date.now() };
              state.tasks.push(t);
              if (!state.ui.taskId) state.ui.taskId = t.id;
              toast('اتضافت');
            } else {
              task.name = name;
              task.note = note;
              toast('اتحفظت');
            }
            save();
            renderAll();
            closeSheet();
          }
        },
        { label: 'إلغاء', kind: 'ghost' }
      ],
      onMount: function (root) {
        setTimeout(function () { var i = $('#taskName', root); if (i) i.focus(); }, 220);
      }
    });
  }

  /* ----- garden ----- */

  function renderGarden() {
    var list = plants();
    var grid = $('#gardenGrid');
    var banner = $('#gardenBanner');
    var empty = $('#gardenEmpty');
    var legend = $('#gardenLegend');

    grid.innerHTML = '';
    empty.innerHTML = '';
    legend.innerHTML = '';

    var next = null;
    for (var i = 0; i < MILESTONES.length; i++) {
      if (list.length < MILESTONES[i].at) { next = MILESTONES[i]; break; }
    }
    var reached = MILESTONES.filter(function (m) { return list.length >= m.at; }).pop();

    banner.innerHTML =
      '<div class="banner">' +
      '<div class="banner-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21V9M12 11c-3.4 0-5.8-2.2-5.8-5.6C9.6 5.4 12 7.5 12 11zM12 13c3.4 0 5.8-2.2 5.8-5.6C14.4 7.4 12 9.5 12 13zM7 21h10"/></svg></div>' +
      '<div style="flex:1;min-width:0">' +
      '<div class="banner-title">' + (reached ? esc(reached.name) : 'جنينة جديدة') + '</div>' +
      '<div class="banner-sub">' + (next
        ? plantsLabel(list.length) + ' · باقي ' + plantsLabel(next.at - list.length) + ' على «' + esc(next.name) + '»'
        : plantsLabel(list.length) + ' · وصلت لآخر مرحلة') +
      '</div></div></div>';

    if (!list.length) {
      empty.appendChild(emptyBlock('plant', 'الجنينة فاضية', 'كل جلسة تركيز بتخلصها بتزرع شتلة هنا. الشتلة اللي بتكبر على قد طول الجلسة.'));
    } else {
      list.forEach(function (s) {
        var tile = document.createElement('div');
        tile.className = 'plant-tile';
        tile.innerHTML = plantSvg(s.minutes) + '<span class="plant-when">' + num(s.minutes) + ' د</span>';
        tile.title = (s.taskName || 'تركيز حر') + ' · ' + num(s.minutes) + ' دقيقة · ' + shortDate(s.endedAt);
        grid.appendChild(tile);
      });
    }

    var kindChips = [
      { id: 'seed', label: 'بذرة', hint: 'أقل من 10 د' },
      { id: 'sprout', label: 'برعم', hint: '10–24 د' },
      { id: 'flower', label: 'زهرة', hint: '25–44 د' },
      { id: 'tree', label: 'شجرة', hint: '45 د أو أكتر' }
    ];
    legend.innerHTML = kindChips.map(function (k) {
      return '<div class="chip-btn static" title="' + esc(k.hint) + '">' +
        '<span class="chip-ico">' + KIND_ICON[k.id] + '</span>' +
        '<span class="chip-label">' + esc(k.label) + '</span></div>';
    }).join('');
  }

  /* ----- stats ----- */

  function renderStats() {
    var grid = $('#statGrid');
    var today = todayKey();
    var todaySessions = sessionsOn(today).length;
    var todayMin = minutesOn(today);
    var streak = streakDays();
    var plantsN = plants().length;
    var lost = lostCount();

    var cards = [
      { label: 'جلسات النهاردة', value: num(todaySessions), unit: 'من ' + num(state.settings.dailyGoal) },
      { label: 'تركيز النهاردة', value: fmtShort(todayMin) },
      { label: 'إجمالي التركيز', value: fmtShort(totalMinutes()) },
      { label: 'السلسلة', value: num(streak), unit: streak === 1 ? 'يوم' : 'أيام' },
      { label: 'شتلات الجنينة', value: num(plantsN) },
      { label: 'جلسات ضاعت', value: num(lost) }
    ];

    grid.innerHTML = cards.map(function (c) {
      return '<div class="stat"><div class="stat-label">' + esc(c.label) + '</div>' +
        '<div class="stat-value">' + esc(c.value) + (c.unit ? '<small>' + esc(c.unit) + '</small>' : '') + '</div></div>';
    }).join('');

    /* week chart */
    var days = [];
    var now = new Date();
    for (var i = 6; i >= 0; i--) {
      var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      var key = dayKey(d.getTime());
      days.push({ key: key, label: AR_DAYS[d.getDay()], min: minutesOn(key), today: i === 0 });
    }
    var max = Math.max.apply(null, days.map(function (x) { return x.min; }).concat([1]));
    var chart = $('#weekChart');
    chart.innerHTML = days.map(function (d) {
      var h = d.min > 0 ? Math.max(10, Math.round((d.min / max) * 100)) : 3;
      return '<div class="chart-col' + (d.min ? ' has' : '') + (d.today ? ' today' : '') + '">' +
        '<div class="chart-val">' + (d.min ? num(d.min) : '') + '</div>' +
        '<div class="chart-bar" style="height:' + h + '%"></div>' +
        '<div class="chart-day">' + esc(d.label) + '</div>' +
        '</div>';
    }).join('');

    var weekTotal = days.reduce(function (s, d) { return s + d.min; }, 0);
    $('#weekTotal').textContent = weekTotal ? fmtDuration(weekTotal) : 'مفيش';

    var se = $('#statsEmpty');
    se.innerHTML = '';
    if (!state.sessions.length) {
      se.appendChild(emptyBlock('chart', 'أرقامك هتبان هنا', 'أول ما تخلص جلسة، هتلاقي وقتك وسلسلتك وشتلاتك في الصفحة دي.'));
    }
  }

  /* ----- settings ----- */

  var ROW_DEFS = [
    { key: 'sessionMin', label: 'طول الجلسة', hint: 'الدقايق اللي بتركّز فيها', min: 5, max: 90, step: 5, unit: 'د' },
    { key: 'breakMin', label: 'طول الراحة', hint: 'الوقت اللي بترتاح فيه بين الجلسات', min: 1, max: 30, step: 1, unit: 'د' },
    { key: 'autoBreak', label: 'ابدأ الراحة أوتوماتيك', hint: 'أول ما الجلسة تخلص', toggle: true },
    { key: 'sound', label: 'الصوت', hint: 'نغمة لما الجلسة أو الراحة تخلص', toggle: true },
    { key: 'dailyGoal', label: 'هدفك اليومي', hint: 'عدد الجلسات في اليوم', min: 1, max: 12, step: 1, unit: 'جلسة' }
  ];

  function renderSettings() {
    ROW_DEFS.forEach(function (def) {
      var holder = $('[data-row="' + def.key + '"]');
      if (!holder) return;
      var value = state.settings[def.key];
      if (def.toggle) {
        holder.innerHTML =
          '<div class="row-label"><b>' + esc(def.label) + '</b><span>' + esc(def.hint) + '</span></div>' +
          '<label class="switch"><input type="checkbox" id="sw-' + def.key + '"' + (value ? ' checked' : '') + ' aria-label="' + esc(def.label) + '"><i></i></label>';
        $('#sw-' + def.key).addEventListener('change', function (e) {
          state.settings[def.key] = e.target.checked;
          save();
          updateSub();
          if (def.key === 'sound' && e.target.checked) chime();
        });
      } else {
        holder.innerHTML =
          '<div class="row-label"><b>' + esc(def.label) + '</b><span>' + esc(def.hint) + '</span></div>' +
          '<div class="stepper">' +
          '<button type="button" data-step="-1" aria-label="أقل">−</button>' +
          '<output>' + num(value) + ' ' + esc(def.unit) + '</output>' +
          '<button type="button" data-step="1" aria-label="أكتر">+</button>' +
          '</div>';
        $$('button', holder).forEach(function (b) {
          b.addEventListener('click', function () {
            var dir = parseInt(b.getAttribute('data-step'), 10);
            var next = clamp(state.settings[def.key] + dir * def.step, def.min, def.max);
            state.settings[def.key] = next;
            save();
            renderSettings();
            updateSub();
            if (def.key === 'sessionMin' && !state.active) updateTimerUI();
            if (def.key === 'dailyGoal') renderFocus();
          });
        });
      }
    });

    var pick = $('#themePick');
    pick.innerHTML = THEMES.map(function (t) {
      var on = state.settings.themeName === t.id;
      return '<button class="theme-swatch' + (on ? ' on' : '') + '" type="button" data-theme-name="' + t.id + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
        '<span class="dot-pair"><i style="background:' + t.dot1 + '"></i><i style="background:' + t.dot2 + '"></i></span>' +
        '<span class="sw-label">' + esc(t.name) + '</span></button>';
    }).join('');
    $$('button', pick).forEach(function (b) {
      b.addEventListener('click', function () {
        state.settings.themeName = b.getAttribute('data-theme-name');
        save();
        applyTheme();
        renderSettings();
        toast('الثيم: ' + themeById(state.settings.themeName).name);
      });
    });

    var seg = $('#themeSeg');
    var modes = [{ id: 'system', label: 'تلقائي' }, { id: 'light', label: 'فاتح' }, { id: 'dark', label: 'غامق' }];
    seg.innerHTML = modes.map(function (t) {
      return '<button type="button" data-mode-opt="' + t.id + '" class="' + (state.settings.themeMode === t.id ? 'on' : '') + '">' + t.label + '</button>';
    }).join('');
    $$('button', seg).forEach(function (b) {
      b.addEventListener('click', function () {
        state.settings.themeMode = b.getAttribute('data-mode-opt');
        save();
        applyTheme();
        renderSettings();
      });
    });
  }

  function emptyBlock(kind, title, text) {
    var art = {
      plant: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21V10M12 12c-3.5 0-6-2.3-6-6 3.6 0 6 2.2 6 6zM12 14c3.6 0 6-2.3 6-6-3.6 0-6 2.2-6 6zM8 21h8"/></svg>',
      clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12.5" r="8"/><path d="M12 8.5v4l3 1.8M9 2.5h6"/></svg>',
      list: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6.5l2 2 3.5-4M4 15l2 2 3.5-4M13 7h7M13 16h7"/></svg>',
      chart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20V11M12 20V4M19 20v-6"/></svg>'
    }[kind] || '';
    var wrap = document.createElement('div');
    wrap.className = 'empty';
    wrap.innerHTML = '<div class="empty-art">' + art + '</div>' +
      '<div class="empty-title">' + esc(title) + '</div>' +
      '<div class="empty-text">' + esc(text) + '</div>';
    return wrap;
  }

  /* ------------------------------------------------------- data transfer */

  function exportData() {
    var payload = {
      app: 'focus-garden',
      version: 3,
      exportedAt: new Date().toISOString(),
      settings: state.settings,
      tasks: state.tasks,
      sessions: state.sessions,
      active: state.active
    };
    var text = JSON.stringify(payload, null, 2);
    var name = 'focus-garden-' + dayKey(Date.now()) + '.json';
    try {
      var blob = new Blob([text], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      setTimeout(function () {
        URL.revokeObjectURL(url);
        a.remove();
      }, 1500);
      toast('اتصدّرت نسخة: ' + name);
    } catch (e) {
      toast('التصدير مش شغال هنا، جرّب من Chrome');
    }
  }

  function importData(file) {
    var reader = new FileReader();
    reader.onload = function () {
      var parsed = null;
      try { parsed = JSON.parse(String(reader.result)); } catch (e) { parsed = null; }
      if (!parsed || typeof parsed !== 'object') { toast('الملف مش مقروء'); return; }
      var incoming = hydrate(parsed);
      if (!incoming.tasks.length && !incoming.sessions.length && !parsed.settings) {
        toast('الملف مفيهوش بيانات الجنينة');
        return;
      }
      openSheet({
        title: 'هتستورد النسخة دي؟',
        body: '<p>' + num(incoming.tasks.length) + ' مهمة و' + num(incoming.sessions.length) + ' جلسة في الملف. البيانات اللي على التليفون دلوقتي هتتبدل باللي في الملف.</p>',
        actions: [
          {
            label: 'استورد واستبدل', kind: 'primary', onClick: function () {
              state = incoming;
              state.active = null;
              state.ui.screen = 'focus';
              save();
              renderAll();
              setScreen('focus');
              toast('البيانات اتحمّلت');
            }
          },
          { label: 'إلغاء', kind: 'ghost' }
        ]
      });
    };
    reader.onerror = function () { toast('مش قادر أقرا الملف'); };
    reader.readAsText(file);
  }

  /* ------------------------------------------------------------------ init */

  function bindChrome() {
    $$('.tab').forEach(function (tab) {
      tab.addEventListener('click', function () { setScreen(tab.getAttribute('data-tab')); });
    });

    $('#taskPick').addEventListener('click', function () {
      if (state.active) return;
      openTaskPicker();
    });

    $('#addTaskBtn').addEventListener('click', function () { openTaskEditor(null); });

    $('#themeQuick').addEventListener('click', function () {
      var order = ['system', 'light', 'dark'];
      var labels = { system: 'تلقائي', light: 'فاتح', dark: 'غامق' };
      var i = order.indexOf(state.settings.themeMode);
      state.settings.themeMode = order[(i + 1) % order.length];
      save();
      applyTheme();
      renderSettings();
      toast('المظهر: ' + labels[state.settings.themeMode]);
    });

    $('#exportBtn').addEventListener('click', exportData);
    $('#importBtn').addEventListener('click', function () { $('#importFile').click(); });
    $('#importFile').addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0];
      if (f) importData(f);
      e.target.value = '';
    });

    $('#resetBtn').addEventListener('click', function () {
      openSheet({
        title: 'هتمسح كل حاجة؟',
        body: 'المهام والجلسات والشتلات كلها هتتمسح من التليفون. مفيش رجوع بعد كده.',
        actions: [
          {
            label: 'امسح كل البيانات', kind: 'danger', onClick: function () {
              try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
              state = defaultState();
              save();
              renderAll();
              setScreen('focus');
              toast('اتمسحت كل البيانات');
            }
          },
          { label: 'إلغاء', kind: 'ghost' }
        ]
      });
    });

    $('#backdrop').addEventListener('click', closeSheet);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && sheetState.open) closeSheet(); });

    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) {
        var a = state.active;
        if (a && !a.pausedAt && a.endsAt <= Date.now()) { stopTick(); finishActive(); }
        else { updateTimerUI(); if (state.active) startTick(); }
      }
    });

    if (mqDark && mqDark.addEventListener) {
      mqDark.addEventListener('change', function () {
        if (state.settings.themeMode === 'system') applyTheme();
      });
    }
  }

  function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    if (location.protocol !== 'http:' && location.protocol !== 'https:') return;
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () { /* offline caching unavailable */ });
    });
  }

  function init() {
    applyTheme();
    bindChrome();

    /* pick up a session that ran out while the app was closed */
    var a = state.active;
    if (a && !a.pausedAt && a.endsAt <= Date.now()) {
      finishActive();
    } else if (a && !a.pausedAt) {
      startTick();
    }

    renderAll();
    setScreen(state.ui.screen, true);
    updateSub();
    registerSW();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
