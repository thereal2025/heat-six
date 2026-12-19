/* ==========================================================================
   HEAT SIX · phone.js · the in-game smartphone ("HSPhone")
   Classic script (no modules, no deps, no network). Exposes ONE global:
   window.HSPhone. Injects its own <style> (#hsp-style) and DOM on init.
   Every selector is prefixed .hsp / #hsp- so nothing collides with the game.

   PUBLIC API
     HSPhone.init(api)               build CSS + DOM, keep the game api (call again to swap api)
     HSPhone.open() / close() / toggle() / isOpen()
     HSPhone.input(action, value)    -> true if consumed; always false while closed.
         actions: 'up' 'down' 'left' 'right' 'ok' 'back' 'x' 'y'
                  'digit' (value '0'..'9')  'char' (value: one typed character)
                  'backspace' 'enter'
     HSPhone.update(dt)              every frame, dt in seconds (clock, calls, refresh, toasts)
     HSPhone.setInputMode('pad'|'kb')  switches the hint line ("A select · B back" / "Enter select · Backspace back")
     HSPhone.notify({app, title, text})
     HSPhone.receive(contactId, text)  incoming text
     HSPhone.email({from, subject, body})
     HSPhone.inCall() / cameraActive()
     HSPhone.openApp(id[, arg])      ids: messages contacts phone email taxi ttc weather news
                                     camera photos bank bets jobs settings.  openApp('messages', id) opens a thread.
     HSPhone.ring(contactId, lines)  incoming call; lines = [{who,text,dur}] | ['text', ...] | {lines, action}

   GAME API (passed to init; EVERY method is optional and guarded)
     clock() -> {h, m}                         cash() -> number
     sound(name)    'phone_open' 'phone_close' 'move' 'select' 'back' 'error' 'message' 'sent'
                    'notify' 'ringtone_once' 'call_connect' 'hangup' 'shutter' 'cash'
     say(text, who) -> handle with .cancel() (optional)
     contacts() -> [{id, name, sub, color, initials, text, call}]
     call(id) -> {lines:[{who, text, dur}], action?} | null
     action(name, arg)   used: 'taxi' 'cancel_taxi' 'start_job'(id) 'camera_on'('back'|'selfie') 'camera_off'
                         plus any action string returned by call()
     textReply(id, text) -> string | null | Promise<string>
     quickTexts(id) -> [string]
     transitNearby() -> [{stop, name, dist, mode, arrivals:[{route, name, dest, min}]}]
     subwayLines() -> [{line, name, color, status, stations:[{name, next:[{dest, min}]}]}]
     weather() -> {cond, temp, feels, wind, desc, hourly:[{h, cond, temp}], hiLo:[hi, lo]}
     news() -> [{id, title, body, time, tag}]        emails() -> [{id, from, subject, body, time, read}]
     jobs() -> [{id, name, desc, state, reward}]
     taxiStatus() -> {state:'none'|'coming'|'waiting'|'riding', text, eta}   (eta: seconds or a string)
     takePhoto(selfie) -> dataURL | null
     settings() -> [{id, label, type:'toggle'|'slider'|'choice', value, options?, min?, max?, step?}]
     setSetting(id, value)         bank() -> {locked, msg}
     sports() -> {cash, net, limits:{min, max, open},
                  games:[{id, league, sport, color, status:'upcoming'|'live'|'final', when, venue, home, dnb, clock, result, mine,
                          tor:{name, short, ab, odds, dec, score}, opp:{same}}],
                  bets:[bet], history:[bet]}
                  bet = {id, game, side:'tor'|'opp', pick, vs, league, stake, odds, dec, toWin, status:'open'|'won'|'lost'|'push', payout, score, clock, when}
     placeBet(gameId, side, stake) -> {ok, msg}          (the LongShot app; the game takes the stake from cash and pays out when the game ends)

   Photos persist (max 16, ~480 px JPEG) in localStorage 'heatsix-photos'.
   Closing the phone during a call hangs up; during the camera, turns it off.
   ========================================================================== */
