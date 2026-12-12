/* RetroRig shared helpers (/rr.js). Load in <head> without defer: it sets the theme before first paint.
   window.RR: $, $$, esc, api, post, poll, toast, haptic, sheet, confirm, icon, battery, thumb, ago, dur,
   skel, empty, fail, seg, confetti, count, theme, nav, reduced. Plain ES2019, no dependencies. */
(function (w, d) {
 'use strict';
 var RR = w.RR = {};
 var store = RR.store = {
  get: function (k, def) { try { var v = localStorage.getItem(k); return v == null ? def : v; } catch (e) { return def; } },
  set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
 };
 var mm = function (q) { return w.matchMedia ? w.matchMedia(q) : { matches: false, addListener: function () {} }; };
 RR.reduced = mm('(prefers-reduced-motion: reduce)').matches;

 /* ---------- theme (runs immediately) ---------- */
 var darkQ = mm('(prefers-color-scheme: dark)');
 function applyTheme() {
  var t = store.get('rr-theme', 'system'), r = d.documentElement, qm = /[?&]theme=(light|dark)/.exec(location.search);
  if (qm) t = qm[1];
  if (t === 'light' || t === 'dark') r.setAttribute('data-theme', t); else r.removeAttribute('data-theme');
  var dark = t === 'dark' || (t !== 'light' && darkQ.matches);
  var m = d.querySelector('meta[name=theme-color]');
  if (!m && d.head) { m = d.createElement('meta'); m.name = 'theme-color'; d.head.appendChild(m); }
  if (m) m.setAttribute('content', dark ? '#a81d16' : '#c8231b');
 }
 RR.theme = { get: function () { return store.get('rr-theme', 'system'); }, set: function (t) { store.set('rr-theme', t); applyTheme(); } };
 applyTheme();
 if (darkQ.addEventListener) darkQ.addEventListener('change', applyTheme); else if (darkQ.addListener) darkQ.addListener(applyTheme);

 /* ---------- basics ---------- */
 RR.$ = function (s, r) { return (r || d).querySelector(s); };
 RR.$$ = function (s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); };
 var esc = RR.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
 RR.plural = function (n, word, many) { return n + ' ' + (n === 1 ? word : (many || word + 's')); };
 RR.dur = function (m) { m = Math.round(m || 0); if (m < 60) return m + ' min'; var h = Math.floor(m / 60), r = m % 60; return h + ' h' + (r ? ' ' + r + ' min' : ''); };
 RR.clock = function (sec) { sec = Math.max(0, Math.floor(sec)); var h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, s = sec % 60, p = function (n) { return (n < 10 ? '0' : '') + n; }; return (h ? h + ':' + p(m) : m) + ':' + p(s); };
 /* parse "yyyy-MM-dd HH:mm", "yyyy-MM-dd", ISO, or "HH:mm" (today) as local time */
 RR.date = function (s) {
  if (!s) return null; if (s instanceof Date) return s; s = String(s);
  var m = s.match(/^(\d{4})-(\d\d)-(\d\d)(?:[ T](\d\d):(\d\d)(?::(\d\d))?)?/);
  if (m && !/[zZ]|[+-]\d\d:?\d\d$/.test(s)) return new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0));
  m = s.match(/^(\d\d?):(\d\d)$/); if (m) { var t = new Date(); t.setHours(+m[1], +m[2], 0, 0); return t; }
  var x = new Date(s.replace(/(\.\d{3})\d+/, '$1')); return isNaN(x) ? null : x;
 };
 RR.ago = function (s) {
  var t = RR.date(s); if (!t) return s ? String(s) : '';
  var sec = (Date.now() - t.getTime()) / 1000, day = 86400;
  if (sec < 45) return 'just now';
  if (sec < 3600) return Math.round(sec / 60) + ' min ago';
  var today = new Date(); today.setHours(0, 0, 0, 0);
  var dd = Math.round((today - new Date(t.getFullYear(), t.getMonth(), t.getDate())) / (day * 1000));
  if (dd <= 0) return Math.round(sec / 3600) + ' h ago';
  if (dd === 1) return 'yesterday';
  if (dd < 7) return dd + ' days ago';
  return t.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: t.getFullYear() === today.getFullYear() ? undefined : 'numeric' });
 };

 /* ---------- icons ---------- */
 var I = {
  back: 'M15 18l-6-6 6-6', next: 'M9 18l6-6-6-6', down: 'M6 9l6 6 6-6', menu: 'M4 7h16M4 12h16M4 17h16',
  x: 'M18 6L6 18M6 6l12 12', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', check: 'M20 6L9 17l-5-5',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4', play: 'F:M8 5.2v13.6a1 1 0 0 0 1.5.86l11.2-6.8a1 1 0 0 0 0-1.72L9.5 4.34A1 1 0 0 0 8 5.2z',
  pad: 'M7 7h10a5 5 0 0 1 5 5v1.2a3.8 3.8 0 0 1-6.9 2.2L14 14h-4l-1.1 1.4A3.8 3.8 0 0 1 2 13.2V12a5 5 0 0 1 5-5zM7.5 10v4M5.5 12h4M15.5 11h.01M17.5 13h.01',
  queue: 'M4 6h12M4 12h12M4 18h8M18 15v6M15 18h6', tv: 'M4 5h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM8 21h8',
  btns: 'M12 3.5a2.3 2.3 0 1 1 0 4.6 2.3 2.3 0 0 1 0-4.6zM12 15.9a2.3 2.3 0 1 1 0 4.6 2.3 2.3 0 0 1 0-4.6zM5.8 9.7a2.3 2.3 0 1 1 0 4.6 2.3 2.3 0 0 1 0-4.6zM18.2 9.7a2.3 2.3 0 1 1 0 4.6 2.3 2.3 0 0 1 0-4.6z',
  more: 'M5 4h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM15 4h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM5 14h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1zM15 14h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1z',
  dice: 'M6 3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zM8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01',
  trophy: 'M8 4h8v6a4 4 0 0 1-8 0zM8 6H5v1a3 3 0 0 0 3 3M16 6h3v1a3 3 0 0 1-3 3M12 14v3M8 21h8M9.5 17h5l.5 4h-6z',
  camera: 'M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1zM12 10a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z',
  film: 'M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM8 4v16M16 4v16M4 9h4M4 15h4M16 9h4M16 15h4',
  book: 'M5 4.5A1.5 1.5 0 0 1 6.5 3H20v15H6.5A1.5 1.5 0 0 0 5 19.5zM5 19.5A1.5 1.5 0 0 0 6.5 21H20M9 7h7',
  news: 'M4 4h13v15a1 1 0 0 0 1 1H6a2 2 0 0 1-2-2zM17 8h3v11a1 1 0 0 1-2 0M8 8h5M8 12h5M8 16h3',
  spark: 'M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z',
  info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5M12 8h.01', alert: 'M10.3 4.2L2.6 18a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0zM12 10v4M12 17h.01',
  flame: 'M12 3c.8 3 5 5.2 5 10a5 5 0 0 1-10 0c0-2.2 1.2-3.8 2.3-4.8.1 2 1 3.1 2.2 3.3C11.3 9 10.6 6 12 3z',
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2', user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 21a7.5 7.5 0 0 1 15 0',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3', power: 'M12 3v8M6.3 6.6a8 8 0 1 0 11.4 0',
  voldown: 'M4 9h4l5-4v14l-5-4H4zM17 12h4', volup: 'M4 9h4l5-4v14l-5-4H4zM17 12h4M19 10v4', mute: 'M4 9h4l5-4v14l-5-4H4zM17 9.5l5 5M22 9.5l-5 5',
  input: 'M3 12h11M10 8l4 4-4 4M14 4h5a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-5', moon: 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z',
  pulse: 'M3 12h4l2-5 4 10 2-5h6', sliders: 'M4 6h9M17 6h3M15 4v4M4 12h3M11 12h9M9 10v4M4 18h11M19 18h1M17 16v4',
  share: 'M12 3v12M8 7l4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7', download: 'M12 3v12M8 11l4 4 4-4M5 21h14',
  refresh: 'M20 11a8 8 0 0 0-14.9-3M4 4v4h4M4 13a8 8 0 0 0 14.9 3M20 20v-4h-4', undo: 'M9 14L4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3',
  save: 'M5 3h11l4 4v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM8 3v5h7V3M7 21v-7h10v7', load: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v1M3 7v11l3.2-7.5A1 1 0 0 1 7.1 10H21l-3 8.4a1 1 0 0 1-.9.6H4a1 1 0 0 1-1-1',
  reset: 'M3 12a9 9 0 1 0 2.6-6.4M3 4v5h5', quit: 'M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h5M15 8l4 4-4 4M19 12H9', resume: 'F:M8 5.2v13.6a1 1 0 0 0 1.5.86l11.2-6.8a1 1 0 0 0 0-1.72L9.5 4.34A1 1 0 0 0 8 5.2z',
  star: 'F:M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z', ext: 'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5',
  home: 'M3 11l9-7 9 7M5 9.5V20h5v-6h4v6h5V9.5', up: 'M6 15l6-6 6 6', pause: 'F:M7 5h3.5v14H7zM13.5 5H17v14h-3.5z', rew: 'F:M11.5 6v12L3 12zM21 6v12l-8.5-6z', ff: 'F:M12.5 6v12l8.5-6zM3 6v12l8.5-6z',
  print: 'M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z', left: 'M19 12H5M11 18l-6-6 6-6', right: 'M5 12h14M13 6l6 6-6 6',
  music: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z', skipn: 'F:M6 5.5l9 6.5-9 6.5zM16 5h2.2v14H16z', skipp: 'F:M18 5.5L9 12l9 6.5zM5.8 5H8v14H5.8z',
  rec: 'F:M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14z', coin: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v10M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .8-3 2s1.2 1.8 3 2 3 .8 3 2-1.3 2-3 2c-1.4 0-2.6-.6-3-1.6',
  wand: 'M15 4V2M15 10V8M11 6H9M21 6h-2M17.8 3.2L19 2M17.8 8.8L19 10M3 21l9-9', heart: 'M12 20s-7.5-4.6-7.5-10A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 7.5 3c0 5.4-7.5 10-7.5 10z',
  drive: 'M3 14l2.5-8h13L21 14M3 14h18v5H3zM7 16.5h.01', wifi: 'M2 9a15 15 0 0 1 20 0M5.5 12.5a10 10 0 0 1 13 0M9 16a5 5 0 0 1 6 0M12 19.5h.01', copy: 'M9 9h11v11H9zM5 15H4V4h11v1'
 };
 RR.icon = function (n, cls) {
  var p = I[n] || I.info, f = p.indexOf('F:') === 0;
  return '<svg class="ic' + (f ? ' f' : '') + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="' + (f ? p.slice(2) : p) + '"/></svg>';
 };
 RR.icons = function (root) { RR.$$('i[data-i]', root).forEach(function (el) { el.outerHTML = RR.icon(el.getAttribute('data-i'), el.className); }); };
 /* battery glyph for XInput levels: full, medium, low, empty, wired, off, unknown */
 RR.battery = function (lvl) {
  var n = { full: 3, medium: 2, low: 1, empty: 0 }[lvl];
  if (lvl === 'wired') return '<svg class="ic ic-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3v5M15 3v5M7 8h10v3a5 5 0 0 1-10 0zM12 16v5"/></svg>';
  var bars = ''; for (var i = 0; i < 3; i++) bars += '<rect x="' + (5 + i * 4.3) + '" y="9" width="3.3" height="6" rx=".6" style="fill:currentColor;stroke:none;opacity:' + (n != null && i < n ? 1 : .18) + '"/>';
  return '<svg class="ic ic-sm" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="7" width="16" height="10" rx="2.2"/><path d="M21 10.5v3"/>' + (n == null ? '<path d="M8.5 12h6" style="opacity:.5"/>' : bars) + '</svg>';
 };

 /* ---------- art thumbnails ---------- */
 RR.hue = function (s) { var h = 0; s = String(s || ''); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360; return h; };
 RR.initials = function (t) { var w = String(t || '?').replace(/^(the|a|an)\s+/i, '').replace(/[^A-Za-z0-9 ]/g, ' ').trim().split(/\s+/); return ((w[0] || '?')[0] + (w[1] ? w[1][0] : (w[0] || '')[1] || '')).toUpperCase(); };
 var PL = { 'Super Nintendo Entertainment System': 'SNES', 'Nintendo Entertainment System': 'NES', 'Nintendo 64': 'N64', 'Sony Playstation': 'PlayStation', 'Sony Playstation 2': 'PS2', 'Sony PSP': 'PSP', 'Sega Genesis': 'Genesis', 'Sega Master System': 'Master System', 'Nintendo Game Boy': 'Game Boy', 'Nintendo Game Boy Color': 'Game Boy Color', 'Nintendo Game Boy Advance': 'GBA', 'Nintendo GameCube': 'GameCube', 'Nintendo DS': 'DS', 'Sega Dreamcast': 'Dreamcast', 'Sega Saturn': 'Saturn', 'NEC TurboGrafx-16': 'TurboGrafx-16' };
 RR.plat = function (p) { return PL[p] || p || ''; };
 RR.art = function (id, type) { return '/api/art?id=' + encodeURIComponent(id) + '&type=' + (type || 'box'); };
 RR.thumb = function (id, title, platform, cls) {
  return '<span class="thumb' + (cls ? ' ' + cls : '') + '" style="--h:' + RR.hue(platform || title) + '"><span class="thumb-ph">' + esc(RR.initials(title)) + '</span>' +
   (id ? '<img alt="" loading="lazy" decoding="async" src="' + RR.art(id) + '" onload="this.classList.add(\'ok\')" onerror="this.remove()">' : '') + '</span>';
 };

 /* ---------- connection status ---------- */
 var fails = 0, connState = 'live';
 function conn(ok) {
  fails = ok ? 0 : fails + 1;
  var s = ok ? 'live' : fails >= 3 ? 'off' : 'retry';
  if (s === connState) return; connState = s;
  RR.$$('[data-conn]').forEach(paintConn);
  try { d.dispatchEvent(new CustomEvent('rr:conn', { detail: s })); } catch (e) {}
 }
 function paintConn(el) { el.setAttribute('data-state', connState); el.innerHTML = '<i></i>' + (connState === 'live' ? 'Live' : connState === 'retry' ? 'Reconnecting' : 'Offline'); el.title = connState === 'off' ? 'Cannot reach the rig. Is this phone on the home Wi-Fi?' : ''; }
 RR.conn = function () { return connState; };

 /* ---------- API ---------- */
 RR.api = function (path, opt) {
  opt = opt || {};
  var o = { method: opt.method || (opt.body !== undefined ? 'POST' : 'GET'), headers: {}, cache: 'no-store' }, t, ctl = w.AbortController ? new AbortController() : null;
  if (opt.body !== undefined) { o.headers['Content-Type'] = 'application/json'; o.body = typeof opt.body === 'string' ? opt.body : JSON.stringify(opt.body); }
  if (ctl) { o.signal = ctl.signal; t = setTimeout(function () { ctl.abort(); }, opt.timeout || 12000); }
  return fetch(path, o).then(function (r) {
   clearTimeout(t); conn(true);
   return r.text().then(function (txt) {
    var j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e) {}
    if (!r.ok || (j && j.error && !opt.raw)) { var er = new Error((j && j.error) || ('The rig answered ' + r.status)); er.status = r.status; er.data = j; throw er; }
    return j;
   });
  }, function () { clearTimeout(t); conn(false); var er = new Error('Cannot reach the rig'); er.network = true; throw er; });
 };
 RR.post = function (p, b) { return RR.api(p, { method: 'POST', body: b || {} }); };

 /* poll(fn, ms): runs now, then every ms while the tab is visible. Returns {now, stop, start} */
 RR.poll = function (fn, ms, opt) {
  var id = null, stopped = false, busy = false;
  function tick() { if (busy) return; busy = true; Promise.resolve().then(fn).catch(function () {}).then(function () { busy = false; }); }
  function on() { if (!id && !stopped) id = setInterval(tick, ms); }
  function off() { clearInterval(id); id = null; }
  d.addEventListener('visibilitychange', function () { if (d.hidden) off(); else if (!stopped) { tick(); on(); } });
  w.addEventListener('online', function () { if (!stopped) tick(); });
  if (!(opt && opt.lazy)) tick();
  if (!d.hidden) on();
  return { now: tick, stop: function () { stopped = true; off(); }, start: function () { stopped = false; tick(); on(); } };
 };

 /* ---------- haptics + toasts ---------- */
 RR.haptic = function (k) {
  if (store.get('rr-haptics', 'on') === 'off' || !navigator.vibrate) return;
  try { navigator.vibrate({ tap: 8, ok: [10, 40, 16], err: [35, 50, 35], pop: 14, spin: 5, win: [12, 30, 12, 30, 40] }[k] || 8); } catch (e) {}
 };
 var tw = null;
 RR.toast = function (msg, o) {
  o = o || {};
  if (!tw) { tw = d.createElement('div'); tw.className = 'toasts'; tw.setAttribute('role', 'status'); tw.setAttribute('aria-live', 'polite'); d.body.appendChild(tw); }
  while (tw.children.length > 1) tw.removeChild(tw.firstChild);
  var el = d.createElement('div'), kind = o.kind || 'ok', closed = false, timer;
  el.className = 'toast toast-' + kind;
  el.innerHTML = RR.icon(o.icon || (kind === 'err' ? 'alert' : kind === 'info' ? 'info' : 'check')) + '<span class="toast-msg"></span>' + (o.action ? '<button type="button" class="toast-act"></button>' : '');
  el.querySelector('.toast-msg').textContent = msg;
  function close() { if (closed) return; closed = true; clearTimeout(timer); el.classList.add('out'); setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); if (o.onClose) o.onClose(); }, 220); }
  if (o.action) { var b = el.querySelector('.toast-act'); b.textContent = o.action; b.onclick = function () { RR.haptic('tap'); if (o.onAction) o.onAction(); close(); }; }
  tw.appendChild(el);
  timer = setTimeout(close, o.ms || (o.action ? 5000 : kind === 'err' ? 4500 : 2800));
  if (kind === 'err') RR.haptic('err');
  return { close: close, el: el };
 };

 /* ---------- snap the TV: capture on the rig, show it on this phone ---------- */
 RR.snap = function (btn) {
  if (btn) btn.disabled = true; RR.haptic('tap');
  return RR.post('/api/snap', {}).then(function (r) {
   RR.haptic('ok');
   var src = '/api/moment?f=' + encodeURIComponent(r.id), fname = (r.name || 'RetroRig') + '.png';
   var ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
   var canShare = !!(navigator.share && navigator.canShare && w.isSecureContext);
   var sh = RR.sheet({ title: 'Snapped', html:
    '<img class="snap-img" src="' + src + '" alt="' + esc(r.name || 'Screenshot') + '">' +
    '<p class="xs muted" style="margin:10px 2px 0">' + (ios ? 'To keep it in Photos: press and hold the picture, then Save to Photos.' : 'Saved on the rig too, in Moments.') + '</p>' +
    '<div class="card-f" style="margin-top:12px">' +
    '<a class="btn btn-primary" href="' + src + '" download="' + esc(fname) + '">' + RR.icon('download') + 'Save</a>' +
    (canShare ? '<button class="btn" type="button" data-share>' + RR.icon('share') + 'Share</button>' : '') +
    '<a class="btn" href="/moments">' + RR.icon('camera') + 'All shots</a></div>' });
   var sb = sh.el.querySelector('[data-share]');
   if (sb) sb.onclick = function () {
    fetch(src).then(function (x) { return x.blob(); }).then(function (b) {
     var f = new File([b], fname, { type: b.type || 'image/png' });
     if (navigator.canShare({ files: [f] })) return navigator.share({ files: [f], title: r.name });
     return navigator.share({ url: location.origin + src });
    }).catch(function () {});
   };
  }, function (e) { RR.toast(e.message || 'Could not snap the TV', { kind: 'err' }); })
   .then(function () { if (btn) btn.disabled = false; });
 };

 /* ---------- sheets ---------- */
 RR.sheet = function (o) {
  o = o || {};
  var prev = d.activeElement, scrim = d.createElement('div'), sh = d.createElement('div'), done, res = new Promise(function (r) { done = r; }), closed = false;
  scrim.className = 'scrim'; sh.className = 'dlg'; sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-modal', 'true'); sh.tabIndex = -1;
  var tid = 'sh' + Math.random().toString(36).slice(2, 8);
  sh.setAttribute('aria-labelledby', tid);
  sh.innerHTML = '<div class="dlg-grab"></div><div class="dlg-h"><h2 id="' + tid + '"></h2><button type="button" class="icon-btn" data-x aria-label="Close">' + RR.icon('x') + '</button></div><div class="dlg-b"></div>' +
   (o.actions ? '<div class="dlg-f">' + o.actions.map(function (a, i) { return '<button type="button" class="btn btn-lg ' + (a.kind ? 'btn-' + a.kind : '') + '" data-a="' + i + '">' + esc(a.label) + '</button>'; }).join('') + '</div>' : '');
  sh.querySelector('h2').textContent = o.title || '';
  var body = sh.querySelector('.dlg-b');
  if (o.html) body.innerHTML = o.html; else if (o.text) { var p = d.createElement('p'); p.textContent = o.text; body.appendChild(p); }
  function close(v) {
   if (closed) return; closed = true; scrim.classList.remove('open'); sh.classList.remove('open'); d.removeEventListener('keydown', key);
   setTimeout(function () { scrim.remove(); sh.remove(); }, 300); if (prev && prev.focus) try { prev.focus({ preventScroll: true }); } catch (e) {}
   done(v === undefined ? null : v); if (o.onClose) o.onClose(v);
  }
  function key(e) {
   if (e.key === 'Escape') { e.preventDefault(); close(null); }
   if (e.key === 'Tab') { var f = RR.$$('button:not([disabled]),a[href],input,select,[tabindex="0"]', sh); if (!f.length) return; var a = f[0], z = f[f.length - 1]; if (e.shiftKey && d.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && d.activeElement === z) { e.preventDefault(); a.focus(); } }
  }
  scrim.onclick = function () { close(null); };
  sh.addEventListener('click', function (e) { var a = e.target.closest('[data-a],[data-x]'); if (!a) return; if (a.hasAttribute('data-x')) close(null); else close(o.actions[+a.getAttribute('data-a')].value); });
  d.body.appendChild(scrim); d.body.appendChild(sh); d.addEventListener('keydown', key);
  requestAnimationFrame(function () { requestAnimationFrame(function () { scrim.classList.add('open'); sh.classList.add('open'); }); });
  setTimeout(function () { var f = sh.querySelector(o.focus || '[data-a]:last-child') || sh; if (f) try { f.focus({ preventScroll: true }); } catch (e) {} }, 60);
  return { el: sh, body: body, close: close, result: res };
 };
 RR.confirm = function (o) {
  return RR.sheet({ title: o.title, text: o.text, focus: '[data-a="0"]', actions: [{ label: o.cancel || 'Cancel', kind: 'secondary', value: false }, { label: o.ok || 'OK', kind: o.danger ? 'primary' : 'ink', value: true }] }).result.then(function (v) { return !!v; });
 };

 /* ---------- states ---------- */
 RR.skel = function (n, thumb) {
  var h = ''; for (var i = 0; i < (n || 3); i++) h += '<div class="li" aria-hidden="true">' + (thumb === false ? '' : '<span class="skel" style="width:46px;height:62px;border-radius:7px;flex:none"></span>') + '<div class="li-main"><span class="skel skel-t" style="width:' + (55 + (i * 17) % 35) + '%"></span><span class="skel skel-s"></span></div></div>';
  return h;
 };
 RR.empty = function (o) {
  return '<div class="empty"><div class="empty-art">' + RR.icon(o.icon || 'pad') + '</div><div class="empty-t">' + esc(o.title) + '</div>' + (o.text ? '<div class="empty-s">' + esc(o.text) + '</div>' : '') + (o.action || '') + '</div>';
 };
 RR.fail = function (el, msg, retry) {
  el.innerHTML = '<div class="fail">' + RR.icon('wifi') + '<span></span>' + (retry ? '<button type="button" class="btn btn-sm">Try again</button>' : '') + '</div>';
  el.querySelector('span').textContent = msg || 'Cannot reach the rig';
  if (retry) el.querySelector('button').onclick = function () { this.classList.add('is-busy'); retry(); };
 };

 /* segmented control: el has buttons with data-v; marks the pressed one and slides the thumb */
 RR.seg = function (el, v) {
  var bs = RR.$$('button', el), i = -1;
  bs.forEach(function (b, k) { var on = b.getAttribute('data-v') === String(v); b.setAttribute('aria-pressed', on); if (on) i = k; });
  el.style.setProperty('--n', bs.length); el.style.setProperty('--i', Math.max(0, i));
  if (i < 0) el.setAttribute('data-none', ''); else el.removeAttribute('data-none');
 };

 /* animated number */
 RR.count = function (el, to, ms) {
  to = +to || 0; var dec = (String(to).split('.')[1] || '').length;
  if (RR.reduced) { el.textContent = to.toLocaleString('en-US'); return; }
  var t0 = performance.now(); ms = ms || 900;
  (function f(t) { var k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3); el.textContent = (to * e).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }); if (k < 1) requestAnimationFrame(f); })(t0);
 };

 /* ---------- confetti (player colors) ---------- */
 RR.confetti = function (o) {
  if (RR.reduced) return; o = o || {};
  var c = d.createElement('canvas'), x = c.getContext('2d'), W = c.width = innerWidth, H = c.height = innerHeight, cols = ['#c8231b', '#2e5e8c', '#2a8a3e', '#e07b17', '#f2c14e', '#f4efe6'], P = [], n = o.count || 120;
  c.className = 'rr-fx'; d.body.appendChild(c);
  var ox = o.x == null ? W / 2 : o.x, oy = o.y == null ? H * .35 : o.y;
  for (var i = 0; i < n; i++) { var a = Math.random() * Math.PI * 2, s = 4 + Math.random() * 9; P.push({ x: ox, y: oy, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 6, r: Math.random() * 6, vr: (Math.random() - .5) * .4, w: 6 + Math.random() * 6, h: 4 + Math.random() * 5, c: cols[i % cols.length] }); }
  var t0 = performance.now();
  (function f(t) {
   var k = (t - t0) / 1000; x.clearRect(0, 0, W, H);
   P.forEach(function (p) { p.vy += .32; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.r += p.vr; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.globalAlpha = Math.max(0, 1 - k / 2.4); x.fillStyle = p.c; x.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 2))); x.restore(); });
   if (k < 2.4) requestAnimationFrame(f); else c.remove();
  })(t0);
 };

 /* ---------- app nav: every page, one menu ---------- */
 RR.pages = [
  ['/', 'Phone remote', 'pad', 'var(--p1)'], ['/now', 'Game guide', 'book', 'var(--p2)'], ['/scores', 'High scores', 'trophy', 'var(--gold)'], ['/moments', 'Moments', 'camera', 'var(--p3)'],
  ['/replays', 'Replays', 'film', 'var(--p1)'], ['/wrapped', 'Wrapped', 'spark', 'var(--p4)'], ['/zine', 'Monthly zine', 'news', 'var(--p2)'], ['/guide', 'Instruction booklet', 'info', 'var(--mute)']
 ];
 RR.nav = function () {
  var here = location.pathname.replace(/\/$/, '') || '/';
  var s = RR.sheet({ title: 'RetroRig', html: '<nav class="navgrid" aria-label="All pages">' + RR.pages.map(function (p) { return '<a class="navtile" href="' + p[0] + '" style="--c:' + p[3] + '"' + (p[0] === here ? ' aria-current="page"' : '') + '>' + RR.icon(p[2]) + esc(p[1]) + '</a>'; }).join('') + '</nav>', focus: '[aria-current]' });
  return s;
 };

 /* ---------- boot ---------- */
 function boot() {
  RR.icons(d);
  RR.$$('[data-conn]').forEach(paintConn);
  d.addEventListener('click', function (e) { var n = e.target.closest && e.target.closest('[data-nav]'); if (n) { e.preventDefault(); RR.haptic('tap'); RR.nav(); } });
  if (d.querySelector('.tabbar')) d.body.classList.add('has-tabbar');
 }
 if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', boot); else boot();
})(window, document);
