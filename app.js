/* جنينة التركيز — نسخة ٢ */
(function () {
  'use strict';

  var KEY = 'focus-garden';
  var LEGACY_KEYS = ['focus-garden-v2'];
  var DAY_MS = 86400000;
  var TONE_COUNT = 5;

  var PROJECT_ICONS = {
    leaf: '<path d="M12 21V9M12 11c-3.4 0-5.8-2.2-5.8-5.6C9.6 5.4 12 7.5 12 11zM12 13c3.4 0 5.8-2.2 5.8-5.6C14.4 7.4 12 9.5 12 13z"/>',
    work: '<rect x="3.4" y="7.6" width="17.2" height="11.2" rx="2.6"/><path d="M8.6 7.6V6.2a2.2 2.2 0 0 1 2.2-2.2h2.4a2.2 2.2 0 0 1 2.2 2.2v1.4M3.4 12.4h17.2"/>',
    book: '<path d="M4 5.2h5.2a2.8 2.8 0 0 1 2.8 2.8v11.4a2.4 2.4 0 0 0-2.4-2.2H4zM20 5.2h-5.2A2.8 2.8 0 0 0 12 8v11.4a2.4 2.4 0 0 1 2.4-2.2H20z"/>',
    money: '<circle cx="12" cy="12" r="8.4"/><path d="M12 7.6v8.8M14.4 9.8c0-1.1-1-1.9-2.4-1.9s-2.4.8-2.4 1.9 1 1.6 2.4 1.9 2.4.8 2.4 1.9-1 1.9-2.4 1.9-2.4-.8-2.4-1.9"/>',
    target: '<circle cx="12" cy="12" r="8.4"/><circle cx="12" cy="12" r="4.2"/><circle cx="12" cy="12" r="1"/>',
    pen: '<path d="M4 20l1.1-4.2L15.4 5.5a2 2 0 0 1 2.8 0l.4.4a2 2 0 0 1 0 2.8L8.2 18.9z"/><path d="M14.2 6.7l3.1 3.1"/>',
    calc: '<rect x="5.6" y="3.4" width="12.8" height="17.2" rx="2.4"/><path d="M8.6 7.6h6.8M8.7 12h.1M12 12h.1M15.3 12h.1M8.7 16.4h.1M12 16.4h.1M15.3 16.4h.1"/>',
    laptop: '<rect x="4.6" y="5.4" width="14.8" height="9.6" rx="1.8"/><path d="M2.6 18.4h18.8"/>'
  };
  var ICON_ORDER = ['leaf', 'work', 'book', 'money', 'target', 'pen', 'calc', 'laptop'];

  function iconSvg(id) {
    var path = PROJECT_ICONS[id] || PROJECT_ICONS.leaf;
    return '<svg viewBox="0 0 24 24" aria-hidden="true">' + path + '</svg>';
  }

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
  function minutesLabel(n) { return countLabel(n, 'دقيقة واحدة', 'دقيقتين', 'دقايق', 'دقيقة'); }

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
      version: 5,
      ui: { screen: 'focus', projectId: null, taskId: null, stagePick: null },
      settings: { sessionMin: 25, breakMin: 5, autoBreak: true, sound: true, dailyGoal: 4, dayGoalMin: 240, themeName: 'forest', themeMode: 'system' },
      projects: [],
      tasks: [],
      sessions: [],
      exits: [],
      active: null,
      dreams: [],
      activeDreamId: null,
      quoteFeed: null,
      quoteToday: null,
      dreamAsk: { done: [] }
    };
  }

  function normSettings(raw, base) {
    var out = { sessionMin: 25, breakMin: 5, autoBreak: true, sound: true, dailyGoal: 4, dayGoalMin: 240, themeName: 'forest', themeMode: 'system' };
    if (raw && typeof raw === 'object') {
      if (isFinite(raw.sessionMin)) out.sessionMin = clamp(Math.round(raw.sessionMin), 5, 90);
      if (isFinite(raw.breakMin)) out.breakMin = clamp(Math.round(raw.breakMin), 1, 30);
      if (typeof raw.autoBreak === 'boolean') out.autoBreak = raw.autoBreak;
      if (typeof raw.sound === 'boolean') out.sound = raw.sound;
      if (raw.themeName === 'forest' || raw.themeName === 'night' || raw.themeName === 'sand' || raw.themeName === 'bloom' || raw.themeName === 'black' || raw.themeName === 'qalam' || raw.themeName === 'daftar' || raw.themeName === 'bahr' || raw.themeName === 'nujum' || raw.themeName === 'matte') out.themeName = raw.themeName;
      if (raw.themeMode === 'light' || raw.themeMode === 'dark' || raw.themeMode === 'system') out.themeMode = raw.themeMode;
      if (raw.theme === 'light' || raw.theme === 'dark' || raw.theme === 'system') out.themeMode = raw.theme;
      if (isFinite(raw.dailyGoal)) out.dailyGoal = clamp(Math.round(raw.dailyGoal), 1, 12);
      if (isFinite(raw.dayGoalMin)) out.dayGoalMin = clamp(Math.round(raw.dayGoalMin / 15) * 15, 30, 720);
    }
    return base ? Object.assign(base, out) : out;
  }

  function normProject(p) {
    if (!p || typeof p !== 'object') return null;
    var name = String(p.name == null ? '' : p.name).trim();
    if (!name) return null;
    return {
      id: typeof p.id === 'string' && p.id ? p.id : uid(),
      name: name.slice(0, 60),
      icon: PROJECT_ICONS[p.icon] ? p.icon : 'leaf',
      tone: isFinite(p.tone) ? clamp(Math.round(p.tone), 0, TONE_COUNT - 1) : 0,
      dream: !!p.dream,
      createdAt: isFinite(p.createdAt) ? p.createdAt : Date.now()
    };
  }

  function normExit(e) {
    if (!e || typeof e !== 'object') return null;
    if (!isFinite(e.at)) return null;
    return {
      id: typeof e.id === 'string' && e.id ? e.id : uid(),
      at: e.at,
      seconds: isFinite(e.seconds) ? clamp(Math.round(e.seconds), 1, 86400) : 60
    };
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
      projectId: typeof t.projectId === 'string' && t.projectId ? t.projectId : null,
      parentId: typeof t.parentId === 'string' && t.parentId ? t.parentId : null,
      dreamId: typeof t.dreamId === 'string' && t.dreamId ? t.dreamId : null,
      stageId: typeof t.stageId === 'string' && t.stageId ? t.stageId : null,
      createdAt: isFinite(t.createdAt) ? t.createdAt : Date.now()
    };
  }

  function normSession(s) {
    if (!s || typeof s !== 'object') return null;
    if (!isFinite(s.endedAt)) return null;
    return {
      id: typeof s.id === 'string' && s.id ? s.id : uid(),
      taskId: typeof s.taskId === 'string' ? s.taskId : null,
      projectId: typeof s.projectId === 'string' && s.projectId ? s.projectId : null,
      dreamId: typeof s.dreamId === 'string' && s.dreamId ? s.dreamId : null,
      stageId: typeof s.stageId === 'string' && s.stageId ? s.stageId : null,
      dreamAuto: !!s.dreamAuto,
      taskName: String(s.taskName == null ? '' : s.taskName).slice(0, 120),
      startedAt: isFinite(s.startedAt) ? s.startedAt : s.endedAt,
      endedAt: s.endedAt,
      minutes: isFinite(s.minutes) ? clamp(Math.round(s.minutes), 0, 600) : 0,
      completed: !!s.completed,
      reason: (s.reason && typeof s.reason === 'object' && s.reason.id)
        ? { id: String(s.reason.id).slice(0, 20), label: String(s.reason.label || '').slice(0, 60) }
        : null
    };
  }

  function normActive(a) {
    if (!a || typeof a !== 'object') return null;
    if (a.phase !== 'focus' && a.phase !== 'break') return null;
    if (!isFinite(a.endsAt) || !isFinite(a.startedAt)) return null;
    var out = {
      phase: a.phase,
      taskId: typeof a.taskId === 'string' ? a.taskId : null,
      projectId: typeof a.projectId === 'string' && a.projectId ? a.projectId : null,
      dreamId: typeof a.dreamId === 'string' && a.dreamId ? a.dreamId : null,
      stageId: typeof a.stageId === 'string' && a.stageId ? a.stageId : null,
      dreamAuto: !!a.dreamAuto,
      startedAt: a.startedAt,
      endsAt: a.endsAt,
      plannedMin: isFinite(a.plannedMin) ? a.plannedMin : 25,
      pausedAt: isFinite(a.pausedAt) ? a.pausedAt : null,
      remainingMs: isFinite(a.remainingMs) ? a.remainingMs : null
    };
    if (out.pausedAt && out.remainingMs == null) out.pausedAt = null;
    return out;
  }

  function normDream(dr) {
    if (!dr || typeof dr !== 'object') return null;
    var stages = [];
    if (Array.isArray(dr.stages)) {
      stages = dr.stages.filter(function (st) {
        return st && typeof st === 'object' && String(st.title || '').trim();
      }).map(function (st) {
        return {
          id: typeof st.id === 'string' && st.id ? st.id : uid(),
          title: String(st.title).trim().slice(0, 60),
          hours: isFinite(st.hours) ? clamp(Math.round(st.hours), 1, 500) : 10
        };
      }).slice(0, 12);
    }
    return {
      id: typeof dr.id === 'string' && dr.id ? dr.id : uid(),
      text: String(dr.text == null ? '' : dr.text).slice(0, 280),
      setAt: isFinite(dr.setAt) ? dr.setAt : null,
      stages: stages,
      pledge: isFinite(dr.pledge) ? clamp(Math.round(dr.pledge), 0, 60) : 0,
      letter: String(dr.letter == null ? '' : dr.letter).slice(0, 400),
      letterAt: isFinite(dr.letterAt) ? dr.letterAt : null,
      letterHiddenOn: typeof dr.letterHiddenOn === 'string' ? dr.letterHiddenOn : null
    };
  }

  function hydrate(raw) {
    var s = defaultState();
    if (!raw || typeof raw !== 'object') return s;
    s.settings = normSettings(raw.settings);
    if (Array.isArray(raw.projects)) s.projects = raw.projects.map(normProject).filter(Boolean);
    if (Array.isArray(raw.tasks)) s.tasks = raw.tasks.map(normTask).filter(Boolean);
    if (Array.isArray(raw.sessions)) s.sessions = raw.sessions.map(normSession).filter(Boolean);
    if (Array.isArray(raw.exits)) s.exits = raw.exits.map(normExit).filter(Boolean).slice(-400);
    s.active = normActive(raw.active);
    var dreamList = [];
    if (Array.isArray(raw.dreams)) {
      dreamList = raw.dreams.map(normDream).filter(Boolean).slice(0, 8);
    }
    /* before this version the app had a single dream saved under "dream" */
    if (!dreamList.length && raw.dream && typeof raw.dream === 'object') {
      var legacyDream = normDream(raw.dream);
      if (legacyDream && String(legacyDream.text || '').trim()) {
        legacyDream.id = 'd-main';
        dreamList = [legacyDream];
      }
    }
    s.dreams = dreamList;
    if (typeof raw.activeDreamId === 'string' && dreamList.some(function (d) { return d.id === raw.activeDreamId; })) {
      s.activeDreamId = raw.activeDreamId;
    }
    if (raw.quoteFeed && Array.isArray(raw.quoteFeed.quotes) && raw.quoteFeed.quotes.length) {
      var feedQuotes = raw.quoteFeed.quotes.filter(function (q) {
        return q && typeof q.t === 'string' && q.t.trim();
      }).map(function (q) {
        return { t: String(q.t).trim().slice(0, 200), a: String(q.a == null ? '' : q.a).trim().slice(0, 60) };
      });
      if (feedQuotes.length >= 20) {
        s.quoteFeed = { at: isFinite(raw.quoteFeed.at) ? raw.quoteFeed.at : 0, quotes: feedQuotes };
      }
    }
    if (raw.quoteToday && typeof raw.quoteToday === 'object' && typeof raw.quoteToday.key === 'string' && typeof raw.quoteToday.t === 'string') {
      s.quoteToday = { key: raw.quoteToday.key, t: raw.quoteToday.t, a: String(raw.quoteToday.a || '') };
    }
    if (raw.dreamAsk && Array.isArray(raw.dreamAsk.done)) {
      s.dreamAsk = { done: raw.dreamAsk.done.filter(function (x) { return typeof x === 'string'; }).slice(-600) };
    }

    /* a task keeps a project that still exists, and at most one level of sub-tasks */
    var known = {};
    s.projects.forEach(function (p) { known[p.id] = true; });
    var byId = {};
    s.tasks.forEach(function (t) { byId[t.id] = t; });
    s.tasks.forEach(function (t) {
      if (t.projectId && !known[t.projectId]) t.projectId = null;
      if (!t.parentId) return;
      var parent = byId[t.parentId];
      if (!parent || parent.id === t.id || parent.parentId) { t.parentId = null; return; }
      t.projectId = parent.projectId;
    });

    /* a task only keeps a dream that exists, and a stage of that dream */
    var dreamKnown = {};
    s.dreams.forEach(function (d) { dreamKnown[d.id] = d; });
    s.tasks.forEach(function (t) {
      if (t.dreamId && !dreamKnown[t.dreamId]) { t.dreamId = null; t.stageId = null; }
      if (!t.dreamId) { t.stageId = null; return; }
      if (!t.stageId) return;
      var dd = dreamKnown[t.dreamId];
      var found = false;
      for (var i = 0; i < dd.stages.length; i++) if (dd.stages[i].id === t.stageId) found = true;
      if (!found) t.stageId = null;
    });
    if (s.activeDreamId && !dreamKnown[s.activeDreamId]) s.activeDreamId = null;

    /* everything saved before projects existed lands in one default project */
    if (!s.projects.length) {
      var loose = s.tasks.filter(function (t) { return !t.projectId; });
      if (loose.length) {
        var home = {
          id: 'proj-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
          name: '\u0639\u0627\u0645',
          icon: 'leaf',
          tone: 0,
          dream: false,
          createdAt: Date.now()
        };
        s.projects.push(home);
        loose.forEach(function (t) { t.projectId = home.id; });
      }
    }

    if (raw.ui && typeof raw.ui.screen === 'string') {
      var ok = ['focus', 'tasks', 'garden', 'stats', 'settings', 'project', 'review'];
      if (ok.indexOf(raw.ui.screen) >= 0) s.ui.screen = raw.ui.screen;
    }
    if (raw.ui && typeof raw.ui.projectId === 'string' && known[raw.ui.projectId]) s.ui.projectId = raw.ui.projectId;
    if (raw.ui && typeof raw.ui.taskId === 'string' && byId[raw.ui.taskId]) s.ui.taskId = raw.ui.taskId;
    if (raw.ui && raw.ui.stagePick && typeof raw.ui.stagePick === 'object') {
      var spDream = dreamKnown[raw.ui.stagePick.dreamId];
      var spStage = spDream ? dreamStageById(spDream, raw.ui.stagePick.stageId) : null;
      if (spStage) s.ui.stagePick = { dreamId: spDream.id, stageId: spStage.id };
    }
    if (s.ui.screen === 'project' && !s.ui.projectId) s.ui.screen = 'focus';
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
    syncNative();
  }

  var state = load();

  /* the active dream: the one with the most work in the last two weeks */
  function pickDefaultDreamId() {
    var since = Date.now() - 14 * DAY_MS;
    var best = null;
    var bestMin = -1;
    state.dreams.forEach(function (d) {
      var m = 0;
      state.sessions.forEach(function (s) {
        if (!s.completed || s.endedAt < since) return;
        if (sessionDreamId(s) === d.id) m += s.minutes;
      });
      if (m > bestMin) { bestMin = m; best = d.id; }
    });
    return best;
  }

  function ensureActiveDream() {
    if (!state.dreams.length) { state.activeDreamId = null; return false; }
    if (state.activeDreamId && dreamById(state.activeDreamId)) return false;
    state.activeDreamId = pickDefaultDreamId();
    return true;
  }

  ensureActiveDream();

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

  /* -------------------------------------------------------------- projects */


  var MORE_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5.5" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="12" cy="18.5" r="1.4"/></svg>';
  var PLAY_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>';
  var STAR_MINI = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l2.4 5 5.6.7-4.1 3.9 1 5.5-4.9-2.7-4.9 2.7 1-5.5L4 9.2l5.6-.7z"/></svg>';
  var LEAF_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21V9M12 11c-3.4 0-5.8-2.2-5.8-5.6C9.6 5.4 12 7.5 12 11zM12 13c3.4 0 5.8-2.2 5.8-5.6C14.4 7.4 12 9.5 12 13z"/></svg>';

  function toneOf(n) { return 'var(--tone-' + clamp(Math.round(n || 0), 0, TONE_COUNT - 1) + ')'; }

  function projectById(id) {
    if (!id) return null;
    for (var i = 0; i < state.projects.length; i++) if (state.projects[i].id === id) return state.projects[i];
    return null;
  }

  function tasksInProject(id) {
    return state.tasks.filter(function (t) { return t.projectId === id; });
  }

  function topTasks(id) {
    return state.tasks.filter(function (t) { return t.projectId === id && !t.parentId; })
      .sort(function (a, b) {
        if (a.done !== b.done) return a.done ? 1 : -1;
        return a.createdAt - b.createdAt;
      });
  }

  function subTasks(id) {
    return state.tasks.filter(function (t) { return t.parentId === id; })
      .sort(function (a, b) { return a.createdAt - b.createdAt; });
  }

  function taskProjectId(id) {
    var t = taskById(id);
    return t ? t.projectId : null;
  }

  function sessionProject(s) {
    if (!s) return null;
    if (s.projectId) return s.projectId;
    return taskProjectId(s.taskId);
  }

  function projectSessions(id) {
    return completedSessions().filter(function (s) { return sessionProject(s) === id; });
  }

  function projectMinutes(id) {
    return projectSessions(id).reduce(function (sum, s) { return sum + s.minutes; }, 0);
  }

  function taskMinutes(id) {
    return completedSessions().filter(function (s) { return s.taskId === id; })
      .reduce(function (sum, s) { return sum + s.minutes; }, 0);
  }

  function taskStats(projectId) {
    var list = tasksInProject(projectId);
    return {
      total: list.length,
      done: list.filter(function (t) { return t.done; }).length
    };
  }

  function dreamProjects() {
    return state.projects.filter(function (p) { return p.dream; });
  }

  function isDreamProject(id) {
    var p = projectById(id);
    return !!(p && p.dream);
  }

  function weekDays(filterFn) {
    var days = [];
    var now = new Date();
    for (var i = 6; i >= 0; i--) {
      var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      var key = dayKey(d.getTime());
      var min = state.sessions.reduce(function (sum, s) {
        if (!s.completed || dayKey(s.endedAt) !== key) return sum;
        if (filterFn && !filterFn(s)) return sum;
        return sum + s.minutes;
      }, 0);
      days.push({ key: key, label: AR_DAYS[d.getDay()], min: min, today: i === 0 });
    }
    return days;
  }

  function weekChartHtml(days) {
    var max = Math.max.apply(null, days.map(function (d) { return d.min; }).concat([1]));
    return days.map(function (d) {
      var h = d.min > 0 ? Math.max(10, Math.round((d.min / max) * 100)) : 3;
      return '<div class="chart-col' + (d.min ? ' has' : '') + (d.today ? ' today' : '') + '">' +
        '<div class="chart-val">' + (d.min ? num(d.min) : '') + '</div>' +
        '<div class="chart-bar" style="height:' + h + '%"></div>' +
        '<div class="chart-day">' + esc(d.label) + '</div>' +
        '</div>';
    }).join('');
  }

  function exitsOn(key) {
    return state.exits.filter(function (e) { return dayKey(e.at) === key; });
  }

  /* ---------------------------------------------------------------- quotes */

  /* One quote a day, picked by the date, so it stays the same all day and
     comes back around only after every other quote has had its turn. */
  var QUOTES = [
    { t: "المخاطرة الحقيقية إنك مش عارف أنت بتعمل إيه.", a: "وارن بافيت" },
    { t: "السعر هو اللي بتدفعه، والقيمة هي اللي بتحصل عليه.", a: "وارن بافيت" },
    { t: "القاعدة الأولى: متخسرش فلوس. القاعدة التانية: متنساش القاعدة الأولى.", a: "وارن بافيت" },
    { t: "لما المية بتنزل، بتعرف مين كان بيسبح من غير هدوم.", a: "وارن بافيت" },
    { t: "بتاخد 20 سنة تبني سمعة، وخمس دقايق تضيعها.", a: "وارن بافيت" },
    { t: "الفلوس اللي بتفضل في جيبك هي اللي بتكبر، مش اللي بتصرفه.", a: "وارن بافيت" },
    { t: "الاستثمار في نفسك هو أحسن استثمار، لأنه محدش يقدر ياخده منك.", a: "بنجامين فرانكلين" },
    { t: "لو الحاجة مهمة كفاية، بتعملها حتى لو كل الاحتمالات ضدك.", a: "إيلون ماسك" },
    { t: "المثابرة حاجة مهمة جدًا. متستسلمش إلا لو خلاص مفيش قدامك حل.", a: "إيلون ماسك" },
    { t: "الفشل خيار مقبول هنا. لو مفيش فشل، يبقى مش بتعمل حاجة جديدة.", a: "إيلون ماسك" },
    { t: "الفشل والابتكار توأم، مستحيل تفصل بينهم.", a: "جيف بيزوس" },
    { t: "فكر في نفسك وانت كبير: هتندم إنك جربت، ولا إنك ما جربتش؟", a: "جيف بيزوس" },
    { t: "العلامة التجارية هي اللي الناس بتقوله عليك لما تكون مش في الأوضة.", a: "جيف بيزوس" },
    { t: "الطريقة الوحيدة تعمل شغل عظيم هي إنك تحب اللي بتعمله.", a: "ستيف جوبز" },
    { t: "وقتك محدود، متضيعوش في عيشة حد تاني.", a: "ستيف جوبز" },
    { t: "الابتكار هو اللي بيفرق بين القايد والتابع.", a: "ستيف جوبز" },
    { t: "خليك جعان، خليك متهور.", a: "ستيف جوبز" },
    { t: "الاحتفال بالنجاح حلو، بس الدروس اللي من الفشل أهم.", a: "بيل جيتس" },
    { t: "نام أذكى مما صحيت.", a: "تشارلي مونجر" },
    { t: "الدائم بيبان مستحيل لحد ما حد يعمله.", a: "نيلسون مانديلا" },
    { t: "العبقرية 1% إلهام و99% عرق.", a: "توماس إديسون" },
    { t: "فشلت مرات ومرات، وعشان كده نجحت.", a: "مايكل جوردان" },
    { t: "مش خايف من اللي اتدرب على عشرة آلاف ضربة مرة، خايف من اللي اتدرب على ضربة واحدة أحد عشر ألف مرة.", a: "بروس لي" },
    { t: "مش إن الوقت قصير، إحنا اللي بنضيعه.", a: "سينيكا" },
    { t: "الصبح لما تلاقي صعوبة تصحى، قول لنفسك: أنا بصحى عشان أعمل شغل إنسان.", a: "ماركوس أوريليوس" },
    { t: "أنت مش بترتقي لمستوى أهدافك، أنت بتنزل لمستوى أنظمتك.", a: "جيمس كليير" },
    { t: "القدرة على الشغل العميق بقت نادرة، وفي نفس الوقت بقت أغلى.", a: "كال نيوبورت" },
    { t: "الألم + التأمل = التقدم.", a: "راي داليو" },
    { t: "الفشل فرصة تبدأ من جديد، بس بذكاء أكثر.", a: "هنري فورد" },
    { t: "رحلة الألف ميل بتبدأ بخطوة واحدة.", a: "لاو تزو" },
    { t: "التميّز مش فعل، التميّز عادة. إحنا اللي بنعمله بشكل متكرر هو اللي بنبقى عليه.", a: "ويل ديورانت" },
    { t: "متسيّبش شغل النهاردة لبكرة.", a: "بنجامين فرانكلين" },
    { t: "جذور التعلم مرة، بس ثمرها حلو.", a: "أرسطو" },
    { t: "اللي بيتقاس بيتحسن. لو مش بتقيسه، مش بتديره.", a: "بيتر دراكر" },
    { t: "أحسن طريقة تتنبأ بالمستقبل إنك تعمله.", a: "بيتر دراكر" },
    { t: "الشغل البسيط اللي بيتكرر كل يوم أقوى من الشغل العظيم اللي بيحصل مرة.", a: "جيمس كليير" },
    { t: "متبدأش من حيث ما تحب، ابدأ من حيث ما أنت.", a: "أرتور آش" },
    { t: "النجاح مش نهائي، والفشل مش قاتل. الشجاعة إنك تكمل هي اللي بتفرق.", a: "ونستون تشرشل" },
    { t: "لو مريت بجحيم، كمّل.", a: "ونستون تشرشل" },
    { t: "اللي بيتعلم بس ومش بيطبق، زي اللي بيحرت ومش بيزرع.", a: "مثل شعبي" },
    { t: "العلم في الصغر كالنقش على الحجر.", a: "مثل عربي" },
    { t: "اطلبوا العلم من المهد إلى اللحد.", a: "مأثور" },
    { t: "قيمة الإنسان ما يعرفه، مش ما يملكه.", a: "مأثور" },
    { t: "ربنا بيحب الشغل اللي بيتقن، حتى لو صغير.", a: "مأثور" },
    { t: "اللي عنده هدف بيمشي، واللي معندوش بيلف.", a: "مأثور" },
    { t: "الفلوس مش بتتحسب باللي كسبته، باللي حافظت عليه.", a: "مأثور" },
    { t: "دفتر الحسابات الصادق أحسن من ذاكرة قوية.", a: "مأثور" },
    { t: "اللي بيدير قرشه بيدير وقته، واللي بيدير وقته بيدير حياته.", a: "مأثور" },
    { t: "الشغل الحر مش حرية من الشغل، حرية تختار شغلك.", a: "مأثور" },
    { t: "أول عميل أصعب من عاشر عميل، بس هو اللي بيفتح الباب.", a: "مأثور" },
    { t: "السعر اللي بتقوله بيعكس اللي انت فاكره في نفسك.", a: "مأثور" },
    { t: "اللي مش بيكتب مش بيحاسب. واللي مش بيحاسب مش بيعرف.", a: "مأثور" },
    { t: "التقارير مش أوراق، هي مراية البيزنس.", a: "مأثور" },
    { t: "اللي بيقيس كل حاجة بيلاقي اللي بيسرب فلوسه.", a: "مأثور" },
    { t: "متخليش الشغل الكتير يخليك تنسى الشغل المهم.", a: "مأثور" },
    { t: "العميل بيرجع للثقة، مش للسعر.", a: "مأثور" },
    { t: "الشغل اللي بتعمله وانت متضايق بياخد ضعف الوقت.", a: "مأثور" },
    { t: "الجلسة الواحدة مش هتغير حياتك، بس بتغير اتجاه النهاردة.", a: "مأثور" },
    { t: "اللي بيتعلم من غلطه مرة، بيكسب سنين.", a: "مأثور" },
    { t: "خطط في الورق، واشتغل في الواقع، وراجع في الآخر.", a: "مأثور" },
    { t: "التركيز هو إنك تقول لأ لحاجات كتير عشان تقول أيوة لحاجة واحدة.", a: "مأثور" },
    { t: "اللي بيبدأ بدري بيوصل قبل الزحمة.", a: "مأثور" },
    { t: "الفلوس اللي بتتعلم إزاي تكسبها أهم من أول مبلغ بتكسبه.", a: "مأثور" },
    { t: "اللي عنده نظام مش محتاج حافز كل يوم.", a: "مأثور" },
    { t: "الشغل العميق ساعتين أحسن من ثمانية ساعات مشتتة.", a: "مأثور" },
    { t: "لو مش قادر تشرحه ببساطة، يبقى لسه مش فاهمه كفاية.", a: "مأثور" },
    { t: "كل مهارة صعبة في أولها، سهلة في نصها، عادة في آخرها.", a: "مأثور" },
    { t: "الإتقان مش إنك تعرف كل حاجة، إنك تعرف تعمل الحاجة صح.", a: "مأثور" },
    { t: "اللي بيتابع أرقامه مش بيتفاجئ في آخر الشهر.", a: "مأثور" },
    { t: "اللي بيحاسب نفسه قبل ما حد يحاسبه، بيوفر على نفسه كتير.", a: "مأثور" },
    { t: "الصبر على التعلم أرخص من تمن الغلط.", a: "مأثور" },
    { t: "الشغل اللي بتحبه بيتعب برضه، بس مش بيزهق.", a: "مأثور" },
    { t: "اللي بيتعلم من الناس اللي قبله بيوصل أسرع.", a: "مأثور" },
    { t: "مفيش شغل صغير لو انت بتعمله باحترام.", a: "مأثور" },
    { t: "الحلم اللي مش متقسم مراحل، بيبقى أمنية.", a: "مأثور" },
    { t: "اللي بيتحاسب على كل قرش بيعرف قيمة كل ساعة.", a: "مأثور" },
    { t: "اللي بيؤجل النهاردة، بيدفع فوايد بكرة.", a: "مأثور" },
    { t: "العادة اللي بتبنيها في شهر، بتخدمك في سنة.", a: "مأثور" },
    { t: "ركّز على اللي في إيدك، وسيب اللي مش في إيدك.", a: "مأثور" },
    { t: "اللي بيشتغل وهو مركز، بيعمل في ساعة اللي بيعمله غيره في يوم.", a: "مأثور" },
    { t: "الإنجاز الصغير اللي بيتكرر، بيبقى إنجاز كبير.", a: "مأثور" },
    { t: "اللي عنده خطة بيمشي على الطريق، واللي معندوش بيدور عليه كل يوم.", a: "مأثور" },
    { t: "خد قرار واحد كويس النهاردة، مش عشرة قرارات.", a: "مأثور" },
    { t: "اللي بيتعلم الحسابات بيفهم البيزنس، واللي بيفهم البيزنس بيكسب.", a: "مأثور" },
    { t: "الشغل اللي مش بيتقيس، عمره ما بيتحسن.", a: "مأثور" },
    { t: "الفلوس بتتحب اللي بيعرف يعدها.", a: "مأثور" },
    { t: "الصدق في الأرقام بيفتح أبواب مابتتفتحش بالكلام.", a: "مأثور" },
    { t: "كل يوم بتتعلم فيه حاجة جديدة، بيبقى يوم مش خسران.", a: "مأثور" },
    { t: "اللي بيسيب الجلسة في نصها، بيسيب حلمه في نصه.", a: "مأثور" },
    { t: "الطريق لحلمك ماشي على ٢٥ دقيقة في المرة.", a: "مأثور" },
    { t: "متقارنش بدايتك بنهاية حد تاني.", a: "مأثور" },
    { t: "اللي بيقيس وقته بيقيس حياته.", a: "مأثور" },
    { t: "اللي بيتعب في التعلم، بيرتاح في الشغل.", a: "مأثور" },
    { t: "لو مش عارف تبدأ منين، ابدأ من أصغر خطوة.", a: "مأثور" },
    { t: "التركيز هو المهارة اللي بتخلي كل المهارات التانية تنفع.", a: "مأثور" }
  ];

  /* the quotes the app can draw on: the last list it downloaded, or the ones
     built into it */
  function quotePool() {
    var feed = state.quoteFeed;
    if (feed && Array.isArray(feed.quotes) && feed.quotes.length >= 20) return feed.quotes;
    return QUOTES;
  }

  /* a fixed shuffled order for a pool, so the same quote never comes back
     until every other quote in the pool has had its turn */
  function quoteOrder(n) {
    var order = [];
    var i;
    for (i = 0; i < n; i++) order.push(i);
    var seed = (n * 2654435761) % 4294967296;
    for (i = n - 1; i > 0; i--) {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      var j = seed % (i + 1);
      var tmp = order[i];
      order[i] = order[j];
      order[j] = tmp;
    }
    return order;
  }

  function pickQuote() {
    var pool = quotePool();
    var parts = todayKey().split('-');
    var utc = Date.UTC(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
    var day = Math.floor(utc / DAY_MS);
    var order = quoteOrder(pool.length);
    var idx = day % pool.length;
    if (idx < 0) idx += pool.length;
    return pool[order[idx]] || pool[0];
  }

  /* one quote for the whole day: it is written down the first time the day is
     seen, so a later download never swaps it mid-day */
  function quoteOfDay() {
    var key = todayKey();
    var held = state.quoteToday;
    if (held && held.key === key && held.t) return { t: held.t, a: held.a || '' };
    var q = pickQuote();
    state.quoteToday = { key: key, t: q.t, a: q.a || '' };
    save();
    return state.quoteToday;
  }

  var QUOTES_URL = 'quotes.json';
  var quotesBusy = false;

  /* pull the hosted list when there is a connection; with none, the last copy
     stays and nothing waits or fails */
  function refreshQuotes(force) {
    if (quotesBusy) return;
    if (typeof fetch !== 'function') return;
    var feed = state.quoteFeed;
    if (!force && feed && feed.at && (Date.now() - feed.at) < 12 * 3600000) return;
    quotesBusy = true;
    var settled = false;
    var timer = setTimeout(function () { settle(false); }, 6000);
    function settle(ok) {
      if (settled) return;
      settled = true;
      quotesBusy = false;
      clearTimeout(timer);
      if (ok) {
        save();
        renderQuote();
        renderAll();
      }
    }
    try {
      fetch(QUOTES_URL + '?v=' + Date.now(), { cache: 'no-store' })
        .then(function (res) {
          if (!res || !res.ok) throw new Error('http');
          return res.json();
        })
        .then(function (data) {
          var list = data && Array.isArray(data.quotes) ? data.quotes : null;
          if (!list) { settle(false); return; }
          var clean = [];
          var seen = {};
          list.forEach(function (q) {
            if (!q || typeof q.t !== 'string') return;
            var t = q.t.trim();
            if (!t || t.length > 200 || seen[t]) return;
            seen[t] = true;
            clean.push({ t: t, a: String(q.a == null ? '' : q.a).trim().slice(0, 60) });
          });
          if (clean.length < 20) { settle(false); return; }
          state.quoteFeed = { at: Date.now(), quotes: clean };
          settle(true);
        })
        .catch(function () { settle(false); });
    } catch (e) {
      settle(false);
    }
  }

  /* ---------------------------------------------------------------- review */

  function hoursLabel(min) {
    var h = Math.round((min / 60) * 10) / 10;
    if (h === 1) return '\u0633\u0627\u0639\u0629';
    if (h === 2) return '\u0633\u0627\u0639\u062a\u064a\u0646';
    if (h > 2 && h <= 10) return num(h) + ' \u0633\u0627\u0639\u0627\u062a';
    return num(h) + ' \u0633\u0627\u0639\u0629';
  }

  function scoreLabel(score) {
    if (score <= 0) return '\u064a\u0648\u0645 \u0645\u0646 \u063a\u064a\u0631 \u062a\u0631\u0643\u064a\u0632';
    if (score < 40) return '\u0628\u062f\u0627\u064a\u0629 \u062e\u0641\u064a\u0641\u0629';
    if (score < 70) return '\u0646\u0635 \u0627\u0644\u0637\u0631\u064a\u0642';
    if (score < 90) return '\u064a\u0648\u0645 \u0643\u0648\u064a\u0633';
    if (score < 100) return '\u064a\u0648\u0645 \u0642\u0648\u064a';
    return '\u0627\u0644\u0647\u062f\u0641 \u0627\u062a\u063a\u0637\u0649';
  }

  function reviewAdvice(score, minutes, dreamShare) {
    var line;
    if (!minutes) line = '\u0645\u0641\u064a\u0634 \u062f\u0642\u064a\u0642\u0629 \u062a\u0631\u0643\u064a\u0632 \u0627\u0644\u0646\u0647\u0627\u0631\u062f\u0629. \u0645\u0634 \u0645\u062d\u062a\u0627\u062c \u062a\u0639\u0648\u0651\u0636\u060c \u0645\u062d\u062a\u0627\u062c \u062a\u0628\u062f\u0623: \u062c\u0644\u0633\u0629 25 \u062f\u0642\u064a\u0642\u0629 \u0628\u0643\u0631\u0629 \u0627\u0644\u0635\u0628\u062d.';
    else if (score < 40) line = '\u0627\u0644\u0646\u0647\u0627\u0631\u062f\u0629 \u062e\u0641\u064a\u0641: ' + fmtDuration(minutes) + ' \u0628\u0633. \u062c\u0644\u0633\u0629 \u0648\u0627\u062d\u062f\u0629 \u0643\u0645\u0627\u0646 \u0643\u0627\u0646\u062a \u0647\u062a\u063a\u064a\u0651\u0631 \u0627\u0644\u0631\u0642\u0645.';
    else if (score < 70) line = '\u0646\u0635 \u0627\u0644\u0637\u0631\u064a\u0642. \u062c\u0644\u0633\u0629 \u0623\u0648 \u062c\u0644\u0633\u064a\u0646 \u0628\u0643\u0631\u0629 \u0648\u0647\u062a\u0628\u0642\u0649 \u0639\u0644\u0649 \u0627\u0644\u0645\u0633\u0627\u0631.';
    else if (score < 100) line = '\u0642\u0631\u064a\u0628 \u0645\u0646 \u0647\u062f\u0641\u0643\u060c \u0627\u0644\u0641\u0631\u0642 \u062c\u0644\u0633\u0629 \u0648\u0627\u062d\u062f\u0629.';
    else line = '\u0647\u062f\u0641 \u0627\u0644\u0646\u0647\u0627\u0631\u062f\u0629 \u0627\u062a\u063a\u0637\u0649. \u0627\u0644\u0644\u064a \u0628\u064a\u0641\u0631\u0642 \u0625\u0646\u0643 \u062a\u0639\u064a\u062f\u0647\u0627 \u0628\u0643\u0631\u0629.';
    if (minutes >= 60 && dreamShare < 34) line += ' \u0628\u0633 \u0623\u063a\u0644\u0628 \u0648\u0642\u062a\u0643 \u0631\u0627\u062d \u0639\u0644\u0649 \u0645\u0634\u0627\u0631\u064a\u0639 \u0645\u0634 \u0645\u0646 \u062d\u0644\u0645\u0643.';
    return line;
  }

  function reviewToday() {
    var key = todayKey();
    var minutes = minutesOn(key);
    var target = state.settings.dayGoalMin;
    var dream = 0;
    var byDream = {};
    state.sessions.forEach(function (s) {
      if (!s.completed || dayKey(s.endedAt) !== key) return;
      var id = explicitDreamId(s);
      if (!id) return;
      dream += s.minutes;
      byDream[id] = (byDream[id] || 0) + s.minutes;
    });
    var topId = null;
    var topMin = 0;
    Object.keys(byDream).forEach(function (k) {
      if (byDream[k] > topMin) { topMin = byDream[k]; topId = k; }
    });
    var topDream = dreamById(topId);
    var share = minutes > 0 ? Math.round((dream / minutes) * 100) : 0;
    var exits = exitsOn(key);
    var score = target > 0 ? clamp(Math.round((minutes / target) * 100), 0, 100) : 0;
    return {
      key: key,
      minutes: minutes,
      targetMin: target,
      score: score,
      label: scoreLabel(score),
      dreamMinutes: dream,
      dreamShare: share,
      dreamName: topDream ? dreamFull(topDream) : '',
      dreamCount: Object.keys(byDream).length,
      sessions: sessionsOn(key).length,
      exits: exits.length,
      awaySeconds: exits.reduce(function (a, e) { return a + e.seconds; }, 0),
      advice: reviewAdvice(score, minutes, share)
    };
  }
  function plantStage(min) {
    if (min >= 45) return 'big';
    if (min >= 25) return 'young';
    if (min >= 10) return 'sprout';
    return 'seed';
  }

  var STAGE_LABEL = { big: 'شجرة', young: 'شتلة', sprout: 'برعم', seed: 'بذرة' };

  var CLOCK_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12.5" r="7.5"/><path d="M12 8.5v4l2.6 1.6M9.5 3h5"/></svg>';

  var KIND_ICON = {
    seed: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19.5v-5"/><circle cx="12" cy="12" r="2.4"/><path d="M5 19.5h14"/></svg>',
    sprout: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20v-8"/><path d="M12 14.5c-3.4 0-5.6-2.2-5.6-5.4 3.4 0 5.6 2 5.6 5.4z"/><path d="M12 12.4c3 0 5-2 5-4.8-3 0-5 1.8-5 4.8z"/><path d="M8 20h8"/></svg>',
    young: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="11" r="4.6"/><path d="M12 15.6v4.8"/><path d="M9 20.4h6"/></svg>',
    big: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.6" r="5.4"/><path d="M12 14v6.4"/><path d="M9 20.4h6"/></svg>'
  };

  var MILESTONES = [
    { at: 5, name: 'بستان صغير' },
    { at: 10, name: 'جنينة' },
    { at: 25, name: 'حديقة' },
    { at: 50, name: 'واحة' },
    { at: 100, name: 'غابة' }
  ];

  /* --------------------------------------------------------------- plants */

  /* Every species has its own silhouette and its own colours, picked by the
     session id, so ten plants in the garden read as ten different plants
     instead of ten copies of the theme accent. */
  var SPECIES = [
    { id: 'oak', name: 'بلوطة', leaf: '#6fb066', leaf2: '#4d8a4b', wood: '#8a5a3b', accent: '' },
    { id: 'pine', name: 'صنوبر', leaf: '#4f9270', leaf2: '#31664e', wood: '#6b4a33', accent: '' },
    { id: 'blossom', name: 'زهرة', leaf: '#f6bcd1', leaf2: '#e086a5', wood: '#8a5a3b', accent: '#fff4e2' },
    { id: 'palm', name: 'نخلة', leaf: '#58a486', leaf2: '#3b8066', wood: '#b3854a', accent: '#d9a15e' },
    { id: 'maple', name: 'قيقب', leaf: '#e7a953', leaf2: '#c8812e', wood: '#7a4a2c', accent: '' },
    { id: 'berry', name: 'توت', leaf: '#63a077', leaf2: '#7cbc90', wood: '#7a4a2c', accent: '#d9645f' },
    { id: 'olive', name: 'زيتون', leaf: '#a9bf8d', leaf2: '#8fae76', wood: '#8a6a4a', accent: '#7d9a63' }
  ];

  function speciesOf(id) {
    var s = String(id || '');
    var h = 7;
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 100003;
    return SPECIES[h % SPECIES.length];
  }

  function seedBody(sp) {
    return '<ellipse cx="32" cy="52" rx="14" ry="3.4" fill="var(--soil)"/>' +
      '<ellipse cx="32" cy="50.5" rx="4.6" ry="3.4" fill="' + sp.leaf2 + '"/>' +
      '<path d="M32 49V43" stroke="' + sp.wood + '" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M32 45.4c-4.8 0-7.6-2.6-7.6-6.4 4.8 0 7.6 2.4 7.6 6.4z" fill="' + sp.leaf + '"/>';
  }

  function sproutBody(sp) {
    return '<ellipse cx="32" cy="54" rx="14" ry="3.4" fill="var(--soil)"/>' +
      '<path d="M32 54V33" stroke="' + sp.leaf2 + '" stroke-width="2.8" stroke-linecap="round"/>' +
      '<path d="M32 44c-7.4 0-11.8-4-11.8-10.4 7.4 0 11.8 3.8 11.8 10.4z" fill="' + sp.leaf + '"/>' +
      '<path d="M32 38c6.6 0 10.6-3.6 10.6-9.4-6.6 0-10.6 3.4-10.6 9.4z" fill="' + sp.leaf2 + '"/>';
  }

  /* the full grown silhouette, drawn with its roots at y = 56 */
  function speciesBody(sp) {
    if (sp.id === 'oak') {
      return '<path d="M32 56V40" stroke="' + sp.wood + '" stroke-width="4.4" stroke-linecap="round"/>' +
        '<circle cx="32" cy="25" r="13.4" fill="' + sp.leaf + '"/>' +
        '<circle cx="21.6" cy="31" r="9.4" fill="' + sp.leaf2 + '"/>' +
        '<circle cx="42.4" cy="31" r="9.4" fill="' + sp.leaf2 + '"/>' +
        '<circle cx="32" cy="16.4" r="8.6" fill="' + sp.leaf2 + '"/>';
    }
    if (sp.id === 'pine') {
      return '<path d="M32 56V44" stroke="' + sp.wood + '" stroke-width="4" stroke-linecap="round"/>' +
        '<path d="M32 8 44 26H20z" fill="' + sp.leaf + '"/>' +
        '<path d="M32 19 46.5 38H17.5z" fill="' + sp.leaf2 + '"/>' +
        '<path d="M32 31 50 50H14z" fill="' + sp.leaf + '"/>';
    }
    if (sp.id === 'blossom') {
      return '<path d="M32 56V38" stroke="' + sp.wood + '" stroke-width="4" stroke-linecap="round"/>' +
        '<circle cx="32" cy="26" r="13.4" fill="' + sp.leaf + '"/>' +
        '<circle cx="23.6" cy="22" r="5" fill="' + sp.leaf2 + '"/>' +
        '<circle cx="40" cy="24" r="4.4" fill="' + sp.leaf2 + '"/>' +
        '<circle cx="33" cy="33.4" r="4.8" fill="' + sp.leaf2 + '"/>' +
        '<circle cx="27" cy="31" r="2.6" fill="' + sp.accent + '"/>' +
        '<circle cx="38.4" cy="32.4" r="2.4" fill="' + sp.accent + '"/>' +
        '<circle cx="35.6" cy="17.6" r="2.2" fill="' + sp.accent + '"/>';
    }
    if (sp.id === 'palm') {
      return '<path d="M33 56c0-9-1.4-17-1-25" stroke="' + sp.wood + '" stroke-width="4.2" stroke-linecap="round" fill="none"/>' +
        '<path d="M32 31c-8.4-1-14.6-6.4-16.6-13.6 9.4 0 15.6 5.2 16.6 13.6z" fill="' + sp.leaf + '"/>' +
        '<path d="M32 31c8.4-1 14.6-6.4 16.6-13.6-9.4 0-15.6 5.2-16.6 13.6z" fill="' + sp.leaf2 + '"/>' +
        '<path d="M32 30c-4.6-6.6-5.4-14-2.4-20.4 5.2 5.6 6 12.8 2.4 20.4z" fill="' + sp.leaf2 + '"/>' +
        '<path d="M32 30c4.6-6.6 5.4-14 2.4-20.4-5.2 5.6-6 12.8-2.4 20.4z" fill="' + sp.leaf + '"/>' +
        '<circle cx="28.6" cy="32.6" r="2.2" fill="' + sp.accent + '"/>' +
        '<circle cx="35.4" cy="32.6" r="2.2" fill="' + sp.accent + '"/>';
    }
    if (sp.id === 'maple') {
      /* a lobed autumn crown, so it does not read as a star or a copy of the oak */
      return '<path d="M32 56V32" stroke="' + sp.wood + '" stroke-width="4.2" stroke-linecap="round"/>' +
        '<circle cx="32" cy="26" r="13" fill="' + sp.leaf + '"/>' +
        '<circle cx="22.6" cy="30.4" r="8" fill="' + sp.leaf + '"/>' +
        '<circle cx="41.4" cy="30.4" r="8" fill="' + sp.leaf + '"/>' +
        '<circle cx="32" cy="18.6" r="7.4" fill="' + sp.leaf2 + '"/>' +
        '<circle cx="25" cy="25.4" r="4.6" fill="' + sp.leaf2 + '"/>';
    }
    if (sp.id === 'berry') {
      return '<path d="M32 56V41" stroke="' + sp.wood + '" stroke-width="4" stroke-linecap="round"/>' +
        '<circle cx="32" cy="31" r="13" fill="' + sp.leaf + '"/>' +
        '<circle cx="23.6" cy="36" r="8" fill="' + sp.leaf2 + '"/>' +
        '<circle cx="40.4" cy="36" r="8" fill="' + sp.leaf2 + '"/>' +
        '<circle cx="26.6" cy="29.4" r="2.4" fill="' + sp.accent + '"/>' +
        '<circle cx="36.6" cy="26.6" r="2.4" fill="' + sp.accent + '"/>' +
        '<circle cx="32.4" cy="36.4" r="2.4" fill="' + sp.accent + '"/>' +
        '<circle cx="21.6" cy="38.6" r="2.2" fill="' + sp.accent + '"/>' +
        '<circle cx="42.6" cy="39" r="2.2" fill="' + sp.accent + '"/>';
    }
    /* olive: a slim cypress shape */
    return '<path d="M32 56V30" stroke="' + sp.wood + '" stroke-width="3.6" stroke-linecap="round"/>' +
      '<path d="M32 7c6.6 6.6 9.6 14.4 9.6 20.6 0 6-4.2 9.4-9.6 9.4s-9.6-3.4-9.6-9.4C22.4 21.4 25.4 13.6 32 7z" fill="' + sp.leaf + '"/>' +
      '<path d="M32 14c3.6 4 5.4 9 5.4 13.4 0 4-2.4 6.2-5.4 6.2s-5.4-2.2-5.4-6.2c0-4.4 1.8-9.4 5.4-13.4z" fill="' + sp.leaf2 + '"/>' +
      '<circle cx="26.4" cy="30" r="2.2" fill="' + sp.accent + '"/>' +
      '<circle cx="37.6" cy="33" r="2.2" fill="' + sp.accent + '"/>';
  }

  function plantSvg(s) {
    var sp = speciesOf(s && s.id);
    var min = (s && s.minutes) || 0;
    var stage = plantStage(min);
    var head = '<svg viewBox="0 0 64 64" aria-hidden="true">';
    if (stage === 'seed') return head + seedBody(sp) + '</svg>';
    if (stage === 'sprout') return head + sproutBody(sp) + '</svg>';
    var k = stage === 'young' ? 0.74 : 1;
    return head +
      '<ellipse cx="32" cy="57" rx="15.5" ry="3.4" fill="var(--soil)"/>' +
      '<g transform="translate(32 56) scale(' + k + ') translate(-32 -56)">' + speciesBody(sp) + '</g>' +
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

  /* the chrome colour is the ground the app actually shows at its top and
     bottom edges, so the system bars and the page are the same shade */
  var THEMES = [
    { id: 'forest', name: 'غابة', light: '#c2ceb9', dark: '#0d1c14', dot1: '#2c4d34', dot2: '#a7c39c' },
    { id: 'night', name: 'ليل', light: '#bfcbdc', dark: '#081221', dot1: '#24406b', dot2: '#94b2d8' },
    { id: 'sand', name: 'رمل', light: '#d6c7af', dark: '#1a120b', dot1: '#7a5a33', dot2: '#cfae7f' },
    { id: 'bloom', name: 'زهر', light: '#d5c4cf', dark: '#190f17', dot1: '#5b3350', dot2: '#c99dba' },
    { id: 'black', name: 'أسود', light: '#d6d6d6', dark: '#000000', dot1: '#262626', dot2: '#ededed' },
    { id: 'qalam', name: 'قلم الحسابات', light: '#e4d0c2', dark: '#12060b', dot1: '#6d1f35', dot2: '#dcb56d' },
    { id: 'daftar', name: 'دفتر', light: '#e7dcc4', dark: '#17140f', dot1: '#6b4a24', dot2: '#e6d3a8' },
    { id: 'bahr', name: 'بحر', light: '#c6dcea', dark: '#04121f', dot1: '#14587f', dot2: '#8ecbff' },
    { id: 'nujum', name: 'ليل نجوم', light: '#d6daea', dark: '#000000', dot1: '#2a3566', dot2: '#dfe6ff' },
    { id: 'matte', name: 'مات', light: '#e0e0e0', dark: '#121212', dot1: '#3a3a3a', dot2: '#d8d8d8' }
  ];

  var mqDark = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  if (mqDark && mqDark.addEventListener) {
    mqDark.addEventListener('change', function () { if (state.settings.themeMode === 'system') applyTheme(); });
  }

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
    var chrome = mode === 'dark' ? theme.dark : theme.light;
    var meta = $('#metaTheme');
    if (meta) meta.setAttribute('content', chrome);
    /* tell the native shell right away, so the system bars take this colour */
    try {
      var nat = window.GroveNative;
      if (nat && nat.setChromeColor) nat.setChromeColor(chrome);
    } catch (e) { /* browser: nothing to do */ }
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

  /* ----- immersive session ----- */

  function inFocusSession() {
    return !!(state.active && state.active.phase === 'focus');
  }

  function sessionNode(id) { return document.getElementById(id); }

  var controlsTimer = null;

  function hideSessionControls() {
    if (controlsTimer) { clearTimeout(controlsTimer); controlsTimer = null; }
    var view = sessionNode('sessionView');
    if (view) view.classList.remove('show-controls');
  }

  function showSessionControls() {
    var view = sessionNode('sessionView');
    if (!view || view.hidden) return;
    view.classList.add('show-controls');
    if (controlsTimer) clearTimeout(controlsTimer);
    controlsTimer = setTimeout(function () {
      controlsTimer = null;
      view.classList.remove('show-controls');
    }, 3500);
  }

  function syncSessionView() {
    var view = sessionNode('sessionView');
    if (!view) return;
    var on = inFocusSession();
    if (!on && !view.hidden) hideSessionControls();
    view.hidden = !on;
    document.documentElement.classList.toggle('is-session', on);
    if (!on) return;
    var a = state.active;
    var t = taskById(a.taskId);
    /* the labels are kept for the status text and for screen readers, not drawn */
    sessionNode('sessionTask').textContent = t ? t.name : 'من غير مهمة';
    var sDream = sessionNode('sessionDream');
    if (sDream) {
      var sd = dreamById(a.dreamId);
      var sStage = dreamStageById(sd, a.stageId);
      if (sd && (a.dreamAuto || sStage)) {
        sDream.textContent = 'على حلمك · ' + dreamFull(sd) + (sStage ? ' · ' + sStage.title : '');
        sDream.hidden = false;
      } else {
        sDream.textContent = '';
        sDream.hidden = true;
      }
    }
    sessionNode('sessionPhase').textContent = a.pausedAt ? 'الجلسة واقفة' : 'وقت التركيز';
    sessionNode('sessionToggle').textContent = a.pausedAt ? 'استكمال' : 'إيقاف مؤقت';
    var digits = sessionNode('sessionDigits');
    digits.textContent = fmtClockMs(remainingMs());
    digits.classList.toggle('is-paused', !!a.pausedAt);
  }

  /* must be called straight from the tap handler, before anything async,
     otherwise the browser no longer counts it as a user gesture */
  function enterImmersive() {
    try {
      var root = document.documentElement;
      if (root.requestFullscreen) {
        var p = root.requestFullscreen({ navigationUI: 'hide' });
        if (p && p.catch) p.catch(function () { /* refused: run in the page */ });
      }
    } catch (e) { /* unsupported: run in the page */ }
    try {
      if (screen.orientation && screen.orientation.lock) {
        var q = screen.orientation.lock('landscape');
        if (q && q.catch) q.catch(function () { /* refused: stay portrait */ });
      }
    } catch (e) { /* unsupported: stay portrait */ }
  }

  function exitImmersive() {
    /* the app stays fullscreen; leaving a session only gives the orientation back */
    hideSessionControls();
    try {
      if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock();
    } catch (e) { /* nothing locked */ }
  }

  /* ----- whole-app fullscreen ----- */

  var fsPending = false;

  /* called from inside a real touch or click, never on load */
  function goFullscreen() {
    if (fsPending || document.fullscreenElement) return;
    var root = document.documentElement;
    if (!root.requestFullscreen) return;
    fsPending = true;
    try {
      var p = root.requestFullscreen({ navigationUI: 'hide' });
      if (p && p.then) {
        p.then(function () { fsPending = false; }, function () { fsPending = false; });
      } else {
        fsPending = false;
      }
    } catch (e) {
      fsPending = false;
    }
  }

  function bindFullscreen() {
    var handler = function () { goFullscreen(); };
    document.addEventListener('pointerup', handler, true);
    document.addEventListener('click', handler, true);
    document.addEventListener('fullscreenchange', function () {
      /* if it drops out for any reason, the next touch is the chance to go back in */
      if (!document.fullscreenElement) fsPending = false;
    });
  }

  function startFocus() {
    if (state.active) return;
    enterImmersive();
    var now = Date.now();
    var mins = state.settings.sessionMin;
    var att = sessionAttribution(pickedTask());
    state.active = {
      phase: 'focus',
      taskId: state.ui.taskId || null,
      projectId: taskProjectId(state.ui.taskId),
      dreamId: att.dreamId,
      stageId: att.stageId,
      dreamAuto: att.dreamAuto,
      startedAt: now,
      endsAt: now + mins * 60000,
      plannedMin: mins,
      pausedAt: null,
      remainingMs: null
    };
    save();
    renderAll();
    startTick();
    var startedOn = dreamById(att.dreamId);
    if (startedOn) toast('الجلسة على حلمك: ' + dreamLabel(startedOn));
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
    var abandoned = null;
    if (a.phase === 'focus') {
      var abFallback = (a.dreamId ? null : sessionAttribution(taskById(a.taskId)));
      abandoned = {
        id: uid(),
        taskId: a.taskId || null,
        projectId: a.projectId || taskProjectId(a.taskId),
        dreamId: a.dreamId || (abFallback ? abFallback.dreamId : null),
        stageId: a.stageId || (abFallback ? abFallback.stageId : null),
        dreamAuto: a.dreamId ? !!a.dreamAuto : !!(abFallback && abFallback.dreamAuto),
        taskName: taskById(a.taskId) ? taskById(a.taskId).name : '',
        startedAt: a.startedAt,
        endedAt: Date.now(),
        minutes: 0,
        completed: false
      };
      state.sessions.push(abandoned);
    }
    state.active = null;
    save();
    stopTick();
    exitImmersive();
    renderAll();
    if (a.phase === 'focus') {
      setTimeout(function () { askReason(abandoned); }, 260);
    } else {
      toast('قفلت الراحة');
    }
  }

  function finishActive() {
    var a = state.active;
    if (!a) return;
    stopTick();
    if (a.phase === 'focus') {
      var t = taskById(a.taskId);
      var sid = uid();
      var fallback = (a.dreamId ? null : sessionAttribution(t));
      state.sessions.push({
        id: sid,
        taskId: a.taskId || null,
        projectId: a.projectId || taskProjectId(a.taskId),
        dreamId: a.dreamId || (fallback ? fallback.dreamId : null),
        stageId: a.stageId || (fallback ? fallback.stageId : null),
        dreamAuto: a.dreamId ? !!a.dreamAuto : !!(fallback && fallback.dreamAuto),
        taskName: t ? t.name : '',
        startedAt: a.startedAt,
        endedAt: Date.now(),
        minutes: a.plannedMin,
        completed: true
      });
      state.active = null;
      save();
      exitImmersive();
      renderAll();
      chime();
      toast('زرعت ' + speciesOf(sid).name + ' جديدة في الجنينة');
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
    settings: { title: 'الإعدادات', sub: '' },
    project: { title: 'المشروع', sub: '' },
    review: { title: 'تقييم اليوم', sub: '' },
    dream: { title: 'حلمي', sub: '' },
    week: { title: 'تقرير الأسبوع', sub: '' }
  };

  function setScreen(name, silent) {
    if (!SCREEN_META[name]) name = 'focus';
    if (name === 'project' && !projectById(state.ui.projectId)) name = 'focus';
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
    var head = SCREEN_META[name].title;
    if (name === 'project') {
      var pj = projectById(state.ui.projectId);
      if (pj) head = pj.name;
    }
    $('#screenTitle').textContent = head;
    $('#screens').scrollTop = 0;
    if (name === 'focus') renderFocus();
    if (name === 'tasks') renderTasks();
    if (name === 'garden') renderGarden();
    if (name === 'stats') renderStats();
    if (name === 'settings') renderSettings();
    if (name === 'project') renderProject();
    if (name === 'dream') renderDream();
    if (name === 'week') renderWeek();
    if (name === 'review') renderReview();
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
    } else if (name === 'project') {
      var pj = projectById(state.ui.projectId);
      if (pj) {
        var st = taskStats(pj.id);
        sub = (st.total ? num(st.done) + ' من ' + countLabel(st.total, 'مهمة واحدة', 'مهمتين', 'مهام', 'مهمة') : 'مفيش مهام') + ' · ' + (projectMinutes(pj.id) ? fmtDuration(projectMinutes(pj.id)) : 'مفيش ساعات');
      }
    } else if (name === 'review') {
      var rv = reviewToday();
      sub = num(rv.score) + ' من 100 · ' + fmtDuration(rv.minutes);
    }
    $('#screenSub').textContent = sub;
  }

  function renderAll() {
    renderFocus();
    renderTasks();
    renderGarden();
    renderStats();
    renderSettings();
    renderProject();
    renderReview();
    renderDream();
    renderLetterCard();
    renderWeek();
    updateSub();
    syncNative();
    applyTheme();
    syncSessionView();
  }


  /* ---------------------------------------------------------------- dream */

  /* the week starts on Saturday, so the weekly report lands on Sunday morning
     with a full week behind it */
  function weekStartTs(ts) {
    var d = new Date(ts);
    var back = (d.getDay() + 1) % 7;
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() - back).getTime();
  }

  function weekTargetMin() {
    return Math.max(1, state.settings.dayGoalMin) * 7;
  }

  function weekSeries(count) {
    var out = [];
    var thisWeek = weekStartTs(Date.now());
    for (var i = count - 1; i >= 0; i--) {
      var start = thisWeek - i * 7 * DAY_MS;
      var end = start + 7 * DAY_MS;
      var min = 0;
      var dreamMin = 0;
      state.sessions.forEach(function (s) {
        if (!s.completed || s.endedAt < start || s.endedAt >= end) return;
        min += s.minutes;
        if (isDreamProject(sessionProject(s))) dreamMin += s.minutes;
      });
      out.push({ start: start, min: min, dreamMin: dreamMin, current: i === 0 });
    }
    return out;
  }

  function weekReport() {
    var start = weekStartTs(Date.now());
    var end = start + 7 * DAY_MS;
    var days = {};
    var dayTs = {};
    var byProject = {};
    var total = 0;
    state.sessions.forEach(function (s) {
      if (!s.completed || s.endedAt < start || s.endedAt >= end) return;
      total += s.minutes;
      var k = dayKey(s.endedAt);
      days[k] = (days[k] || 0) + s.minutes;
      dayTs[k] = s.endedAt;
      var pid = sessionProject(s) || 'none';
      byProject[pid] = (byProject[pid] || 0) + s.minutes;
    });
    var bestKey = null;
    var bestMin = 0;
    Object.keys(days).forEach(function (k) {
      if (days[k] > bestMin) { bestMin = days[k]; bestKey = k; }
    });
    var topPid = null;
    var topMin = 0;
    Object.keys(byProject).forEach(function (k) {
      if (byProject[k] > topMin) { topMin = byProject[k]; topPid = k; }
    });
    var topName = 'من غير مشروع';
    if (topPid && topPid !== 'none' && projectById(topPid)) topName = projectById(topPid).name;
    var target = weekTargetMin();
    var pct = clamp(Math.round((total / target) * 100), 0, 100);
    var bestLabel = bestKey ? AR_DAYS[new Date(dayTs[bestKey]).getDay()] : '—';
    var advice;
    if (total === 0) advice = 'الأسبوع ده مفيهوش جلسات. جلسة واحدة كل يوم كفاية تبدأ.';
    else if (pct >= 100) advice = 'ده أسبوع قوي، عدّيت هدفك. كمّل بنفس الإيقاع.';
    else if (pct >= 70) advice = 'قريب من هدف الأسبوع، ناقصك شوية تركيز بسيطة.';
    else if (pct >= 40) advice = 'بداية كويسة، زوّد جلسة كل يوم وهتوصل.';
    else advice = 'الأسبوع كان هادي. جلسة واحدة في اليوم بتفرق مع الوقت.';
    var notifyText = 'الأسبوع ده: ' + fmtDuration(total) + ' تركيز. أحسن يوم: ' + bestLabel +
      ' (' + fmtDuration(bestMin) + '). أكتر مشروع: ' + topName + '. ' + advice;
    return {
      total: total,
      bestLabel: bestLabel,
      bestMin: bestMin,
      topName: topName,
      pct: pct,
      advice: advice,
      notifyText: notifyText
    };
  }

  function dreamDateLabel(ts) {
    var d = new Date(ts);
    return num(d.getDate()) + '/' + num(d.getMonth() + 1) + '/' + num(d.getFullYear());
  }

  var REASONS = [
    { id: 'phone', label: 'الموبايل' },
    { id: 'tired', label: 'تعب' },
    { id: 'people', label: 'حد كلمني' },
    { id: 'unclear', label: 'مش واضح أبدأ منين' },
    { id: 'bored', label: 'ملل' },
    { id: 'other', label: 'سبب تاني' }
  ];

  function reasonLabel(id) {
    for (var i = 0; i < REASONS.length; i++) if (REASONS[i].id === id) return REASONS[i].label;
    return 'سبب تاني';
  }

  function askReason(session) {
    openSheet({
      title: 'الشتلة ضاعت — إيه السبب؟',
      body: '<p class="card-note">اختار السبب بضغطة، وبعد فترة جروف هيوريك أكتر حاجة بتقطعك.</p>' +
        '<div class="reason-grid">' + REASONS.map(function (r) {
          return '<button class="chip reason-chip" type="button" data-reason="' + r.id + '">' + esc(r.label) + '</button>';
        }).join('') + '</div>',
      actions: [{ label: 'من غير سبب', kind: 'ghost' }],
      onMount: function (host) {
        $$('.reason-chip', host).forEach(function (b) {
          b.addEventListener('click', function () {
            var id = b.getAttribute('data-reason');
            if (id === 'other') {
              closeSheet();
              askOtherReason(session);
              return;
            }
            setReason(session, id, reasonLabel(id));
            closeSheet();
          });
        });
      }
    });
  }

  function askOtherReason(session) {
    openSheet({
      title: 'اكتب السبب',
      body: '<input class="dream-input" id="reasonInput" type="text" maxlength="60" placeholder="مثال: مكالمة شغل">',
      actions: [
        {
          label: 'احفظ', kind: 'primary', onClick: function () {
            var el = $('#reasonInput');
            var v = el ? String(el.value || '').trim() : '';
            setReason(session, 'other', v || 'سبب تاني');
          }
        },
        { label: 'إلغاء', kind: 'ghost' }
      ]
    });
  }

  function setReason(session, id, label) {
    if (!session) return;
    session.reason = { id: id, label: label };
    save();
    renderStats();
    toast('اتسجل: ' + label);
  }

  function reasonStats(days) {
    var since = Date.now() - (days || 30) * DAY_MS;
    var map = {};
    var total = 0;
    state.sessions.forEach(function (s) {
      if (s.completed || !s.reason || s.endedAt < since) return;
      var k = s.reason.label || 'سبب تاني';
      map[k] = (map[k] || 0) + 1;
      total += 1;
    });
    var best = null;
    var bestN = 0;
    Object.keys(map).forEach(function (k) {
      if (map[k] > bestN) { bestN = map[k]; best = k; }
    });
    return { top: best, count: bestN, total: total };
  }

  function monthMinutes(offset) {
    var d = new Date();
    var start = new Date(d.getFullYear(), d.getMonth() + offset, 1).getTime();
    var end = new Date(d.getFullYear(), d.getMonth() + offset + 1, 1).getTime();
    var total = 0;
    state.sessions.forEach(function (s) {
      if (s.completed && s.endedAt >= start && s.endedAt < end) total += s.minutes;
    });
    return total;
  }

  function dreamById(id) {
    if (!id) return null;
    for (var i = 0; i < state.dreams.length; i++) if (state.dreams[i].id === id) return state.dreams[i];
    return null;
  }

  function activeDream() {
    return dreamById(state.activeDreamId) || state.dreams[0] || null;
  }

  function dreamLabel(d) {
    if (!d) return '';
    var t = String(d.text || '').trim();
    if (!t) return 'حلم من غير اسم';
    if (t.length <= 28) return t;
    var cut = t.slice(0, 28);
    var sp = cut.lastIndexOf(' ');
    if (sp > 12) cut = cut.slice(0, sp);
    return cut + '…';
  }

  function dreamFull(d) {
    if (!d) return '';
    var t = String(d.text || '').trim();
    return t || 'حلم من غير اسم';
  }

  function dreamStageById(d, id) {
    if (!d || !id) return null;
    for (var i = 0; i < d.stages.length; i++) if (d.stages[i].id === id) return d.stages[i];
    return null;
  }

  /* a session that was tied to a dream when it was recorded */
  function explicitDreamId(s) {
    if (!s) return null;
    if (s.dreamId && dreamById(s.dreamId)) return s.dreamId;
    /* before dreams had ids, the work was marked by a "dream project" */
    if (isDreamProject(s.projectId || taskProjectId(s.taskId))) {
      var d = activeDream();
      return d ? d.id : null;
    }
    return null;
  }

  /* everything that belongs to a dream: explicit links, plus (while there is
     only one dream) all the work from before the link existed */
  function sessionDreamId(s) {
    var id = explicitDreamId(s);
    if (id) return id;
    if (state.dreams.length === 1) return state.dreams[0].id;
    return null;
  }

  function dreamMinutesOf(dreamId) {
    if (!dreamId) return 0;
    var total = 0;
    state.sessions.forEach(function (s) {
      if (!s.completed) return;
      if (sessionDreamId(s) === dreamId) total += s.minutes;
    });
    return total;
  }

  function dreamMinutes() {
    var d = activeDream();
    return d ? dreamMinutesOf(d.id) : 0;
  }

  function dreamStages() {
    var d = activeDream();
    return d ? d.stages : [];
  }

  function dreamHasStageWork(d) {
    if (!d) return false;
    for (var i = 0; i < state.sessions.length; i++) {
      var s = state.sessions[i];
      if (s.completed && s.dreamId === d.id && s.stageId) return true;
    }
    return false;
  }

  /* minutes done inside one stage: real stage sessions once they exist,
     otherwise the old split of the dream's total minutes across the stages */
  function stageDoneMin(d, stage) {
    if (!d || !stage) return 0;
    var target = stage.hours * 60;
    if (!dreamHasStageWork(d)) {
      var doneAll = dreamMinutesOf(d.id);
      var acc = 0;
      for (var i = 0; i < d.stages.length; i++) {
        var t = d.stages[i].hours * 60;
        if (d.stages[i].id === stage.id) return clamp(doneAll - acc, 0, t);
        acc += t;
      }
      return 0;
    }
    var m = 0;
    state.sessions.forEach(function (s) {
      if (s.completed && s.dreamId === d.id && s.stageId === stage.id) m += s.minutes;
    });
    return clamp(m, 0, target);
  }

  function currentStage() {
    var d = activeDream();
    var stages = d ? d.stages : [];
    for (var i = 0; i < stages.length; i++) {
      var done = stageDoneMin(d, stages[i]);
      var target = stages[i].hours * 60;
      if (done < target) {
        return { index: i, stage: stages[i], doneInStage: done, target: target };
      }
    }
    return { index: -1, stage: null, doneInStage: 0, target: 0 };
  }

  function dreamForTask(t) {
    if (!t || !t.dreamId) return null;
    return dreamById(t.dreamId);
  }

  /* what a session started now counts on */
  function sessionAttribution(t) {
    if (t === undefined) t = pickedTask();
    var sp = state.ui.stagePick;
    if (sp && sp.dreamId) {
      var sd = dreamById(sp.dreamId);
      if (sd) {
        var sst = dreamStageById(sd, sp.stageId);
        return { dreamId: sd.id, stageId: sst ? sst.id : null, dreamAuto: false, stageMode: true };
      }
    }
    var d = dreamForTask(t);
    if (d) return { dreamId: d.id, stageId: t.stageId || null, dreamAuto: false };
    var ad = activeDream();
    if (ad) return { dreamId: ad.id, stageId: null, dreamAuto: true };
    return { dreamId: null, stageId: null, dreamAuto: false };
  }

  function saveDreamPatch(patch) {
    var d = activeDream();
    if (!d) return;
    Object.keys(patch).forEach(function (k) { d[k] = patch[k]; });
    save();
    renderDream();
    renderLetterCard();
  }

  function createDream(text) {
    var d = normDream({ text: text, setAt: Date.now(), stages: [], pledge: 0, letter: '' });
    state.dreams.push(d);
    state.activeDreamId = d.id;
    save();
    return d;
  }

  function setActiveDream(id) {
    if (!dreamById(id)) return;
    state.activeDreamId = id;
    save();
    renderAll();
  }

  function bindDreamSwitch() {
    var host = $('#dreamSwitch');
    if (!host) return;
    $$('[data-dream]', host).forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-dream');
        if (id === state.activeDreamId) return;
        setActiveDream(id);
        toast('بقى ده حلمك النشط');
      });
    });
    var add = $('#dreamAdd');
    if (add) {
      add.addEventListener('click', function () {
        if (state.dreams.length >= 8) { toast('خلاص، 8 أحلام كفاية'); return; }
        createDream('');
        renderAll();
        setScreen('dream');
      });
    }
  }

  function renderDream() {
    var host = $('#dreamView');
    if (!host) return;
    var d = activeDream();
    var parts = [];

    /* --- the dreams you have, and which one is active --- */
    if (state.dreams.length) {
      parts.push(
        '<div class="chips dream-switch" id="dreamSwitch" aria-label="أحلامك">' +
        state.dreams.map(function (x) {
          return '<button class="chip dream-chip' + (d && x.id === d.id ? ' on' : '') + '" type="button" data-dream="' + esc(x.id) + '">' +
            esc(dreamLabel(x)) + '</button>';
        }).join('') +
        '<button class="chip chip-new" type="button" id="dreamAdd">+ حلم جديد</button>' +
        '</div>'
      );
    }

    /* --- the dream itself --- */
    if (!d || !String(d.text || '').trim()) {
      parts.push(
        '<div class="panel">' +
        '<div class="card-head"><h2 class="serif">' + (state.dreams.length > 1 ? 'حلم جديد' : 'حلمي') + '</h2>' +
        (d && d.setAt ? '<span class="section-note">' + dreamDateLabel(d.setAt) + '</span>' : '') + '</div>' +
        '<p class="card-note">اكتب حلمك في جملة واحدة، وقسّمه مراحل بعدها. جروف هيحسب كل ساعة تركيز بتقرّبك منه.</p>' +
        '<textarea class="dream-input" id="dreamInput" rows="3" maxlength="280" placeholder="مثال: أبقى محاسب قانوني وعندي مكتبي"></textarea>' +
        '<button class="btn btn-primary btn-block" id="dreamSave" type="button">احفظ حلمي</button>' +
        '</div>'
      );
      host.innerHTML = parts.join('');
      bindDreamSwitch();
      var saveBtn = $('#dreamSave');
      if (saveBtn) {
        saveBtn.addEventListener('click', function () {
          var v = ($('#dreamInput').value || '').trim();
          if (!v) { toast('اكتب حلمك الأول'); return; }
          if (d) { saveDreamPatch({ text: v.slice(0, 280), setAt: d.setAt || Date.now() }); toast('اتحفظ حلمك'); }
          else { createDream(v.slice(0, 280)); renderAll(); toast('اتحفظ حلمك'); }
        });
      }
      return;
    }

    var isActive = d.id === state.activeDreamId;
    parts.push(
      '<div class="panel">' +
      '<div class="card-head"><h2 class="serif">حلمي</h2><span class="section-note">' +
      (d.setAt ? 'من ' + dreamDateLabel(d.setAt) : '') + '</span></div>' +
      '<p class="dream-text">«' + esc(d.text) + '»</p>' +
      '<div class="score-line"><span>' + fmtDuration(dreamMinutesOf(d.id)) + ' تركيز على الحلم ده</span>' +
      '<button class="btn btn-ghost btn-sm" id="dreamEdit" type="button">تعديل</button></div>' +
      (isActive
        ? '<p class="card-note dream-active-note">ده حلمك النشط دلوقتي، وأي جلسة من غير مهمة بتتحسب عليه.</p>'
        : '<button class="btn btn-primary btn-block" id="dreamActivate" type="button">خليه حلمي النشط</button>') +
      '</div>'
    );

    /* --- the plan --- */
    var stages = d.stages || [];
    var cur = isActive ? currentStage() : null;
    var stagesHtml = '';
    if (stages.length) {
      stagesHtml = stages.map(function (st, i) {
        var stageMin = st.hours * 60;
        var doneMin = stageDoneMin(d, st);
        var pct = stageMin > 0 ? clamp(Math.round((doneMin / stageMin) * 100), 0, 100) : 0;
        var isNow = !!cur && i === cur.index;
        return '<div class="stage' + (isNow ? ' now' : '') + (doneMin >= stageMin ? ' done' : '') + '">' +
          '<div class="stage-head"><b>' + num(i + 1) + '. ' + esc(st.title) + '</b><span>' + hoursLabel(stageMin) + '</span></div>' +
          '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
          '<div class="stage-foot"><span>' + fmtDuration(doneMin) + ' من ' + fmtDuration(stageMin) + '</span>' +
          '<button class="stage-del" type="button" data-del="' + st.id + '" aria-label="امسح المرحلة">×</button></div>' +
          '</div>';
      }).join('');
    }
    var stageNow;
    if (!stages.length) stageNow = 'لسه مفيش مراحل';
    else if (!cur) stageNow = 'خلصت كل المراحل ✔';
    else if (!cur.stage) stageNow = 'خلصت كل المراحل ✔';
    else stageNow = 'المرحلة ' + num(cur.index + 1) + '، فاضلك ' + fmtDuration(Math.max(0, cur.target - cur.doneInStage));
    parts.push(
      '<div class="panel">' +
      '<div class="card-head"><h2 class="serif">خطة الحلم</h2><span class="section-note">' + esc(stageNow) + '</span></div>' +
      '<div class="stages">' + (stagesHtml || '<p class="card-note">قسّم حلمك لمراحل، وكل مرحلة ليها عدد ساعات. أول مرحلة ابقى اسمها «أول خطوة».</p>') + '</div>' +
      '<button class="btn btn-ghost btn-block" id="dreamAddStage" type="button">أضف مرحلة</button>' +
      '</div>'
    );

    /* --- work on this dream, by stage --- */
    var byStage = '';
    if (stages.length) {
      var attributed = state.sessions.filter(function (s) { return s.completed && sessionDreamId(s) === d.id; }).length;
      var withStage = state.sessions.filter(function (s) { return s.completed && s.dreamId === d.id && s.stageId; }).length;
      byStage = '<p class="card-note">' + (attributed
        ? fmtDuration(dreamMinutesOf(d.id)) + ' على الحلم ده في ' + sessionsLabel(attributed) +
          (withStage ? '، منها ' + sessionsLabel(withStage) + ' على مراحل محددة.' : '، ولسه مفيش جلسة متحسبة على مرحلة.')
        : 'لسه مفيش شغل متحسب على الحلم ده. حدّد مهامك على الحلم أو على مرحلة، والساعات هتتحسب لوحدها.') + '</p>';
    }
    if (byStage) parts.push('<div class="panel">' + '<div class="card-head"><h2 class="serif">الشغل على الحلم</h2></div>' + byStage + '</div>');

    /* --- proximity this week --- */
    var weeks = weekSeries(8);
    var wk = weeks[weeks.length - 1];
    var target = weekTargetMin();
    var pct = clamp(Math.round((wk.min / target) * 100), 0, 100);
    parts.push(
      '<div class="panel">' +
      '<div class="score-head">' +
      '<div><div class="score-title serif">قربك من حلمك</div><div class="score-date">الأسبوع الحالي</div></div>' +
      '<div class="score-num"><b>' + num(pct) + '</b><span>%</span></div>' +
      '</div>' +
      '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
      '<div class="score-line"><span>' + fmtDuration(wk.min) + ' تركيز</span><span>هدف الأسبوع ' + hoursLabel(target) + '</span></div>' +
      '<p class="review-advice">' + esc(weekReport().advice) + '</p>' +
      '<div class="chart chart-weeks" id="dreamChart"></div>' +
      '</div>'
    );

    /* --- weekly pledge --- */
    var pledge = d.pledge || 0;
    var pledgeLine = pledge > 0
      ? 'وعدت بـ' + hoursLabel(pledge * 60) + ' الأسبوع ده، وعملت ' + fmtDuration(wk.min) + '.'
      : 'اختار ساعات الأسبوع اللي توعد بيها نفسك، وجروف هيقيسك عليها كل أحد.';
    parts.push(
      '<div class="panel">' +
      '<div class="card-head"><h2 class="serif">تعهّد الأسبوع</h2><span class="section-note">' +
      (pledge > 0 ? (wk.min >= pledge * 60 ? 'وفيت ✔' : 'ناقص') : '') + '</span></div>' +
      '<p class="card-note">' + esc(pledgeLine) + '</p>' +
      '<div class="chip-row" id="pledgeChips">' +
      [4, 6, 8, 10, 12, 15].map(function (hh) {
        return '<button class="chip' + (pledge === hh ? ' on' : '') + '" type="button" data-pledge="' + hh + '">' + num(hh) + ' ساعات</button>';
      }).join('') +
      '</div>' +
      '</div>'
    );

    /* --- letter to self --- */
    parts.push(
      '<div class="panel">' +
      '<div class="card-head"><h2 class="serif">رسالة من نفسك</h2><span class="section-note">' +
      (d.letter ? 'بتظهر في اليوم الضعيف' : '') + '</span></div>' +
      (d.letter
        ? '<p class="dream-text letter">«' + esc(d.letter) + '»</p><button class="btn btn-ghost btn-block" id="letterEdit" type="button">غيّر الرسالة</button>'
        : '<p class="card-note">اكتب رسالة لنفسك في يوم انت متحمس. جروف هيوريهالك في يوم ضعيف أو لما تقطع جلسة.</p>' +
          '<textarea class="dream-input" id="letterInput" rows="3" maxlength="400" placeholder="مثال: افتكر انت بدأت ليه، والـ25 دقيقة مش حاجة."></textarea>' +
          '<button class="btn btn-primary btn-block" id="letterSave" type="button">احفظ الرسالة</button>') +
      '</div>'
    );

    host.innerHTML = parts.join('');
    bindDreamSwitch();

    var chart = $('#dreamChart');
    if (chart) {
      chart.innerHTML = weekChartHtml(weeks.map(function (w) {
        return {
          label: num(new Date(w.start).getDate()) + '/' + num(new Date(w.start).getMonth() + 1),
          min: w.min,
          today: w.current
        };
      }));
    }
    var activate = $('#dreamActivate');
    if (activate) {
      activate.addEventListener('click', function () {
        setActiveDream(d.id);
        toast('بقى ده حلمك النشط');
      });
    }
    $('#dreamEdit').addEventListener('click', function () {
      openSheet({
        title: 'تعديل الحلم',
        body: '<textarea class="dream-input" id="dreamTextEdit" rows="3" maxlength="280">' + esc(d.text) + '</textarea>',
        actions: [
          {
            label: 'احفظ', kind: 'primary', onClick: function () {
              var v = ($('#dreamTextEdit') ? $('#dreamTextEdit').value : '').trim();
              if (!v) { toast('اكتب حلمك الأول'); return; }
              saveDreamPatch({ text: v.slice(0, 280), setAt: d.setAt || Date.now() });
              toast('اتحفظ');
            }
          },
          { label: 'إلغاء', kind: 'ghost' }
        ]
      });
    });
    $$('#pledgeChips .chip').forEach(function (b) {
      b.addEventListener('click', function () {
        var v = parseInt(b.getAttribute('data-pledge'), 10) || 0;
        saveDreamPatch({ pledge: v });
        toast('وعدت بـ' + num(v) + ' ساعات في الأسبوع');
      });
    });
    var addStage = $('#dreamAddStage');
    if (addStage) {
      addStage.addEventListener('click', function () {
        openSheet({
          title: 'مرحلة جديدة',
          body: '<input class="dream-input" id="stageTitle" type="text" maxlength="60" placeholder="اسم المرحلة، مثال: أول عميل">' +
            '<input class="dream-input" id="stageHours" type="number" min="1" max="500" placeholder="عدد الساعات، مثال: 20">',
          actions: [
            {
              label: 'أضف', kind: 'primary', onClick: function () {
                var t = ($('#stageTitle') ? $('#stageTitle').value : '').trim();
                var hh = parseInt($('#stageHours') ? $('#stageHours').value : '0', 10);
                if (!t || !isFinite(hh) || hh <= 0) { toast('اكتب اسم المرحلة وعدد الساعات'); return; }
                var list = (d.stages || []).slice();
                list.push({ id: uid(), title: t.slice(0, 60), hours: clamp(hh, 1, 500) });
                saveDreamPatch({ stages: list });
                toast('اتضافت المرحلة');
              }
            },
            { label: 'إلغاء', kind: 'ghost' }
          ]
        });
      });
    }
    $$('.stage-del').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-del');
        saveDreamPatch({ stages: (d.stages || []).filter(function (x) { return x.id !== id; }) });
      });
    });
    var letterSave = $('#letterSave');
    if (letterSave) {
      letterSave.addEventListener('click', function () {
        var v = ($('#letterInput') ? $('#letterInput').value : '').trim();
        if (!v) { toast('اكتب الرسالة الأول'); return; }
        saveDreamPatch({ letter: v.slice(0, 400), letterAt: Date.now() });
        toast('اتحفظت رسالتك');
      });
    }
    var letterEdit = $('#letterEdit');
    if (letterEdit) {
      letterEdit.addEventListener('click', function () {
        saveDreamPatch({ letter: '' });
      });
    }
  }
  function renderLetterCard() {
    var host = $('#letterCard');
    if (!host) return;
    host.innerHTML = '';
    var d = activeDream();
    if (!d || !d.letter) return;
    if (d.letterHiddenOn === todayKey()) return;
    var target = state.settings.dayGoalMin;
    var min = minutesOn(todayKey());
    var weak = (new Date().getHours() >= 17 && min < target * 0.4) || abandonedToday() > 0;
    if (!weak) return;
    var card = document.createElement('div');
    card.className = 'panel letter-card';
    card.innerHTML =
      '<div class="card-head"><h2 class="serif">رسالة من نفسك</h2>' +
      '<button class="round-btn" id="letterClose" type="button" aria-label="اقفل">×</button></div>' +
      '<p class="dream-text letter">«' + esc(d.letter) + '»</p>';
    host.appendChild(card);
    $('#letterClose', card).addEventListener('click', function () {
      d.letterHiddenOn = todayKey();
      save();
      save();
      renderLetterCard();
    });
  }

  function abandonedToday() {
    var key = todayKey();
    return state.sessions.filter(function (s) {
      return !s.completed && dayKey(s.endedAt) === key;
    }).length;
  }

  function renderWeek() {
    var host = $('#weekView');
    if (!host) return;
    var r = weekReport();
    var start = weekStartTs(Date.now());
    var range = dreamDateLabel(start) + ' — ' + dreamDateLabel(start + 6 * DAY_MS);
    host.innerHTML =
      '<div class="panel">' +
      '<div class="card-head"><h2 class="serif">تقرير الأسبوع</h2><span class="section-note">' + esc(range) + '</span></div>' +
      '<div class="stat-grid">' +
      statCell('ساعات التركيز', fmtDuration(r.total)) +
      statCell('أحسن يوم', esc(r.bestLabel) + (r.bestMin ? '<small>' + fmtDuration(r.bestMin) + '</small>' : '')) +
      statCell('أكتر مشروع', esc(r.topName)) +
      statCell('من هدف الأسبوع', num(r.pct) + '%') +
      '</div>' +
      '<p class="review-advice">' + esc(r.advice) + '</p>' +
      '</div>';
    var back = $('#weekBackBtn');
    if (back) {
      back.onclick = function () { setScreen('stats'); };
    }
  }

  /* --------------------------------------------------- native (APK only) */

  function nativeBridge() {
    return window.GroveNative || null;
  }

  function syncNative() {
    var N = nativeBridge();
    if (!N) return;
    var today = todayKey();
    try {
      if (N.syncWidget) {
        N.syncWidget(JSON.stringify({
          sessions: sessionsOn(today).length,
          minutes: minutesOn(today),
          goal: state.settings.dailyGoal,
          running: !!state.active
        }));
      }
    } catch (e) { /* ignore */ }
    try {
      if (N.setWeeklyReport) N.setWeeklyReport(weekReport().notifyText);
    } catch (e) { /* ignore */ }
  }

  function startQuoteRefresh() {
    refreshQuotes(false);
    setTimeout(function () { refreshQuotes(false); }, 20000);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) refreshQuotes(false);
    });
  }

  function importNativeSessions() {
    var N = nativeBridge();
    if (!N || !N.takePendingSessions) return;
    var raw = null;
    try { raw = N.takePendingSessions(); } catch (e) { return; }
    if (!raw) return;
    var list = null;
    try { list = JSON.parse(raw); } catch (e) { return; }
    if (!list || !list.length) return;
    list.forEach(function (p) {
      var minutes = isFinite(p.minutes) ? Math.max(1, Math.round(p.minutes)) : 25;
      var endedAt = isFinite(p.endedAt) ? p.endedAt : Date.now();
      var widgetDream = activeDream();
      state.sessions.push({
        id: uid(),
        taskId: null,
        projectId: null,
        dreamId: widgetDream ? widgetDream.id : null,
        stageId: null,
        dreamAuto: !!widgetDream,
        taskName: 'من الودجت',
        startedAt: endedAt - minutes * 60000,
        endedAt: endedAt,
        minutes: minutes,
        completed: true
      });
    });
    save();
    toast('اتضافت ' + num(list.length) + ' جلسة من الودجت');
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
      document.title = 'Grove';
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

    if (a.phase === 'focus' && !sessionNode('sessionView').hidden) {
      var sd = sessionNode('sessionDigits');
      sd.textContent = fmtClockMs(rem);
      sd.classList.toggle('is-paused', !!a.pausedAt);
      sessionNode('sessionPhase').textContent = a.pausedAt ? 'الجلسة واقفة' : 'وقت التركيز';
    }

    document.title = fmtClockMs(rem) + ' · Grove';
  }

  function renderFocus() {
    var a = state.active;
    var pick = $('#taskPick');
    var actions = $('#timerActions');
    var dreamLine = $('#dreamLine');

    /* task picker */
    if (a) {
      var t = taskById(a.taskId);
      pick.innerHTML = '<span class="pick-label">' + (t ? esc(t.name) : 'من غير مهمة') + '</span><span class="pick-hint">' + (a.phase === 'break' ? 'وقت راحة' : 'الجلسة شغالة') + '</span>';
      pick.disabled = true;
    } else {
      var pt = pickedTask();
      var sp = state.ui.stagePick;
      if (!pt && !sp) {
        var firstOpen = state.tasks.filter(function (x) { return !x.done; })[0];
        if (firstOpen) { state.ui.taskId = firstOpen.id; pt = firstOpen; }
      }
      if (sp) {
        var spDream = dreamById(sp.dreamId);
        var spStage = dreamStageById(spDream, sp.stageId);
        pick.innerHTML = '<span class="pick-label">' + esc(spStage ? spStage.title : 'مرحلة') + '</span>' +
          '<span class="pick-hint">' + esc(spDream ? dreamLabel(spDream) : '') + '</span>';
      } else {
        pick.innerHTML = '<span class="pick-label">' + (pt ? esc(pt.name) : 'اختار مهمة أو مرحلة') + '</span><span class="pick-hint">' + (pt ? 'تغيير' : 'ابدأ') + '</span>';
      }
      pick.disabled = false;
    }

    /* which dream this session counts on */
    if (dreamLine) {
      var att = a
        ? { dreamId: a.dreamId, stageId: a.stageId, dreamAuto: a.dreamAuto }
        : sessionAttribution(pickedTask());
      var lineDream = dreamById(att.dreamId);
      var lineStage = dreamStageById(lineDream, att.stageId);
      if (lineDream) {
        dreamLine.innerHTML =
          '<span class="dream-line-ico">' + STAR_MINI + '</span>' +
          '<span class="dream-line-text">' + (att.dreamAuto ? 'هتتحسب على حلمك ' : 'على حلمك ') +
          '<b>' + esc(dreamFull(lineDream)) + '</b>' + (lineStage ? ' · ' + esc(lineStage.title) : '') + '</span>' +
          (a ? '' : '<button class="dream-line-btn" id="dreamChange" type="button">تغيير</button>');
        if (!a) {
          var chBtn = $('#dreamChange');
          if (chBtn) chBtn.addEventListener('click', openDreamPicker);
        }
      } else {
        dreamLine.innerHTML = '';
      }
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
      (done >= goal ? '<div class="goal-done">وصلت لهدفك النهاردة <span class="goal-leaf">' + LEAF_ICON + '</span></div>' : '<div class="goal-done muted">باقي ' + sessionsLabel(goal - done) + ' على الهدف</div>');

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

    renderQuote();
    renderProjectsList();
    renderReviewCard();
    updateTimerUI();
  }

  function openDreamPicker() {
    var body = '<div class="pick-list">';
    body += state.dreams.map(function (d) {
      return '<button class="pick-item' + (d.id === state.activeDreamId ? ' on' : '') + '" type="button" data-dreampick="' + esc(d.id) + '">' +
        '<span>' + esc(dreamLabel(d)) + '</span><span class="pick-meta">' + (d.id === state.activeDreamId ? 'النشط' : '') + '</span></button>';
    }).join('');
    body += '<button class="pick-item" type="button" data-dreampick="__new">+ حلم جديد</button>';
    body += '</div>';
    openSheet({
      title: 'الجلسة على أنهي حلم؟',
      body: body,
      actions: [{ label: 'إلغاء', kind: 'ghost' }],
      onMount: function (root) {
        $$('[data-dreampick]', root).forEach(function (b) {
          b.addEventListener('click', function () {
            var id = b.getAttribute('data-dreampick');
            closeSheet();
            if (id === '__new') {
              if (state.dreams.length >= 8) { toast('خلاص، 8 أحلام كفاية'); return; }
              createDream('');
              setScreen('dream');
              return;
            }
            state.activeDreamId = id;
            save();
            renderAll();
            toast('بقى ده حلمك النشط');
          });
        });
      }
    });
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
    var stagePick = state.ui.stagePick;
    var onDream = state.tasks.filter(function (t) { return !t.done && t.dreamId && dreamById(t.dreamId); });
    var noDream = state.tasks.filter(function (t) { return !t.done && !t.dreamId; });
    var body = '<div class="pick-list">';

    body += '<button class="pick-item' + (!state.ui.taskId && !stagePick ? ' on' : '') + '" type="button" data-pick="none">' +
      '<span>من غير اختيار</span><span class="pick-meta">' +
      (activeDream() ? 'حلمك النشط' : 'تركيز حر') + '</span></button>';

    if (onDream.length) {
      body += '<div class="pick-head">مهام على حلم</div>';
      onDream.forEach(function (t) {
        var d = dreamById(t.dreamId);
        var st = dreamStageById(d, t.stageId);
        body += '<button class="pick-item' + (state.ui.taskId === t.id ? ' on' : '') + '" type="button" data-pick="' + esc(t.id) + '">' +
          '<span>' + esc(t.name) + '</span><span class="pick-meta">' + esc(st ? st.title : dreamLabel(d)) + '</span></button>';
      });
    }
    if (noDream.length) {
      body += '<div class="pick-head">مهام من غير حلم</div>';
      noDream.forEach(function (t) {
        body += '<button class="pick-item' + (state.ui.taskId === t.id ? ' on' : '') + '" type="button" data-pick="' + esc(t.id) + '">' +
          '<span>' + esc(t.name) + '</span><span class="pick-meta">' + num(sessionsForTask(t.id)) + ' جلسة</span></button>';
      });
    }

    var stageRows = '';
    state.dreams.forEach(function (d) {
      (d.stages || []).forEach(function (st) {
        var on = stagePick && stagePick.stageId === st.id;
        stageRows += '<button class="pick-item' + (on ? ' on' : '') + '" type="button" data-stage="' + esc(d.id) + '|' + esc(st.id) + '">' +
          '<span>' + esc(st.title) + '</span><span class="pick-meta">' + esc(dreamLabel(d)) + '</span></button>';
      });
    });
    if (stageRows) body += '<div class="pick-head">مراحل حلمك — جلسة على المرحلة على طول</div>' + stageRows;

    if (!onDream.length && !noDream.length && !stageRows) {
      body += '<p class="card-note" style="margin:6px 2px 0">مفيش مهام ولا مراحل لسه. ضيف مهمة من تبويب المهام، أو اكتب حلمك ومراحله من تاب «حلمي».</p>';
    }
    body += '</div>';

    openSheet({
      title: 'هتشتغل على إيه؟',
      body: body,
      actions: [{ label: 'إلغاء', kind: 'ghost' }],
      onMount: function (root) {
        $$('.pick-item', root).forEach(function (b) {
          b.addEventListener('click', function () {
            var stage = b.getAttribute('data-stage');
            var pick = b.getAttribute('data-pick');
            if (stage) {
              var bits = stage.split('|');
              state.ui.taskId = null;
              state.ui.stagePick = { dreamId: bits[0], stageId: bits[1] };
            } else if (pick === 'none') {
              state.ui.taskId = null;
              state.ui.stagePick = null;
            } else {
              state.ui.taskId = pick || null;
              state.ui.stagePick = null;
            }
            save();
            closeSheet();
            renderFocus();
            updateSub();
          });
        });
      }
    });
  }

  function renderTasks() {
    var list = $('#taskList');
    list.innerHTML = '';
    if (!state.tasks.length) {
      list.appendChild(emptyBlock('list', 'مفيش مهام لسه', 'اكتب أول حاجة عايز تخلصها، وبعدها ابدأ جلسة تركيز عليها.'));
      return;
    }
    state.projects.forEach(function (p) {
      var tops = topTasks(p.id);
      var st = taskStats(p.id);
      var head = document.createElement('div');
      head.className = 'group-head';
      head.innerHTML =
        '<span class="group-emoji">' + iconSvg(p.icon) + '</span>' +
        '<span class="group-name">' + esc(p.name) + '</span>' +
        '<span class="group-note">' + (st.total ? num(st.done) + ' من ' + countLabel(st.total, 'مهمة واحدة', 'مهمتين', 'مهام', 'مهمة') : 'مفيش مهام') + '</span>';
      list.appendChild(head);
      if (!tops.length) {
        var note = document.createElement('p');
        note.className = 'group-empty';
        note.textContent = 'مفيش مهام في المشروع ده.';
        list.appendChild(note);
      }
      tops.forEach(function (t) {
        list.appendChild(taskRow(t, {}));
        subTasks(t.id).forEach(function (s) { list.appendChild(taskRow(s, { sub: true })); });
      });
    });

    var loose = state.tasks.filter(function (t) { return !t.projectId && !t.parentId; })
      .sort(function (a, b) {
        if (a.done !== b.done) return a.done ? 1 : -1;
        return b.createdAt - a.createdAt;
      });
    if (loose.length) {
      var head2 = document.createElement('div');
      head2.className = 'group-head';
      head2.innerHTML = '<span class="group-emoji">·</span><span class="group-name">من غير مشروع</span>' +
        '<span class="group-note">' + num(loose.length) + '</span>';
      list.appendChild(head2);
      loose.forEach(function (t) { list.appendChild(taskRow(t, {})); });
    }
  }

  /* one gentle question for the tasks that were there before dreams: which
     dream is this on? never blocks anything */
  function dreamLineHtml(t) {
    var d = dreamForTask(t);
    if (!d) return '';
    var st = dreamStageById(d, t.stageId);
    return '<div class="task-dream">' + STAR_MINI +
      '<span class="task-dream-txt">' + (st ? esc(st.title) + ' · ' : '') + esc(dreamFull(d)) + '</span></div>';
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

  function ensureProject() {
    if (state.projects.length) return state.projects[0];
    var p = { id: uid(), name: 'عام', icon: 'leaf', tone: 0, dream: false, createdAt: Date.now() };
    state.projects.push(p);
    return p;
  }

  function openTaskEditor(task, opts) {
    opts = opts || {};
    var isNew = !task;
    var hasKids = task ? subTasks(task.id).length > 0 : false;
    if (isNew && !state.projects.length) ensureProject();
    var projectId = task ? task.projectId : (opts.projectId || (state.projects[0] ? state.projects[0].id : null));
    var parentId = task ? task.parentId : (opts.parentId || null);
    var parentTask = parentId ? taskById(parentId) : null;

    var dreamId = task ? task.dreamId : (parentTask ? parentTask.dreamId : (opts.dreamId || null));
    var stageId = task ? task.stageId : (parentTask ? parentTask.stageId : null);

    var projOptions = state.projects.map(function (p) {
      return '<option value="' + esc(p.id) + '"' + (p.id === projectId ? ' selected' : '') + '>' + esc(p.name) + '</option>';
    }).join('');

    var dreamField;
    if (state.dreams.length) {
      var dreamOptions = '<option value="">بدون حلم</option>' + state.dreams.map(function (d) {
        return '<option value="' + esc(d.id) + '"' + (d.id === dreamId ? ' selected' : '') + '>' +
          esc(dreamFull(d)) + (d.id === state.activeDreamId ? ' (النشط)' : '') + '</option>';
      }).join('');
      dreamField =
        '<div class="field"><label for="taskDream">الحلم</label><select id="taskDream">' + dreamOptions + '</select></div>' +
        '<div class="field" id="taskStageField"><label for="taskStage">المرحلة (اختياري)</label><select id="taskStage"></select></div>';
    } else {
      dreamField = '<div class="field"><label>الحلم</label>' +
        '<p class="card-note" style="margin:0">لسه مفيش حلم. اكتب حلمك من تاب «حلمي»، وبعدها هتقدر تحدد كل مهمة على حلم أو مرحلة.</p></div>';
    }

    var body =
      '<div class="field"><label for="taskName">اسم المهمة</label>' +
      '<input id="taskName" type="text" maxlength="120" placeholder="مثال: مراجعة الفصل التالت" value="' + (task ? esc(task.name) : '') + '"></div>' +
      '<div class="field"><label for="taskNote">ملاحظة (اختياري)</label>' +
      '<textarea id="taskNote" maxlength="400" placeholder="أي تفاصيل تساعدك">' + (task ? esc(task.note) : '') + '</textarea></div>' +
      '<div class="field"><label for="taskProject">المشروع</label>' +
      '<select id="taskProject">' + projOptions + '</select></div>' +
      dreamField +
      (hasKids
        ? '<p class="card-note">المهمة دي تحتها خطوات، فمش هينفع تتحول لخطوة تحت مهمة تانية.</p>'
        : '<div class="field"><label for="taskParent">تحت مهمة (اختياري)</label>' +
          '<select id="taskParent"></select></div>');

    openSheet({
      title: isNew ? 'مهمة جديدة' : 'تعديل المهمة',
      body: body,
      actions: [
        {
          label: isNew ? 'ضيف المهمة' : 'احفظ التعديل', kind: 'primary', keepOpen: true, onClick: function () {
            var name = $('#taskName').value.trim();
            if (!name) { toast('اكتب اسم المهمة الأول'); return; }
            var note = $('#taskNote').value.trim();
            var pid = $('#taskProject') ? ($('#taskProject').value || null) : null;
            var par = $('#taskParent') ? ($('#taskParent').value || null) : null;
            var did = $('#taskDream') ? ($('#taskDream').value || null) : null;
            var sid = ($('#taskStage') && did) ? ($('#taskStage').value || null) : null;
            if (isNew) {
              var t = {
                id: uid(), name: name, note: note, done: false, projectId: pid, parentId: par,
                dreamId: did, stageId: sid, createdAt: Date.now()
              };
              state.tasks.push(t);
              if (!state.ui.taskId) state.ui.taskId = t.id;
              toast(did ? 'اتضافت، وهتتحسب على حلمك' : 'اتضافت');
            } else {
              task.name = name;
              task.note = note;
              task.projectId = pid;
              if (!hasKids) task.parentId = par;
              task.dreamId = did;
              task.stageId = sid;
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
        var projSel = $('#taskProject', root);
        var parentSel = $('#taskParent', root);
        var dreamSel = $('#taskDream', root);
        var stageSel = $('#taskStage', root);

        function fillStages() {
          if (!stageSel) return;
          var d = dreamSel ? dreamById(dreamSel.value) : null;
          if (!d || !d.stages.length) {
            stageSel.innerHTML = '<option value="">من غير مرحلة</option>';
            stageSel.value = '';
            return;
          }
          stageSel.innerHTML = '<option value="">من غير مرحلة</option>' + d.stages.map(function (st) {
            return '<option value="' + esc(st.id) + '"' + (st.id === stageId ? ' selected' : '') + '>' + esc(st.title) + '</option>';
          }).join('');
          stageSel.value = stageId || '';
        }

        function fillParents() {
          if (!parentSel) return;
          var pid = projSel ? projSel.value : null;
          var options = ['<option value="">مهمة رئيسية</option>'];
          state.tasks.forEach(function (t) {
            if (t.projectId !== pid || t.parentId) return;
            if (task && t.id === task.id) return;
            options.push('<option value="' + esc(t.id) + '"' + (parentId === t.id ? ' selected' : '') + '>' + esc(t.name) + '</option>');
          });
          parentSel.innerHTML = options.join('');
          parentSel.value = parentId || '';
        }

        if (projSel) projSel.addEventListener('change', function () { parentId = null; fillParents(); });
        if (dreamSel) dreamSel.addEventListener('change', function () { stageId = null; fillStages(); });
        fillParents();
        fillStages();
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
        var sp = speciesOf(s.id);
        tile.className = 'plant-tile';
        tile.innerHTML = plantSvg(s) + '<span class="plant-when">' + num(s.minutes) + ' د</span>';
        tile.title = sp.name + ' · ' + (s.taskName || 'تركيز حر') + ' · ' + minutesLabel(s.minutes) + ' · ' + shortDate(s.endedAt);
        grid.appendChild(tile);
      });
    }

    var kindChips = [
      { id: 'seed', label: 'بذرة', hint: 'أقل من 10 د' },
      { id: 'sprout', label: 'برعم', hint: '10–24 د' },
      { id: 'young', label: 'شتلة', hint: '25–44 د' },
      { id: 'big', label: 'شجرة', hint: '45 د أو أكتر' }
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

    var thisMonth = monthMinutes(0);
    var lastMonth = monthMinutes(-1);
    var reasons = reasonStats(30);
    var mp = $('#monthPanel');
    if (mp) {
      var diff = thisMonth - lastMonth;
      var trend = lastMonth === 0
        ? 'أول شهر ليك هنا.'
        : (diff >= 0 ? 'أكتر من الشهر اللي فات بـ' + fmtDuration(diff) : 'أقل من الشهر اللي فات بـ' + fmtDuration(-diff));
      mp.innerHTML = '<div class="panel">' +
        '<div class="card-head"><h2 class="serif">الشهر</h2><span class="section-note">مقارنة بالشهر اللي فات</span></div>' +
        '<div class="stat-grid">' +
        statCell('الشهر ده', fmtDuration(thisMonth)) +
        statCell('الشهر اللي فات', fmtDuration(lastMonth)) +
        statCell('السلسلة', num(streak) + '<small>' + (streak === 1 ? 'يوم' : 'أيام') + '</small>') +
        '</div>' +
        '<p class="card-note">' + esc(trend) + '</p>' +
        (reasons.top
          ? '<p class="card-note">أكتر حاجة بتقطعك: <b>' + esc(reasons.top) + '</b> — ' + num(reasons.count) + ' من ' + num(reasons.total) + ' مرة في آخر ٣٠ يوم.</p>'
          : '') +
        '</div>';
    }

    var se = $('#statsEmpty');
    se.innerHTML = '';
    if (!state.sessions.length) {
      se.appendChild(emptyBlock('chart', 'أرقامك هتبان هنا', 'أول ما تخلص جلسة، هتلاقي وقتك وسلسلتك وشتلاتك في الصفحة دي.'));
    }
  }

  /* ----- quote, projects and review on the home screen ----- */

  function renderQuote() {
    var host = $('#quoteCard');
    if (!host) return;
    var q = quoteOfDay();
    host.innerHTML =
      '<div class="quote-card">' +
      '<div class="quote-top"><span class="quote-label">اقتباس النهاردة</span>' +
      '<span class="quote-ico">' + LEAF_ICON + '</span></div>' +
      '<p class="quote-text serif">' + esc(q.t) + '</p>' +
      '<div class="quote-by">' + esc(q.a) + '</div>' +
      '</div>';
  }

  function renderProjectsList() {
    var host = $('#projectList');
    if (!host) return;
    host.innerHTML = '';
    if (!state.projects.length) {
      host.appendChild(emptyBlock('folder', 'مفيش مشاريع لسه', 'المشروع بيلم المهام اللي ليها نفس الهدف، وتحته بتشوف ساعاته وتحليله لوحده.'));
      return;
    }
    state.projects.forEach(function (p) {
      var st = taskStats(p.id);
      var mins = projectMinutes(p.id);
      var pct = st.total ? Math.round((st.done / st.total) * 100) : 0;
      var card = document.createElement('button');
      card.type = 'button';
      card.className = 'proj-card';
      card.style.setProperty('--tone', toneOf(p.tone));
      card.innerHTML =
        '<span class="proj-emoji">' + iconSvg(p.icon) + '</span>' +
        '<span class="proj-main">' +
        '<span class="proj-name">' + esc(p.name) + (p.dream ? '<span class="dream-tag">حلم</span>' : '') + '</span>' +
        '<span class="proj-meta">' + (st.total ? num(st.done) + ' من ' + countLabel(st.total, 'مهمة واحدة', 'مهمتين', 'مهام', 'مهمة') : 'مفيش مهام') + ' · ' + (mins ? fmtDuration(mins) : 'مفيش ساعات') + '</span>' +
        '<span class="proj-bar"><i style="width:' + pct + '%"></i></span>' +
        '</span>' +
        '<span class="proj-go" aria-hidden="true">‹</span>';
      card.addEventListener('click', function () { openProject(p.id); });
      host.appendChild(card);
    });
  }

  function renderReviewCard() {
    var host = $('#reviewCard');
    if (!host) return;
    host.innerHTML = '';
    var r = reviewToday();
    var evening = new Date().getHours() >= 17 || r.minutes >= r.targetMin;
    if (!evening) return;
    var card = document.createElement('div');
    card.className = 'panel review-card';
    card.innerHTML =
      '<div class="score-head">' +
      '<div><div class="score-title serif">تقييم النهاردة</div><div class="score-date">' + esc(r.label) + '</div></div>' +
      '<div class="score-num"><b>' + num(r.score) + '</b><span>من 100</span></div>' +
      '</div>' +
      '<div class="bar"><i style="width:' + r.score + '%"></i></div>' +
      '<div class="score-line"><span>' + fmtDuration(r.minutes) + ' تركيز</span><span>الهدف ' + hoursLabel(r.targetMin) + '</span></div>' +
      (r.dreamMinutes ? '<div class="score-line"><span>' + esc(r.dreamName || 'حلمك') + '</span><span>' + fmtDuration(r.dreamMinutes) + ' على الحلم</span></div>' : '') +
      '<p class="review-advice">' + esc(r.advice) + '</p>' +
      '<button class="btn btn-ghost btn-block" type="button" id="reviewOpenBtn">افتح التقييم الكامل</button>';
    host.appendChild(card);
    $('#reviewOpenBtn', card).addEventListener('click', function () { setScreen('review'); });
  }

  /* ----- project screen ----- */

  function openProject(id) {
    state.ui.projectId = id;
    save();
    setScreen('project');
  }

  function statCell(label, value) {
    return '<div class="stat"><div class="stat-label">' + esc(label) + '</div><div class="stat-value">' + value + '</div></div>';
  }

  function startFocusOn(taskId) {
    if (state.active) { toast('في جلسة شغالة، اقفلها الأول'); return; }
    var t = taskById(taskId);
    if (!t) return;
    if (t.done) { toast('المهمة دي متعلمة خلصت'); return; }
    state.ui.taskId = t.id;
    state.ui.stagePick = null;
    state.ui.projectId = t.projectId || state.ui.projectId;
    save();
    setScreen('focus');
    startFocus();
  }

  function taskRow(t, opts) {
    opts = opts || {};
    var row = document.createElement('div');
    row.className = 'task' + (t.done ? ' done' : '') + (opts.sub ? ' is-sub' : '');
    var count = sessionsForTask(t.id);
    var subs = subTasks(t.id);
    var subDone = subs.filter(function (x) { return x.done; }).length;
    var proj = projectById(t.projectId);
    row.innerHTML =
      '<button class="check" type="button" aria-label="' + (t.done ? 'رجّع المهمة' : 'خلصت المهمة') + '">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7"/></svg></button>' +
      '<div class="task-body">' +
      '<div class="task-name">' + esc(t.name) + '</div>' +
      (t.note ? '<div class="task-note">' + esc(t.note) + '</div>' : '') +
      dreamLineHtml(t) +
      '<div class="task-meta">' +
      (count ? '<span class="chip accent">' + fmtDuration(taskMinutes(t.id)) + '</span>' : '<span class="chip">لسه مفيش جلسات</span>') +
      (subs.length ? '<span class="chip">' + num(subDone) + ' من ' + countLabel(subs.length, 'خطوة واحدة', 'خطوتين', 'خطوات', 'خطوة') + '</span>' : '') +
      (opts.showProject && proj ? '<span class="chip">' + esc(proj.name) + '</span>' : '') +
      '</div></div>' +
      '<button class="task-play" type="button" aria-label="ابدأ جلسة على المهمة">' + PLAY_ICON + '</button>' +
      '<button class="task-more" type="button" aria-label="خيارات المهمة">' + MORE_ICON + '</button>';

    $('.check', row).addEventListener('click', function () {
      t.done = !t.done;
      save();
      renderAll();
      if (t.done) toast('خلصت «' + t.name + '»');
    });
    $('.task-play', row).addEventListener('click', function () { startFocusOn(t.id); });
    $('.task-more', row).addEventListener('click', function () { openTaskMenu(t); });
    $('.task-name', row).addEventListener('click', function () { openTaskEditor(t); });
    return row;
  }

  function renderProject() {
    var host = $('#projectView');
    if (!host) return;
    var p = projectById(state.ui.projectId);
    if (!p) {
      host.innerHTML = '<button class="back-chip" type="button" id="projBack">‹ المشاريع</button>';
      host.appendChild(emptyBlock('folder', 'المشروع مش موجود', 'يمكن اتمسح. ارجع واختار مشروع تاني.'));
      $('#projBack', host).addEventListener('click', function () { setScreen('focus'); });
      return;
    }
    var st = taskStats(p.id);
    var mins = projectMinutes(p.id);
    var sessions = projectSessions(p.id).length;
    var days = weekDays(function (s) { return sessionProject(s) === p.id; });
    var weekMin = days.reduce(function (sum, d) { return sum + d.min; }, 0);
    var allWeek = weekDays().reduce(function (sum, d) { return sum + d.min; }, 0);
    var share = allWeek > 0 ? Math.round((weekMin / allWeek) * 100) : 0;

    host.innerHTML =
      '<button class="back-chip" type="button" id="projBack">‹ المشاريع</button>' +
      '<div class="panel">' +
      '<div class="proj-hero">' +
      '<span class="proj-emoji" style="--tone:' + toneOf(p.tone) + '">' + iconSvg(p.icon) + '</span>' +
      '<div class="hero-body">' +
      '<div class="hero-name">' + esc(p.name) + '</div>' +
      '<div class="hero-sub">' + (p.dream ? 'من مشاريع حلمك · ' : '') +
      (st.total ? num(st.done) + ' من ' + countLabel(st.total, 'مهمة واحدة', 'مهمتين', 'مهام', 'مهمة') + ' خلصت' : 'لسه مفيش مهام') + '</div>' +
      '</div>' +
      '<button class="task-more" type="button" id="projMore" aria-label="خيارات المشروع">' + MORE_ICON + '</button>' +
      '</div></div>' +
      '<div class="stat-grid">' +
      statCell('ساعات التركيز', fmtShort(mins)) +
      statCell('الجلسات', num(sessions)) +
      statCell('المهام اللي خلصت', num(st.done) + ' من ' + num(st.total)) +
      statCell('من تركيز الأسبوع', num(share) + '%') +
      '</div>' +
      '<div class="panel">' +
      '<div class="card-head"><h2 class="serif">ساعاته آخر 7 أيام</h2>' +
      '<span class="section-note">' + (weekMin ? fmtDuration(weekMin) : 'مفيش') + '</span></div>' +
      '<div class="chart">' + weekChartHtml(days) + '</div>' +
      '</div>' +
      '<div class="section-head"><h2 class="serif">المهام</h2>' +
      '<button class="section-link" type="button" id="projAddTask">مهمة جديدة</button></div>' +
      '<div class="stack" id="projTaskList"></div>';

    var list = $('#projTaskList', host);
    var tops = topTasks(p.id);
    if (!tops.length) {
      list.appendChild(emptyBlock('list', 'مفيش مهام في المشروع ده', 'ضيف أول مهمة، وتحتها تقدر تضيف خطوات صغيرة.'));
    }
    tops.forEach(function (t) {
      list.appendChild(taskRow(t, {}));
      subTasks(t.id).forEach(function (s) { list.appendChild(taskRow(s, { sub: true })); });
    });

    $('#projBack', host).addEventListener('click', function () { setScreen('focus'); });
    $('#projMore', host).addEventListener('click', function () { openProjectMenu(p); });
    $('#projAddTask', host).addEventListener('click', function () { openTaskEditor(null, { projectId: p.id }); });
  }

  function openProjectMenu(p) {
    var st = taskStats(p.id);
    openSheet({
      title: p.name,
      body: '<p>' + (st.total
        ? num(st.total) + ' مهمة في المشروع، و' + fmtDuration(projectMinutes(p.id)) + ' تركيز عليه.'
        : 'لسه مفيش مهام ولا جلسات في المشروع.') + '</p>',
      actions: [
        { label: 'تعديل المشروع', kind: 'ghost', onClick: function () { setTimeout(function () { openProjectEditor(p); }, 60); } },
        {
          label: p.dream ? 'شيله من مشاريع حلمي' : 'علّمه كمشروع حلم', kind: 'ghost', onClick: function () {
            p.dream = !p.dream;
            save();
            renderAll();
            toast(p.dream ? 'بقى من مشاريع حلمك' : 'شيلته من مشاريع حلمك');
          }
        },
        { label: 'مسح المشروع', kind: 'danger', onClick: function () { setTimeout(function () { confirmDeleteProject(p); }, 60); } },
        { label: 'إلغاء', kind: 'ghost' }
      ]
    });
  }

  function confirmDeleteProject(p) {
    var doomed = tasksInProject(p.id);
    openSheet({
      title: 'هتمسح «' + p.name + '»؟',
      body: (doomed.length ? num(doomed.length) + ' مهمة هتتمسح معاه. ' : '') + 'الجلسات اللي سجلتها هتفضل في الجنينة وأرقامك.',
      actions: [
        {
          label: 'امسح المشروع', kind: 'danger', onClick: function () {
            var gone = {};
            doomed.forEach(function (t) { gone[t.id] = true; });
            state.projects = state.projects.filter(function (x) { return x.id !== p.id; });
            state.tasks = state.tasks.filter(function (t) { return !gone[t.id]; });
            if (state.ui.projectId === p.id) state.ui.projectId = null;
            if (gone[state.ui.taskId]) state.ui.taskId = null;
            save();
            setScreen('focus');
            renderAll();
            toast('اتمسح');
          }
        },
        { label: 'إلغاء', kind: 'ghost' }
      ]
    });
  }

  function openProjectEditor(project) {
    var isNew = !project;
    var draft = {
      icon: project ? project.icon : ICON_ORDER[0],
      tone: project ? project.tone : 0
    };
    var body =
      '<div class="field"><label for="projName">اسم المشروع</label>' +
      '<input id="projName" type="text" maxlength="60" placeholder="مثال: شغل المحاسبة" value="' + (project ? esc(project.name) : '') + '"></div>' +
      '<div class="field"><label>الرمز</label><div class="emoji-pick" id="emojiPick">' +
      ICON_ORDER.map(function (id) {
        return '<button type="button" data-icon="' + id + '" class="' + (draft.icon === id ? 'on' : '') + '">' + iconSvg(id) + '</button>';
      }).join('') + '</div></div>' +
      '<div class="field"><label>اللون</label><div class="tone-pick" id="tonePick">' +
      Array.apply(null, Array(TONE_COUNT)).map(function (x, i) {
        return '<button type="button" data-tone="' + i + '" class="' + (draft.tone === i ? 'on' : '') +
          '" style="--tone:' + toneOf(i) + '" aria-label="لون ' + (i + 1) + '"></button>';
      }).join('') + '</div></div>' +
      '<div class="sheet-row"><div class="row-label"><b>من مشاريع حلمي</b>' +
      '<span>بيتحسب في نسبة «أقرب لحلمي» في تقييم آخر اليوم</span></div>' +
      '<label class="switch"><input type="checkbox" id="projDream"' + (project && project.dream ? ' checked' : '') +
      ' aria-label="من مشاريع حلمي"><i></i></label></div>';

    openSheet({
      title: isNew ? 'مشروع جديد' : 'تعديل المشروع',
      body: body,
      actions: [
        {
          label: isNew ? 'ضيف المشروع' : 'احفظ التعديل', kind: 'primary', keepOpen: true, onClick: function () {
            var name = $('#projName').value.trim();
            if (!name) { toast('اكتب اسم المشروع'); return; }
            var dream = $('#projDream').checked;
            save();
            closeSheet();
            if (isNew) {
              var p = {
                id: uid(), name: name, icon: draft.icon, tone: draft.tone,
                dream: dream, createdAt: Date.now()
              };
              state.projects.push(p);
              state.ui.projectId = p.id;
              save();
              setScreen('project');
              renderAll();
              toast('المشروع اتضاف');
              return;
            }
            project.name = name;
            project.icon = draft.icon;
            project.tone = draft.tone;
            project.dream = dream;
            save();
            renderAll();
            toast('اتحفظ');
          }
        },
        { label: 'إلغاء', kind: 'ghost' }
      ],
      onMount: function (root) {
        var ep = $('#emojiPick', root);
        var tp = $('#tonePick', root);
        if (ep) {
          $$('button', ep).forEach(function (b) {
            b.addEventListener('click', function () {
              draft.icon = b.getAttribute('data-icon');
              $$('button', ep).forEach(function (x) { x.classList.toggle('on', x === b); });
            });
          });
        }
        if (tp) {
          $$('button', tp).forEach(function (b) {
            b.addEventListener('click', function () {
              draft.tone = parseInt(b.getAttribute('data-tone'), 10) || 0;
              $$('button', tp).forEach(function (x) { x.classList.toggle('on', x === b); });
            });
          });
        }
        setTimeout(function () { var i = $('#projName', root); if (i) i.focus(); }, 220);
      }
    });
  }

  /* ----- daily review screen ----- */

  function renderReview() {
    var host = $('#reviewView');
    if (!host) return;
    var r = reviewToday();
    var q = quoteOfDay();
    var now = new Date();
    var away = awayLabel(r.awaySeconds);
    var rest = r.minutes - r.dreamMinutes;
    var active = activeDream();

    var exitsPanel = '';
    if (r.exits) {
      exitsPanel = '<div class="panel warn-panel">' +
        '<div class="card-head"><h2 class="serif">خرجت من التطبيق</h2>' +
        '<span class="section-note">' + countLabel(r.exits, 'مرة واحدة', 'مرتين', 'مرات', 'مرة') + '</span></div>' +
        '<p class="card-note" style="margin-bottom:0">مجموع ' + away + ' كنت بره التطبيق وأنت في جلسة تركيز. ' +
        'الجلسة بتعدّ لوحدها، بس تركيزك مش بيعدّ. لو الشاشة بتقفل كتير، سيب التليفون جانبك وشاشته مفتوحة.</p>' +
        '</div>';
    }

    var dreamNote;
    if (r.dreamMinutes) {
      dreamNote = 'الشغل اللي على حلمك بيتحسب لوحده من المهام اللي حددتها على الحلم أو على مرحلة.' +
        (active ? ' لو بدأت جلسة من غير مهمة، بتتحسب على حلمك النشط: «' + esc(dreamFull(active)) + '».' : '');
    } else {
      dreamNote = active
        ? 'لسه مفيش جلسة متحسبة على حلم النهاردة. ابدأ جلسة من غير مهمة وهتتحسب على حلمك النشط: «' + esc(dreamFull(active)) + '»، أو حدّد مهامك على الحلم من تاب المهام.'
        : 'لسه مفيش حلم في جروف. اكتب حلمك من تاب «حلمي»، وبعدها كل جلسة هتتحسب عليه.';
    }

    host.innerHTML =
      '<button class="back-chip" type="button" id="reviewBack">‹ التركيز</button>' +
      '<div class="panel">' +
      '<div class="score-head">' +
      '<div><div class="score-title serif">تقييم النهاردة</div>' +
      '<div class="score-date">' + esc(AR_DAYS[now.getDay()] + ' ' + now.getDate() + ' ' + AR_MONTHS[now.getMonth()]) + '</div></div>' +
      '<div class="score-num"><b>' + num(r.score) + '</b><span>من 100</span></div>' +
      '</div>' +
      '<div class="bar"><i style="width:' + r.score + '%"></i></div>' +
      '<div class="score-line"><span>' + fmtDuration(r.minutes) + ' تركيز</span><span>الهدف ' + hoursLabel(r.targetMin) + '</span></div>' +
      (r.dreamName ? '<div class="score-line"><span>أغلب وقتك على «' + esc(r.dreamName) + '»</span><span>' + fmtDuration(r.dreamMinutes) + '</span></div>' : '') +
      '<div class="score-label">' + esc(r.label) + '</div>' +
      '<p class="review-advice">' + esc(r.advice) + '</p>' +
      '</div>' +
      '<div class="panel">' +
      '<div class="card-head"><h2 class="serif">أقرب لحلمك</h2>' +
      '<span class="section-note">' + num(r.dreamShare) + '%</span></div>' +
      '<div class="split-bar">' +
      '<i class="dream" style="width:' + r.dreamShare + '%"></i>' +
      '<i class="rest" style="width:' + (100 - r.dreamShare) + '%"></i>' +
      '</div>' +
      '<div class="split-legend">' +
      '<span><i style="background:var(--sage)"></i>' + (r.dreamName ? esc(r.dreamName) : 'حلمك') + ' · ' + (r.dreamMinutes ? fmtDuration(r.dreamMinutes) : 'مفيش') + '</span>' +
      '<span><i style="background:var(--ink-3)"></i>باقي الشغل · ' + (rest > 0 ? fmtDuration(rest) : 'مفيش') + '</span>' +
      '</div>' +
      '<p class="card-note" style="margin-top:12px;margin-bottom:0">' + dreamNote + '</p>' +
      '</div>' +
      exitsPanel +
      '<div class="quote-card">' +
      '<div class="quote-top"><span class="quote-label">اقتباس النهاردة</span>' +
      '<span class="quote-ico">' + LEAF_ICON + '</span></div>' +
      '<p class="quote-text serif">' + esc(q.t) + '</p>' +
      '<div class="quote-by">' + esc(q.a) + '</div>' +
      '</div>' +
      '<p class="footnote">هدف التركيز اليومي ' + hoursLabel(r.targetMin) + '، وتقدر تغيّره من الإعدادات.</p>';

    $('#reviewBack', host).addEventListener('click', function () { setScreen('focus'); });
  }
  /* ----- leaving the app in the middle of a session ----- */

  var EXIT_MS = 60000;
  var hiddenAt = null;
  var hiddenInFocus = false;

  function awayLabel(secs) {
    if (secs < 60) return 'أقل من دقيقة';
    var m = Math.round(secs / 60);
    if (m === 1) return 'دقيقة واحدة';
    if (m === 2) return 'دقيقتين';
    return fmtDuration(m);
  }

  function showExitLine(secs) {
    var line = 'قفلت الشاشة ' + awayLabel(secs) + ' وأنت في جلسة تركيز. الجلسة بتعدّ لوحدها، بس تركيزك لأ.';
    var el = sessionNode('sessionWarn');
    var inView = inFocusSession() && sessionNode('sessionView') && !sessionNode('sessionView').hidden;
    if (el && inView) {
      el.textContent = line;
      el.hidden = false;
      el.classList.add('on');
      clearTimeout(el.exitTimer);
      el.exitTimer = setTimeout(function () {
        el.classList.remove('on');
        setTimeout(function () { el.hidden = true; }, 300);
      }, 9000);
      return;
    }
    toast(line);
  }

  function logExit(awayMs) {
    var secs = clamp(Math.round(awayMs / 1000), 1, 86400);
    state.exits.push({ id: uid(), at: Date.now(), seconds: secs });
    if (state.exits.length > 400) state.exits = state.exits.slice(-400);
    save();
    showExitLine(secs);
    renderReviewCard();
    renderReview();
  }

  /* ----- settings ----- */

  var ROW_DEFS = [
    { key: 'sessionMin', label: 'طول الجلسة', hint: 'الدقايق اللي بتركّز فيها', min: 5, max: 90, step: 5, unit: 'د' },
    { key: 'breakMin', label: 'طول الراحة', hint: 'الوقت اللي بترتاح فيه بين الجلسات', min: 1, max: 30, step: 1, unit: 'د' },
    { key: 'autoBreak', label: 'ابدأ الراحة أوتوماتيك', hint: 'أول ما الجلسة تخلص', toggle: true },
    { key: 'sound', label: 'الصوت', hint: 'نغمة لما الجلسة أو الراحة تخلص', toggle: true },
    { key: 'dailyGoal', label: 'هدفك اليومي', hint: 'عدد الجلسات في اليوم', min: 1, max: 12, step: 1, unit: 'جلسة' },
    { key: 'dayGoalMin', label: 'هدف التركيز اليومي', hint: 'الساعات اللي بيتحاسب عليها تقييم آخر اليوم', min: 60, max: 720, step: 60, unit: 'س', hours: true }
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
          '<output>' + (def.hours ? hoursLabel(value) : num(value) + ' ' + esc(def.unit)) + '</output>' +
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
            if (def.key === 'dayGoalMin') { renderFocus(); renderReview(); }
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
      chart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20V11M12 20V4M19 20v-6"/></svg>',
      folder: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 7.5h6l1.8 2.4h9.2v9.6H3.5z"/><path d="M3.5 7.5V5.4h5.2"/></svg>'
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
      version: 5,
      exportedAt: new Date().toISOString(),
      settings: state.settings,
      projects: state.projects,
      tasks: state.tasks,
      sessions: state.sessions,
      exits: state.exits,
      active: state.active,
      dreams: state.dreams,
      activeDreamId: state.activeDreamId,
      dreamAsk: state.dreamAsk,
      dream: activeDream()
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
              ensureActiveDream();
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

    var addProj = $('#addProjectBtn');
    if (addProj) addProj.addEventListener('click', function () { openProjectEditor(null); });

    var openRev = $('#openReviewBtn');
    if (openRev) openRev.addEventListener('click', function () { setScreen('review'); });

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

    var weekBtn = $('#openWeekBtn');
    if (weekBtn) weekBtn.addEventListener('click', function () { setScreen('week'); });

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
      if (document.hidden) {
        hiddenAt = Date.now();
        hiddenInFocus = inFocusSession();
        return;
      }
      var away = hiddenAt ? Date.now() - hiddenAt : 0;
      var wasFocus = hiddenInFocus;
      hiddenAt = null;
      hiddenInFocus = false;
      var a = state.active;
      if (a && !a.pausedAt && a.endsAt <= Date.now()) { stopTick(); finishActive(); }
      else { updateTimerUI(); if (state.active) startTick(); }
      if (wasFocus && away >= EXIT_MS) logExit(away);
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

  function bindSessionView() {
    var view = sessionNode('sessionView');
    var toggle = sessionNode('sessionToggle');
    var end = sessionNode('sessionEnd');
    if (view) {
      view.addEventListener('pointerdown', function () { showSessionControls(); });
      view.addEventListener('touchstart', function () { showSessionControls(); }, { passive: true });
    }
    if (toggle) toggle.addEventListener('click', function () {
      if (state.active && state.active.pausedAt) resumeActive();
      else pauseActive();
    });
    if (end) end.addEventListener('click', confirmAbandon);
    document.addEventListener('fullscreenchange', function () {
      /* he swiped out of fullscreen mid session: the timer keeps running and the view stays usable */
      syncSessionView();
    });
  }

  function init() {
    importNativeSessions();
    applyTheme();
    bindChrome();
    bindSessionView();
    bindFullscreen();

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
    startQuoteRefresh();
  }

  window.addEventListener('focus', function () {
    importNativeSessions();
    renderAll();
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