(function () {
  'use strict';
  if (typeof window === 'undefined') return;
  if (window.HSPhone && window.HSPhone.__hsp) return;

  var VERSION = '1.0.0';
  var PKEY = 'heatsix-photos', MAXP = 16;
  var api = {};
  var D = {};          // DOM refs
  var CUR = null;      // screen currently being rendered (F() registers focusables on it)
  var S = {
    inited: false, open: false, mode: 'pad', k: 1, frame: 0,
    stack: [], threads: {}, seq: 0,
    emails: [], emailRead: {}, mailN: 0,
    recents: [], missed: 0, photos: [],
    call: null, cam: null, modal: null,
    notes: [], note: null, timers: [],
    clkT: 0, clockStr: '', hintHTML: '',
    cList: null, cFrame: -1
  };

  /* ------------------------------------------------------------------ helpers */
  function warn() { try { console.warn.apply(console, ['[HSPhone]'].concat([].slice.call(arguments))); } catch (e) { /* ignore */ } }
  function has(n) { return !!api && typeof api[n] === 'function'; }
  function A(n, a, b, c) {
    if (!has(n)) return undefined;
    try { return api[n](a, b, c); } catch (e) { warn('api.' + n + ' failed', e); return undefined; }
  }
  function snd(n) { A('sound', n); }
  function arr(v) { return Array.isArray(v) ? v : []; }
  function str(v) { return v == null ? '' : String(v); }
  function num(v, d) { if (v === null || v === undefined || v === '') return d; v = Number(v); return isFinite(v) ? v : d; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function f1(v) { return Math.round(v * 10) / 10; }
  var ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  function esc(v) { return str(v).replace(/[&<>"']/g, function (c) { return ESC[c]; }); }
  function paras(t) {
    return str(t).trim().split(/\n{2,}/).map(function (p) { return '<p>' + esc(p).replace(/\n/g, '<br>') + '</p>'; }).join('');
  }
  function sig(v) { try { return JSON.stringify(v); } catch (e) { return String(Math.random()); } }
  function col(c, fb) {
    c = str(c).trim();
    return (/^#[0-9a-f]{3,8}$/i.test(c) || /^(rgb|hsl)a?\([\d\s.,%+-]+\)$/i.test(c) || /^[a-z]{3,20}$/i.test(c)) ? c : fb;
  }
  function textOn(c) {
    var m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(str(c)); if (!m) return '#fff';
    var h = m[1]; if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    return (0.299 * r + 0.587 * g + 0.114 * b) > 160 ? '#15161a' : '#fff';
  }
  var PAL = ['#d7262e', '#2b7cff', '#1fbf5f', '#8e6cf5', '#f0782a', '#ff4f8b', '#127a57', '#b8860b', '#1aa3b8'];
  function hashCol(s) { var h = 0; s = str(s); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return PAL[Math.abs(h) % PAL.length]; }
  function initialsOf(name) {
    var w = str(name).trim().split(/\s+/).filter(Boolean);
    if (!w.length) return '?';
    if (/^[\d+*#-]+$/.test(w[0])) return '#';
    return (w[0].charAt(0) + (w[1] ? w[1].charAt(0) : '')).toUpperCase();
  }
  function money(n) {
    n = Math.round(num(n, 0));
    return (n < 0 ? '-$' : '$') + String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  function dist(m) { return m < 1000 ? Math.round(m) + ' m' : (m / 1000).toFixed(1) + ' km'; }
  function fmtDur(t) { t = Math.max(0, Math.floor(t)); return Math.floor(t / 60) + ':' + pad2(t % 60); }
  function fmtNum(d) {
    d = str(d);
    if (/^\d{10}$/.test(d)) return d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6);
    if (/^1\d{10}$/.test(d)) return '1-' + d.slice(1, 4) + '-' + d.slice(4, 7) + '-' + d.slice(7);
    if (/^\d{7}$/.test(d)) return d.slice(0, 3) + '-' + d.slice(3);
    return d;
  }
  function upAttr(el, attr, stop) {
    while (el && el.nodeType === 1) {
      if (el.hasAttribute && el.hasAttribute(attr)) return el;
      if (el === stop) return null;
      el = el.parentNode;
    }
    return null;
  }
  function store() { try { return window.localStorage || null; } catch (e) { return null; } }
  function after(sec, fn) { S.timers.push({ t: sec, fn: fn }); }

  /* clock ------------------------------------------------------------------ */
  function clockNow() {
    var c = A('clock'), h, m;
    if (c && isFinite(c.h)) { h = Math.floor(num(c.h, 0)); m = Math.floor(num(c.m, 0)); }
    else { var d = new Date(); h = d.getHours(); m = d.getMinutes(); }
    h = ((h % 24) + 24) % 24; m = clamp(m, 0, 59);
    return { h: h, m: m, h12: (h % 12) || 12, ap: h < 12 ? 'AM' : 'PM' };
  }
  function stamp() { var c = clockNow(); return c.h12 + ':' + pad2(c.m) + ' ' + c.ap; }
  function isNight(h) { return h >= 20 || h < 6; }
  function hourLbl(h) { h = ((Math.floor(num(h, 0)) % 24) + 24) % 24; return ((h % 12) || 12) + (h < 12 ? 'AM' : 'PM'); }

  /* contacts --------------------------------------------------------------- */
  function normContact(c) {
    var id = str(c.id), name = str(c.name) || id;
    return {
      id: id, name: name, sub: str(c.sub), color: col(c.color, hashCol(id)),
      initials: str(c.initials).slice(0, 3) || initialsOf(name),
      text: c.text !== false, call: c.call !== false
    };
  }
  function contactList() {
    if (S.cFrame === S.frame && S.cList) return S.cList;
    S.cFrame = S.frame;
    S.cList = arr(A('contacts')).filter(function (c) { return c && c.id != null; }).map(normContact);
    return S.cList;
  }
  function contactInfo(id) {
    id = str(id);
    var L = contactList();
    for (var i = 0; i < L.length; i++) if (L[i].id === id) return L[i];
    if (id === 'ttc') return normContact({ id: id, name: 'TTC time indicator', color: '#d7262e', initials: 'TTC', call: false });
    if (id === '911') return normContact({ id: id, name: '911 Emergency', color: '#c62828', initials: '911', text: false });
    return normContact({ id: id, name: id });
  }
  function byName(a, b) { return a.name.localeCompare(b.name); }

  /* ------------------------------------------------------------------ glyphs */
  var G = {
    messages: '<svg viewBox="0 0 24 24"><path fill="#fff" d="M12 4C7 4 3 7.2 3 11.2c0 2.3 1.3 4.3 3.4 5.6l-.8 3.7 4.1-2.4c.7.1 1.5.2 2.3.2 5 0 9-3.2 9-7.1S17 4 12 4z"/></svg>',
    contacts: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8.5" r="4" fill="#fff"/><path fill="#fff" d="M4 20.5c.6-4.2 3.9-6.8 8-6.8s7.4 2.6 8 6.8z"/></svg>',
    phone: '<svg viewBox="0 0 24 24"><path fill="#fff" d="M6.8 3.5l2.7-.4 1.6 4.4-1.9 1.5c.9 2 2.6 3.8 4.7 4.8l1.5-1.9 4.4 1.6-.4 2.7c-.2 1.2-1.3 2.1-2.5 2-7.1-.6-12.5-6-13.1-13.1-.1-1.2.8-2.3 2-2.5z"/></svg>',
    email: '<svg viewBox="0 0 24 24"><rect x="3" y="5.5" width="18" height="13" rx="2" fill="#fff"/><path d="M4.5 7.5l7.5 5.5 7.5-5.5" fill="none" stroke="#f0782a" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>',
    taxi: '<svg viewBox="0 0 24 24"><rect x="9" y="4" width="6" height="3" rx="1" fill="#15161a"/><path fill="#15161a" d="M5.6 10.5L7.4 7h9.2l1.8 3.5H20a1 1 0 0 1 1 1V17h-2v1.5a1.5 1.5 0 0 1-3 0V17H8v1.5a1.5 1.5 0 0 1-3 0V17H3v-5.5a1 1 0 0 1 1-1z"/><circle cx="7" cy="13.6" r="1.3" fill="#ffd000"/><circle cx="17" cy="13.6" r="1.3" fill="#ffd000"/><path d="M8.6 9h6.8" stroke="#ffd000" stroke-width="1.2"/></svg>',
    ttc: '<svg viewBox="0 0 24 24"><path d="M12 2.4v2.6M9 2.4h6" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round"/><rect x="5" y="5" width="14" height="13" rx="3" fill="#fff"/><rect x="7" y="7.5" width="10" height="4.5" rx="1" fill="#d7262e"/><circle cx="8.6" cy="15" r="1.1" fill="#d7262e"/><circle cx="15.4" cy="15" r="1.1" fill="#d7262e"/><path d="M8 18l-1.6 3M16 18l1.6 3" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/></svg>',
    weather: '<svg viewBox="0 0 24 24"><circle cx="9" cy="9" r="4.2" fill="#ffd34d"/><path fill="#fff" d="M8 19.5h9.5a3.6 3.6 0 0 0 .3-7.2 5 5 0 0 0-9.6 1.3A3 3 0 0 0 8 19.5z"/></svg>',
    news: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="5" rx="1" fill="#d7262e"/><rect x="4" y="11" width="7" height="8" rx=".5" fill="#15161a" opacity=".85"/><path d="M13 12h7M13 15.2h7M13 18.4h5" stroke="#15161a" stroke-width="1.6"/></svg>',
    camera: '<svg viewBox="0 0 24 24"><path fill="#fff" d="M4 8.2a2 2 0 0 1 2-2h2.2l1.4-2h4.8l1.4 2H18a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><circle cx="12" cy="12.6" r="3.7" fill="#2f333a"/><circle cx="12" cy="12.6" r="2" fill="#7fb4ff"/></svg>',
    photos: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2" fill="#fff"/><circle cx="8.5" cy="9.5" r="1.8" fill="#ffb02e"/><path d="M4 18l5-5 3.5 3.5L16 12l4 4.5V18z" fill="#ff4f8b"/></svg>',
    bank: '<svg viewBox="0 0 24 24"><path fill="#fff" d="M12 3l9 4.5V9H3V7.5z"/><path d="M5.5 10.5v6M9.8 10.5v6M14.2 10.5v6M18.5 10.5v6" stroke="#fff" stroke-width="2"/><rect x="3" y="17.5" width="18" height="2.6" rx=".6" fill="#fff"/></svg>',
    jobs: '<svg viewBox="0 0 24 24"><path d="M9 7V5.6A1.6 1.6 0 0 1 10.6 4h2.8A1.6 1.6 0 0 1 15 5.6V7" fill="none" stroke="#ffc23d" stroke-width="1.8"/><rect x="3" y="7" width="18" height="12" rx="2" fill="#ffc23d"/><path d="M3 12.2h18" stroke="#3d4b5c" stroke-width="1.4"/><rect x="10.5" y="11" width="3" height="2.6" rx=".5" fill="#3d4b5c"/></svg>',
    settings: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="7" fill="none" stroke="#fff" stroke-width="3.4" stroke-dasharray="2.75 2.75"/><circle cx="12" cy="12" r="5.7" fill="#fff"/><circle cx="12" cy="12" r="2.3" fill="#8b929c"/></svg>',
    bets: '<svg viewBox="0 0 24 24"><path fill="#15161a" d="M3 7.5A2.5 2.5 0 0 0 5.5 5h13A2.5 2.5 0 0 0 21 7.5v2.3a2.2 2.2 0 0 0 0 4.4v2.3a2.5 2.5 0 0 0-2.5 2.5h-13A2.5 2.5 0 0 0 3 16.5v-2.3a2.2 2.2 0 0 0 0-4.4z"/><path fill="#c6ff3d" d="M12 7.4l1.35 2.75 3.03.44-2.19 2.14.52 3.02L12 14.32l-2.71 1.43.52-3.02-2.19-2.14 3.03-.44z"/></svg>',
    fitness: '<svg viewBox="0 0 24 24"><path d="M3 12.5h4l2.2-5 3.6 10 2.4-6.2 1.3 1.2H21" fill="none" stroke="#fff" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    rakoon: '<svg viewBox="0 0 24 24"><path d="M6 9L5 4.5l4 2.4M18 9l1-4.5-4 2.4" fill="#9aa0a8"/><ellipse cx="12" cy="13" rx="7.4" ry="6.2" fill="#9aa0a8"/><path d="M5.4 12.2c1.8-2 3.9-1.7 5 .1h3.2c1.1-1.8 3.2-2.1 5-.1-.8 2.3-3.2 2.9-4.8 1.6l-1.8.6-1.8-.6c-1.6 1.3-4 .7-4.8-1.6z" fill="#16171c"/><circle cx="9.6" cy="12.6" r="1" fill="#fff"/><circle cx="14.4" cy="12.6" r="1" fill="#fff"/><circle cx="12" cy="16.2" r="1.1" fill="#16171c"/></svg>',
    bell: '<svg viewBox="0 0 24 24"><path fill="#fff" d="M12 3a6 6 0 0 0-6 6v4l-2 3h16l-2-3V9a6 6 0 0 0-6-6zM10 18a2 2 0 0 0 4 0z"/></svg>'
  };
  var CHEV = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4l-8 8 8 8" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var CHEVR = '<span class="hsp-chev"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4l8 8-8 8" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
  var DELG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5h11a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H8l-6-7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M11 9l6 6M17 9l-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  var ARROW = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 12L12 4M6 4h6v6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var XG = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  var BARS = '<svg class="hsp-bars" viewBox="0 0 18 12" aria-hidden="true"><rect x="0" y="8" width="3" height="4" rx=".6"/><rect x="5" y="5.5" width="3" height="6.5" rx=".6"/><rect x="10" y="3" width="3" height="9" rx=".6"/><rect x="15" y="0" width="3" height="12" rx=".6"/></svg>';
  var LOCKG = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M20 29v-8a12 12 0 0 1 24 0v8" fill="none" stroke="#f6efe2" stroke-width="6"/><rect x="12" y="28" width="40" height="30" rx="6" fill="#ffc23d"/><circle cx="32" cy="41" r="4.6" fill="#15161a"/><path d="M32 43v7" stroke="#15161a" stroke-width="4" stroke-linecap="round"/></svg>';
  var MODEG = {
    streetcar: G.ttc,
    bus: '<svg viewBox="0 0 24 24"><rect x="5" y="4" width="14" height="14" rx="3" fill="#d7262e"/><rect x="7" y="6.5" width="10" height="5" rx="1" fill="#fff"/><circle cx="8.6" cy="15" r="1.1" fill="#fff"/><circle cx="15.4" cy="15" r="1.1" fill="#fff"/><path d="M7.6 18.2v2M16.4 18.2v2" stroke="#d7262e" stroke-width="2.2" stroke-linecap="round"/></svg>',
    subway: '<svg viewBox="0 0 24 24"><rect x="6" y="3.5" width="12" height="14" rx="4" fill="#15161a"/><rect x="8" y="6" width="8" height="5" rx="1" fill="#ffc425"/><circle cx="9.6" cy="14" r="1" fill="#ffc425"/><circle cx="14.4" cy="14" r="1" fill="#ffc425"/><path d="M8.2 17.6l-2 3.4M15.8 17.6l2 3.4" stroke="#15161a" stroke-width="1.8" stroke-linecap="round"/></svg>'
  };

  /* weather icons (64 box) */
  function rays(cx, cy, r1, r2, w) {
    var s = '';
    for (var i = 0; i < 8; i++) {
      var a = i * Math.PI / 4, c = Math.cos(a), n = Math.sin(a);
      s += '<line x1="' + f1(cx + c * r1) + '" y1="' + f1(cy + n * r1) + '" x2="' + f1(cx + c * r2) + '" y2="' + f1(cy + n * r2) + '"/>';
    }
    return '<g stroke="#ffc23d" stroke-width="' + w + '" stroke-linecap="round">' + s + '</g>';
  }
  var CLOUD = 'M18 48h28a11 11 0 0 0 1-22 15 15 0 0 0-28.5-4A12 12 0 0 0 18 48z';
  var MOON = 'M38 12a20 20 0 1 0 14 30A17 17 0 0 1 38 12z';
  function cloud(fill, dy, op) {
    return '<path d="' + CLOUD + '" fill="' + fill + '"' + (dy ? ' transform="translate(0 ' + dy + ')"' : '') + (op ? ' opacity="' + op + '"' : '') + '/>';
  }
  function wIcon(cond, night) {
    var body;
    switch (cond) {
      case 'cloudy':
        body = (night ? '<path d="' + MOON + '" fill="#f3e6b0" transform="translate(6 -2) scale(.62)"/>'
          : '<circle cx="23" cy="22" r="8" fill="#ffc23d"/>' + rays(23, 22, 11.5, 15.5, 2.6)) + cloud('#e3e8ee');
        break;
      case 'rain':
        body = cloud('#c3ccd6', -8) + '<path d="M24 47l-3 8M33 47l-3 8M42 47l-3 8" stroke="#6fb7ff" stroke-width="3.2" stroke-linecap="round"/>';
        break;
      case 'storm':
        body = cloud('#8e98a6', -8) + '<path d="M35 35l-9 13h7l-4 11 12-15h-7l4-9z" fill="#ffc23d"/>';
        break;
      case 'fog':
        body = cloud('#dfe4ea', -10, 0.75) + '<path d="M10 44h44M14 51h38M10 58h40" stroke="#dfe4ea" stroke-width="3.6" stroke-linecap="round"/>';
        break;
      default:
        body = night ? '<path d="' + MOON + '" fill="#f3e6b0"/>' : '<circle cx="32" cy="32" r="12" fill="#ffc23d"/>' + rays(32, 32, 17, 23, 3.5);
    }
    return '<svg viewBox="0 0 64 64" aria-hidden="true">' + body + '</svg>';
  }
  var CONDN = { clear: 'Clear', cloudy: 'Cloudy', rain: 'Rain', fog: 'Fog', storm: 'Storm' };
  function condName(c) { return CONDN[c] || str(c) || 'Clear'; }
  function wCond(c) { c = str(c).toLowerCase(); return CONDN[c] ? c : 'clear'; }   /* whitelisted: used in class names */

  /* dusky Toronto skyline wallpaper (deterministic) */
  function skyline() {
    var seed = 11;
    function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    var far = '', near = '', win = '', x = -4, w, h;
    while (x < 300) {
      w = 12 + rnd() * 20; h = 40 + rnd() * 62;
      far += '<rect x="' + f1(x) + '" y="' + f1(220 - h) + '" width="' + f1(w + 0.5) + '" height="' + f1(h) + '"/>';
      x += w;
    }
    x = -6;
    while (x < 300) {
      w = 14 + rnd() * 24;
      var low = x > 126 && x < 214;
      h = low ? 16 + rnd() * 22 : 30 + rnd() * (rnd() < 0.3 ? 112 : 70);
      near += '<rect x="' + f1(x) + '" y="' + f1(220 - h) + '" width="' + f1(w + 0.5) + '" height="' + f1(h) + '"/>';
      for (var wy = 220 - h + 6; wy < 212; wy += 7) {
        for (var wx = x + 3; wx < x + w - 4; wx += 5) if (rnd() < 0.2) win += '<rect x="' + f1(wx) + '" y="' + f1(wy) + '" width="2" height="3"/>';
      }
      x += w + (rnd() < 0.3 ? 3 : 0);
    }
    var tower =
      '<g fill="#0d0c16">' +
      '<path d="M140 220V205Q157 188 176 205V220z"/>' +                       /* stadium dome */
      '<path d="M183 220L188.3 138L188.7 92H191.3L191.7 138L197 220z"/>' +    /* shaft + flared legs */
      '<path d="M182.5 93h15l-2.2-6.5h-10.6z"/><ellipse cx="190" cy="93" rx="8" ry="2.6"/>' + /* main pod */
      '<rect x="188.8" y="62" width="2.4" height="25"/><ellipse cx="190" cy="62" rx="3" ry="2"/>' + /* sky pod */
      '<rect x="189.45" y="24" width="1.1" height="38"/></g>' +               /* antenna */
      '<rect x="183.5" y="89" width="13" height="1.3" fill="#ffcf6b" opacity=".9"/>' +
      '<circle class="hsp-blinky" cx="190" cy="23.5" r="1.4" fill="#ff4848"/>';
    return '<svg class="hsp-sky" viewBox="0 0 300 220" preserveAspectRatio="xMidYMax slice" aria-hidden="true">' +
      '<g fill="#2a2147" opacity=".95">' + far + '</g>' + tower +
      '<g fill="#0d0c16">' + near + '</g><g fill="#ffcf6b" opacity=".72">' + win + '</g>' +
      '<rect y="213" width="300" height="7" fill="#0d0c16"/></svg>';
  }

  /* ------------------------------------------------------------------ apps */
  var APPS = [
    { id: 'messages', name: 'Messages', bg: '#1fbf5f' },
    { id: 'contacts', name: 'Contacts', bg: '#8e6cf5' },
    { id: 'phone', name: 'Phone', bg: '#2b7cff' },
    { id: 'email', name: 'Email', bg: '#f0782a' },
    { id: 'taxi', name: 'Taxi', bg: '#ffd000' },
    { id: 'ttc', name: 'TTC', bg: '#d7262e' },
    { id: 'weather', name: 'Weather', bg: 'linear-gradient(160deg,#4cc3ff,#1a6fd1)' },
    { id: 'news', name: 'Daily Bun', bg: '#f6efe2' },
    { id: 'camera', name: 'Camera', bg: '#2f333a' },
    { id: 'photos', name: 'Photos', bg: '#ff4f8b' },
    { id: 'bank', name: 'FleeceBank', bg: '#127a57' },
    { id: 'bets', name: 'LongShot', bg: '#c6ff3d' },
    { id: 'jobs', name: 'Jobs', bg: '#3d4b5c' },
    { id: 'fitness', name: 'Fitness', bg: 'linear-gradient(160deg,#4cd3a5,#157a5c)' },
    { id: 'rakoon', name: 'Rakoon', bg: '#16171c' },
    { id: 'settings', name: 'Settings', bg: '#8b929c' }
  ];
  var APPMAP = {};
  APPS.forEach(function (a) { a.svg = G[a.id]; APPMAP[a.id] = a; });
  var ALIAS = { transit: 'ttc', mail: 'email', inbox: 'email', cab: 'taxi', sms: 'messages', texts: 'messages', text: 'messages',
    dialer: 'phone', calls: 'phone', gallery: 'photos', missions: 'jobs', fleecebank: 'bank', dailybun: 'news',
    bet: 'bets', betting: 'bets', sportsbook: 'bets', longshot: 'bets', sports: 'bets' };
  function appId(id) { id = str(id).toLowerCase(); return ALIAS[id] || id; }

  /* ------------------------------------------------------------------ CSS */
  var CSS = [
    '#hsp-root,#hsp-card,#hsp-cam{--hsp-d:Anton,Impact,"Arial Narrow",sans-serif;--hsp-t:Archivo,system-ui,"Segoe UI",sans-serif;--hsp-gold:var(--gold,#ffc23d);--hsp-red:var(--red,#d7262e);--hsp-ink:var(--ink,#15161a);--hsp-paper:var(--paper,#f6efe2);--hsp-cash:var(--cash,#9be26d);font:14px/1.35 var(--hsp-t);color:var(--hsp-paper);-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;text-align:left}',
    '.hsp,.hsp *{box-sizing:border-box}',
    ':where(.hsp) svg{display:block}',
    ':where(.hsp) p{margin:0}',
    /* phone body */
    '#hsp-root{position:fixed;right:24px;bottom:24px;width:300px;height:600px;z-index:50;pointer-events:none;transform:scale(min(1,var(--hsp-k,1)));transform-origin:100% 100%}',
    '#hsp-root.hsp-open{pointer-events:auto}',
    '#hsp-root.hsp-open.hsp-camhide{pointer-events:none}',
    '.hsp-phone{position:absolute;inset:0;padding:9px;border-radius:34px;background:linear-gradient(155deg,#3b3e47 0%,#1a1b20 38%,#0b0c0f 100%);box-shadow:0 26px 60px rgba(0,0,0,.6),0 0 0 1.5px #050506,inset 0 0 0 1.5px rgba(255,255,255,.14),inset 0 2px 1px rgba(255,255,255,.18);transform:translateY(calc(100% + 60px));visibility:hidden;transition:transform .18s cubic-bezier(.5,0,1,.6),visibility 0s linear .18s}',
    '#hsp-root.hsp-open .hsp-phone{transform:none;visibility:visible;transition:transform .18s cubic-bezier(0,.5,.3,1),visibility 0s}',
    '#hsp-root.hsp-open.hsp-camhide .hsp-phone{transform:translateY(calc(100% + 60px));visibility:hidden;transition:transform .18s cubic-bezier(.5,0,1,.6),visibility 0s linear .18s}',
    '.hsp-phone::before{content:"";position:absolute;inset:0;z-index:8;border-radius:inherit;background:linear-gradient(118deg,rgba(255,255,255,.12),rgba(255,255,255,0) 26%,rgba(255,255,255,0) 74%,rgba(255,255,255,.05));pointer-events:none}',
    '.hsp-phone::after{content:"";position:absolute;left:-3px;top:112px;width:3px;height:34px;border-radius:2px 0 0 2px;background:#2a2c33;box-shadow:0 46px 0 #2a2c33}',
    '.hsp-pwr{position:absolute;right:-3px;top:150px;width:3px;height:56px;border-radius:0 2px 2px 0;background:#2a2c33}',
    '.hsp-screen{position:relative;height:100%;overflow:hidden;border-radius:26px;display:flex;flex-direction:column;background:radial-gradient(circle at 22% 9%,rgba(255,255,255,.85) 0 1px,transparent 1.6px),radial-gradient(circle at 68% 6%,rgba(255,255,255,.7) 0 1px,transparent 1.6px),radial-gradient(circle at 86% 17%,rgba(255,255,255,.8) 0 1.2px,transparent 1.8px),radial-gradient(circle at 41% 21%,rgba(255,255,255,.55) 0 1px,transparent 1.6px),radial-gradient(circle at 10% 30%,rgba(255,255,255,.5) 0 .8px,transparent 1.4px),linear-gradient(180deg,#121231 0%,#2a1f4e 30%,#6b2f63 54%,#c4566a 71%,#f28c50 85%,#ffc477 100%)}',
    '.hsp-sky{position:absolute;left:0;bottom:26px;width:100%;height:50%;z-index:0}',
    '.hsp-blinky{animation:hsp-blink 1.6s steps(1) infinite}',
    /* status bar */
    '.hsp-status{position:relative;z-index:3;flex:none;height:30px;display:flex;align-items:center;justify-content:space-between;padding:2px 18px 0 22px;font:800 12px/1 var(--hsp-t);color:#fff;letter-spacing:.02em;background:linear-gradient(rgba(0,0,0,.5),rgba(0,0,0,.18))}',
    '.hsp-time small{font-size:9px;margin-left:2px;opacity:.85}',
    '.hsp-punch{position:absolute;left:50%;top:9px;width:13px;height:13px;margin-left:-6.5px;border-radius:50%;background:radial-gradient(circle at 36% 36%,#3d4f70 0 1.4px,#06070a 2.6px);box-shadow:0 0 0 1.5px #000}',
    '.hsp-sr{display:flex;align-items:center;gap:5px}',
    '.hsp-carrier{font-size:9px;letter-spacing:.08em;opacity:.85}',
    '.hsp-bars{width:16px;height:11px;fill:#fff}',
    '.hsp-batt{position:relative;width:22px;height:11px;border:1.5px solid rgba(255,255,255,.9);border-radius:3px;padding:1px;margin-right:3px}',
    '.hsp-batt::after{content:"";position:absolute;right:-4px;top:2.5px;width:2px;height:4px;border-radius:0 1px 1px 0;background:rgba(255,255,255,.9)}',
    '.hsp-batt i{display:block;height:100%;width:78%;border-radius:1px;background:#fff}',
    '.hsp-view{position:relative;z-index:1;flex:1;min-height:0}',
    '.hsp-hint{position:relative;z-index:3;flex:none;height:26px;padding:0 8px;font:600 11px/26px var(--hsp-t);text-align:center;color:rgba(246,239,226,.92);background:rgba(8,9,12,.8);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.hsp-b{display:inline-grid;place-items:center;width:15px;height:15px;margin:0 2px;border-radius:50%;vertical-align:middle;font:800 9px/1 var(--hsp-t);font-style:normal;color:#fff;box-shadow:inset 0 -1px 0 rgba(0,0,0,.3);position:relative;top:-1px}',
    '.hsp-b-a{background:#3aa53a}.hsp-b-b{background:#d23c3c}.hsp-b-x{background:#2f6fd6}.hsp-b-y{background:#e0b020;color:#15161a}',
    '.hsp kbd{display:inline-block;padding:2px 4px;margin:0 2px;vertical-align:1px;border-radius:4px;background:var(--hsp-paper);color:var(--hsp-ink);font:800 9px/1.2 var(--hsp-t);box-shadow:0 1px 0 #9a9384}',
    '.hsp-dp{display:inline-block;padding:1px 4px;border-radius:4px;background:rgba(255,255,255,.18);font:800 9px/1.3 var(--hsp-t)}',
    /* focus: controller users must always see it */
    '#hsp-root .hsp-f{outline:3px solid var(--hsp-gold);outline-offset:-3px}',
    /* home */
    '.hsp-home{position:absolute;inset:0;display:flex;flex-direction:column}',
    '.hsp-widget{flex:none;padding:12px 18px 2px;text-shadow:0 2px 8px rgba(0,0,0,.55)}',
    '.hsp-hclock{font:50px/.95 var(--hsp-d);color:#fff;letter-spacing:.01em}',
    '.hsp-hclock small{font:800 13px/1 var(--hsp-t);margin-left:5px;vertical-align:top;position:relative;top:7px;opacity:.85}',
    '.hsp-hsub{margin-top:4px;font:800 11px/1.2 var(--hsp-t);color:var(--hsp-gold);text-transform:uppercase;letter-spacing:.09em}',
    '.hsp-grid{flex:1;min-height:0;overflow-y:auto;display:grid;grid-template-columns:repeat(3,1fr);align-content:start;gap:4px 4px;padding:8px 10px 12px;scrollbar-width:none}',
    '.hsp-ai{display:flex;flex-direction:column;align-items:center;gap:5px;padding:5px 2px 6px;border-radius:14px;cursor:pointer}',
    '.hsp-ico{position:relative;display:grid;place-items:center;width:52px;height:52px;border-radius:15px;box-shadow:0 4px 10px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.3),inset 0 -2px 0 rgba(0,0,0,.15);transition:transform .1s}',
    '.hsp-ico svg{width:30px;height:30px}',
    '.hsp-ico-news{box-shadow:0 4px 10px rgba(0,0,0,.35),inset 0 -3px 0 #d7262e}',
    '.hsp-al{font:600 11px/1.1 var(--hsp-t);color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.85);white-space:nowrap}',
    '.hsp-badge{position:absolute;top:-5px;right:-6px;min-width:19px;height:19px;padding:0 5px;border-radius:10px;background:var(--hsp-red);color:#fff;font:800 11px/19px var(--hsp-t);text-align:center;box-shadow:0 0 0 2px #15161a}',
    '#hsp-root .hsp-ai.hsp-f{outline:none;background:rgba(255,194,61,.2)}',
    '#hsp-root .hsp-ai.hsp-f .hsp-ico{transform:scale(1.07);box-shadow:0 0 0 3px var(--hsp-gold),0 6px 14px rgba(0,0,0,.45)}',
    /* generic app chrome */
    '.hsp-app{position:absolute;inset:0;display:flex;flex-direction:column;background:#121318;color:var(--hsp-paper)}',
    '.hsp-hdr{position:relative;z-index:1;flex:none;display:flex;align-items:center;gap:6px;min-height:46px;padding:6px 12px 6px 6px;color:#fff;box-shadow:0 2px 10px rgba(0,0,0,.3)}',
    '.hsp-hdr.hsp-hl{color:#15161a}',
    '.hsp-bk{flex:none;display:grid;place-items:center;width:28px;height:30px;border-radius:8px;cursor:pointer}',
    '.hsp-bk svg{width:16px;height:16px}',
    '.hsp-bk:hover{background:rgba(255,255,255,.18)}',
    '.hsp-ht{flex:1;min-width:0;display:flex;align-items:center;gap:8px;font:21px/1.05 var(--hsp-d);letter-spacing:.02em;text-transform:uppercase;white-space:nowrap;overflow:hidden}',
    '.hsp-ht > span{overflow:hidden;text-overflow:ellipsis}',
    '.hsp-hsm{display:block;font:800 9px/1.2 var(--hsp-t);letter-spacing:.1em;opacity:.8}',
    '.hsp-body{flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;padding:8px;scrollbar-width:none}',
    '.hsp-scroll::-webkit-scrollbar{display:none}',
    '.hsp-row{display:flex;align-items:center;gap:10px;min-height:52px;padding:8px 10px;margin-bottom:6px;border-radius:12px;background:rgba(255,255,255,.06);cursor:pointer}',
    '.hsp-row:hover{background:rgba(255,255,255,.1)}',
    '.hsp-tx{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}',
    '.hsp-tx b{font:800 14px/1.2 var(--hsp-t);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.hsp-tx small{font:400 12px/1.3 var(--hsp-t);opacity:.72;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.hsp-rm{flex:none;display:flex;flex-direction:column;align-items:flex-end;gap:6px;font:600 10px/1 var(--hsp-t);opacity:.85}',
    '.hsp-dot{display:block;width:9px;height:9px;border-radius:50%;background:var(--hsp-gold)}',
    '.hsp-chev{flex:none;opacity:.5}.hsp-chev svg{width:14px;height:14px}',
    '.hsp-av{flex:none;display:grid;place-items:center;width:38px;height:38px;border-radius:50%;font:800 13px/1 var(--hsp-t);color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.4);letter-spacing:.02em}',
    '.hsp-av-s{width:28px;height:28px;font-size:10px}',
    '.hsp-av-l{width:84px;height:84px;font:34px/1 var(--hsp-d)}',
    '.hsp-empty{padding:28px 16px;text-align:center;font:600 13px/1.5 var(--hsp-t);opacity:.7}',
    '.hsp-sec{margin:12px 4px 7px;font:800 10px/1 var(--hsp-t);letter-spacing:.12em;text-transform:uppercase;color:var(--hsp-gold)}',
    '.hsp-foot{margin:10px 6px 4px;font:600 11px/1.4 var(--hsp-t);opacity:.6;text-align:center}',
    '.hsp-pp{margin:0 4px 10px;font:600 13px/1.5 var(--hsp-t)}',
    '.hsp-btn{display:flex;align-items:center;justify-content:center;gap:8px;min-height:46px;padding:10px 14px;border-radius:12px;background:var(--hsp-red);color:#fff;font:20px/1 var(--hsp-d);letter-spacing:.03em;text-transform:uppercase;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.35)}',
    '.hsp-btn svg{width:20px;height:20px}',
    '.hsp-green{background:#23a455}.hsp-blue{background:#2b7cff}',
    /* toast + card + modal */
    '.hsp-toast{position:absolute;left:8px;right:8px;top:36px;z-index:6;display:flex;align-items:center;gap:9px;padding:9px 10px;border-radius:14px;background:rgba(30,32,39,.97);box-shadow:0 10px 24px rgba(0,0,0,.55);border-left:3px solid var(--hsp-gold);transform:translateY(-160%);opacity:0;transition:transform .2s ease,opacity .2s;pointer-events:none;cursor:pointer}',
    '.hsp-toast.hsp-show{transform:none;opacity:1;pointer-events:auto}',
    '.hsp-nico{flex:none;display:grid;place-items:center;width:30px;height:30px;border-radius:9px}',
    '.hsp-nico svg{width:18px;height:18px}',
    '.hsp-ntx{flex:1;min-width:0;padding-right:28px}',
    '.hsp-ntx b{display:block;font:800 13px/1.25 var(--hsp-t);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.hsp-ntx small{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font:400 12px/1.3 var(--hsp-t);opacity:.85}',
    '.hsp-nw{position:absolute;right:10px;top:8px;font:600 9px/1 var(--hsp-t);opacity:.55}',
    '#hsp-card{position:fixed;right:24px;bottom:24px;width:300px;z-index:50;pointer-events:none;transform-origin:100% 100%;transform:scale(min(1,var(--hsp-k,1))) translateY(140%);opacity:0;transition:transform .24s cubic-bezier(.2,.8,.2,1),opacity .2s}',
    '#hsp-card.hsp-show{transform:scale(min(1,var(--hsp-k,1)));opacity:1}',
    '.hsp-cardin{position:relative;display:flex;align-items:center;gap:10px;padding:11px 12px;border-radius:16px;background:rgba(21,22,26,.95);border-left:4px solid var(--hsp-gold);box-shadow:0 12px 30px rgba(0,0,0,.55)}',
    '.hsp-modal{position:absolute;left:0;right:0;top:30px;bottom:26px;z-index:7;display:none;align-items:center;justify-content:center;padding:16px;background:rgba(5,6,8,.62)}',
    '.hsp-modal.hsp-show{display:flex}',
    '.hsp-mbox{width:100%;padding:16px 14px 14px;border-radius:16px;background:#1f2128;border-top:4px solid var(--hsp-gold);box-shadow:0 12px 30px rgba(0,0,0,.6);text-align:center}',
    '.hsp-mbox b{display:block;font:24px/1.05 var(--hsp-d);text-transform:uppercase;letter-spacing:.02em}',
    '.hsp-mbox p{margin:8px 0 14px;font:600 13px/1.4 var(--hsp-t);opacity:.85}',
    '.hsp-mbtns{display:flex;gap:8px}',
    '.hsp-mb{flex:1;display:flex;align-items:center;justify-content:center;gap:6px;min-height:42px;border-radius:10px;background:rgba(255,255,255,.1);font:800 13px/1 var(--hsp-t);cursor:pointer}',
    '.hsp-mb.hsp-yes{background:var(--hsp-gold);color:#15161a;box-shadow:0 0 0 3px rgba(255,194,61,.35)}',
    /* messages */
    '.hsp-th.hsp-unread .hsp-tx b{color:#fff}.hsp-th.hsp-unread .hsp-tx small{opacity:.95;font-weight:600}',
    '.hsp-msgs{flex:1;min-height:0;overflow-y:auto;padding:10px 10px 6px;display:flex;flex-direction:column;gap:6px;scrollbar-width:none}',
    '.hsp-bub{flex:none;max-width:80%;padding:7px 10px 5px;border-radius:14px;font:400 13px/1.35 var(--hsp-t);overflow-wrap:anywhere;user-select:text;-webkit-user-select:text}',
    '.hsp-bub small{display:block;margin-top:2px;font-size:9px;opacity:.6;text-align:right}',
    '.hsp-me{align-self:flex-end;background:var(--hsp-gold);color:#15161a;border-bottom-right-radius:4px}',
    '.hsp-them{align-self:flex-start;background:#2c2f37;color:var(--hsp-paper);border-bottom-left-radius:4px}',
    '.hsp-typing{display:flex;align-items:center;gap:3px;padding:9px 11px}',
    '.hsp-typing i{width:6px;height:6px;border-radius:50%;background:currentColor;opacity:.5;animation:hsp-dots 1s infinite}',
    '.hsp-typing i:nth-child(2){animation-delay:.15s}.hsp-typing i:nth-child(3){animation-delay:.3s}',
    '.hsp-typing span{margin-left:5px;font-size:11px;opacity:.7}',
    '.hsp-compose{flex:none;padding:6px 8px 8px;background:#1a1c22;border-top:1px solid rgba(255,255,255,.08)}',
    '.hsp-field{display:flex;align-items:center;height:32px;padding:0 12px;margin-bottom:6px;border-radius:16px;background:#0b0c10;font:800 17px/1 var(--hsp-t);letter-spacing:.12em;color:#fff}',
    '.hsp-ph{font:600 12px/1 var(--hsp-t);letter-spacing:0;opacity:.45}',
    '.hsp-caret{width:2px;height:18px;margin-left:2px;background:var(--hsp-gold);animation:hsp-blink 1s steps(1) infinite}',
    '.hsp-chips{display:flex;gap:6px;overflow-x:auto;margin-bottom:6px;padding:2px;scrollbar-width:none}',
    '.hsp-chip{flex:none;padding:7px 11px;border-radius:14px;background:rgba(255,255,255,.1);font:800 12px/1.15 var(--hsp-t);color:#fff;cursor:pointer;white-space:nowrap}',
    '.hsp-chip:hover,.hsp-key:hover{background:rgba(255,255,255,.18)}',
    '.hsp-qlist{max-height:136px;overflow-y:auto;display:flex;flex-direction:column;gap:5px;padding:2px;scrollbar-width:none}',
    '.hsp-qlist .hsp-chip{white-space:normal;border-radius:12px;padding:9px 11px;font-weight:600}',
    '#hsp-root .hsp-chip.hsp-f,#hsp-root .hsp-key.hsp-f{background:rgba(255,194,61,.28);outline-offset:-2px}',
    '.hsp-keys{display:grid;grid-template-columns:repeat(3,1fr);gap:5px}',
    '.hsp-key{display:grid;place-items:center;height:34px;border-radius:10px;background:rgba(255,255,255,.09);font:20px/1 var(--hsp-d);color:#fff;cursor:pointer}',
    '.hsp-key svg{width:20px;height:20px}',
    '.hsp-key-send{background:var(--hsp-cash);color:#15161a;font:800 12px/1 var(--hsp-t);text-transform:uppercase;letter-spacing:.06em}',
    '#hsp-root .hsp-key-send.hsp-f{background:var(--hsp-cash)}',
    /* contacts / phone */
    '.hsp-ccard{display:flex;flex-direction:column;align-items:center;gap:6px;padding:18px 8px 16px;text-align:center}',
    '.hsp-ccard b{font:28px/1.05 var(--hsp-d);text-transform:uppercase;letter-spacing:.02em}',
    '.hsp-ccard small{font:600 12px/1.3 var(--hsp-t);opacity:.7}',
    '.hsp-cbr{display:flex;gap:8px;padding:0 4px}.hsp-cbr .hsp-btn{flex:1}',
    '.hsp-dir{flex:none;display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:rgba(255,255,255,.08);color:var(--hsp-cash)}',
    '.hsp-dir svg{width:14px;height:14px}',
    '.hsp-dir-in svg{transform:rotate(180deg)}.hsp-dir-in{color:#7fb4ff}',
    '.hsp-dir-missed{color:#ff6b6b}.hsp-dir-missed svg{transform:rotate(180deg)}.hsp-dir-declined{color:#ff6b6b}',
    '.hsp-dnum{flex:none;height:64px;display:flex;align-items:center;justify-content:center;padding:0 12px;font:30px/1 var(--hsp-d);letter-spacing:.06em;color:#fff;white-space:nowrap;overflow:hidden}',
    '.hsp-dnum .hsp-ph{font-size:13px}',
    '.hsp-dial .hsp-keys{padding:0 18px;gap:9px}',
    '.hsp-dial .hsp-key{height:48px;border-radius:24px;font-size:24px}',
    '.hsp-key-call{grid-column:span 2;gap:6px;background:#23a455;font:800 14px/1 var(--hsp-t);text-transform:uppercase;letter-spacing:.06em;display:flex;justify-content:center;align-items:center}',
    '#hsp-root .hsp-key-call.hsp-f{background:#23a455}',
    /* call screen */
    '.hsp-call{align-items:center;background:radial-gradient(120% 70% at 50% 0%,#2d3550 0%,#121318 70%)}',
    '.hsp-ctop{display:flex;flex-direction:column;align-items:center;gap:8px;padding:38px 12px 0}',
    '.hsp-cav{display:grid;place-items:center;width:96px;height:96px;border-radius:50%;font:38px/1 var(--hsp-d);color:#fff;box-shadow:0 0 0 6px rgba(255,255,255,.07)}',
    '.hsp-ringing .hsp-cav{animation:hsp-pulse 1.2s ease-out infinite}',
    '.hsp-cname{font:30px/1.05 var(--hsp-d);text-transform:uppercase;text-align:center;letter-spacing:.02em;overflow-wrap:anywhere}',
    '.hsp-cstat{font:800 13px/1 var(--hsp-t);color:var(--hsp-cash);letter-spacing:.06em;text-transform:uppercase}',
    '.hsp-sub{align-self:stretch;margin:22px 12px 0;padding:10px 12px;min-height:66px;border-radius:12px;background:rgba(0,0,0,.55);font:600 13px/1.4 var(--hsp-t);opacity:0;transition:opacity .15s}',
    '.hsp-sub.hsp-show{opacity:1}',
    '.hsp-sub b{display:block;margin-bottom:3px;font:800 11px/1 var(--hsp-t);letter-spacing:.07em;text-transform:uppercase;color:var(--hsp-gold)}',
    '.hsp-cbtns{margin-top:auto;padding-bottom:22px;display:flex;gap:46px}',
    '.hsp-cb{display:flex;flex-direction:column;align-items:center;gap:6px;font:800 11px/1 var(--hsp-t);text-transform:uppercase;letter-spacing:.06em;cursor:pointer}',
    '.hsp-cb > span{display:grid;place-items:center;width:60px;height:60px;border-radius:50%;background:#e0383e;box-shadow:0 6px 16px rgba(0,0,0,.4)}',
    '.hsp-cb svg{width:28px;height:28px}',
    '.hsp-cb-end svg{transform:rotate(135deg)}',
    '.hsp-cb-ans > span{background:#23a455;animation:hsp-wiggle .5s ease-in-out infinite alternate}',
    /* email */
    '.hsp-mrow .hsp-tx b{font-weight:600}.hsp-mrow.hsp-unread .hsp-tx b,.hsp-mrow.hsp-unread .hsp-subj{font-weight:800;color:#fff}',
    '.hsp-subj{font:600 12px/1.25 var(--hsp-t);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.hsp-msubj{margin:4px 4px 10px;font:24px/1.1 var(--hsp-d);text-transform:uppercase;letter-spacing:.01em}',
    '.hsp-mfrom{display:flex;align-items:center;gap:10px;margin:0 4px 12px;padding-bottom:10px;border-bottom:1px solid rgba(255,255,255,.1)}',
    '.hsp-text p{margin:0 4px 10px;font:400 13px/1.55 var(--hsp-t);user-select:text;-webkit-user-select:text}',
    /* taxi */
    '.hsp-taxi{background:#15161a}',
    '.hsp-check{flex:none;height:10px;background:conic-gradient(#15161a 25%,#ffd000 0 50%,#15161a 0 75%,#ffd000 0) 0 0/10px 10px}',
    '.hsp-tstat{margin:6px 2px 12px;padding:14px;border-radius:14px;background:rgba(255,208,0,.09);border:1px solid rgba(255,208,0,.35)}',
    '.hsp-tstat b{display:block;font:24px/1.05 var(--hsp-d);text-transform:uppercase;letter-spacing:.02em;color:#ffd000}',
    '.hsp-tstat p{margin-top:6px;font:600 13px/1.4 var(--hsp-t)}',
    '.hsp-eta{display:inline-block;margin-top:8px;padding:4px 8px;border-radius:8px;background:#ffd000;color:#15161a;font:800 12px/1 var(--hsp-t)}',
    '.hsp-taxi .hsp-btn{margin:0 2px 10px;min-height:56px;font-size:24px;background:#ffd000;color:#15161a}',
    '.hsp-taxi .hsp-btn.hsp-cancel{background:#e0383e;color:#fff}',
    '.hsp-tip{display:flex;gap:8px;margin:4px 4px;padding:10px;border-radius:12px;background:rgba(255,255,255,.05);font:600 12px/1.45 var(--hsp-t);opacity:.85}',
    '.hsp-tip b{color:#ffd000}',
    /* ttc */
    '.hsp-ttc{background:#131418}',
    '.hsp-tlogo{padding:2px 7px 1px;border-radius:5px;background:#fff;color:#d7262e;font:22px/1 var(--hsp-d)}',
    '.hsp-tabs{flex:none;display:flex;background:#1b1d23;border-bottom:1px solid rgba(255,255,255,.08)}',
    '.hsp-tab{flex:1;padding:10px 2px 8px;text-align:center;font:800 11px/1 var(--hsp-t);text-transform:uppercase;letter-spacing:.05em;opacity:.6;cursor:pointer;border-bottom:3px solid transparent;white-space:nowrap}',
    '.hsp-tab.hsp-on{opacity:1;color:#fff;border-bottom-color:var(--hsp-red)}',
    '.hsp-stop{padding:9px 10px 6px;margin-bottom:8px;border-radius:12px;background:rgba(255,255,255,.06);cursor:pointer}',
    '.hsp-stop-h{display:flex;align-items:center;gap:8px;margin-bottom:5px}',
    '.hsp-stop-h b{flex:1;min-width:0;font:800 13px/1.2 var(--hsp-t)}',
    '.hsp-stop-h small{display:block;margin-top:2px;font:600 10px/1.2 var(--hsp-t);opacity:.65}',
    '.hsp-mode{flex:none;display:grid;place-items:center;width:26px;height:26px;border-radius:7px;background:var(--hsp-red)}',
    '.hsp-mode svg{width:18px;height:18px}',
    '.hsp-mode-bus{background:#fff}.hsp-mode-subway{background:#ffc425}',
    '.hsp-arr{display:flex;align-items:center;gap:8px;padding:5px 0;border-top:1px solid rgba(255,255,255,.07)}',
    '.hsp-rc{flex:none;min-width:40px;padding:4px 5px 3px;border-radius:5px;text-align:center;font:15px/1 var(--hsp-d);letter-spacing:.03em}',
    '.hsp-rc-streetcar{background:var(--hsp-red);color:#fff}',
    '.hsp-rc-bus{background:#fff;color:var(--hsp-red);box-shadow:inset 0 0 0 2px var(--hsp-red)}',
    '.hsp-rc-subway{background:#ffc425;color:#15161a}',
    '.hsp-ad{flex:1;min-width:0;font:700 12px/1.2 var(--hsp-t);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.hsp-ad small{display:block;font-weight:600;font-size:10px;opacity:.6;overflow:hidden;text-overflow:ellipsis}',
    '.hsp-am{flex:none;text-align:right;font:800 13px/1.15 var(--hsp-t);color:var(--hsp-cash)}',
    '.hsp-am small{display:block;font-weight:600;font-size:10px;opacity:.65;color:var(--hsp-paper)}',
    '.hsp-lnum{flex:none;display:grid;place-items:center;width:30px;height:30px;border-radius:50%;font:18px/1 var(--hsp-d)}',
    '.hsp-ok{color:var(--hsp-cash)!important;opacity:1!important}.hsp-warn{color:var(--hsp-gold)!important;opacity:1!important}',
    '.hsp-lstat{flex:none;padding:6px 12px;font:800 11px/1.2 var(--hsp-t);background:#1b1d23;letter-spacing:.03em}',
    '.hsp-stns{padding:4px 0}',
    '.hsp-stn{position:relative;min-height:46px;padding:7px 8px 7px 42px;border-radius:10px;cursor:default}',
    '.hsp-stn::before{content:"";position:absolute;left:19px;top:0;bottom:0;width:6px;background:var(--lc)}',
    '.hsp-stn:first-child::before{top:16px}.hsp-stn:last-child::before{bottom:auto;height:16px}',
    '.hsp-stn::after{content:"";position:absolute;left:15px;top:11px;width:14px;height:14px;border-radius:50%;background:#fff;box-shadow:0 0 0 3px var(--lc)}',
    '.hsp-stn.hsp-term::after{left:13px;top:9px;width:18px;height:18px}',
    '.hsp-stn b{display:block;font:800 13px/1.25 var(--hsp-t)}',
    '.hsp-stn small{display:block;font:600 11px/1.35 var(--hsp-t);opacity:.8}',
    '.hsp-stn small em{font-style:normal;color:var(--hsp-cash)}',
    '.hsp-pole{display:flex;flex-direction:column;align-items:center;margin:8px 0 14px}',
    '.hsp-psign{width:132px;padding:8px 8px 9px;border-radius:8px;background:#d7262e;color:#fff;text-align:center;box-shadow:0 6px 14px rgba(0,0,0,.4)}',
    '.hsp-psign b{display:block;font:24px/1 var(--hsp-d);letter-spacing:.06em}',
    '.hsp-psign span{display:block;margin-top:4px;font:800 9px/1 var(--hsp-t);letter-spacing:.12em;text-transform:uppercase;opacity:.9}',
    '.hsp-psign big{display:block;margin:3px 0 2px;padding:3px 0;border-radius:5px;background:#fff;color:#15161a;font:30px/1 var(--hsp-d);letter-spacing:.08em}',
    '.hsp-psign small{display:block;font:600 9px/1.2 var(--hsp-t)}',
    '.hsp-pole > i{display:block;width:8px;height:38px;background:linear-gradient(90deg,#6b717c,#b9bec6,#6b717c)}',
    /* weather */
    '.hsp-wx{background:linear-gradient(180deg,#2f86e8,#174a9c)}',
    '.hsp-wx-night{background:linear-gradient(180deg,#0c1431,#23306a)}',
    '.hsp-wx-cloudy{background:linear-gradient(180deg,#5b6f88,#2b3949)}',
    '.hsp-wx-rain{background:linear-gradient(180deg,#3d4b5e,#1b2431)}',
    '.hsp-wx-storm{background:linear-gradient(180deg,#2a2d3d,#0f1016)}',
    '.hsp-wx-fog{background:linear-gradient(180deg,#77828f,#3b444f)}',
    '.hsp-wx .hsp-hdr{box-shadow:none}',
    '.hsp-wnow{display:flex;flex-direction:column;align-items:center;padding:2px 0 4px;text-shadow:0 2px 10px rgba(0,0,0,.3)}',
    '.hsp-wnow svg{width:92px;height:92px;filter:drop-shadow(0 4px 10px rgba(0,0,0,.25))}',
    '.hsp-wt{font:74px/.95 var(--hsp-d);color:#fff}',
    '.hsp-wd{margin-top:4px;font:800 14px/1.2 var(--hsp-t);color:#fff}',
    '.hsp-wgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:12px 2px 8px}',
    '.hsp-wgrid div{padding:7px 4px;border-radius:10px;background:rgba(0,0,0,.22);text-align:center;font:800 9px/1.2 var(--hsp-t);text-transform:uppercase;letter-spacing:.08em}',
    '.hsp-wgrid b{display:block;margin-top:3px;font:19px/1.05 var(--hsp-d);letter-spacing:.02em;text-transform:none;white-space:nowrap}',
    '.hsp-hours{display:flex;gap:1px;margin:2px 2px 6px;padding:8px 3px;border-radius:12px;background:rgba(0,0,0,.22)}',
    '.hsp-hours div{flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;font:800 9px/1 var(--hsp-t);min-width:0}',
    '.hsp-hours svg{width:24px;height:24px}',
    '.hsp-hours b{font:15px/1 var(--hsp-d)}',
    /* news */
    '.hsp-news{background:var(--hsp-paper);color:#15161a}',
    '.hsp-mast{position:relative;z-index:1;flex:none;display:flex;align-items:center;gap:4px;padding:7px 10px 7px 6px;background:var(--hsp-red);color:#fff;border-bottom:3px solid #15161a}',
    '.hsp-mast > div{flex:1;text-align:center;padding-right:28px}',
    '.hsp-mast b{display:block;font:28px/1 var(--hsp-d);letter-spacing:.04em;text-transform:uppercase}',
    '.hsp-mast small{display:block;margin-top:2px;font:800 8px/1.2 var(--hsp-t);letter-spacing:.14em;text-transform:uppercase;opacity:.9}',
    '.hsp-news .hsp-row{display:block;background:#fff;box-shadow:0 1px 0 rgba(0,0,0,.1);color:#15161a}',
    '.hsp-news .hsp-row:hover{background:#fffaf0}',
    '.hsp-nm{display:flex;align-items:center;gap:6px;font:700 10px/1 var(--hsp-t);opacity:.75}',
    '.hsp-tag{display:inline-block;padding:3px 6px 2px;border-radius:4px;font:800 9px/1.1 var(--hsp-t);letter-spacing:.08em;text-transform:uppercase;color:#fff;background:#555}',
    '.hsp-nt{display:block;margin-top:5px;font:17px/1.12 var(--hsp-d);text-transform:uppercase;letter-spacing:.01em}',
    '.hsp-art{padding:12px}',
    '.hsp-art h3{margin:10px 0 6px;font:26px/1.05 var(--hsp-d);text-transform:uppercase;letter-spacing:.01em}',
    '.hsp-art .hsp-text p{margin:0 0 10px;font:400 13px/1.55 Georgia,"Times New Roman",serif}',
    /* photos */
    '.hsp-pgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:4px}',
    '.hsp-pt{position:relative;aspect-ratio:1;border-radius:6px;overflow:hidden;background:#222;cursor:pointer}',
    '.hsp-pt img{display:block;width:100%;height:100%;object-fit:cover}',
    '#hsp-root .hsp-pt.hsp-f{outline-offset:-3px;box-shadow:0 0 0 3px var(--hsp-gold)}',
    '.hsp-pview{background:#000}',
    '.hsp-pfull{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;padding:6px}',
    '.hsp-pfull img{max-width:100%;max-height:100%;border-radius:6px;box-shadow:0 8px 24px rgba(0,0,0,.6)}',
    '.hsp-pinfo{flex:none;padding:8px 12px 10px;text-align:center;font:600 11px/1.3 var(--hsp-t);opacity:.7}',
    /* bank */
    '.hsp-bank{background:linear-gradient(180deg,#0f5e44,#0a2a20)}',
    '.hsp-lock{display:flex;flex-direction:column;align-items:center;text-align:center;padding:20px 12px}',
    '.hsp-lock svg{width:82px;height:82px}',
    '.hsp-lock p{margin:14px 0 18px;font:600 14px/1.45 var(--hsp-t)}',
    '.hsp-cashbox{min-width:180px;padding:12px 18px;border-radius:14px;background:rgba(0,0,0,.3)}',
    '.hsp-cashbox small{display:block;font:800 10px/1 var(--hsp-t);letter-spacing:.12em;text-transform:uppercase;opacity:.75}',
    '.hsp-cashbox b{display:block;margin-top:6px;font:36px/1 var(--hsp-d);color:var(--hsp-cash)}',
    '.hsp-sheep{display:block;margin-top:16px;font:700 11px/1.4 var(--hsp-t);opacity:.6}',
    /* jobs */
    '.hsp-job{display:block}',
    '.hsp-jt{display:flex;align-items:center;gap:8px}',
    '.hsp-jt b{flex:1;min-width:0;font:800 14px/1.2 var(--hsp-t)}',
    '.hsp-st{flex:none;padding:3px 7px 2px;border-radius:9px;font:800 9px/1.2 var(--hsp-t);letter-spacing:.07em;text-transform:uppercase}',
    '.hsp-st-available{background:var(--hsp-cash);color:#15161a}',
    '.hsp-st-active{background:var(--hsp-gold);color:#15161a}',
    '.hsp-st-done{background:rgba(255,255,255,.22);color:#fff}',
    '.hsp-st-locked{background:rgba(255,255,255,.08);color:rgba(255,255,255,.55)}',
    '.hsp-job p{margin-top:5px;font:400 12px/1.4 var(--hsp-t);opacity:.75}',
    '.hsp-job em{display:block;margin-top:5px;font:800 13px/1 var(--hsp-t);font-style:normal;color:var(--hsp-cash)}',
    '.hsp-job.hsp-locked{opacity:.55}',
    /* settings */
    '.hsp-tg{position:relative;flex:none;width:40px;height:22px;border-radius:11px;background:rgba(255,255,255,.2);transition:background .12s}',
    '.hsp-tg::after{content:"";position:absolute;left:3px;top:3px;width:16px;height:16px;border-radius:50%;background:#fff;transition:transform .12s}',
    '.hsp-tg.hsp-on{background:var(--hsp-cash)}.hsp-tg.hsp-on::after{transform:translateX(18px)}',
    '.hsp-sl{flex:none;display:flex;align-items:center;gap:7px;font:800 11px/1 var(--hsp-t)}',
    '.hsp-slb{display:block;width:78px;height:6px;border-radius:3px;background:rgba(255,255,255,.15);overflow:hidden}',
    '.hsp-slb span{display:block;height:100%;background:var(--hsp-gold)}',
    '.hsp-chc{flex:none;display:flex;align-items:center;gap:5px;font:800 12px/1 var(--hsp-t);color:var(--hsp-gold)}',
    '.hsp-chc i{font-style:normal;opacity:.6}',
    '.hsp-kv{display:flex;align-items:center;gap:10px;padding:7px 6px;border-bottom:1px solid rgba(255,255,255,.07);font:600 12px/1.35 var(--hsp-t)}',
    '.hsp-kv > span:first-child{flex:none;width:76px;display:flex;justify-content:flex-start}',
    /* LongShot (sports betting) */
    '.hsp-bets .hsp-body{background:linear-gradient(180deg,#0f1c12,#0a0e0b)}',
    '.hsp-bbal{display:flex;gap:8px;margin-bottom:8px}',
    '.hsp-bbal>div{flex:1;min-width:0;padding:9px 11px;border-radius:12px;background:rgba(198,255,61,.08);border:1px solid rgba(198,255,61,.2)}',
    '.hsp-bbal small{display:block;font:800 9px/1 var(--hsp-t);letter-spacing:.12em;text-transform:uppercase;opacity:.7}',
    '.hsp-bbal b{display:block;margin-top:5px;font:22px/1 var(--hsp-d);color:#c6ff3d;white-space:nowrap}',
    '.hsp-bbal b.hsp-neg{color:#ff6b5b}',
    '.hsp-bbal i{display:block;margin-top:3px;font:600 10px/1.2 var(--hsp-t);font-style:normal;opacity:.7}',
    '.hsp-bg{padding:8px 10px;margin-bottom:7px;border-radius:12px;background:rgba(255,255,255,.06)}',
    '.hsp-bgh{display:flex;align-items:center;gap:6px;margin-bottom:5px;font:700 10px/1.2 var(--hsp-t)}',
    '.hsp-bwh{flex:1;min-width:0;opacity:.78;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.hsp-blg{flex:none;padding:2px 5px 1px;border-radius:4px;font:800 8.5px/1.2 var(--hsp-t);letter-spacing:.06em;text-transform:uppercase;color:#fff}',
    '.hsp-blive{flex:none;padding:2px 6px 1px;border-radius:4px;background:#e0262e;color:#fff;font:800 8.5px/1.2 var(--hsp-t);letter-spacing:.06em;animation:hsp-blink 1.6s steps(1) infinite}',
    '.hsp-bfin{flex:none;font:800 9px/1.2 var(--hsp-t);letter-spacing:.08em;opacity:.7}',
    '.hsp-bgt{display:flex;align-items:center;gap:7px;padding:2px 0;font:700 13px/1.25 var(--hsp-t)}',
    '.hsp-bgt span:nth-child(2){flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.hsp-bgt b{flex:none;min-width:26px;font:19px/1 var(--hsp-d);text-align:right}',
    '.hsp-bgt.hsp-bw b{color:#c6ff3d}.hsp-bgt.hsp-bl{opacity:.55}',
    '.hsp-bab{flex:none;width:32px;padding:3px 0 2px;border-radius:5px;text-align:center;font:800 9px/1.1 var(--hsp-t);color:#fff}',
    '.hsp-bods{display:flex;gap:6px;margin-top:7px}',
    '.hsp-bod{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:3px;padding:6px 4px;border-radius:9px;background:rgba(198,255,61,.1);border:1px solid rgba(198,255,61,.26);cursor:pointer;font:700 10px/1.2 var(--hsp-t);text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.hsp-bod b{font:800 15px/1 var(--hsp-t);color:#c6ff3d}',
    '#hsp-root .hsp-bod.hsp-f{background:rgba(198,255,61,.32);outline-offset:-2px}',
    '.hsp-bnote{margin-top:5px;font:600 10px/1.2 var(--hsp-t);opacity:.6;text-align:center}',
    '.hsp-bmine{margin-top:6px;font:800 10px/1.2 var(--hsp-t);color:var(--hsp-gold)}',
    '.hsp-bfine{margin:12px 4px 6px;font:600 10px/1.45 var(--hsp-t);opacity:.55;text-align:center}',
    '.hsp-bslip{margin:2px 0 8px;padding:10px 12px;border-radius:12px;background:rgba(198,255,61,.12);border:1px solid rgba(198,255,61,.3)}',
    '.hsp-bslip small{display:block;font:800 9px/1 var(--hsp-t);letter-spacing:.12em;text-transform:uppercase;opacity:.7}',
    '.hsp-bslip b{display:block;margin-top:5px;font:800 16px/1.2 var(--hsp-t)}',
    '.hsp-bslip em,.hsp-brow em{font-style:normal;color:#c6ff3d}',
    '.hsp-bslip i{display:block;margin-top:3px;font:600 11px/1.3 var(--hsp-t);font-style:normal;opacity:.7}',
    '.hsp-bwin{font:20px/1 var(--hsp-d);color:#c6ff3d;font-weight:400}',
    '.hsp-bplace{margin-top:8px;background:rgba(198,255,61,.2)}',
    '.hsp-bplace.hsp-locked{opacity:.5}',
    '.hsp-brow .hsp-tx small + small{opacity:.55}',
    '.hsp-bres{flex:none;display:flex;flex-direction:column;align-items:flex-end;gap:3px;font:800 12px/1 var(--hsp-t)}',
    '.hsp-bres i{padding:2px 6px 1px;border-radius:8px;font:800 8.5px/1.2 var(--hsp-t);font-style:normal;letter-spacing:.07em;text-transform:uppercase;background:rgba(255,255,255,.14)}',
    '.hsp-bres-won{color:#c6ff3d}.hsp-bres-won i{background:#c6ff3d;color:#15161a}',
    '.hsp-bres-lost{color:#ff6b5b}.hsp-bres-lost i{background:#ff6b5b;color:#15161a}',
    '.hsp-bres-push{color:var(--hsp-gold)}.hsp-bres-push i{background:var(--hsp-gold);color:#15161a}',
    '.hsp-bres-open{color:#fff}',
    /* camera viewfinder */
    '#hsp-cam{position:fixed;inset:0;z-index:50;display:none;pointer-events:none;color:#fff}',
    '#hsp-cam.hsp-on{display:block}',
    '.hsp-cam-v,.hsp-cam-h{position:absolute;background:rgba(255,255,255,.28)}',
    '.hsp-cam-v{top:0;bottom:0;width:1px;left:33.333%}.hsp-cam-v2{left:66.666%}',
    '.hsp-cam-h{left:0;right:0;height:1px;top:33.333%}.hsp-cam-h2{top:66.666%}',
    '.hsp-cam-c{position:absolute;width:46px;height:46px;border:0 solid rgba(255,255,255,.95)}',
    '.hsp-cam-tl{left:6%;top:8%;border-top-width:2px;border-left-width:2px}',
    '.hsp-cam-tr{right:6%;top:8%;border-top-width:2px;border-right-width:2px}',
    '.hsp-cam-bl{left:6%;bottom:8%;border-bottom-width:2px;border-left-width:2px}',
    '.hsp-cam-br{right:6%;bottom:8%;border-bottom-width:2px;border-right-width:2px}',
    '.hsp-cam-mode{position:absolute;top:24px;left:50%;transform:translateX(-50%);padding:5px 12px;border-radius:14px;background:rgba(0,0,0,.45);font:800 11px/1 var(--hsp-t);letter-spacing:.14em;text-transform:uppercase}',
    '.hsp-cam-mode i{display:inline-block;width:7px;height:7px;margin-right:6px;border-radius:50%;background:#ff4848;vertical-align:1px;animation:hsp-blink 1.2s steps(1) infinite}',
    '.hsp-cam-msg{position:absolute;top:58px;left:50%;transform:translateX(-50%);padding:6px 12px;border-radius:10px;background:rgba(0,0,0,.6);font:700 12px/1 var(--hsp-t);opacity:0;transition:opacity .2s}',
    '.hsp-cam-msg.hsp-show{opacity:1}',
    '.hsp-cam-shut{position:absolute;left:50%;bottom:46px;width:76px;height:76px;margin-left:-38px;border-radius:50%;border:5px solid #fff;display:grid;place-items:center;pointer-events:auto;cursor:pointer;box-shadow:0 4px 18px rgba(0,0,0,.4)}',
    '.hsp-cam-shut i{width:56px;height:56px;border-radius:50%;background:rgba(255,255,255,.9);transition:transform .1s}',
    '.hsp-cam-shut:active i{transform:scale(.88)}',
    '.hsp-cam-flip{position:absolute;right:calc(50% - 130px);bottom:58px;width:50px;height:50px;border-radius:50%;background:rgba(0,0,0,.45);display:grid;place-items:center;pointer-events:auto;cursor:pointer;font:800 9px/1 var(--hsp-t);letter-spacing:.08em}',
    '.hsp-cam-thumb{position:absolute;left:32px;bottom:50px;width:64px;height:64px;border-radius:10px;border:2px solid #fff;background:#000 center/cover no-repeat;box-shadow:0 4px 14px rgba(0,0,0,.45);display:none}',
    '.hsp-cam-thumb.hsp-has{display:block}',
    '.hsp-cam-x{position:absolute;right:24px;top:20px;width:38px;height:38px;border-radius:50%;background:rgba(0,0,0,.45);display:grid;place-items:center;pointer-events:auto;cursor:pointer}',
    '.hsp-cam-x svg{width:16px;height:16px}',
    '.hsp-cam-hint{position:absolute;left:50%;bottom:12px;transform:translateX(-50%);padding:0 12px;border-radius:12px;background:rgba(0,0,0,.55);font:600 12px/26px var(--hsp-t);white-space:nowrap}',
    '.hsp-cam-flash{position:absolute;inset:0;background:#fff;opacity:0}',
    '.hsp-cam-flash.hsp-go{animation:hsp-flash .45s ease-out}',
    /* fitness */
    '.hsp-ft .hsp-body{background:linear-gradient(180deg,#0f1a17,#0b0d0e)}',
    '.hsp-ft-top{position:relative;width:150px;height:150px;margin:6px auto 2px}',
    '.hsp-ft-rings{width:100%;height:100%}.hsp-ft-rings circle{fill:none;stroke-width:10;stroke-linecap:round}',
    '.hsp-ft-sc{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}',
    '.hsp-ft-sc b{font:34px/1 var(--hsp-d);color:#fff}.hsp-ft-sc small{margin-top:3px;font:600 9.5px/1.2 var(--hsp-t);letter-spacing:.08em;text-transform:uppercase;color:#9fb8b0;max-width:74px}',
    '.hsp-ft-leg{display:flex;justify-content:center;gap:12px;margin:2px 0 10px;font:600 11px/1.3 var(--hsp-t);color:#b9c9c3}',
    '.hsp-ft-leg div{display:flex;align-items:center;gap:5px}.hsp-ft-leg i{width:8px;height:8px;border-radius:50%}.hsp-ft-leg b{color:#fff;margin-left:2px}',
    '.hsp-ft-body{display:flex;align-items:baseline;gap:8px;padding:9px 12px;margin-bottom:4px;border-radius:12px;background:rgba(255,255,255,.06);font:600 12px/1.3 var(--hsp-t)}',
    '.hsp-ft-body span{color:#9fb8b0}.hsp-ft-body b{color:#fff;font-size:14px}.hsp-ft-body em{margin-left:auto;font-style:normal;color:#7dffcf;font-size:11px}',
    '.hsp-ft-h{margin:12px 4px 6px;font:700 10px/1 var(--hsp-t);letter-spacing:.1em;text-transform:uppercase;color:#7f9890}',
    '.hsp-ft-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}',
    '.hsp-ft-grid div{padding:8px 9px;border-radius:11px;background:rgba(255,255,255,.06)}.hsp-ft-grid small{display:block;font:600 10px/1.2 var(--hsp-t);color:#8ea59e}.hsp-ft-grid b{display:block;margin-top:3px;font:700 16px/1.1 var(--hsp-t);color:#fff;font-variant-numeric:tabular-nums}.hsp-ft-grid u{text-decoration:none;font-size:10px;color:#8ea59e;font-weight:600}',
    '.hsp-ft-gain{display:grid;gap:7px;margin-top:8px;padding:10px 12px;border-radius:12px;background:rgba(255,255,255,.05)}',
    '.hsp-ft-gain div{display:grid;grid-template-columns:96px 1fr;align-items:center;gap:8px;font:600 11px/1 var(--hsp-t);color:#b9c9c3}.hsp-ft-gain i{height:6px;border-radius:6px;background:rgba(255,255,255,.1);overflow:hidden}.hsp-ft-gain u{display:block;height:100%;border-radius:6px}',
    '.hsp-ft-week{display:flex;align-items:flex-end;gap:6px;height:96px;padding:8px 10px 4px;border-radius:12px;background:rgba(255,255,255,.05)}',
    '.hsp-ft-week div{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%}.hsp-ft-week i{width:100%;max-width:18px;border-radius:5px 5px 2px 2px;background:rgba(125,255,207,.32)}.hsp-ft-week i.hsp-on{background:#7dffcf}.hsp-ft-week small{margin-top:4px;font:600 9px/1 var(--hsp-t);color:#7f9890}',
    '.hsp-ft-perks{display:grid;grid-template-columns:1fr 1fr;gap:6px}.hsp-ft-perks div{display:flex;justify-content:space-between;padding:8px 10px;border-radius:11px;background:rgba(255,255,255,.06);font:600 11.5px/1.2 var(--hsp-t);color:#b9c9c3}.hsp-ft-perks b{color:#fff}',
    '.hsp-ft-tip{margin:10px 2px;padding:10px 12px;border-left:3px solid #7dffcf;border-radius:4px 10px 10px 4px;background:rgba(125,255,207,.07);font:500 12px/1.4 var(--hsp-t);color:#d6e6e0}',
    '.hsp-ft-gym{justify-content:space-between}.hsp-ft-gym b{display:block;font:700 13px/1.2 var(--hsp-t)}.hsp-ft-gym p{font:500 11px/1.3 var(--hsp-t);color:#9fb8b0}.hsp-ft-gym em{font:18px/1 var(--hsp-d);font-style:normal;color:#7dffcf;letter-spacing:.04em}',
    /* Rakoon */
    '.hsp-rk .hsp-body{background:#0f1014;color:#f1f1f3}.hsp-rkl{display:flex;align-items:center;gap:6px;font:900 17px/1 var(--hsp-t);letter-spacing:-.02em;text-transform:none}.hsp-rkl svg{width:20px;height:20px}',
    '.hsp-rkt{flex:none;display:flex;gap:4px;padding:6px 8px;background:#16171c}.hsp-rktab{flex:1;position:relative;padding:6px 2px;border-radius:9px;text-align:center;font:800 11px/1.1 var(--hsp-t);color:#a9abb4;cursor:pointer}.hsp-rktab.hsp-on{background:#26282f;color:#fff}',
    '.hsp-rktab b{position:absolute;top:-2px;right:2px;min-width:15px;padding:1px 4px;border-radius:8px;background:#ff3b5c;font:800 9px/13px var(--hsp-t);color:#fff}',
    '.hsp-rkc{margin-bottom:12px;padding:6px;border-radius:14px;background:#17181e;cursor:pointer}.hsp-rkc canvas,.hsp-rkv canvas{display:block;width:100%;height:auto;aspect-ratio:4/5;border-radius:10px;background:#000}',
    '.hsp-rkcap{display:flex;align-items:center;gap:6px;padding:7px 2px 2px;font:700 12px/1.2 var(--hsp-t)}.hsp-rkcap span{margin-left:auto;color:#c9cad2;font-weight:600;font-size:11px}.hsp-rkcap i{font-style:normal;color:#ff3b5c}.hsp-rkcap small{color:#8a8c96;font-size:11px}',
    '.hsp-rkc p,.hsp-rkp{padding:2px 2px 2px;font:500 12px/1.35 var(--hsp-t);color:#e1e1e6}.hsp-rkav{flex:none;width:30px;height:30px;font-size:12px}',
    '.hsp-rkv{position:relative}.hsp-rkpz{position:absolute;left:50%;top:50%;width:54px;height:54px;margin:-27px 0 0 -27px;border-radius:50%;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;font-style:normal;font-size:18px;color:#fff}',
    '.hsp-rkbar{display:flex;gap:6px;margin:8px 0}.hsp-rk .hsp-chip.hsp-on{background:#ff3b5c}',
    '.hsp-rkh{margin:10px 2px 6px;font:800 10px/1 var(--hsp-t);letter-spacing:.1em;text-transform:uppercase;color:#8a8c96}.hsp-rkdim{padding:4px 2px 8px;font:500 12px/1.4 var(--hsp-t);color:#8a8c96}',
    '.hsp-rkcm{display:flex;gap:8px;align-items:flex-start;padding:6px 2px;border-bottom:1px solid #1d1f26}.hsp-rkcm b{font:800 11.5px/1.2 var(--hsp-t)}.hsp-rkcm p{font:500 11.5px/1.35 var(--hsp-t);color:#d1d2d8}',
    '.hsp-rkbn{min-height:0;justify-content:center;background:#ff3b5c;font:800 12px/1.2 var(--hsp-t);color:#fff}',
    '.hsp-rkpp .hsp-tx small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:150px}.hsp-rkpp em{margin-left:auto;padding:5px 9px;border-radius:12px;background:#ff3b5c;font:800 10.5px/1 var(--hsp-t);font-style:normal;color:#fff}',
    '.hsp-rkpost{margin-bottom:10px;padding:8px;border-radius:12px;background:#17181e}.hsp-rkpost img{display:block;width:100%;border-radius:8px;margin-bottom:6px}.hsp-rkpost>p{font:700 12.5px/1.3 var(--hsp-t)}.hsp-rkpost>small{display:block;margin:2px 0 4px;color:#8a8c96;font:600 11px/1.2 var(--hsp-t)}',
    '.hsp-rk .hsp-pt.hsp-on{box-shadow:0 0 0 3px #ff3b5c}.hsp-rkcamb{gap:8px;min-height:40px;font:700 12.5px/1 var(--hsp-t)}.hsp-rkcamb svg{width:18px;height:18px}',
    '.hsp-rkcp{justify-content:space-between;text-align:center;font:600 12px/1.3 var(--hsp-t)}.hsp-rkcp span{color:#ff3b5c;font-size:11px}.hsp-rkgo{justify-content:center;margin-top:10px;background:#ff3b5c;font:900 14px/1 var(--hsp-t);color:#fff}',
    /* keyframes */
    '@keyframes hsp-blink{50%{opacity:0}}',
    '@keyframes hsp-dots{0%,60%,100%{transform:none;opacity:.4}30%{transform:translateY(-3px);opacity:1}}',
    '@keyframes hsp-pulse{0%{box-shadow:0 0 0 0 rgba(255,194,61,.6)}100%{box-shadow:0 0 0 24px rgba(255,194,61,0)}}',
    '@keyframes hsp-wiggle{from{transform:rotate(-8deg)}to{transform:rotate(8deg)}}',
    '@keyframes hsp-flash{0%{opacity:.95}100%{opacity:0}}',
    '@media (prefers-reduced-motion:reduce){#hsp-root .hsp-phone,#hsp-card{transition-duration:.01s}.hsp-cb-ans > span,.hsp-ringing .hsp-cav{animation:none}}'
  ].join('\n');

  /* ------------------------------------------------------------------ DOM */
  function mkEl(tag, id, cls, html) {
    var e = document.createElement(tag);
    if (id) e.id = id;
    if (cls) e.className = cls;
    if (html) e.innerHTML = html;
    return e;
  }
  function build() {
    if (D.root || typeof document === 'undefined' || !document.body) return false;
    var st = mkEl('style', 'hsp-style');
    st.textContent = CSS;
    (document.head || document.body).appendChild(st);

    D.cam = mkEl('div', 'hsp-cam', 'hsp',
      '<div class="hsp-cam-v"></div><div class="hsp-cam-v hsp-cam-v2"></div><div class="hsp-cam-h"></div><div class="hsp-cam-h hsp-cam-h2"></div>' +
      '<i class="hsp-cam-c hsp-cam-tl"></i><i class="hsp-cam-c hsp-cam-tr"></i><i class="hsp-cam-c hsp-cam-bl"></i><i class="hsp-cam-c hsp-cam-br"></i>' +
      '<div class="hsp-cam-mode"></div><div class="hsp-cam-msg"></div>' +
      '<div class="hsp-cam-thumb"></div>' +
      '<div class="hsp-cam-shut" data-act="shoot" title="Take photo"><i></i></div>' +
      '<div class="hsp-cam-flip" data-act="flip" title="Selfie">FLIP</div>' +
      '<div class="hsp-cam-x" data-act="close" title="Close camera">' + XG + '</div>' +
      '<div class="hsp-cam-hint"></div><div class="hsp-cam-flash"></div>');
    D.cam.setAttribute('aria-hidden', 'true');

    D.root = mkEl('div', 'hsp-root', 'hsp',
      '<div class="hsp-phone"><i class="hsp-pwr"></i><div class="hsp-screen">' + skyline() +
      '<div class="hsp-status"><span class="hsp-time">--:--</span><span class="hsp-punch"></span>' +
      '<span class="hsp-sr"><span class="hsp-carrier">6IX</span>' + BARS + '<span class="hsp-batt"><i></i></span></span></div>' +
      '<div class="hsp-view"></div><div class="hsp-modal"></div><div class="hsp-toast"></div><div class="hsp-hint"></div>' +
      '</div></div>');
    D.root.setAttribute('role', 'dialog');
    D.root.setAttribute('aria-label', 'Phone');
    D.card = mkEl('div', 'hsp-card', 'hsp', '');
    D.card.setAttribute('aria-live', 'polite');

    document.body.appendChild(D.cam);
    document.body.appendChild(D.root);
    document.body.appendChild(D.card);

    D.view = D.root.querySelector('.hsp-view');
    D.time = D.root.querySelector('.hsp-time');
    D.hint = D.root.querySelector('.hsp-hint');
    D.toast = D.root.querySelector('.hsp-toast');
    D.modal = D.root.querySelector('.hsp-modal');
    D.camHint = D.cam.querySelector('.hsp-cam-hint');
    D.camMode = D.cam.querySelector('.hsp-cam-mode');
    D.camMsg = D.cam.querySelector('.hsp-cam-msg');
    D.camThumb = D.cam.querySelector('.hsp-cam-thumb');
    D.camFlash = D.cam.querySelector('.hsp-cam-flash');

    /* mouse: hover focuses, click activates. The phone swallows its own pointer
       events so the game never sees clicks on it; outside the phone nothing changes. */
    D.root.addEventListener('mouseover', function (e) {
      if (!S.open || S.cam || S.modal) return;
      var el = upAttr(e.target, 'data-f', D.root), s = top();
      if (!el || !s || D.view._hsp !== s) return;
      var i = +el.getAttribute('data-f');
      if (i !== s.focus && i >= 0 && i < s.nav.length) setFocus(s, i, false);
    });
    D.root.addEventListener('click', function (e) {
      e.stopPropagation();
      if (!S.open) return;
      var t = e.target, m = upAttr(t, 'data-m', D.root);
      if (S.modal) { if (m) modalInput(m.getAttribute('data-m') === 'yes' ? 'ok' : 'back'); return; }
      if (S.cam) return;
      if (upAttr(t, 'data-note', D.root)) { var n = S.note && S.note.n; if (n && APPMAP[n.app] && !inCall()) openApp(n.app); return; }
      var act = upAttr(t, 'data-act', D.root);
      if (act) { doAct(act.getAttribute('data-act')); return; }
      var el = upAttr(t, 'data-f', D.root), s = top();
      if (el && s && D.view._hsp === s) {
        var i = +el.getAttribute('data-f');
        if (i >= 0 && i < s.nav.length) { setFocus(s, i, false); activate(s); }
      }
    });
    ['mousedown', 'mouseup', 'pointerdown', 'pointerup', 'dblclick', 'contextmenu', 'wheel'].forEach(function (ev) {
      D.root.addEventListener(ev, function (e) { if (S.open) e.stopPropagation(); }, { passive: true });
      D.cam.addEventListener(ev, function (e) { e.stopPropagation(); }, { passive: true });
    });
    D.cam.addEventListener('click', function (e) {
      e.stopPropagation();
      var el = upAttr(e.target, 'data-act', D.cam);
      if (!el || !S.cam) return;
      var a = el.getAttribute('data-act');
      if (a === 'shoot') shoot(); else if (a === 'flip') flip(); else if (a === 'close') exitCamera(false);
    });

    fit();
    window.addEventListener('resize', fit);
    clockTick(1, true);
    setHint();
    camUI();
    return true;
  }
  function fit() {
    var w = window.innerWidth || 1280, h = window.innerHeight || 720;
    var k = Math.max(0.45, Math.min(1, (h - 48) / 600, (w - 48) / 300));
    S.k = k;
    if (D.root) D.root.style.setProperty('--hsp-k', String(k));
    if (D.card) D.card.style.setProperty('--hsp-k', String(k));
  }

  /* ---------------------------------------------------------- screen stack
     A screen instance: {id, def, p (params), d (loaded data), sig, nav[], focus, key, t}
     def: {render(s), load?(s), init?(s), every?(sec), key?(s,a,v), lr?(s,dir), x?(s), y?(s),
           act?(s,name), after?(s), hint?(s)}
     Focusables are registered during render with F({ok, lr, key, row}); items that share
     a `row` value and are consecutive form one row of a 2D grid; others are a 1D list. */
  var SCREENS = {};
  function top() { return S.stack[S.stack.length - 1]; }
  function mk(id, p) {
    var s = { id: id, def: SCREENS[id], p: p || {}, d: null, sig: null, nav: [], focus: 0, key: null, t: 0 };
    if (s.def.init) { try { s.def.init(s); } catch (e) { warn(e); } }
    return s;
  }
  function push(id, p) { var s = mk(id, p); S.stack.push(s); show(); return s; }
  function load(s) { try { return s.def.load ? s.def.load(s) : null; } catch (e) { warn('load ' + s.id, e); return null; } }
  function show() {
    var s = top();
    if (!s || !S.open || S.cam) return;
    s.d = load(s); s.sig = sig(s.d); s.t = 0;
    render(s, false);
  }
  function refresh(s, force) {
    if (!s || !S.open || S.cam || s !== top()) return;
    var d = load(s), g = sig(d);
    s.d = d;
    if (force || g !== s.sig) { s.sig = g; render(s, true); }
  }
  function refreshVisible() { if (S.open && !S.cam) refresh(top()); }
  function F(o) {
    if (!CUR) return '';
    o = o || {};
    CUR.nav.push(o);
    return ' data-f="' + (CUR.nav.length - 1) + '"';
  }
  function saveScroll() {
    var l = D.view.querySelectorAll('.hsp-scroll'), out = [];
    for (var i = 0; i < l.length; i++) out.push([l[i].scrollTop, l[i].scrollLeft]);
    return out;
  }
  function restoreScroll(v) {
    var l = D.view.querySelectorAll('.hsp-scroll');
    for (var i = 0; i < l.length && i < v.length; i++) { l[i].scrollTop = v[i][0]; l[i].scrollLeft = v[i][1]; }
  }
  function render(s, keep) {
    if (!D.view) return;
    var same = keep && D.view._hsp === s, saved = same ? saveScroll() : null, html;
    CUR = s; s.nav = [];
    try { html = s.def.render(s) || ''; }
    catch (e) { warn('render ' + s.id, e); s.nav = []; html = appWrap('Oops', '#333', empty('This app hit a snag.')); }
    CUR = null;
    D.view.innerHTML = html;
    D.view._hsp = s;
    var n = s.nav.length, i;
    if (s.key != null) for (i = 0; i < n; i++) if (s.nav[i].key === s.key) { s.focus = i; break; }
    if (s.focus >= n) s.focus = n ? n - 1 : 0;
    if (s.focus < 0) s.focus = 0;
    if (n && s.nav[s.focus].key != null) s.key = s.nav[s.focus].key;
    if (saved) restoreScroll(saved);
    if (s.def.after) { try { s.def.after(s); } catch (e) { warn(e); } }
    paintFocus(s, true);
    setHint();
  }
  function paintFocus(s, scroll) {
    if (!D.view) return;
    var old = D.view.querySelectorAll('.hsp-f');
    for (var i = 0; i < old.length; i++) old[i].classList.remove('hsp-f');
    if (!s.nav.length) return;
    var el = D.view.querySelector('[data-f="' + s.focus + '"]');
    if (el) { el.classList.add('hsp-f'); if (scroll !== false) ensureVisible(el); }
  }
  function ensureVisible(el) {
    var k = S.k || 1, p = el.parentNode, pad = 6;
    while (p && p !== D.view && p.nodeType === 1) {
      if (p.classList && p.classList.contains('hsp-scroll')) {
        var pr = p.getBoundingClientRect(), er = el.getBoundingClientRect();
        if (er.top < pr.top + pad) p.scrollTop -= (pr.top + pad - er.top) / k;
        else if (er.bottom > pr.bottom - pad) p.scrollTop += Math.min(er.bottom - pr.bottom + pad, er.top - pr.top - pad) / k;
        if (er.left < pr.left) p.scrollLeft -= (pr.left - er.left + pad) / k;
        else if (er.right > pr.right) p.scrollLeft += (er.right - pr.right + pad) / k;
      }
      p = p.parentNode;
    }
  }
  function setFocus(s, i, scroll) {
    if (i < 0 || i >= s.nav.length) return;
    s.focus = i;
    s.key = s.nav[i].key != null ? s.nav[i].key : null;
    paintFocus(s, scroll);
  }
  function rows(s) {
    var R = [], last = null;
    s.nav.forEach(function (o, i) {
      if (o.row != null && last && last.row === o.row) last.items.push(i);
      else { last = { row: o.row, items: [i] }; R.push(last); }
    });
    return R;
  }
  function move(s, dir) {
    if (!s.nav.length) return false;
    var R = rows(s), r = 0, c = 0, i, j;
    for (i = 0; i < R.length; i++) { j = R[i].items.indexOf(s.focus); if (j >= 0) { r = i; c = j; break; } }
    var n;
    if (dir === 'left' || dir === 'right') {
      var row = R[r].items;
      if (row.length < 2) return false;
      n = row[(c + (dir === 'left' ? -1 : 1) + row.length) % row.length];
    } else {
      if (R.length < 2) return false;
      var r2 = (r + (dir === 'up' ? -1 : 1) + R.length) % R.length, row2 = R[r2].items;
      n = row2[Math.min(c, row2.length - 1)];
    }
    setFocus(s, n, true);
    return true;
  }
  function scrollMain(dir) {
    var b = D.view && (D.view.querySelector('.hsp-body') || D.view.querySelector('.hsp-scroll'));
    if (b) b.scrollTop += dir * 70;
  }
  function activate(s) {
    var o = s.nav[s.focus];
    if (!o || !o.ok) return false;
    var r;
    try { r = o.ok(); } catch (e) { warn(e); r = false; }
    if (r === false) snd('error');
    else if (r !== 'quiet' && o.snd !== false) snd(o.snd || 'select');
    return true;
  }
  function goBack() {
    if (S.stack.length > 1) { S.stack.pop(); snd('back'); show(); }
    else close(false);
  }
  function doAct(name) {
    var s = top();
    if (name === 'back') { if (s && s.id === 'call') s.def.key(s, 'back'); else goBack(); return; }
    if (s && s.def.act) { try { s.def.act(s, name); } catch (e) { warn(e); } }
  }

  /* ------------------------------------------------------------------ input */
  function input(a, v) {
    if (!S.inited || !S.open) return false;
    a = str(a);
    S.frame++;
    if (S.cam) return camInput(a);
    if (S.modal) return modalInput(a);
    var s = top();
    if (!s) return false;
    var def = s.def;
    if (def.key) {
      var kr = false;
      try { kr = def.key(s, a, v); } catch (e) { warn(e); kr = true; }
      if (kr) return true;
    }
    var o = s.nav[s.focus];
    switch (a) {
      case 'up': case 'down':
        if (move(s, a)) snd('move'); else scrollMain(a === 'up' ? -1 : 1);
        return true;
      case 'left': case 'right':
        var dir = a === 'left' ? -1 : 1;
        if (def.lr && def.lr(s, dir)) return true;
        if (move(s, a)) { snd('move'); return true; }
        if (o && o.lr) {
          var r;
          try { r = o.lr(dir); } catch (e) { warn(e); r = false; }
          if (r === false) snd('error'); else if (r !== 'quiet') snd('move');
        }
        return true;
      case 'ok': case 'enter':
        activate(s);
        return true;
      case 'back': case 'backspace':
        goBack();
        return true;
      case 'x': case 'y':
        if (typeof def[a] === 'function') { def[a](s); return true; }
        if (a === 'y' && def.every) { refresh(s, true); snd('select'); return true; }
        return false;
    }
    return false;
  }
  function K(btn, kb) {
    return S.mode === 'pad' ? '<i class="hsp-b hsp-b-' + btn.toLowerCase() + '">' + btn + '</i>' : '<kbd>' + (kb || btn) + '</kbd>';
  }
  function DP(t) { return S.mode === 'pad' ? '<span class="hsp-dp">' + t + '</span>' : '<kbd>' + (t === '◀ ▶' ? '← →' : t === '▲ ▼' ? '↑ ↓' : t) + '</kbd>'; }
  var SEP = ' · ';
  function hintDefault() { return K('A', 'Enter') + ' select' + SEP + K('B', 'Backspace') + ' back'; }
  function hintHTML() {
    if (S.modal) return K('A', 'Enter') + ' yes' + SEP + K('B', 'Backspace') + ' no';
    var s = top(), h = null;
    if (s && s.def.hint) { try { h = s.def.hint(s); } catch (e) { h = null; } }
    return h || hintDefault();
  }
  function setHint() {
    if (!D.hint) return;
    var h = hintHTML();
    if (h !== S.hintHTML) { S.hintHTML = h; D.hint.innerHTML = h; }
  }
  function setInputMode(m) {
    m = str(m).toLowerCase();
    S.mode = (m === 'kb' || m === 'keyboard' || m === 'mouse' || m === 'key') ? 'kb' : 'pad';
    setHint();
    camUI();
  }

  /* ------------------------------------------------------------------ modal */
  function confirmBox(title, text, yes) {
    S.modal = { yes: yes };
    if (D.modal) {
      D.modal.innerHTML = '<div class="hsp-mbox"><b>' + esc(title) + '</b>' + (text ? '<p>' + esc(text) + '</p>' : '<p></p>') +
        '<div class="hsp-mbtns"><span class="hsp-mb" data-m="no">' + K('B', 'Backspace') + ' No</span>' +
        '<span class="hsp-mb hsp-yes" data-m="yes">' + K('A', 'Enter') + ' Yes</span></div></div>';
      D.modal.classList.add('hsp-show');
    }
    setHint();
  }
  function hideModal() {
    if (D.modal) { D.modal.classList.remove('hsp-show'); D.modal.innerHTML = ''; }
    setHint();
  }
  function modalInput(a) {
    var m = S.modal;
    if (a === 'ok' || a === 'enter') {
      S.modal = null; hideModal(); snd('select');
      if (m && m.yes) { try { m.yes(); } catch (e) { warn(e); } }
      return true;
    }
    if (a === 'back' || a === 'backspace') { S.modal = null; hideModal(); snd('back'); return true; }
    return !(a === 'digit' || a === 'char');
  }

  /* --------------------------------------------------------- notifications */
  function pushNote(n, sound) {
    n = n && typeof n === 'object' ? n : {};
    var note = { app: appId(n.app), title: str(n.title), text: str(n.text) };
    if (!note.title && !note.text) return false;
    if (sound !== false) snd(sound || 'notify');
    S.notes.push(note);
    if (S.notes.length > 5) S.notes.shift();
    return true;
  }
  function noteHTML(n) {
    var a = APPMAP[n.app];
    return '<span class="hsp-nico" style="background:' + (a ? a.bg : '#4a4f5a') + '">' + (a ? a.svg : G.bell) + '</span>' +
      '<span class="hsp-ntx"><b>' + esc(n.title || (a ? a.name : 'Phone')) + '</b>' + (n.text ? '<small>' + esc(n.text) + '</small>' : '') + '</span>' +
      '<span class="hsp-nw">' + (a ? esc(a.name) + ' · ' : '') + 'now</span>';
  }
  function noteWhere() { return S.open && !S.cam ? 'toast' : 'card'; }
  function noteTick(dt) {
    var cur = S.note;
    if (cur) {
      cur.t -= dt;
      if (cur.t <= 0 || cur.where !== noteWhere()) { hideNote(cur); S.note = null; }
    }
    if (!S.note && S.notes.length && D.root) {
      var n = S.notes.shift(), where = noteWhere();
      S.note = { n: n, t: where === 'toast' ? 3.2 : 4, where: where };
      if (where === 'toast') {
        D.toast.innerHTML = noteHTML(n);
        D.toast.setAttribute('data-note', '1');
        D.toast.classList.add('hsp-show');
      } else {
        D.card.innerHTML = '<div class="hsp-cardin">' + noteHTML(n) + '</div>';
        D.card.classList.add('hsp-show');
      }
    }
  }
  function hideNote(cur) {
    if (!D.root) return;
    if (cur.where === 'toast') { D.toast.classList.remove('hsp-show'); D.toast.removeAttribute('data-note'); }
    else D.card.classList.remove('hsp-show');
  }
  function flashMsg(app, title, text) { pushNote({ app: app, title: title, text: text || '' }, false); }

  /* ------------------------------------------------------------------ messages */
  function thread(id) {
    id = str(id);
    return S.threads[id] || (S.threads[id] = { id: id, msgs: [], unread: 0, typing: 0, seq: 0 });
  }
  function addMsg(th, from, text) {
    th.msgs.push({ from: from, text: text, time: stamp() });
    if (th.msgs.length > 150) th.msgs.splice(0, th.msgs.length - 150);
    th.seq = ++S.seq;
  }
  function viewingThread(id) {
    var s = top();
    return S.open && !S.cam && !!s && s.id === 'thread' && s.p.id === id;
  }
  function receive(id, text) {
    if (id == null || text == null || str(text) === '') return false;
    id = str(id);
    var th = thread(id);
    addMsg(th, 'them', str(text));
    if (viewingThread(id)) snd('message');
    else { th.unread++; pushNote({ app: 'messages', title: contactInfo(id).name, text: str(text) }, 'message'); }
    refreshVisible();
    return true;
  }
  function sendText(id, text) {
    id = str(id); text = str(text).trim();
    if (!text) return false;
    var th = thread(id);
    addMsg(th, 'me', text);
    snd('sent');
    var job = { done: false, val: null, waited: 0 };
    var r = A('textReply', id, text);
    if (r && typeof r.then === 'function') {
      try {
        r.then(function (v) { job.done = true; job.val = v; }, function () { job.done = true; job.val = null; });
      } catch (e) { job.done = true; }
    } else {
      job.done = true; job.val = r;
      if (r == null || str(r) === '') { refreshVisible(); return true; }
    }
    after(0.35, function () {
      th.typing++;
      refreshVisible();
      after(1.2, function check() {
        if (job.done || job.waited > 15) {
          th.typing = Math.max(0, th.typing - 1);
          if (job.val != null && str(job.val) !== '') receive(id, str(job.val));
          else refreshVisible();
        } else { job.waited += 0.25; after(0.25, check); }
      });
    });
    refreshVisible();
    return true;
  }
  function openThread(id, prefill) { return push('thread', { id: str(id), prefill: prefill }); }

  /* ------------------------------------------------------------------ email */
  function addEmail(o) {
    o = o && typeof o === 'object' ? o : {};
    var e = { id: 'hsp-mail-' + (++S.mailN), from: str(o.from) || 'Unknown sender', subject: str(o.subject) || '(no subject)', body: str(o.body), time: stamp(), read: false };
    S.emails.unshift(e);
    if (S.emails.length > 60) S.emails.length = 60;
    pushNote({ app: 'email', title: e.from, text: e.subject }, 'notify');
    refreshVisible();
    return true;
  }
  function allEmails() {
    var out = S.emails.slice();
    arr(A('emails')).forEach(function (e, i) {
      if (!e || typeof e !== 'object') return;
      out.push({ id: e.id != null ? str(e.id) : 'api-' + i, from: str(e.from) || 'Unknown sender', subject: str(e.subject) || '(no subject)', body: str(e.body), time: str(e.time), read: !!e.read });
    });
    out.forEach(function (e) { if (S.emailRead[e.id]) e.read = true; });
    return out;
  }

  /* ------------------------------------------------------------------ calls */
  function inCall() { return !!S.call && S.call.phase !== 'ended'; }
  function normLines(src, defWho) {
    var list = Array.isArray(src) ? src : (src && Array.isArray(src.lines) ? src.lines : []);
    return list.map(function (l) {
      if (l == null) return null;
      if (typeof l !== 'object') l = { text: l };
      var text = str(l.text).trim();
      if (!text) return null;
      var dur = num(l.dur, 0);
      return { who: str(l.who) || defWho, text: text, dur: dur > 0 ? dur : text.length * 0.065 + 1.2 };
    }).filter(Boolean);
  }
  function newCall(id, o) {
    var c = contactInfo(id);
    return {
      id: str(id), name: o.name || c.name, initials: o.initials || c.initials, color: o.color || c.color,
      dir: o.dir, phase: o.dir === 'in' ? 'ringing' : 'dialing', t: 0, ringT: 0, elapsed: 0, sec: -1,
      lines: o.lines || [], action: o.action || null, li: -1, lineT: 0, line: null, says: [],
      noAnswer: !!o.noAnswer, closeAfter: !!o.closeAfter, num: o.num || null, endT: 0, endText: '', missedNote: false
    };
  }
  function addRecent(c, dir) {
    S.recents.unshift({ id: c.id, name: c.name, dir: dir, time: stamp(), num: c.num || null });
    if (S.recents.length > 30) S.recents.length = 30;
  }
  function startCall(id, o) {
    o = o || {};
    id = str(id);
    if (!id || S.call || S.cam) return false;
    var script = ('script' in o) ? o.script : A('call', id);
    var c = contactInfo(id);
    var lines = normLines(script, o.name || c.name);
    if (!lines.length && id === '911') lines = normLines([{ who: 'Dispatcher', text: '911, what is your emergency?' }], 'Dispatcher');
    S.call = newCall(id, {
      dir: 'out', name: o.name, initials: o.initials, color: o.color, num: o.num, lines: lines,
      action: script && typeof script === 'object' && !Array.isArray(script) && script.action ? str(script.action) : null,
      noAnswer: !lines.length
    });
    addRecent(S.call, 'out');
    S.modal = null; hideModal();
    push('call');
    snd('ringtone_once');
    return 'quiet';
  }
  function dialNumber(raw) {
    var d = str(raw).replace(/[^\d*#+]/g, '');
    if (!d) return false;
    if (d.replace(/\D/g, '') === '911' && d.length <= 4) return startCall('911');
    var script = A('call', d);
    if (normLines(script, fmtNum(d)).length) return startCall(d, { script: script, name: fmtNum(d), initials: '#', num: d });
    return startCall('num:' + d, {
      script: { lines: [{ who: 'Recording', text: 'The number you have dialed is not in service.' }] },
      name: fmtNum(d), initials: '#', color: '#4a4f5a', num: d
    });
  }
  function ring(id, lines) {
    if (!S.inited) return false;
    id = str(id);
    if (!id) return false;
    var c = contactInfo(id);
    if (S.call) {
      addRecent({ id: id, name: c.name }, 'missed'); S.missed++;
      pushNote({ app: 'phone', title: 'Missed call', text: c.name }, 'notify');
      return false;
    }
    if (S.cam) exitCamera(true);
    var wasOpen = S.open;
    if (!S.open) open(true);
    S.modal = null; hideModal();
    S.call = newCall(id, {
      dir: 'in', lines: normLines(lines, c.name),
      action: lines && typeof lines === 'object' && !Array.isArray(lines) && lines.action ? str(lines.action) : null,
      closeAfter: !wasOpen
    });
    push('call');
    snd('ringtone_once');
    return true;
  }
  function stopSpeech(c) {
    c.says.forEach(function (h) { try { if (h && typeof h.cancel === 'function') h.cancel(); } catch (e) { /* ignore */ } });
    c.says = [];
  }
  function rerenderCall() { var s = top(); if (s && s.id === 'call' && S.open && !S.cam) render(s, true); }
  function connect() {
    var c = S.call; if (!c) return;
    c.phase = 'live'; c.elapsed = 0; c.sec = -1; c.li = -1; c.lineT = 0.4; c.line = null;
    snd('call_connect');
    rerenderCall();
  }
  function nextLine() {
    var c = S.call; if (!c) return;
    c.li++;
    if (c.li >= c.lines.length) {
      var act = c.action;
      endCall('Call ended', false, 1.1);
      if (act) A('action', act);
      return;
    }
    c.line = c.lines[c.li];
    c.lineT = c.line.dur + 0.25;
    var h = A('say', c.line.text, c.line.who);
    if (h) c.says.push(h);
    rerenderCall();
  }
  function endCall(text, cancel, hold) {
    var c = S.call; if (!c) return;
    if (cancel) stopSpeech(c);
    c.phase = 'ended'; c.endText = text; c.endT = hold || 0.8; c.line = null;
    snd('hangup');
    rerenderCall();
  }
  function hangUp() {
    var c = S.call; if (!c) return;
    if (c.phase === 'ringing') return decline(false);
    if (c.phase === 'ended') return finishCall();
    endCall('Call ended', true, 0.7);
  }
  function answer() {
    var c = S.call;
    if (!c || c.phase !== 'ringing') return;
    addRecent(c, 'in');
    connect();
  }
  function decline(auto) {
    var c = S.call;
    if (!c || c.phase !== 'ringing') return;
    addRecent(c, auto ? 'missed' : 'declined');
    if (auto) { S.missed++; c.missedNote = true; }
    endCall(auto ? 'Missed call' : 'Declined', true, 0.6);
  }
  function dropCallScreens() {
    for (var i = S.stack.length - 1; i > 0; i--) if (S.stack[i].id === 'call') S.stack.splice(i, 1);
  }
  function finishCall() {
    var c = S.call; if (!c) return;
    S.call = null;
    dropCallScreens();
    if (c.closeAfter && S.open) close(false);
    else if (S.open && !S.cam) show();
    if (c.missedNote) pushNote({ app: 'phone', title: 'Missed call', text: c.name }, 'notify');
  }
  function abortCall() {
    var c = S.call; if (!c) return;
    if (c.phase === 'ringing') addRecent(c, 'declined');
    if (c.phase !== 'ended') { stopSpeech(c); snd('hangup'); }
    S.call = null;
    dropCallScreens();
  }
  function callTick(dt) {
    var c = S.call; if (!c) return;
    c.t += dt;
    if (c.phase === 'dialing' || c.phase === 'ringing') {
      c.ringT += dt;
      if (c.ringT >= 1.2) { c.ringT -= 1.2; snd('ringtone_once'); }
      if (c.phase === 'dialing' && c.t >= (c.noAnswer ? 6 : 1.5)) { if (c.noAnswer) endCall('No answer', true, 1.1); else connect(); }
      else if (c.phase === 'ringing' && c.t >= 15) decline(true);
    } else if (c.phase === 'live') {
      c.elapsed += dt;
      var sec = Math.floor(c.elapsed);
      if (sec !== c.sec) {
        c.sec = sec;
        var el = D.view && D.view.querySelector('.hsp-cstat');
        if (el && top() && top().id === 'call') el.textContent = fmtDur(c.elapsed);
      }
      c.lineT -= dt;
      if (c.lineT <= 0) nextLine();
    } else if (c.phase === 'ended') {
      c.endT -= dt;
      if (c.endT <= 0) finishCall();
    }
  }

  /* --------------------------------------------------------- camera + photos */
  function enterCamera() {
    if (S.cam || S.call || !D.root) return false;
    S.cam = { selfie: false, cool: 0 };
    S.modal = null; hideModal();
    A('action', 'camera_on', 'back');
    D.root.classList.add('hsp-camhide');
    D.cam.classList.add('hsp-on');
    camUI();
    return true;
  }
  function exitCamera(silent) {
    if (!S.cam) return;
    S.cam = null;
    A('action', 'camera_off');
    if (D.cam) D.cam.classList.remove('hsp-on');
    if (D.root) D.root.classList.remove('hsp-camhide');
    if (!silent) snd('back');
    S.stack.length = Math.min(S.stack.length, 1);
    if (S.open) show();
  }
  function camInput(a) {
    if (a === 'ok' || a === 'enter') { shoot(); return true; }
    if (a === 'x') { flip(); return true; }
    if (a === 'back' || a === 'backspace') { exitCamera(false); return true; }
    return a === 'up' || a === 'down' || a === 'left' || a === 'right';
  }
  function shoot() {
    if (!S.cam || S.cam.cool > 0) return;
    S.cam.cool = 0.45;
    var url = A('takePhoto', !!S.cam.selfie);
    if (D.camFlash) { D.camFlash.classList.remove('hsp-go'); void D.camFlash.offsetWidth; D.camFlash.classList.add('hsp-go'); }
    snd('shutter');
    if (typeof url === 'string' && url.indexOf('data:image/') === 0) { addPhoto(url); camMsg('Saved to Photos'); }
    else camMsg(has('takePhoto') ? 'Photo failed' : 'Camera unavailable');
  }
  function flip() {
    if (!S.cam) return;
    S.cam.selfie = !S.cam.selfie;
    A('action', 'camera_on', S.cam.selfie ? 'selfie' : 'back');
    snd('select');
    camUI();
  }
  function camMsg(t) {
    if (!D.camMsg) return;
    D.camMsg.textContent = t;
    D.camMsg.classList.add('hsp-show');
    var tok = (S.camMsgTok = (S.camMsgTok || 0) + 1);
    after(1.5, function () { if (S.camMsgTok === tok && D.camMsg) D.camMsg.classList.remove('hsp-show'); });
  }
  function camUI() {
    if (!D.cam) return;
    D.camHint.innerHTML = K('A', 'Enter') + ' take photo' + SEP + K('X') + ' selfie' + SEP + K('B', 'Backspace') + ' close';
    D.camMode.innerHTML = '<i></i>' + (S.cam && S.cam.selfie ? 'Selfie' : 'Rear camera');
    var p = S.photos[0], src = p ? p.src : '';
    if (D.camThumb._src !== src) {
      D.camThumb._src = src;
      D.camThumb.style.backgroundImage = src ? 'url("' + src + '")' : 'none';
      if (src) D.camThumb.classList.add('hsp-has'); else D.camThumb.classList.remove('hsp-has');
    }
  }
  function idxOf(id) { for (var i = 0; i < S.photos.length; i++) if (S.photos[i].id === id) return i; return -1; }
  function addPhoto(url) {
    var rec = { id: 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36), src: url, time: stamp(), pending: true };
    S.photos.unshift(rec);
    if (S.photos.length > MAXP) S.photos.length = MAXP;
    camUI();
    downscale(url, function (small) {
      rec.pending = false;
      if (!small) { var i = S.photos.indexOf(rec); if (i >= 0) S.photos.splice(i, 1); }
      else rec.src = small;
      savePhotos();
      camUI();
      refreshVisible();
    });
  }
  function downscale(url, cb) {
    var done = false;
    function fin(v) { if (!done) { done = true; cb(v); } }
    try {
      if (typeof Image === 'undefined' || typeof document === 'undefined') return fin(url);
      var img = new Image();
      img.onload = function () {
        try {
          var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
          if (!w || !h) return fin(url);
          var W = Math.min(480, w), H = Math.max(1, Math.round(h * W / w));
          var cv = document.createElement('canvas');
          cv.width = W; cv.height = H;
          var x = cv.getContext('2d');
          if (!x) return fin(url);
          x.drawImage(img, 0, 0, W, H);
          fin(cv.toDataURL('image/jpeg', 0.72));
        } catch (e) { fin(url); }
      };
      img.onerror = function () { fin(null); };
      img.src = url;
    } catch (e) { fin(url); }
  }
  function savePhotos() {
    var ls = store(); if (!ls) return;
    var list = S.photos.filter(function (p) { return !p.pending; }).slice(0, MAXP);
    var total = list.length, saved = false;
    for (;;) {
      try {
        ls.setItem(PKEY, JSON.stringify(list.map(function (p) { return { id: p.id, src: p.src, time: p.time }; })));
        saved = true; break;
      } catch (e) {
        if (list.length) list.pop();                   /* quota: drop the oldest and retry */
        else { try { ls.removeItem(PKEY); } catch (e2) { /* ignore */ } break; }
      }
    }
    if (saved && list.length < total) {
      var keep = {};
      list.forEach(function (p) { keep[p.id] = 1; });
      S.photos = S.photos.filter(function (p) { return p.pending || keep[p.id]; });
    }
  }
  function loadPhotos() {
    var ls = store(); if (!ls) return;
    try {
      var raw = ls.getItem(PKEY), list = raw ? JSON.parse(raw) : [];
      S.photos = arr(list).filter(function (p) { return p && typeof p.src === 'string' && p.src.indexOf('data:image/') === 0; })
        .slice(0, MAXP).map(function (p, i) { return { id: str(p.id) || ('p-old-' + i), src: p.src, time: str(p.time) }; });
    } catch (e) { S.photos = []; }
  }
  function askDelete(id) {
    if (idxOf(id) < 0) return;
    confirmBox('Delete photo?', "It'll be gone for good.", function () {
      var i = idxOf(id); if (i < 0) return;
      S.photos.splice(i, 1);
      savePhotos(); camUI();
      var s = top();
      if (s && s.id === 'photo') {
        if (!S.photos.length) S.stack.pop();
        else s.p.id = S.photos[Math.min(i, S.photos.length - 1)].id;
      }
      show();
    });
  }

  /* ------------------------------------------------------------------ open / close */
  function launch(id) {
    if (id === 'camera') return enterCamera();
    if (!SCREENS[id]) return false;
    push(id);
  }
  function open(silent) {
    if (!S.inited || !D.root) return false;
    if (S.open) return true;
    S.open = true;
    S.frame++;
    if (!S.stack.length) S.stack = [mk('home')];
    S.stack.length = 1;
    D.root.classList.add('hsp-open');
    if (!silent) snd('phone_open');
    clockTick(1, true);
    show();
    return true;
  }
  function close(silent) {
    if (!S.open) return false;
    if (S.cam) exitCamera(true);
    if (S.call) abortCall();
    S.modal = null; hideModal();
    S.open = false;
    if (D.root) D.root.classList.remove('hsp-open');
    S.stack.length = Math.min(S.stack.length, 1);
    if (!silent) snd('phone_close');
    return true;
  }
  function openApp(id, arg) {
    if (!S.inited) return false;
    id = appId(id);
    if (!APPMAP[id]) return false;
    if (inCall()) return false;
    if (S.call) finishCall();
    if (!S.open) open(false);
    if (S.cam && id === 'camera') return true;
    if (S.cam) exitCamera(true);
    S.modal = null; hideModal();
    S.stack.length = 1;
    var home = S.stack[0];
    home.key = id;
    if (id === 'messages' && arg != null && str(arg)) { push('messages'); openThread(str(arg)); }
    else launch(id);
    return true;
  }

  /* ------------------------------------------------------------------ update */
  function clockTick(dt, force) {
    S.clkT -= dt;
    if (S.clkT > 0 && !force) return;
    S.clkT = 0.25;
    var c = clockNow(), s = c.h12 + ':' + pad2(c.m);
    var full = s + c.ap;
    if (full === S.clockStr && !force) return;
    S.clockStr = full;
    if (D.time) D.time.innerHTML = s + '<small>' + c.ap + '</small>';
    var hc = D.view && D.view.querySelector('.hsp-hclock');
    if (hc) hc.innerHTML = s + '<small>' + c.ap + '</small>';
  }
  function update(dt) {
    if (!S.inited) return;
    dt = num(dt, 0);
    if (dt > 5) dt /= 1000;          /* tolerate a game that passes milliseconds */
    if (dt < 0) dt = 0;
    if (dt > 0.25) dt = 0.25;
    S.frame++;
    if (S.timers.length) {
      var due = [];
      S.timers = S.timers.filter(function (tm) { tm.t -= dt; if (tm.t <= 0) { due.push(tm); return false; } return true; });
      due.forEach(function (tm) { try { tm.fn(); } catch (e) { warn(e); } });
    }
    callTick(dt);
    if (S.cam && S.cam.cool > 0) S.cam.cool -= dt;
    noteTick(dt);
    clockTick(dt, false);
    if (S.open && !S.cam) {
      var s = top();
      if (s && s.def.every) {
        s.t += dt;
        if (s.t >= s.def.every) { s.t = 0; refresh(s); }
      }
    }
  }

  /* ------------------------------------------------------------------ render helpers */
  function hdr(title, bg, light) {
    return '<div class="hsp-hdr' + (light ? ' hsp-hl' : '') + '" style="background:' + bg + '"><span class="hsp-bk" data-act="back" title="Back">' + CHEV + '</span><span class="hsp-ht">' + title + '</span></div>';
  }
  function appWrap(title, bg, body, cls, light) {
    return '<div class="hsp-app' + (cls ? ' ' + cls : '') + '">' + hdr(title, bg, light) + '<div class="hsp-body hsp-scroll">' + body + '</div></div>';
  }
  function empty(html) { return '<div class="hsp-empty">' + html + '</div>'; }
  function av(c, cls) { return '<span class="hsp-av' + (cls ? ' ' + cls : '') + '" style="background:' + col(c.color, '#555') + '">' + esc(c.initials) + '</span>'; }
  var KEYPAD = [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['del', '0', 'send']];
  var DIALPAD = [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['*', '0', '#'], ['del', 'call']];
  function keypad(rowsDef, s, fn, cls) {
    var h = '<div class="hsp-keys' + (cls ? ' ' + cls : '') + '">';
    rowsDef.forEach(function (row, r) {
      row.forEach(function (k) {
        var lbl = k === 'del' ? DELG : k === 'send' ? 'Send' : k === 'call' ? G.phone + 'Call' : esc(k);
        h += '<span class="hsp-key hsp-key-' + (/^[\d*#]$/.test(k) ? 'n' : k) + '"' +
          F({ row: 'k' + r, key: 'k:' + k, ok: function () { return fn(s, k); } }) + '>' + lbl + '</span>';
      });
    });
    return h + '</div>';
  }
  function badges() {
    var m = 0;
    Object.keys(S.threads).forEach(function (k) { m += S.threads[k].unread; });
    var e = 0;
    allEmails().forEach(function (x) { if (!x.read) e++; });
    return { messages: m, email: e, phone: S.missed, rakoon: num(A('rakoon', 'badge'), 0) };
  }
  var TAGC = { crime: '#d7262e', city: '#2b7cff', sports: '#1f9d55', weather: '#1a8fb0', transit: '#b8860b' };
  function tag(t) { return '<span class="hsp-tag" style="background:' + (TAGC[str(t).toLowerCase()] || '#555') + '">' + esc(t) + '</span>'; }
  function lineColor(n) {
    n = str(n).replace(/\D/g, '');
    return n === '2' ? '#00923f' : n === '4' ? '#a8518a' : n === '5' ? '#f37021' : n === '6' ? '#959595' : '#ffc425';
  }
  function modeOf(m) { m = str(m).toLowerCase(); return m === 'bus' || m === 'subway' ? m : 'streetcar'; }
  function routeChip(route, mode) {
    var st = '';
    if (mode === 'subway') { var c = lineColor(route); st = ' style="background:' + c + ';color:' + textOn(c) + '"'; }
    return '<span class="hsp-rc hsp-rc-' + mode + '"' + st + '>' + esc(route) + '</span>';
  }
  function minsTxt(m) { return m <= 0 ? 'Due' : m + ' min'; }
  function nearby() {
    return arr(A('transitNearby')).filter(function (x) { return x && typeof x === 'object'; }).slice(0, 10).map(function (st) {
      var groups = [], gm = {};
      arr(st.arrivals).forEach(function (a) {
        if (!a) return;
        var k = str(a.route) + '|' + str(a.dest), g = gm[k];
        if (!g) { g = gm[k] = { route: str(a.route), name: str(a.name), dest: str(a.dest), mins: [] }; groups.push(g); }
        var m = num(a.min, null);
        if (m != null) g.mins.push(Math.max(0, Math.round(m)));
      });
      groups.forEach(function (g) { g.mins.sort(function (a, b) { return a - b; }); g.mins = g.mins.slice(0, 3); });
      groups.sort(function (a, b) { return (a.mins.length ? a.mins[0] : 999) - (b.mins.length ? b.mins[0] : 999); });
      return { stop: str(st.stop), name: str(st.name) || 'Stop', dist: num(st.dist, null), mode: modeOf(st.mode), groups: groups.slice(0, 5) };
    });
  }
  function subway() {
    return arr(A('subwayLines')).filter(function (x) { return x && typeof x === 'object'; }).map(function (l) {
      var n = str(l.line);
      return {
        line: n, name: str(l.name) || ('Line ' + n), color: col(l.color, lineColor(n)), status: str(l.status) || 'Regular service',
        stations: arr(l.stations).filter(Boolean).map(function (st) {
          return { name: str(st.name) || '—', next: arr(st.next).filter(Boolean).slice(0, 2).map(function (x) { return { dest: str(x.dest), min: num(x.min, null) }; }) };
        })
      };
    });
  }
  function normSetting(x, over) {
    var id = str(x.id), type = ['toggle', 'slider', 'choice'].indexOf(x.type) >= 0 ? x.type : 'toggle';
    var v = Object.prototype.hasOwnProperty.call(over, id) ? over[id] : x.value;
    var it = { id: id, label: str(x.label) || id, type: type };
    if (type === 'toggle') it.v = !!v;
    else if (type === 'slider') {
      it.min = num(x.min, 0); it.max = num(x.max, 1);
      if (!(it.max > it.min)) it.max = it.min + 1;
      it.step = num(x.step, 0) > 0 ? num(x.step, 0) : (it.max - it.min) / 10;
      it.v = clamp(num(v, it.min), it.min, it.max);
    } else {
      it.opts = arr(x.options).map(function (o) { return o && typeof o === 'object' ? { v: o.value, l: str(o.label != null ? o.label : o.value) } : { v: o, l: str(o) }; });
      it.i = 0;
      for (var i = 0; i < it.opts.length; i++) if (it.opts[i].v === v || str(it.opts[i].v) === str(v)) { it.i = i; break; }
      it.v = it.opts.length ? it.opts[it.i].v : v;
    }
    return it;
  }
  function decimals(step) { var s = String(step), i = s.indexOf('.'); return i < 0 ? 0 : Math.min(4, s.length - i - 1); }

  /* ================================================================== SCREENS */
  SCREENS.home = {
    every: 5,
    load: function () {
      var w = A('weather');
      return { b: badges(), w: w && typeof w === 'object' && isFinite(num(w.temp, NaN)) ? [Math.round(num(w.temp, 0)), str(w.cond)] : null };
    },
    render: function (s) {
      var c = clockNow(), d = s.d || { b: {} };
      var h = '<div class="hsp-home"><div class="hsp-widget"><div class="hsp-hclock">' + c.h12 + ':' + pad2(c.m) + '<small>' + c.ap + '</small></div>' +
        '<div class="hsp-hsub">Toronto' + (d.w ? ' · ' + d.w[0] + '° ' + esc(condName(d.w[1])) : '') + '</div></div><div class="hsp-grid hsp-scroll">';
      APPS.forEach(function (a, i) {
        var n = d.b[a.id] || 0;
        h += '<div class="hsp-ai"' + F({ row: 'r' + Math.floor(i / 3), key: a.id, ok: function () { return launch(a.id); } }) + '>' +
          '<span class="hsp-ico hsp-ico-' + a.id + '" style="background:' + a.bg + '">' + a.svg +
          (n ? '<b class="hsp-badge">' + (n > 99 ? '99+' : n) + '</b>' : '') + '</span><span class="hsp-al">' + esc(a.name) + '</span></div>';
      });
      return h + '</div></div>';
    }
  };

  SCREENS.messages = {
    load: function () {
      var out = [], seen = {};
      Object.keys(S.threads).map(function (k) { return S.threads[k]; })
        .filter(function (t) { return t.msgs.length || t.typing; })
        .sort(function (a, b) { return b.seq - a.seq; })
        .forEach(function (t) {
          var c = contactInfo(t.id), last = t.msgs[t.msgs.length - 1];
          seen[t.id] = 1;
          out.push({ id: t.id, name: c.name, color: c.color, initials: c.initials, unread: t.unread, time: last ? last.time : '',
            last: t.typing ? 'typing…' : last ? (last.from === 'me' ? 'You: ' : '') + last.text : '' });
        });
      contactList().filter(function (c) { return c.text && !seen[c.id]; }).slice().sort(byName).forEach(function (c) {
        out.push({ id: c.id, name: c.name, color: c.color, initials: c.initials, unread: 0, time: '', last: c.sub || 'No messages yet' });
      });
      return out;
    },
    render: function (s) {
      var L = s.d || [], b = '';
      if (!L.length) b = empty('No messages yet.');
      L.forEach(function (t) {
        b += '<div class="hsp-row hsp-th' + (t.unread ? ' hsp-unread' : '') + '"' + F({ key: t.id, ok: function () { openThread(t.id); } }) + '>' + av(t) +
          '<span class="hsp-tx"><b>' + esc(t.name) + '</b><small>' + esc(t.last) + '</small></span>' +
          '<span class="hsp-rm">' + esc(t.time) + (t.unread ? '<i class="hsp-dot"></i>' : '') + '</span></div>';
      });
      return appWrap('Messages', '#1fbf5f', b);
    }
  };

  function ttcKey(s, k) {
    if (k === 'send') {
      if (!s.field) return false;
      var f = s.field; s.field = '';
      sendText(s.p.id, f);
      return 'quiet';
    }
    if (k === 'del') { if (!s.field) return false; s.field = s.field.slice(0, -1); refresh(s); return; }
    if (s.field.length >= 6) return false;
    s.field += k; refresh(s);
  }
  SCREENS.thread = {
    init: function (s) {
      s.isTTC = s.p.id === 'ttc';
      s.field = str(s.p.prefill).replace(/\D/g, '').slice(0, 6);
      if (s.field) s.key = 'k:send';
      s.lastSeq = -1; s.lastTyping = -1;
      thread(s.p.id).unread = 0;
    },
    load: function (s) {
      var th = thread(s.p.id);
      th.unread = 0;
      var q = arr(A('quickTexts', s.p.id)).map(str).filter(Boolean).slice(0, 8);
      return { seq: th.seq, n: th.msgs.length, typing: th.typing, q: q, f: s.field };
    },
    render: function (s) {
      var th = thread(s.p.id), c = contactInfo(s.p.id), d = s.d || { q: [] };
      var h = '<div class="hsp-app hsp-thread">' + hdr(av(c, 'hsp-av-s') + '<span>' + esc(c.name) + '</span>', '#1c1f26') + '<div class="hsp-msgs hsp-scroll">';
      if (!th.msgs.length && !th.typing) h += empty(s.isTTC ? 'Text a stop number to get the next arrivals.' : 'No messages yet.');
      th.msgs.forEach(function (m) {
        h += '<div class="hsp-bub ' + (m.from === 'me' ? 'hsp-me' : 'hsp-them') + '">' + esc(m.text).replace(/\n/g, '<br>') + '<small>' + esc(m.time) + '</small></div>';
      });
      if (th.typing) h += '<div class="hsp-bub hsp-them hsp-typing"><i></i><i></i><i></i><span>typing…</span></div>';
      h += '</div><div class="hsp-compose">';
      if (s.isTTC) {
        h += '<div class="hsp-field">' + (s.field ? esc(s.field) : '<span class="hsp-ph">Stop number</span>') + '<i class="hsp-caret"></i></div>';
        if (d.q.length) {
          h += '<div class="hsp-chips hsp-scroll">';
          d.q.forEach(function (q) { h += '<span class="hsp-chip"' + F({ row: 'q', key: 'q:' + q, snd: false, ok: function () { return sendText(s.p.id, q) ? 'quiet' : false; } }) + '>' + esc(q) + '</span>'; });
          h += '</div>';
        }
        h += keypad(KEYPAD, s, ttcKey);
      } else if (d.q.length) {
        h += '<div class="hsp-qlist hsp-scroll">';
        d.q.forEach(function (q, i) { h += '<span class="hsp-chip"' + F({ key: 'q:' + i, snd: false, ok: function () { return sendText(s.p.id, q) ? 'quiet' : false; } }) + '>' + esc(q) + '</span>'; });
        h += '</div>';
      } else h += '<div class="hsp-foot">No quick replies right now.</div>';
      return h + '</div></div>';
    },
    after: function (s) {
      var d = s.d || {};
      if (d.seq !== s.lastSeq || d.typing !== s.lastTyping) {
        s.lastSeq = d.seq; s.lastTyping = d.typing;
        var m = D.view.querySelector('.hsp-msgs');
        if (m) m.scrollTop = m.scrollHeight || 1e6;
      }
    },
    key: function (s, a, v) {
      if (!s.isTTC) return false;
      if (a === 'digit' || a === 'char') {
        var ch = str(v);
        if (!/^[0-9]$/.test(ch)) return false;
        if (s.field.length >= 6) { snd('error'); return true; }
        s.field += ch; snd('move'); refresh(s);
        return true;
      }
      if (a === 'backspace' && s.field) { s.field = s.field.slice(0, -1); snd('move'); refresh(s); return true; }
      if (a === 'enter' && s.field) { ttcKey(s, 'send'); return true; }
      return false;
    },
    hint: function (s) {
      if (s.isTTC && S.mode !== 'pad') return '<kbd>0-9</kbd> stop #' + SEP + '<kbd>Enter</kbd> send' + SEP + '<kbd>Backspace</kbd> back';
      return null;
    }
  };

  SCREENS.contacts = {
    load: function () { return contactList().slice().sort(byName); },
    render: function (s) {
      var L = s.d || [], b = '';
      if (!L.length) b = empty('No contacts yet.');
      L.forEach(function (c) {
        b += '<div class="hsp-row"' + F({ key: c.id, ok: function () { push('contact', { id: c.id }); } }) + '>' + av(c) +
          '<span class="hsp-tx"><b>' + esc(c.name) + '</b>' + (c.sub ? '<small>' + esc(c.sub) + '</small>' : '') + '</span>' + CHEVR + '</div>';
      });
      return appWrap('Contacts', '#8e6cf5', b);
    }
  };
  SCREENS.contact = {
    load: function (s) { return contactInfo(s.p.id); },
    render: function (s) {
      var c = s.d || contactInfo(s.p.id);
      var b = '<div class="hsp-ccard">' + av(c, 'hsp-av-l') + '<b>' + esc(c.name) + '</b>' + (c.sub ? '<small>' + esc(c.sub) + '</small>' : '') + '</div><div class="hsp-cbr">';
      if (c.call) b += '<div class="hsp-btn hsp-green"' + F({ row: 'b', key: 'call', ok: function () { return startCall(c.id); } }) + '>' + G.phone + 'Call</div>';
      if (c.text) b += '<div class="hsp-btn hsp-blue"' + F({ row: 'b', key: 'text', ok: function () { openThread(c.id); } }) + '>' + G.messages + 'Text</div>';
      b += '</div>';
      if (!c.call && !c.text) b += empty('No way to reach them right now.');
      return appWrap('Contact', '#8e6cf5', b);
    }
  };

  var DIRN = { out: 'Outgoing', 'in': 'Incoming', missed: 'Missed', declined: 'Declined' };
  SCREENS.phone = {
    init: function () { S.missed = 0; },
    load: function () { return S.recents.map(function (r) { return [r.id, r.name, r.dir, r.time, r.num]; }); },
    render: function () {
      var b = '<div class="hsp-btn hsp-blue"' + F({ key: 'keypad', ok: function () { push('dial'); } }) + '>' + G.phone + 'Keypad</div><div class="hsp-sec">Recents</div>';
      if (!S.recents.length) b += empty('No calls yet this session.');
      S.recents.forEach(function (r, i) {
        b += '<div class="hsp-row"' + F({ key: 'r' + i, ok: function () { return r.num ? dialNumber(r.num) : startCall(r.id); } }) + '>' +
          '<span class="hsp-dir hsp-dir-' + r.dir + '">' + (r.dir === 'declined' ? XG : ARROW) + '</span>' +
          '<span class="hsp-tx"><b>' + esc(r.name) + '</b><small>' + DIRN[r.dir] + ' · ' + esc(r.time) + '</small></span></div>';
      });
      return appWrap('Phone', '#2b7cff', b);
    }
  };
  function dialKey(s, k) {
    if (k === 'call') { var n = s.num; if (!n) return false; s.num = ''; return dialNumber(n); }
    if (k === 'del') { if (!s.num) return false; s.num = s.num.slice(0, -1); refresh(s); return; }
    if (s.num.length >= 15) return false;
    s.num += k; refresh(s);
  }
  SCREENS.dial = {
    init: function (s) { s.num = ''; },
    load: function (s) { return s.num; },
    render: function (s) {
      return '<div class="hsp-app hsp-dial">' + hdr('Keypad', '#2b7cff') +
        '<div class="hsp-dnum">' + (s.num ? esc(fmtNum(s.num)) : '<span class="hsp-ph">Enter a number</span>') + '</div>' +
        keypad(DIALPAD, s, dialKey) + '</div>';
    },
    key: function (s, a, v) {
      if (a === 'digit' || a === 'char') {
        var ch = str(v);
        if (!/^[0-9*#+]$/.test(ch)) return false;
        if (dialKey(s, ch) === false) snd('error'); else snd('move');
        return true;
      }
      if (a === 'backspace' && s.num) { dialKey(s, 'del'); snd('move'); return true; }
      if (a === 'enter' && s.num) { if (dialKey(s, 'call') === false) snd('error'); return true; }
      return false;
    },
    hint: function () {
      return S.mode === 'pad' ? null : '<kbd>0-9</kbd> dial' + SEP + '<kbd>Enter</kbd> call' + SEP + '<kbd>Backspace</kbd> back';
    }
  };

  SCREENS.call = {
    render: function () {
      var c = S.call;
      if (!c) return '<div class="hsp-app hsp-call"></div>';
      var stat = c.phase === 'dialing' ? 'Calling…' : c.phase === 'ringing' ? 'Incoming call' : c.phase === 'live' ? fmtDur(c.elapsed) : (c.endText || 'Call ended');
      var L = c.phase === 'live' ? c.line : null;
      var h = '<div class="hsp-app hsp-call' + (c.phase === 'ringing' || c.phase === 'dialing' ? ' hsp-ringing' : '') + '">' +
        '<div class="hsp-ctop"><div class="hsp-cav" style="background:' + col(c.color, '#555') + '">' + esc(c.initials) + '</div>' +
        '<div class="hsp-cname">' + esc(c.name) + '</div><div class="hsp-cstat">' + esc(stat) + '</div></div>' +
        '<div class="hsp-sub' + (L ? ' hsp-show' : '') + '">' + (L ? '<b>' + esc(L.who) + '</b>' + esc(L.text) : '') + '</div><div class="hsp-cbtns">';
      if (c.phase === 'ringing') {
        h += '<div class="hsp-cb hsp-cb-end" data-act="decline"><span>' + G.phone + '</span>Decline</div>' +
          '<div class="hsp-cb hsp-cb-ans" data-act="answer"><span>' + G.phone + '</span>Answer</div>';
      } else if (c.phase !== 'ended') {
        h += '<div class="hsp-cb hsp-cb-end" data-act="hangup"><span>' + G.phone + '</span>Hang up</div>';
      }
      return h + '</div></div>';
    },
    key: function (s, a) {
      var c = S.call;
      if (!c) { if (a === 'back' || a === 'backspace') { dropCallScreens(); show(); } return a !== 'digit' && a !== 'char' && a !== 'x' && a !== 'y'; }
      if (a === 'ok' || a === 'enter') { if (c.phase === 'ringing') answer(); return true; }
      if (a === 'back' || a === 'backspace') { hangUp(); return true; }
      return a !== 'digit' && a !== 'char' && a !== 'x' && a !== 'y';
    },
    act: function (s, a) { if (a === 'answer') answer(); else if (a === 'decline') decline(false); else if (a === 'hangup') hangUp(); },
    hint: function () {
      var c = S.call;
      if (c && c.phase === 'ringing') return K('A', 'Enter') + ' answer' + SEP + K('B', 'Backspace') + ' decline';
      if (c && c.phase !== 'ended') return K('B', 'Backspace') + ' hang up';
      return K('B', 'Backspace') + ' close';
    }
  };

  SCREENS.email = {
    every: 4,
    load: function () {
      return allEmails().map(function (e) { return { id: e.id, from: e.from, subject: e.subject, time: e.time, read: e.read, snip: e.body.replace(/\s+/g, ' ').slice(0, 70) }; });
    },
    render: function (s) {
      var L = s.d || [], b = '';
      if (!L.length) b = empty('Inbox zero. Enjoy it while it lasts.');
      L.forEach(function (e) {
        b += '<div class="hsp-row hsp-mrow' + (e.read ? '' : ' hsp-unread') + '"' + F({ key: 'e:' + e.id, ok: function () { push('mail', { id: e.id }); } }) + '>' +
          '<span class="hsp-tx"><b>' + esc(e.from) + '</b><span class="hsp-subj">' + esc(e.subject) + '</span>' + (e.snip ? '<small>' + esc(e.snip) + '</small>' : '') + '</span>' +
          '<span class="hsp-rm">' + esc(e.time) + (e.read ? '' : '<i class="hsp-dot"></i>') + '</span></div>';
      });
      return appWrap('Inbox', '#f0782a', b);
    }
  };
  SCREENS.mail = {
    init: function (s) { S.emailRead[s.p.id] = true; A('emailRead', s.p.id); },
    load: function (s) { var L = allEmails(); for (var i = 0; i < L.length; i++) if (L[i].id === s.p.id) return L[i]; return null; },
    render: function (s) {
      var e = s.d;
      if (!e) return appWrap('Inbox', '#f0782a', empty('This email is gone.'));
      return appWrap('Inbox', '#f0782a',
        '<h3 class="hsp-msubj">' + esc(e.subject) + '</h3><div class="hsp-mfrom">' + av({ color: hashCol(e.from), initials: initialsOf(e.from) }, 'hsp-av-s') +
        '<span class="hsp-tx"><b>' + esc(e.from) + '</b>' + (e.time ? '<small>' + esc(e.time) + '</small>' : '') + '</span></div>' +
        '<div class="hsp-text">' + (e.body ? paras(e.body) : '<p><i>(empty)</i></p>') + '</div>');
    },
    hint: function () { return DP('▲ ▼') + ' scroll' + SEP + K('B', 'Backspace') + ' back'; }
  };

  var TAXIS = { none: 'No ride booked', coming: 'Your cab is on the way', waiting: 'Your cab is waiting', riding: 'On the meter', na: 'Dispatch offline' };
  SCREENS.taxi = {
    every: 1,
    load: function () {
      var t = A('taxiStatus');
      if (!t || typeof t !== 'object') return { state: has('taxiStatus') ? 'none' : 'na', text: '', eta: null };
      var st = str(t.state);
      if (!TAXIS[st] || st === 'na') st = 'none';
      var eta = t.eta;
      if (typeof eta === 'number') eta = isFinite(eta) && eta > 0 ? (eta >= 60 ? Math.ceil(eta / 60) + ' min' : Math.ceil(eta) + ' sec') : null;
      else eta = str(eta) || null;
      return { state: st, text: str(t.text), eta: eta };
    },
    render: function (s) {
      var t = s.d || { state: 'none' }, b = '';
      b += '<div class="hsp-tstat"><b>' + esc(TAXIS[t.state]) + '</b>' + (t.text ? '<p>' + esc(t.text) + '</p>' : '') +
        (t.eta && (t.state === 'coming') ? '<span class="hsp-eta">ETA ' + esc(t.eta) + '</span>' : '') + '</div>';
      if (t.state === 'none' || t.state === 'na') {
        b += '<div class="hsp-btn"' + F({ key: 'book', ok: function () { A('action', 'taxi'); refresh(top(), true); } }) + '>' + G.taxi + 'Book a cab</div>';
      } else if (t.state === 'coming' || t.state === 'waiting') {
        b += '<div class="hsp-btn hsp-cancel"' + F({ key: 'cancel', ok: function () { A('action', 'cancel_taxi'); refresh(top(), true); } }) + '>Cancel ride</div>';
      }
      b += '<div class="hsp-tip"><b>TIP</b><span>Mark a waypoint on the map, then hop in. Pay at the end.</span></div>';
      return '<div class="hsp-app hsp-taxi">' + hdr('<span>Downtown Cab Co.<span class="hsp-hsm">We know a shortcut</span></span>', '#ffd000', true) +
        '<div class="hsp-check"></div><div class="hsp-body hsp-scroll">' + b + '</div></div>';
    }
  };

  function setTab(s, t) {
    t = ((t % 3) + 3) % 3;
    if (t === s.tab) return;
    s.tab = t; s.focus = 0; s.key = null;
    snd('move');
    show();
  }
  SCREENS.ttc = {
    every: 3,
    init: function (s) { s.tab = clamp(Math.floor(num(s.p.tab, 0)), 0, 2); },
    load: function (s) {
      if (s.tab === 0) return { tab: 0, stops: nearby() };
      if (s.tab === 1) return { tab: 1, lines: subway().map(function (l) { return { line: l.line, name: l.name, color: l.color, status: l.status }; }) };
      var q = arr(A('quickTexts', 'ttc')).map(str).filter(function (t) { return /^\d{3,6}$/.test(t); });
      return { tab: 2, ex: q[0] || '4521' };
    },
    lr: function (s, dir) { setTab(s, s.tab + dir); return true; },
    act: function (s, a) { if (a.indexOf('tab:') === 0) setTab(s, +a.slice(4)); },
    render: function (s) {
      var d = s.d || {}, h = '<div class="hsp-app hsp-ttc">' + hdr('<span class="hsp-tlogo">TTC</span><span>Transit</span>', '#d7262e') + '<div class="hsp-tabs">';
      ['Nearby', 'Subway', 'Text a stop'].forEach(function (t, i) { h += '<span class="hsp-tab' + (i === s.tab ? ' hsp-on' : '') + '" data-act="tab:' + i + '">' + t + '</span>'; });
      h += '</div><div class="hsp-body hsp-scroll">';
      if (s.tab === 0) {
        var st = d.stops || [];
        if (!has('transitNearby')) h += empty('Live arrivals are offline.');
        else if (!st.length) h += empty('No stops nearby.<br>Walk to a street with a streetcar or bus.');
        st.forEach(function (p) {
          h += '<div class="hsp-stop"' + F({ key: 'stop:' + p.stop + ':' + p.name, ok: function () { openThread('ttc', p.stop); } }) + '>' +
            '<div class="hsp-stop-h"><span class="hsp-mode hsp-mode-' + p.mode + '">' + MODEG[p.mode] + '</span><b>' + esc(p.name) +
            '<small>' + (p.stop ? 'Stop #' + esc(p.stop) : '') + (p.dist != null ? (p.stop ? ' · ' : '') + dist(p.dist) : '') + '</small></b></div>';
          if (!p.groups.length) h += '<div class="hsp-arr"><span class="hsp-ad">No service right now</span></div>';
          p.groups.forEach(function (g) {
            h += '<div class="hsp-arr">' + routeChip(g.route, p.mode) + '<span class="hsp-ad">' + esc(g.name || ('Route ' + g.route)) +
              (g.dest ? '<small>' + esc(g.dest) + '</small>' : '') + '</span><span class="hsp-am">' + (g.mins.length ? minsTxt(g.mins[0]) : '—') +
              (g.mins.length > 1 ? '<small>then ' + g.mins.slice(1).join(', ') + '</small>' : '') + '</span></div>';
          });
          h += '</div>';
        });
        if (st.length) h += '<p class="hsp-foot">Live times · select a stop to text its number</p>';
      } else if (s.tab === 1) {
        var L = d.lines || [];
        if (!L.length) h += empty('Subway info is offline.');
        L.forEach(function (l) {
          h += '<div class="hsp-row"' + F({ key: 'line:' + l.line, ok: function () { push('line', { line: l.line }); } }) + '>' +
            '<span class="hsp-lnum" style="background:' + l.color + ';color:' + textOn(l.color) + '">' + esc(l.line) + '</span>' +
            '<span class="hsp-tx"><b>' + esc(l.name) + '</b><small class="' + (/regular|good|normal|on time/i.test(l.status) ? 'hsp-ok' : 'hsp-warn') + '">' + esc(l.status) + '</small></span>' + CHEVR + '</div>';
        });
      } else {
        h += '<div class="hsp-pole"><div class="hsp-psign"><b>TTC</b><span>Stop number</span><big>' + esc(d.ex || '4521') + '</big><small>Text it for next arrivals</small></div><i></i></div>' +
          '<p class="hsp-pp">Every TTC stop has a number on its pole.</p>' +
          '<p class="hsp-pp">Text that number to <b>TTC time indicator</b> and it texts you back the next arrivals.</p>' +
          '<div class="hsp-btn"' + F({ key: 'open', ok: function () { openThread('ttc'); } }) + '>' + G.messages + 'Text a stop</div>';
      }
      return h + '</div></div>';
    },
    hint: function () { return DP('◀ ▶') + ' tabs' + SEP + hintDefault(); }
  };
  SCREENS.line = {
    every: 3,
    load: function (s) { var L = subway().filter(function (l) { return l.line === str(s.p.line); }); return L[0] || null; },
    render: function (s) {
      var L = s.d;
      if (!L) return appWrap('Subway', '#d7262e', empty('Line info is offline.'));
      var h = '<div class="hsp-app">' + hdr('<span class="hsp-lnum" style="background:' + L.color + ';color:' + textOn(L.color) + '">' + esc(L.line) + '</span><span>' + esc(L.name) + '</span>', '#1c1f26') +
        '<div class="hsp-lstat ' + (/regular|good|normal|on time/i.test(L.status) ? 'hsp-ok' : 'hsp-warn') + '">' + esc(L.status) + '</div>' +
        '<div class="hsp-body hsp-scroll"><div class="hsp-stns" style="--lc:' + L.color + '">';
      if (!L.stations.length) h += empty('No stations listed.');
      L.stations.forEach(function (st, i) {
        h += '<div class="hsp-stn' + (i === 0 || i === L.stations.length - 1 ? ' hsp-term' : '') + '"' + F({ key: 'stn:' + i + ':' + st.name }) + '><b>' + esc(st.name) + '</b>';
        st.next.forEach(function (n) { h += '<small>' + esc(n.dest || 'Next') + ' · <em>' + (n.min == null ? '—' : minsTxt(Math.round(n.min))) + '</em></small>'; });
        h += '</div>';
      });
      return h + '</div></div></div>';
    },
    hint: function () { return DP('▲ ▼') + ' stations' + SEP + K('B', 'Backspace') + ' back'; }
  };

  SCREENS.weather = {
    every: 10,
    load: function () {
      var w = A('weather');
      if (!w || typeof w !== 'object') return null;
      var hl = arr(w.hiLo);
      return {
        cond: wCond(w.cond), temp: Math.round(num(w.temp, 0)), feels: num(w.feels, null), wind: num(w.wind, null), desc: str(w.desc),
        hi: num(hl[0], null), lo: num(hl[1], null), h: clockNow().h,
        hourly: arr(w.hourly).filter(Boolean).slice(0, 8).map(function (x) { return { h: num(x.h, 0), cond: wCond(x.cond), temp: Math.round(num(x.temp, 0)) }; })
      };
    },
    render: function (s) {
      var w = s.d;
      if (!w) return appWrap('Weather', 'transparent', empty('Weather is unavailable.'), 'hsp-wx hsp-wx-cloudy');
      var night = isNight(w.h);
      var cls = w.cond === 'clear' ? (night ? 'hsp-wx-night' : '') : w.cond === 'cloudy' ? (night ? 'hsp-wx-night' : 'hsp-wx-cloudy') : 'hsp-wx-' + w.cond;
      function deg(v) { return v == null ? '—' : Math.round(v) + '°'; }
      var b = '<div class="hsp-wnow">' + wIcon(w.cond, night) + '<div class="hsp-wt">' + w.temp + '°</div><div class="hsp-wd">' + esc(w.desc || condName(w.cond)) + '</div></div>' +
        '<div class="hsp-wgrid"><div>Feels like<b>' + deg(w.feels) + '</b></div><div>Wind<b>' + (w.wind == null ? '—' : Math.round(w.wind) + ' km/h') + '</b></div>' +
        '<div>High / Low<b>' + deg(w.hi) + ' / ' + deg(w.lo) + '</b></div></div>';
      if (w.hourly.length) {
        b += '<div class="hsp-hours">';
        w.hourly.forEach(function (x) { b += '<div><span>' + hourLbl(x.h) + '</span>' + wIcon(x.cond, isNight(x.h)) + '<b>' + x.temp + '°</b></div>'; });
        b += '</div>';
      }
      return appWrap('Toronto', 'transparent', b, 'hsp-wx ' + cls);
    },
    hint: function () { return K('Y') + ' refresh' + SEP + K('B', 'Backspace') + ' back'; }
  };

  function mast() {
    return '<div class="hsp-mast"><span class="hsp-bk" data-act="back" title="Back">' + CHEV + '</span><div><b>The Daily Bun</b><small>Toronto news, lightly toasted</small></div></div>';
  }
  SCREENS.news = {
    every: 8,
    load: function () {
      return arr(A('news')).filter(function (n) { return n && typeof n === 'object'; }).slice(0, 40).map(function (n, i) {
        return { id: n.id != null ? str(n.id) : 'n' + i, title: str(n.title) || 'Untitled', body: str(n.body), time: str(n.time), tag: str(n.tag) || 'City' };
      });
    },
    render: function (s) {
      var L = s.d || [], h = '<div class="hsp-app hsp-news">' + mast() + '<div class="hsp-body hsp-scroll">';
      if (!L.length) h += empty('No news is good news.');
      L.forEach(function (n) {
        h += '<div class="hsp-row"' + F({ key: 'n:' + n.id, ok: function () { push('article', { item: n }); } }) + '><span class="hsp-nm">' + tag(n.tag) + esc(n.time) + '</span><span class="hsp-nt">' + esc(n.title) + '</span></div>';
      });
      return h + '</div></div>';
    }
  };
  SCREENS.article = {
    render: function (s) {
      var n = s.p.item || {};
      return '<div class="hsp-app hsp-news">' + mast() + '<div class="hsp-body hsp-scroll hsp-art"><span class="hsp-nm">' + tag(n.tag) + esc(n.time) + '</span>' +
        '<h3>' + esc(n.title) + '</h3><div class="hsp-text">' + (n.body ? paras(n.body) : '<p>Developing story. More soon.</p>') + '</div></div></div>';
    },
    hint: function () { return DP('▲ ▼') + ' scroll' + SEP + K('B', 'Backspace') + ' back'; }
  };

  SCREENS.photos = {
    load: function () { return S.photos.map(function (p) { return p.id + (p.pending ? '*' : ''); }); },
    render: function () {
      if (!S.photos.length) return appWrap('Photos', '#ff4f8b', empty('No photos yet.<br>Open Camera and press ' + K('A', 'Enter') + '.'));
      var b = '<div class="hsp-pgrid">';
      S.photos.forEach(function (p, i) {
        b += '<span class="hsp-pt"' + F({ row: 'p' + Math.floor(i / 3), key: p.id, ok: function () { push('photo', { id: p.id }); } }) + '><img src="' + esc(p.src) + '" alt=""></span>';
      });
      return appWrap('Photos', '#ff4f8b', b + '</div>');
    },
    x: function (s) { var o = s.nav[s.focus]; if (o && o.key) askDelete(o.key); },
    hint: function () { return S.photos.length ? K('A', 'Enter') + ' view' + SEP + K('X') + ' delete' + SEP + K('B', 'Backspace') + ' back' : null; }
  };
  SCREENS.photo = {
    load: function (s) { var i = idxOf(s.p.id); return i < 0 ? null : [s.p.id, i, S.photos.length]; },
    render: function (s) {
      var i = idxOf(s.p.id), p = S.photos[i];
      if (!p) return appWrap('Photos', '#ff4f8b', empty('Photo deleted.'));
      return '<div class="hsp-app hsp-pview">' + hdr('<span>Photo ' + (i + 1) + ' of ' + S.photos.length + '</span>', '#000') +
        '<div class="hsp-pfull"><img src="' + esc(p.src) + '" alt="Photo ' + (i + 1) + '"></div><div class="hsp-pinfo">' + (p.time ? 'Taken at ' + esc(p.time) : '&nbsp;') + '</div></div>';
    },
    lr: function (s, dir) {
      var n = S.photos.length, i = idxOf(s.p.id);
      if (n < 2 || i < 0) return true;
      s.p.id = S.photos[(i + dir + n) % n].id;
      snd('move'); show();
      return true;
    },
    x: function (s) { askDelete(s.p.id); },
    y: function (s) {
      var p = S.photos[idxOf(s.p.id)];
      if (!p || !has('rakoon')) return;
      confirmBox('Post to Rakoon?', 'Your friends will see it and react.', function () { A('rakoon', 'post', p.src); flashMsg('rakoon', 'Posted!', 'Your friends will see it soon.'); });
    },
    hint: function () { return DP('◀ ▶') + ' browse' + SEP + K('X') + ' delete' + SEP + (has('rakoon') ? K('Y') + ' post' + SEP : '') + K('B', 'Backspace') + ' back'; }
  };

  SCREENS.bank = {
    every: 1,
    load: function () {
      var b = A('bank'), c = A('cash');
      return { msg: b && typeof b === 'object' && b.msg ? str(b.msg) : "Your account isn't open yet. Coming soon.", cash: isFinite(num(c, NaN)) ? Math.round(num(c, 0)) : null };
    },
    render: function (s) {
      var d = s.d || {};
      return appWrap('<span>FleeceBank<span class="hsp-hsm">We\'ve got you covered</span></span>', '#127a57',
        '<div class="hsp-lock">' + LOCKG + '<p>' + esc(d.msg) + '</p><div class="hsp-cashbox"><small>Cash on hand</small><b>' + (d.cash == null ? '—' : money(d.cash)) + '</b></div>' +
        '<span class="hsp-sheep">FleeceBank · Deposits insured by good vibes</span></div>', 'hsp-bank');
    }
  };

  var JOBST = { available: 'Available', active: 'Active', done: 'Done', locked: 'Locked' };
  SCREENS.jobs = {
    every: 2,
    load: function () {
      return arr(A('jobs')).filter(function (j) { return j && typeof j === 'object' && j.id != null; }).map(function (j) {
        return { id: j.id, name: str(j.name) || 'Job', desc: str(j.desc), state: JOBST[j.state] ? j.state : 'available', reward: num(j.reward, null) };
      });
    },
    render: function (s) {
      var L = s.d || [], b = '';
      if (!L.length) b = empty('No jobs right now.<br>Check back later.');
      L.forEach(function (j) {
        b += '<div class="hsp-row hsp-job' + (j.state === 'locked' ? ' hsp-locked' : '') + '"' + F({
          key: 'j:' + j.id, ok: function () {
            if (j.state === 'locked') { flashMsg('jobs', 'Locked', 'That job is not open yet.'); return false; }
            if (j.state === 'active') { flashMsg('jobs', 'Already active', j.name); return false; }
            confirmBox('Start this job?', j.name + (j.reward != null ? ' · ' + money(j.reward) : ''), function () { A('action', 'start_job', j.id); close(false); });
          }
        }) + '><div class="hsp-jt"><b>' + esc(j.name) + '</b><span class="hsp-st hsp-st-' + j.state + '">' + JOBST[j.state] + '</span></div>' +
          (j.desc ? '<p>' + esc(j.desc) + '</p>' : '') + (j.reward != null ? '<em>' + money(j.reward) + '</em>' : '') + '</div>';
      });
      return appWrap('Jobs', '#3d4b5c', b);
    }
  };

  /* ------------------------------------------------------- Rakoon (short clips and friends; the game side is PHONE_API.rakoon in js/fz-social.js) */
  function rk(op, a, b) { return A('rakoon', op, a, b); }
  function rkAv(p, sz) { return '<span class="hsp-av hsp-rkav" style="background:' + col(p.c, '#555') + (sz ? ';width:' + sz + 'px;height:' + sz + 'px;font-size:' + Math.round(sz * .4) + 'px' : '') + '">' + esc(initialsOf(p.nm)) + '</span>'; }
  var RKT = [['rakoon', 'For you'], ['rkfriends', 'Friends'], ['rkme', 'You'], ['rkpost', 'Post']];
  function rkWrap(on, body) {
    var h = '<div class="hsp-app hsp-rk">' + hdr('<span class="hsp-rkl">' + G.rakoon + 'rakoon</span>', '#16171c');
    if (on) {
      var n = num(rk('badge'), 0);
      h += '<div class="hsp-rkt">';
      RKT.forEach(function (t) {
        h += '<span class="hsp-rktab' + (t[0] === on ? ' hsp-on' : '') + '"' + F({ row: 'rkt', key: 't:' + t[0], ok: function () { if (t[0] === on) return 'quiet'; S.stack.pop(); push(t[0]); } }) + '>' + t[1] + (t[0] === 'rkfriends' && n ? '<b>' + n + '</b>' : '') + '</span>';
      });
      h += '</div>';
    }
    return h + '<div class="hsp-body hsp-scroll">' + body + '</div></div>';
  }
  function rkCm(m, sz) { return '<div class="hsp-rkcm">' + rkAv(m, sz || 22) + '<div><b>' + esc(m.nm) + '</b><p>' + esc(m.t) + '</p></div></div>'; }
  function rkNext(s, dir) {
    var L = arr(rk('feed')), i = -1;
    for (var k = 0; k < L.length; k++) if (L[k].id === s.p.id) i = k;
    if (L.length < 2) return false;
    s.p.id = L[(i + dir + L.length) % L.length].id; s.p.pause = false;
    show();
  }
  SCREENS.rakoon = {
    load: function () { return { L: arr(rk('feed')), n: num(rk('badge'), 0) }; },
    render: function (s) {
      var d = s.d || { L: [], n: 0 }, b = '';
      if (d.n) b += '<div class="hsp-row hsp-rkbn"' + F({ key: 'req', ok: function () { S.stack.pop(); push('rkfriends'); } }) + '>☺ ' + d.n + ' friend request' + (d.n > 1 ? 's' : '') + ' waiting</div>';
      d.L.forEach(function (c) {
        b += '<div class="hsp-rkc"' + F({ key: 'c:' + c.id, ok: function () { push('rkclip', { id: c.id }); } }) + '><canvas width="360" height="450" data-soc="' + esc(c.k) + '"></canvas>' +
          '<div class="hsp-rkcap">' + rkAv(c, 22) + '<b>' + esc(c.nm) + '</b><span>' + (c.liked ? '<i>♥</i> ' : '♡ ') + esc(c.likes) + ' · 💬 ' + num(c.cm, 0) + '</span></div><p>' + esc(c.cap) + '</p></div>';
      });
      return rkWrap('rakoon', b || empty('Nothing here yet.'));
    },
    after: function () { rk('mount', D.view); },
    x: function (s) { var o = s.nav[s.focus]; if (o && o.key && o.key.indexOf('c:') === 0) { rk('like', o.key.slice(2)); refresh(s, true); snd('select'); } },
    hint: function () { return K('A', 'Enter') + ' watch' + SEP + K('X') + ' like' + SEP + K('B', 'Backspace') + ' back'; }
  };
  SCREENS.rkclip = {
    load: function (s) { return rk('clip', s.p.id) || null; },
    render: function (s) {
      var c = s.d;
      if (!c) return rkWrap('', empty('This clip is gone.'));
      var b = '<div class="hsp-rkv"><canvas width="360" height="450" data-soc="' + esc(c.k) + '"' + (s.p.pause ? ' data-play="0"' : '') + '></canvas>' + (s.p.pause ? '<i class="hsp-rkpz">❚❚</i>' : '') + '</div>' +
        '<div class="hsp-rkcap">' + rkAv(c, 26) + '<b>' + esc(c.nm) + '</b><small>@' + esc(c.h) + '</small></div><p class="hsp-rkp">' + esc(c.cap) + '</p>' +
        '<div class="hsp-rkbar"><span class="hsp-chip' + (c.liked ? ' hsp-on' : '') + '"' + F({ row: 'b', key: 'like', ok: function () { rk('like', c.id); refresh(s, true); } }) + '>' + (c.liked ? '♥' : '♡') + ' ' + esc(c.likes) + '</span>' +
        '<span class="hsp-chip"' + F({ row: 'b', key: 'pp', ok: function () { s.p.pause = !s.p.pause; refresh(s, true); } }) + '>' + (s.p.pause ? '▶ Play' : '❚❚ Pause') + '</span>' +
        '<span class="hsp-chip"' + F({ row: 'b', key: 'nx', ok: function () { return rkNext(s, 1); } }) + '>Next ›</span></div>';
      var cm = arr(c.cm);
      b += '<div class="hsp-rkh">' + cm.length + ' comment' + (cm.length === 1 ? '' : 's') + '</div>' + (cm.length ? cm.map(function (m) { return rkCm(m); }).join('') : '<p class="hsp-rkdim">No comments yet.</p>');
      return rkWrap('', b);
    },
    after: function () { rk('mount', D.view); },
    x: function (s) { if (s.d) { rk('like', s.d.id); refresh(s, true); snd('select'); } },
    y: function (s) { rkNext(s, 1); snd('move'); },
    hint: function () { return K('X') + ' like' + SEP + K('Y') + ' next clip' + SEP + K('B', 'Backspace') + ' back'; }
  };
  SCREENS.rkfriends = {
    every: 4,
    load: function () { var f = rk('friends'); return f && typeof f === 'object' ? f : { fr: [], rq: [], may: [], net: [] }; },
    render: function (s) {
      var d = s.d || {}, b = '', rq = arr(d.rq), fr = arr(d.fr), may = arr(d.may), net = arr(d.net);
      function person(p, right, o) { return '<div class="hsp-row hsp-rkpp"' + F(o) + '>' + rkAv(p, 34) + '<span class="hsp-tx"><b>' + esc(p.nm) + '</b><small>' + esc(p.bio || ('@' + p.h)) + '</small></span>' + (right ? '<em>' + right + '</em>' : '') + '</div>'; }
      if (rq.length) {
        b += '<div class="hsp-rkh">Friend requests</div>';
        rq.forEach(function (p) { b += person(p, 'Accept', { key: 'rq:' + p.id, ok: function () { rk('accept', p.id); flashMsg('rakoon', 'Rakoon', 'You and ' + p.nm + ' are friends now'); refresh(s, true); } }); });
      }
      if (net.length) {
        b += '<div class="hsp-rkh">In your session</div>';
        net.forEach(function (n) { b += person({ nm: n, c: '#ff7a1a', bio: 'Online now' }, 'Add', { key: 'net:' + n, ok: function () { rk('add', '@' + n); flashMsg('rakoon', 'Rakoon', 'Added ' + n); refresh(s, true); } }); });
      }
      b += '<div class="hsp-rkh">Friends · ' + fr.length + '</div>';
      if (!fr.length) b += '<p class="hsp-rkdim">No friends yet. Add some below.</p>';
      fr.forEach(function (p) { b += person(p, '', { key: 'fr:' + p.id, ok: function () { return 'quiet'; } }); });
      if (may.length) {
        b += '<div class="hsp-rkh">People you may know</div>';
        may.forEach(function (p) { b += person(p, p.sent ? 'Sent' : 'Add', { key: 'may:' + p.id, ok: function () { if (p.sent) return false; rk('add', p.id); flashMsg('rakoon', 'Rakoon', 'Friend request sent to ' + p.nm); refresh(s, true); } }); });
      }
      return rkWrap('rkfriends', b);
    },
    x: function (s) { var o = s.nav[s.focus]; if (o && o.key && o.key.indexOf('rq:') === 0) { rk('decline', o.key.slice(3)); refresh(s, true); snd('back'); } },
    hint: function (s) { var o = s.nav[s.focus]; return K('A', 'Enter') + (o && o.key && o.key.indexOf('rq:') === 0 ? ' accept' + SEP + K('X') + ' not now' : o && o.key && /^(may|net):/.test(o.key) ? ' add' : ' select') + SEP + K('B', 'Backspace') + ' back'; }
  };
  SCREENS.rkme = {
    every: 5,
    load: function () { return arr(rk('me')); },
    render: function (s) {
      var L = s.d || [], b = '';
      if (!L.length) b = empty('No posts yet.<br>Take a photo with Camera, then post it from the Post tab.');
      L.forEach(function (p) {
        b += '<div class="hsp-rkpost"' + F({ key: 'p:' + p.id, ok: function () { return 'quiet'; } }) + '>' + (p.src ? '<img src="' + esc(p.src) + '" alt="">' : '') + '<p><b>' + esc(p.cap) + '</b></p><small>' + esc(p.ago) + ' · ♥ ' + num(p.likes, 0) + ' · 💬 ' + num(p.n, 0) + '</small>' +
          arr(p.cm).map(function (m) { return rkCm(m, 20); }).join('') + '</div>';
      });
      return rkWrap('rkme', b);
    }
  };
  SCREENS.rkpost = {
    init: function (s) { s.p.cap = 0; s.p.pick = 0; },
    load: function () { return S.photos.map(function (p) { return p.id; }).join(','); },
    render: function (s) {
      var caps = arr(rk('caps')), b = '';
      if (!caps.length) caps = ['Just another night in the 6ix.'];
      s.p.cap = ((s.p.cap % caps.length) + caps.length) % caps.length;
      b += '<div class="hsp-rkh">1 · Pick a photo</div>';
      if (!S.photos.length) b += '<p class="hsp-rkdim">No photos yet. Open the camera and take one.</p>';
      else {
        b += '<div class="hsp-pgrid">';
        S.photos.slice(0, 9).forEach(function (p, i) { b += '<span class="hsp-pt' + (s.p.pick === i ? ' hsp-on' : '') + '"' + F({ row: 'p' + Math.floor(i / 3), key: 'ph:' + i, ok: function () { s.p.pick = i; refresh(s, true); } }) + '><img src="' + esc(p.src) + '" alt=""></span>'; });
        b += '</div>';
      }
      b += '<div class="hsp-row hsp-rkcamb"' + F({ key: 'cam', ok: function () { enterCamera(); return 'quiet'; } }) + '>' + G.camera + ' Open Camera</div>';
      b += '<div class="hsp-rkh">2 · Caption</div><div class="hsp-row hsp-rkcp"' + F({ key: 'cap', ok: function () { s.p.cap++; refresh(s, true); }, lr: function (dir) { s.p.cap += dir; refresh(s, true); } }) + '><span>◀</span><b>' + esc(caps[s.p.cap]) + '</b><span>▶</span></div>';
      b += '<div class="hsp-row hsp-rkgo"' + F({ key: 'go', ok: function () {
        var p = S.photos[s.p.pick];
        if (!p) { flashMsg('rakoon', 'Rakoon', 'Pick a photo first.'); return false; }
        rk('post', p.src, caps[s.p.cap]); flashMsg('rakoon', 'Posted!', 'Your friends will see it soon.'); S.stack.pop(); push('rkme');
      } }) + '>Post to Rakoon</div>';
      return rkWrap('rkpost', b);
    },
    hint: function (s) { var o = s.nav[s.focus]; return (o && o.key === 'cap' ? DP('◀ ▶') + ' caption' + SEP : '') + K('A', 'Enter') + ' select' + SEP + K('B', 'Backspace') + ' back'; }
  };

  /* ------------------------------------------------------- Fitness (cardio, strength, diet) */
  function ftRing(r, v, c) {
    var L = 2 * Math.PI * r, f = Math.max(0, Math.min(1, num(v, 0) / 100));
    return '<circle cx="60" cy="60" r="' + r + '" stroke="' + c + '" stroke-opacity=".18"/><circle cx="60" cy="60" r="' + r + '" stroke="' + c + '" stroke-dasharray="' + (L * f).toFixed(1) + ' ' + L.toFixed(1) + '" transform="rotate(-90 60 60)"/>';
  }
  function ftNum(n) { n = num(n, 0); return n >= 10000 ? (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : Math.round(n).toLocaleString('en-CA'); }
  SCREENS.fitness = {
    every: 1,
    load: function () { var f = A('fitness'); return f && typeof f === 'object' ? f : null; },
    render: function (s) {
      var f = s.d;
      if (!f) return appWrap('Fitness', '#157a5c', empty('Fitness is unavailable.'));
      var t = f.today || {}, w = arr(f.week), p = f.perks || {}, cap = num(t.cap, 12), b = '';
      b += '<div class="hsp-ft-top"><svg viewBox="0 0 120 120" class="hsp-ft-rings">' + ftRing(52, f.c, '#ff5a6e') + ftRing(39, f.s, '#7dffcf') + ftRing(26, f.d, '#6cc4ff') + '</svg>' +
        '<div class="hsp-ft-sc"><b>' + num(f.score, 0) + '</b><small>' + esc(str(f.lvl)) + '</small></div></div>';
      b += '<div class="hsp-ft-leg"><div><i style="background:#ff5a6e"></i>Cardio<b>' + num(f.c, 0) + '</b></div><div><i style="background:#7dffcf"></i>Strength<b>' + num(f.s, 0) + '</b></div><div><i style="background:#6cc4ff"></i>Diet<b>' + num(f.d, 0) + '</b></div></div>';
      b += '<div class="hsp-ft-body"><span>Body</span><b>' + esc(str(f.body)) + '</b><em>' + (f.next != null ? 'Next level at ' + num(f.next, 0) : 'Top level') + '</em></div>';
      if (f.gym) {
        var g = f.gym, gm = num(g.m, 0);
        b += '<div class="hsp-row hsp-ft-gym"' + F({ key: 'gym', ok: function () { A('action', 'fit_gym'); flashMsg('fitness', 'Waypoint set', str(g.nm)); } }) + '><div><b>' + esc(str(g.nm)) + '</b><p>' +
          (f.mem ? 'Member · all four gyms' : 'Membership at the front desk') + ' · ' + (gm >= 1000 ? (gm / 1000).toFixed(1) + ' km' : gm + ' m') + '</p></div><em>Go</em></div>';
      }
      b += '<div class="hsp-ft-h">Today</div><div class="hsp-ft-grid">' +
        '<div><small>Distance</small><b>' + num(t.km, 0).toFixed(2) + '<u> km</u></b></div>' +
        '<div><small>Active</small><b>' + num(t.min, 0) + '<u> min</u></b></div>' +
        '<div><small>Sets</small><b>' + num(t.sets, 0) + '</b></div>' +
        '<div><small>Burned</small><b>' + ftNum(t.kout) + '<u> kcal</u></b></div>' +
        '<div><small>Eaten</small><b>' + ftNum(t.kin) + '<u> kcal</u></b></div>' +
        '<div><small>Reps</small><b>' + num(t.reps, 0) + '</b></div></div>';
      b += '<div class="hsp-ft-gain"><div><span>Cardio today</span><i><u style="width:' + Math.min(100, num(t.gc, 0) / cap * 100).toFixed(0) + '%;background:#ff5a6e"></u></i></div>' +
        '<div><span>Strength today</span><i><u style="width:' + Math.min(100, num(t.gs, 0) / cap * 100).toFixed(0) + '%;background:#7dffcf"></u></i></div></div>';
      if (w.length > 1) {
        var mx = 1; w.forEach(function (x) { mx = Math.max(mx, num(x.kout, 0)); });
        b += '<div class="hsp-ft-h">This week · calories burned</div><div class="hsp-ft-week">';
        w.forEach(function (x, i) { var h = 4 + num(x.kout, 0) / mx * 72, last = i === w.length - 1; b += '<div><i style="height:' + h.toFixed(0) + '%"' + (last ? ' class="hsp-on"' : '') + '></i><small>' + (last ? 'Today' : (w.length - 1 - i) + 'd') + '</small></div>'; });
        b += '</div>';
      }
      var wd = num(p.wind, 0);
      b += '<div class="hsp-ft-h">What it gets you</div><div class="hsp-ft-perks">' +
        '<div>Running<b>+' + num(p.run, 0) + '%</b></div><div>Sprint<b>+' + num(p.sprint, 0) + '%</b></div>' +
        '<div>Winded after<b>' + (wd ? Math.floor(wd / 60) + ':' + ('0' + (wd % 60)).slice(-2) : 'never') + '</b></div><div>Punch<b>+' + num(p.punch, 0) + '%</b></div></div>';
      if (f.tip) b += '<div class="hsp-ft-tip">' + esc(str(f.tip)) + '</div>';
      return appWrap('<span>Fitness<span class="hsp-hsm">Cardio · strength · diet</span></span>', 'linear-gradient(135deg,#157a5c,#0f3a2e)', b, 'hsp-ft');
    }
  };

  /* ------------------------------------------------------- LongShot (sports betting) */
  var BET_BG = '#0e1a10';
  var BET_T = '<span>LongShot<span class="hsp-hsm">Bet responsibly. Or at all.</span></span>';
  var STAKES = [10, 20, 25, 50, 75, 100, 150, 200, 250, 500, 750, 1000, 1500, 2000, 2500, 5000];
  var BRES = { open: 'Open', won: 'Won', lost: 'Lost', push: 'Refund' };
  function sportsData() { var d = A('sports'); return d && typeof d === 'object' && Array.isArray(d.games) ? d : null; }
  function gameById(d, id) { var L = d ? arr(d.games) : []; for (var i = 0; i < L.length; i++) if (L[i] && L[i].id === id) return L[i]; return null; }
  function betTeam(t, g, side) {
    t = t || {};
    var cls = g.result && g.result !== 'draw' ? (g.result === side ? ' hsp-bw' : ' hsp-bl') : '';
    return '<div class="hsp-bgt' + cls + '"><span class="hsp-bab" style="background:' + (side === 'tor' ? col(g.color, '#1d5bbf') : '#4a4f5a') + '">' + esc(t.ab) + '</span>' +
      '<span>' + esc(t.name) + '</span>' + (t.score == null ? '' : '<b>' + esc(t.score) + '</b>') + '</div>';
  }
  function betHead(g) {
    var right = g.status === 'live' ? '<span class="hsp-blive">LIVE · ' + esc(g.clock) + '</span>' : g.status === 'final' ? '<span class="hsp-bfin">' + (g.result === 'draw' ? 'FINAL · DRAW' : 'FINAL') + '</span>' : '';
    return '<div class="hsp-bgh"><span class="hsp-blg" style="background:' + col(g.color, '#555') + '">' + esc(g.league) + '</span>' +
      '<span class="hsp-bwh">' + esc(g.status === 'upcoming' ? g.when + ' · ' + g.venue : g.venue) + '</span>' + right + '</div>';
  }
  function betCard(g) {
    var open = g.status === 'upcoming';
    var h = '<div class="hsp-bg"' + (open ? '' : F({ key: 'g:' + g.id, snd: false, ok: function () { if (g.status === 'live') flashMsg('bets', 'Betting closed', 'This game is already under way.'); return 'quiet'; } })) + '>' +
      betHead(g) + betTeam(g.tor, g, 'tor') + betTeam(g.opp, g, 'opp');
    if (open) {
      h += '<div class="hsp-bods">';
      ['tor', 'opp'].forEach(function (side) {
        var t = g[side] || {};
        h += '<span class="hsp-bod"' + F({ row: 'g:' + g.id, key: 'o:' + g.id + ':' + side, ok: function () { push('betslip', { gid: g.id, side: side }); } }) + '>' + esc(t.short) + '<b>' + esc(t.odds) + '</b></span>';
      });
      h += '</div>' + (g.dnb ? '<div class="hsp-bnote">Draw no bet: if it ends level you get your stake back</div>' : '');
    }
    if (num(g.mine, 0) > 0) h += '<div class="hsp-bmine">You have ' + money(g.mine) + ' on this game</div>';
    return h + '</div>';
  }
  SCREENS.bets = {
    every: 1,
    load: function () { return sportsData(); },
    render: function (s) {
      var d = s.d;
      if (!d) return appWrap(BET_T, BET_BG, empty('LongShot is down for maintenance.<br>Try again later.'), 'hsp-bets');
      var open = arr(d.bets), at = 0, net = num(d.net, 0), L = d.limits || {};
      open.forEach(function (b) { at += num(b && b.stake, 0); });
      var b = '<div class="hsp-bbal"><div><small>Cash on hand</small><b>' + money(d.cash) + '</b></div><div><small>Open bets</small><b>' + open.length + '</b><i>' + money(at) + ' riding</i></div></div>';
      b += '<div class="hsp-row"' + F({ key: 'hist', ok: function () { push('bethist'); } }) + '><span class="hsp-tx"><b>Your bets</b><small>' +
        open.length + ' open · ' + arr(d.history).length + ' settled · net ' + (net >= 0 ? '+' : '') + money(net) + '</small></span>' + CHEVR + '</div>';
      var sec = { live: [], upcoming: [], final: [] };
      arr(d.games).forEach(function (g) { if (g && sec[g.status]) sec[g.status].push(g); });
      if (sec.live.length) { b += '<div class="hsp-sec">Live now</div>'; sec.live.forEach(function (g) { b += betCard(g); }); }
      b += '<div class="hsp-sec">Bet now</div>';
      if (!sec.upcoming.length) b += empty('No games open for betting right now.<br>Check back soon.');
      sec.upcoming.forEach(function (g) { b += betCard(g); });
      if (sec.final.length) { b += '<div class="hsp-sec">Final scores</div>'; sec.final.slice(0, 6).forEach(function (g) { b += betCard(g); }); }
      b += '<p class="hsp-bfine">Min ' + money(num(L.min, 10)) + ' · max ' + money(num(L.max, 5000)) + ' a bet · up to ' + num(L.open, 6) + ' open bets at once.<br>Set a limit and stick to it. It\'s a game. Mostly.</p>';
      return appWrap(BET_T, BET_BG, b, 'hsp-bets');
    },
    hint: function () { return K('A', 'Enter') + ' bet' + SEP + DP('◀ ▶') + ' pick a side' + SEP + K('B', 'Backspace') + ' back'; }
  };
  SCREENS.betslip = {
    every: 1,
    init: function (s) { s.si = 3; s.key = 'stake'; },
    load: function (s) { var d = sportsData(); return d ? { g: gameById(d, s.p.gid), cash: num(d.cash, 0), lim: d.limits || {} } : null; },
    render: function (s) {
      var d = s.d, g = d && d.g;
      if (!g) return appWrap(BET_T, BET_BG, empty('That game is no longer on the board.'), 'hsp-bets');
      var side = s.p.side === 'opp' ? 'opp' : 'tor', t = g[side] || {}, o = side === 'tor' ? (g.opp || {}) : (g.tor || {}), max = num(d.lim.max, 5000);
      var opts = STAKES.filter(function (v) { return v <= max; });
      if (!opts.length) opts = [num(d.lim.min, 10)];
      s.si = clamp(s.si, 0, opts.length - 1);
      var stake = opts[s.si], dec = num(t.dec, 2), win = Math.round(stake * (dec - 1)), closed = g.status !== 'upcoming', short = stake > d.cash;
      var b = '<div class="hsp-bg">' + betHead(g) + betTeam(g.tor, g, 'tor') + betTeam(g.opp, g, 'opp') + '</div>';
      b += '<div class="hsp-bslip"><small>Your pick</small><b>' + esc(t.name) + ' <em>' + esc(t.odds) + '</em></b><i>to beat the ' + esc(o.short) + (g.dnb ? ' · draw no bet' : '') + '</i></div>';
      b += '<div class="hsp-row"' + F({
        key: 'stake',
        ok: function () { s.si = (s.si + 1) % opts.length; refresh(s, true); snd('move'); return 'quiet'; },
        lr: function (dir) { var n = clamp(s.si + dir, 0, opts.length - 1); if (n === s.si) return false; s.si = n; refresh(s, true); }
      }) + '><span class="hsp-tx"><b>Stake</b><small>' + (short ? 'You only have ' + money(d.cash) + ' on you' : 'Cash on hand ' + money(d.cash)) + '</small></span><span class="hsp-chc"><i>‹</i>' + money(stake) + '<i>›</i></span></div>';
      b += '<div class="hsp-kv"><span>To win</span><span><b class="hsp-bwin">' + money(win) + '</b></span></div>' +
        '<div class="hsp-kv"><span>Payout</span><span>' + money(stake + win) + ' back if the ' + esc(t.short) + ' win</span></div>';
      b += '<div class="hsp-row hsp-bplace' + (closed || short ? ' hsp-locked' : '') + '"' + F({
        key: 'place',
        ok: function () {
          if (closed) { flashMsg('bets', 'Betting closed', 'That game has already started.'); return false; }
          if (short) { flashMsg('bets', 'Not enough cash', 'Lower your stake with ' + (S.mode === 'pad' ? 'the d-pad' : 'the arrow keys') + '.'); return false; }
          confirmBox('Place this bet?', money(stake) + ' on the ' + str(t.short) + ' (' + str(t.odds) + ') to win ' + money(win), function () {
            var r = A('placeBet', g.id, side, stake);
            if (r && r.ok) { snd('cash'); flashMsg('bets', 'Bet placed', str(r.msg)); if (top() === s && S.stack.length > 1) { S.stack.pop(); show(); } }
            else { snd('error'); flashMsg('bets', 'Bet not placed', r && r.msg ? str(r.msg) : 'Try again in a moment.'); refresh(s, true); }
          });
        }
      }) + '><span class="hsp-tx"><b>' + (closed ? 'Betting closed' : 'Place bet') + '</b><small>' + (closed ? 'This game has started' : money(stake) + ' on the ' + esc(t.short)) + '</small></span>' + CHEVR + '</div>';
      b += '<p class="hsp-bfine">Bets settle the moment the game ends. Winnings go straight to your cash.</p>';
      return appWrap(BET_T, BET_BG, b, 'hsp-bets');
    },
    hint: function () { return DP('◀ ▶') + ' stake' + SEP + K('A', 'Enter') + ' select' + SEP + K('B', 'Backspace') + ' back'; }
  };
  SCREENS.bethist = {
    every: 1,
    load: function () { var d = sportsData(); return d ? { open: arr(d.bets), hist: arr(d.history), net: num(d.net, 0) } : null; },
    render: function (s) {
      var d = s.d;
      if (!d) return appWrap(BET_T, BET_BG, empty('LongShot is offline.'), 'hsp-bets');
      var b = '<div class="hsp-bbal"><div><small>Net result</small><b' + (d.net < 0 ? ' class="hsp-neg"' : '') + '>' + (d.net >= 0 ? '+' : '') + money(d.net) + '</b></div>' +
        '<div><small>Settled bets</small><b>' + d.hist.length + '</b></div></div>';
      var row = function (x) {
        if (!x || typeof x !== 'object') return '';
        var st = BRES[x.status] ? x.status : 'open';
        var amt = st === 'won' ? '+' + money(num(x.payout, 0) - num(x.stake, 0)) : st === 'lost' ? '-' + money(x.stake) : st === 'push' ? money(x.stake) + ' back' : 'to win ' + money(x.toWin);
        var line = x.score ? x.score + (st === 'open' && x.clock ? ' · ' + x.clock : '') : str(x.when);
        return '<div class="hsp-row hsp-brow"' + F({ key: 'b:' + x.id, snd: false, ok: function () { return 'quiet'; } }) + '><span class="hsp-tx"><b>' + esc(x.pick) + ' <em>' + esc(x.odds) + '</em></b>' +
          '<small>' + money(x.stake) + ' · vs ' + esc(x.vs) + '</small><small>' + esc(line) + '</small></span>' +
          '<span class="hsp-bres hsp-bres-' + st + '"><i>' + BRES[st] + '</i>' + esc(amt) + '</span></div>';
      };
      b += '<div class="hsp-sec">Open</div>' + (d.open.length ? d.open.map(row).join('') : empty('No open bets. Pick a game on the main screen.'));
      if (d.hist.length) b += '<div class="hsp-sec">Settled</div>' + d.hist.map(row).join('');
      return appWrap(BET_T, BET_BG, b, 'hsp-bets');
    }
  };

  function setVal(s, it, v) { s.over[it.id] = v; A('setSetting', it.id, v); refresh(s, true); }
  SCREENS.settings = {
    init: function (s) { s.over = {}; },
    load: function (s) { return arr(A('settings')).filter(function (x) { return x && typeof x === 'object' && x.id != null; }).map(function (x) { return normSetting(x, s.over); }); },
    render: function (s) {
      var L = s.d || [], b = '';
      if (!L.length) b += empty('No settings to change.');
      L.forEach(function (it) {
        var right = '', o = { key: 'set:' + it.id };
        if (it.type === 'toggle') {
          right = '<span class="hsp-tg' + (it.v ? ' hsp-on' : '') + '"></span>';
          o.ok = function () { setVal(s, it, !it.v); };
          o.lr = function () { setVal(s, it, !it.v); };
        } else if (it.type === 'slider') {
          var pct = Math.round((it.v - it.min) / (it.max - it.min) * 100);
          right = '<span class="hsp-sl"><span class="hsp-slb"><span style="width:' + pct + '%"></span></span>' + esc(it.v.toFixed(decimals(it.step))) + '</span>';
          o.ok = function () { return 'quiet'; };
          o.snd = false;
          o.lr = function (dir) {
            var nv = clamp(it.min + Math.round((it.v + dir * it.step - it.min) / it.step) * it.step, it.min, it.max);
            nv = parseFloat(nv.toFixed(6));
            if (nv === it.v) return false;
            setVal(s, it, nv);
          };
        } else {
          var lbl = it.opts.length ? it.opts[it.i].l : str(it.v);
          right = '<span class="hsp-chc"><i>‹</i>' + esc(lbl) + '<i>›</i></span>';
          var cyc = function (dir) {
            if (it.opts.length < 2) return false;
            setVal(s, it, it.opts[(it.i + dir + it.opts.length) % it.opts.length].v);
          };
          o.ok = function () { return cyc(1); };
          o.lr = cyc;
        }
        b += '<div class="hsp-row"' + F(o) + '><span class="hsp-tx"><b>' + esc(it.label) + '</b></span>' + right + '</div>';
      });
      b += '<div class="hsp-sec">Help</div><div class="hsp-row"' + F({ key: 'controls', ok: function () { push('controls'); } }) + '>' +
        '<span class="hsp-tx"><b>Controls</b><small>How to use the phone</small></span>' + CHEVR + '</div>';
      return appWrap('Settings', '#5f6670', b);
    },
    hint: function () { return DP('◀ ▶') + ' change' + SEP + hintDefault(); }
  };
  SCREENS.controls = {
    render: function () {
      function pb(b) { return '<i class="hsp-b hsp-b-' + b.toLowerCase() + '">' + b + '</i>'; }
      function row(k, v) { return '<div class="hsp-kv"><span>' + k + '</span><span>' + v + '</span></div>'; }
      var b = '<div class="hsp-sec">Controller</div>' +
        row('<span class="hsp-dp">D-pad ▲</span>', 'Take out the phone') +
        row('<span class="hsp-dp">D-pad</span>', 'Move around the screen') +
        row(pb('A'), 'Select · answer a call · take a photo') +
        row(pb('B'), 'Back · hang up · put the phone away') +
        row(pb('X'), 'Selfie in Camera · delete a photo') +
        row(pb('Y'), 'Refresh live apps (TTC, Taxi, Weather)') +
        '<div class="hsp-sec">Keyboard</div>' +
        row('<kbd>Arrows</kbd>', 'Move around the screen') +
        row('<kbd>Enter</kbd>', 'Select · send') +
        row('<kbd>Backspace</kbd>', 'Back · delete a digit') +
        row('<kbd>0-9</kbd>', 'Type on keypads (stop numbers, dialing)') +
        '<p class="hsp-foot">From the home screen, B puts the phone away.</p>';
      return appWrap('Controls', '#5f6670', b);
    },
    hint: function () { return DP('▲ ▼') + ' scroll' + SEP + K('B', 'Backspace') + ' back'; }
  };

  /* ------------------------------------------------------------------ init + public API */
  function init(a) {
    api = a && typeof a === 'object' ? a : {};
    if (S.inited) return HSPhone;
    if (typeof document === 'undefined') return HSPhone;
    var go = function () {
      if (S.inited) return;
      if (!build()) return;
      loadPhotos();
      S.stack = [mk('home')];
      S.inited = true;
      camUI();
    };
    if (document.body) go();
    else document.addEventListener('DOMContentLoaded', go);
    return HSPhone;
  }
  function safe(fn, fb) {
    return function () {
      try { return fn.apply(null, arguments); } catch (e) { warn(e); return fb; }
    };
  }
  var HSPhone = {
    __hsp: true,
    version: VERSION,
    init: safe(init, null),
    open: safe(function () { return open(false); }, false),
    close: safe(function () { return close(false); }, false),
    toggle: safe(function () { return S.open ? close(false) : open(false); }, false),
    isOpen: function () { return !!S.open; },
    input: safe(input, false),
    update: safe(update, undefined),
    setInputMode: safe(setInputMode, undefined),
    notify: safe(function (o) { return pushNote(o, 'notify'); }, false),
    receive: safe(receive, false),
    email: safe(addEmail, false),
    inCall: function () { return inCall(); },
    cameraActive: function () { return !!S.cam; },
    openApp: safe(openApp, false),
    ring: safe(ring, false)
  };
  window.HSPhone = HSPhone;
})();
