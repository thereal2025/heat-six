/*
 * audio.js - "Heat Six" procedural sound engine.
 * Plain Web Audio API: every sound is synthesized live (no samples, no network).
 * Classic script (no modules). Exposes exactly one global: window.HSAudio
 *
 * Coordinates: metres, +x east, +z south, y up. Listener forward = (sin a, cos a),
 * right = (-cos a, sin a). A pos argument is {x, z} or null/undefined (= at the listener).
 *
 *   HSAudio.init()                      create/resume the AudioContext (call from a user gesture); idempotent
 *   HSAudio.ready                       boolean
 *   HSAudio.setListener(x, z, a)
 *   HSAudio.update(dt)                  call every frame
 *   HSAudio.setVolume(bus, v)           bus 'master'|'sfx'|'ambience'|'radio'|'ui', v 0..1   (+ getVolume(bus))
 *   HSAudio.setMuted(b)   HSAudio.suspend()   HSAudio.resume()
 *   HSAudio.setUnderwater(b)   HSAudio.setInterior(v 0..1)
 *   -- one-shots (pos {x,z} or null, vol optional 0..1) --
 *   HSAudio.gun(kind, pos, vol)         pistol smg shotgun rifle sniper launcher cop dry reload revolver lmg dmr rpg swing
 *   HSAudio.explosion(pos, size)        size 0.5..2
 *   HSAudio.impact(kind, pos, vol)      thud crash glass metal concrete ricochet punch body tire splash bigsplash stick
 *   HSAudio.footstep(surface, pos)      concrete grass wood metal water
 *   HSAudio.swim()
 *   HSAudio.door(kind, pos)             car_open car_close locked shop_bell garage locker
 *   HSAudio.horn(kind, pos)             car truck bike boat bus
 *   HSAudio.ui(kind)                    blip move select back error cash pickup weapon phone_open phone_close message
 *                                       sent notify ringtone_once call_connect hangup shutter wheel_open wheel_tick
 *                                       stunt buy eat drink
 *   HSAudio.stinger(kind)               mission_start mission_pass mission_fail wasted busted wanted_up wanted_lost cutscene
 *   HSAudio.transit(kind, pos)          tram_bell stop_request bus_kneel doors door_chime train_arrive train_depart
 *                                       announce elevator_ding turnstile
 *   HSAudio.alarm(on, pos)              store alarm bell loop (alarm(false) stops it)
 *   HSAudio.say(text, opts)             speechSynthesis; opts {voice:'male'|'female'|'any', rate, pitch, volume,
 *                                       channel:'radio'|'ui'|'world'} -> handle {cancel(), done}
 *   -- loops (each returns a handle; a dummy handle with the same methods when not ready) --
 *   HSAudio.engine(kind) -> {set({speed, rpm, throttle, pos, load}), stop()}
 *                                       car sports muscle super bike bus truck boat jetski heli plane jet
 *   HSAudio.siren(kind)  -> {set({on, pos}), stop()}          police ambulance fire
 *   HSAudio.skid()       -> {set({amount, pos}), stop()}
 *   HSAudio.ambience({city, night, rain, wind, water, crowd, birds, height})   all 0..1, smoothed
 *   HSAudio.club(pos)    -> {set({pos, level}), stop()}
 *   -- car radio (procedural stations on their own timelines) --
 *   HSAudio.radio.stations              [{id, name, freq, genre, color}]
 *   HSAudio.radio.on(b)  .set(i)  .next()  .prev()  .index  .nowPlaying()  .pushNews(text)  .onChange = fn(info)
 */
(function () {
  'use strict';

  var W = (typeof window !== 'undefined') ? window : ((typeof globalThis !== 'undefined') ? globalThis : {});
  var HS = { ready: false };
  W.HSAudio = HS;

  function noop() {}

  var AC = null;
  try { AC = W.AudioContext || W.webkitAudioContext || null; } catch (e) { AC = null; }

  var ctx = null, inited = false, ok = false;
  var N = {};                                   // fixed graph nodes
  var vol = { master: 0.9, sfx: 0.9, ambience: 0.75, radio: 0.6, ui: 0.75 };
  var muted = false, paused = false, underwater = false, interiorAmt = 0;
  var L = { x: 0, z: 0, a: 0, rx: -1, rz: 0 };  // listener + right vector
  var loops = [];                               // continuous emitters ticked from update()
  var scheds = [];                              // objects with .sched(now, horizon) run by the lookahead timer
  var MAXV = 24, voices = [];                   // one-shot voices (capped, oldest stolen)
  var schedTimer = 0, updAcc = 0, resumeTry = 0;

  // ------------------------------------------------------------------ helpers
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function fin(v, d) { return (typeof v === 'number' && isFinite(v)) ? v : d; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function jit(x, amt) { return x * (1 + (Math.random() * 2 - 1) * amt); }
  function pick(a) { return a[(Math.random() * a.length) | 0]; }
  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function hasPos(p) { return !!(p && typeof p === 'object' && isFinite(p.x) && isFinite(p.z)); }
  function safe(fn) {
    return function () {
      if (!ok) return;
      try { return fn.apply(null, arguments); } catch (e) { if (W.console && W.console.warn) W.console.warn('HSAudio:', e); }
    };
  }
  function dc(n) { if (n) { try { n.disconnect(); } catch (e) { /* already */ } } }

  // smooth AudioParam set that skips redundant automation events
  function sp(p, v, tc) {
    if (!p) return;
    v = fin(v, 0);
    var o = p._hs;
    if (o !== undefined && Math.abs(o - v) <= Math.abs(v) * 0.004 + 1e-5) return;
    p._hs = v;
    try { p.setTargetAtTime(v, ctx.currentTime, tc || 0.04); } catch (e) { /* ignore */ }
  }
  function setNow(p, v) { try { p.cancelScheduledValues(ctx.currentTime); p.setValueAtTime(fin(v, 0), ctx.currentTime); p._hs = v; } catch (e) { /* ignore */ } }

  // node factories
  function G(v, dest) { var g = ctx.createGain(); g.gain.value = v; if (dest) g.connect(dest); return g; }
  function F(type, f, q, dest) {
    var b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f;
    if (q != null) b.Q.value = q;
    if (dest) b.connect(dest);
    return b;
  }
  function P(pan, dest) {
    var p;
    if (ctx.createStereoPanner) { p = ctx.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); }
    else p = ctx.createGain();
    if (dest) p.connect(dest);
    return p;
  }
  function O(type, f, dest) { var o = ctx.createOscillator(); o.type = type; o.frequency.value = f; if (dest) o.connect(dest); return o; }
  function NS(kind, dest, rate) {
    var s = ctx.createBufferSource(); s.buffer = noiseBuf(kind); s.loop = true;
    if (rate) s.playbackRate.value = rate;
    if (dest) s.connect(dest);
    return s;
  }
  function WS(curve, dest) {
    var w = ctx.createWaveShaper(); w.curve = (typeof curve === 'number') ? softCurve(curve) : curve;
    if (dest) w.connect(dest);
    return w;
  }

  // ------------------------------------------------------------------ cached buffers / curves
  var BUF = {}, CURV = {};
  function detrend(d) {
    var n = d.length, a = d[0], b = d[n - 1];
    for (var i = 0; i < n; i++) d[i] -= a + (b - a) * (i / (n - 1));
  }
  function noiseBuf(kind) {
    var b = BUF[kind]; if (b) return b;
    var sr = ctx.sampleRate, len = Math.floor(sr * (kind === 'crackle' ? 3 : 2)), i, w;
    b = ctx.createBuffer(1, len, sr);
    var d = b.getChannelData(0);
    if (kind === 'pink') {
      var b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (i = 0; i < len; i++) {
        w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
        b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
        d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
      }
      detrend(d);
    } else if (kind === 'brown') {
      var last = 0;
      for (i = 0; i < len; i++) { w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
      detrend(d);
    } else if (kind === 'crackle') {
      for (i = 0; i < len; i++) {
        var r = Math.random();
        d[i] = r < 0.00035 ? (Math.random() * 2 - 1) * (0.45 + Math.random() * 0.55) : (r < 0.0025 ? (Math.random() * 2 - 1) * 0.07 : 0);
      }
    } else {
      for (i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    BUF[kind] = b;
    return b;
  }
  function softCurve(k) {
    var key = 's' + k; if (CURV[key]) return CURV[key];
    var n = 2048, c = new Float32Array(n), th = Math.tanh(k);
    for (var i = 0; i < n; i++) { var x = i * 2 / (n - 1) - 1; c[i] = Math.tanh(k * x) / th; }
    return (CURV[key] = c);
  }
  function pulseCurve(p) {         // sine LFO -> narrow positive pulses
    var key = 'p' + p; if (CURV[key]) return CURV[key];
    var n = 1024, c = new Float32Array(n);
    for (var i = 0; i < n; i++) { var x = i * 2 / (n - 1) - 1; c[i] = x > 0 ? Math.pow(x, p) : 0; }
    return (CURV[key] = c);
  }
  function decayCurve(k) {         // rising saw -> hammer-strike decays
    var key = 'd' + k; if (CURV[key]) return CURV[key];
    var n = 1024, c = new Float32Array(n);
    for (var i = 0; i < n; i++) { var x = i * 2 / (n - 1) - 1; c[i] = Math.exp(-k * (x + 1)); }
    return (CURV[key] = c);
  }
  // Generated impulse response: diffuse noise tail with time-increasing damping + discrete taps.
  function makeIR(o) {
    var sr = ctx.sampleRate, len = Math.max(64, Math.floor(sr * o.dur)), b = ctx.createBuffer(2, len, sr);
    for (var ch = 0; ch < 2; ch++) {
      var d = b.getChannelData(ch), lp = 0, i;
      for (i = 0; i < len; i++) {
        var t = i / sr, k = o.damp0 + (o.damp1 - o.damp0) * (t / o.dur);
        lp = lp * k + (Math.random() * 2 - 1) * (1 - k);
        var env = Math.exp(-t / o.decay) * (t < o.pre ? t / o.pre : 1);
        d[i] = lp * Math.sqrt((1 + k) / (1 - k)) * env * o.tail;
      }
      var taps = o.taps || [];
      for (var j = 0; j < taps.length; j++) {
        var idx = Math.floor((taps[j][0] * (ch ? 1.07 : 0.95)) * sr);
        var amp = taps[j][1] * (Math.random() < 0.5 ? -1 : 1);
        for (var s = 0; s < 24 && idx + s < len; s++) d[idx + s] += amp * Math.exp(-s / 5) * (s % 2 ? -0.6 : 1);
      }
      var fade = Math.floor(len * 0.06);
      for (i = 0; i < fade; i++) d[len - 1 - i] *= i / fade;
    }
    return b;
  }

  // ------------------------------------------------------------------ distance model
  function atten(d, ref, range) {
    var g = d <= ref ? 1 : ref / d;
    var fs = range * 0.6;
    if (d > fs) g *= Math.max(0, 1 - (d - fs) / (range - fs));
    return g;
  }
  function distLP(d, air) { return clamp(20000 / (1 + d / air), 220, 20000); }

  // ------------------------------------------------------------------ one-shot voices
  // v = {t, out, srcs, nodes, live}; layers connect into v.out (or o.dest)
  function freeVoice(v) {
    if (v.dead) return;
    v.dead = true;
    var i = voices.indexOf(v); if (i >= 0) voices.splice(i, 1);
    for (i = 0; i < v.srcs.length; i++) dc(v.srcs[i]);
    for (i = 0; i < v.nodes.length; i++) dc(v.nodes[i]);
    v.srcs.length = 0; v.nodes.length = 0;
  }
  function track(v, src) {
    v.srcs.push(src); v.live++;
    src.onended = function () { v.live--; if (v.live <= 0) freeVoice(v); };
  }
  function seal(v) { if (v && v.live <= 0) freeVoice(v); }
  function killVoice(v) {
    var t = ctx.currentTime;
    try { v.out.gain.cancelScheduledValues(t); v.out.gain.setValueAtTime(v.out.gain.value, t); v.out.gain.linearRampToValueAtTime(0, t + 0.03); } catch (e) { /* ignore */ }
    for (var i = 0; i < v.srcs.length; i++) { try { v.srcs[i].stop(t + 0.04); } catch (e2) { /* ignore */ } }
    var k = voices.indexOf(v); if (k >= 0) voices.splice(k, 1);
  }
  // o: {range, ref, air, echo, gain, bus:'ui', sod (speed-of-sound delay)}
  var DEDUPE = {};
  function voice(pos, o) {
    if (!ok) return null;
    if (o.key) {          // at most 3 identical one-shots per 20 ms (e.g. one call per shotgun pellet)
      var dk = DEDUPE[o.key] || (DEDUPE[o.key] = { t: -1, n: 0 }), nt = ctx.currentTime;
      if (nt - dk.t < 0.02) { if (++dk.n > 3) return null; } else { dk.t = nt; dk.n = 1; }
    }
    var g = fin(o.gain, 1), pan = 0, lpf = 20000, d = 0, positional = hasPos(pos) && o.bus !== 'ui';
    if (positional) {
      var dx = pos.x - L.x, dz = pos.z - L.z, range = o.range || 200;
      d = Math.sqrt(dx * dx + dz * dz);
      if (d > range) return null;
      var ga = atten(d, o.ref || 6, range);
      g *= ga;
      if (g < 0.0015) return null;
      if (d > 0.5) pan = clamp((dx * L.rx + dz * L.rz) / d, -1, 1) * 0.85 * Math.min(1, d / 4);
      lpf = distLP(d, o.air || 30);
    }
    while (voices.length >= MAXV) killVoice(voices[0]);
    var v = { t: ctx.currentTime + 0.004, srcs: [], nodes: [], live: 0, dead: false, d: d, pos: positional };
    if (positional && o.sod) v.t += Math.min(d / 343, 1.4);
    var out = G(g); v.out = out; v.nodes.push(out);
    var last = out;
    if (lpf < 19000) { var f = F('lowpass', lpf, 0.5); last.connect(f); last = f; v.nodes.push(f); }
    if (pan && ctx.createStereoPanner) { var p = P(pan); last.connect(p); last = p; v.nodes.push(p); }
    last.connect(o.bus === 'ui' ? N.ui : (positional ? N.sfxWorld : N.sfxNear));
    if (o.echo && o.bus !== 'ui') {
      var wet = o.echo * (positional ? Math.min(3, 1 / Math.sqrt(Math.max(0.05, g / fin(o.gain, 1)))) : 1);
      var s = G(wet, N.echoIn); last.connect(s); v.nodes.push(s);
    }
    voices.push(v);
    return v;
  }
  // untracked "music voice" into an arbitrary destination (radio notes, stingers, ambience events)
  function mv(dest, extraNodes) {
    var v = { t: ctx.currentTime, srcs: [], nodes: extraNodes || [], live: 0, dead: false, out: dest, d: 0 };
    return v;
  }

  // envelope gain: 0 -> peak (linear, a) -> hold -> exp decay (d)
  function envGain(v, t, a, peak, hold, d, dest) {
    var g = ctx.createGain(), pk = Math.max(0.0002, fin(peak, 0.5));
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(pk, t + Math.max(0.0005, a));
    if (hold > 0) g.gain.setValueAtTime(pk, t + a + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + hold + Math.max(0.005, d));
    g.connect(dest || v.out);
    v.nodes.push(g);
    return g;
  }
  // oscillator layer. o: t f f1 glide type a hold d g dest det ft ff ff1 fsw fq sh
  function tone(v, o) {
    var t = fin(o.t, v.t), a = o.a || 0.002, hold = o.hold || 0, d = o.d || 0.2;
    var osc = ctx.createOscillator(); osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(Math.max(1, fin(o.f, 440)), t);
    if (o.f1) osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.f1), t + (o.glide || (a + hold + d)));
    if (o.det) osc.detune.value = o.det;
    var g = envGain(v, t, a, o.g, hold, d, o.dest), head = g;
    if (o.sh) { var w = WS(o.sh, head); v.nodes.push(w); head = w; }
    if (o.ft) {
      var fl = F(o.ft, o.ff, o.fq, head); fl.frequency.setValueAtTime(o.ff, t);
      if (o.ff1) fl.frequency.exponentialRampToValueAtTime(Math.max(20, o.ff1), t + (o.fsw || (a + hold + d)));
      v.nodes.push(fl); head = fl;
    }
    osc.connect(head);
    osc.start(t); osc.stop(t + a + hold + d + 0.03);
    track(v, osc);
    return osc;
  }
  // noise layer. o: t a hold d g buf rate ft ff ff1 fsw fq ft2 ff2 fq2 sh dest
  function hiss(v, o) {
    var t = fin(o.t, v.t), a = o.a || 0.001, hold = o.hold || 0, d = o.d || 0.1;
    var s = ctx.createBufferSource(); s.buffer = noiseBuf(o.buf || 'white'); s.loop = true;
    if (o.rate) s.playbackRate.value = o.rate;
    var g = envGain(v, t, a, o.g, hold, d, o.dest), head = g;
    if (o.sh) { var w = WS(o.sh, head); v.nodes.push(w); head = w; }
    if (o.ft2) { var f2 = F(o.ft2, o.ff2, o.fq2, head); v.nodes.push(f2); head = f2; }
    if (o.ft) {
      var fl = F(o.ft, o.ff, o.fq, head); fl.frequency.setValueAtTime(o.ff, t);
      if (o.ff1) fl.frequency.exponentialRampToValueAtTime(Math.max(20, o.ff1), t + (o.fsw || (a + hold + d)));
      v.nodes.push(fl); head = fl;
    }
    s.connect(head);
    s.start(t, Math.random() * 1.8); s.stop(t + a + hold + d + 0.03);
    track(v, s);
    return s;
  }
  // sparse random clicks (debris, glass grit, ratchets). o: t d n ff fq g pow dest
  function crackle(v, o) {
    var t = fin(o.t, v.t), s = ctx.createBufferSource(); s.buffer = noiseBuf('white'); s.loop = true;
    var g = ctx.createGain(); g.gain.setValueAtTime(0, t);
    var f = F('bandpass', o.ff || 2500, o.fq || 0.8, g); s.connect(f); g.connect(o.dest || v.out);
    v.nodes.push(g, f);
    var times = [], i;
    for (i = 0; i < o.n; i++) times.push(Math.pow(Math.random(), o.pow || 1.5) * o.d);
    times.sort(function (a, b) { return a - b; });
    var last = t;
    for (i = 0; i < times.length; i++) {
      var ts = Math.max(t + times[i], last + 0.002), len = rnd(0.003, 0.016);
      var amp = Math.max(0.001, o.g * rnd(0.3, 1) * (1 - 0.7 * times[i] / o.d));
      g.gain.setValueAtTime(amp, ts); g.gain.exponentialRampToValueAtTime(0.0001, ts + len);
      last = ts + len;
    }
    s.start(t, Math.random()); s.stop(last + 0.05);
    track(v, s);
  }
  // struck inharmonic partials. o: t f parts [[ratio, gain, decayMul]] d g dest type
  function bell(v, o) {
    for (var i = 0; i < o.parts.length; i++) {
      var p = o.parts[i];
      tone(v, { t: o.t, f: o.f * p[0], type: o.type || 'sine', a: o.a || 0.0015, d: o.d * (p[2] || 1), g: o.g * p[1], dest: o.dest });
    }
  }

  // ------------------------------------------------------------------ positional emitter for loops
  function Emitter(o) {
    this.range = o.range || 200; this.ref = o.ref || 6; this.air = o.air || 40;
    this.in = G(1); this.lvl = G(0); this.lp = F('lowpass', 20000, 0.5); this.pan = P(0);
    this.in.connect(this.lvl); this.lvl.connect(this.lp); this.lp.connect(this.pan);
    this.echo = o.echo ? G(o.echo, N.echoIn) : null;
    this.near = null; this.p = { x: 0, z: 0 }; this.has = false; this.pd = -1; this.dop = 1; this.d = 0; this.g = 0;
    this.route(true);
  }
  Emitter.prototype.setPos = function (pos) {
    if (pos === undefined) return;
    if (hasPos(pos)) { this.p.x = +pos.x; this.p.z = +pos.z; this.has = true; } else this.has = false;
  };
  Emitter.prototype.route = function (near) {
    if (near === this.near) return;
    dc(this.pan);
    this.pan.connect(near ? N.sfxNear : N.sfxWorld);
    if (this.echo) this.pan.connect(this.echo);
    this.near = near;
  };
  Emitter.prototype.place = function (dt, base) {
    var g = 1, pan = 0, lp = 20000, k = Math.min(1, dt * 5);
    if (this.has) {
      var dx = this.p.x - L.x, dz = this.p.z - L.z, d = Math.sqrt(dx * dx + dz * dz);
      g = d > this.range ? 0 : atten(d, this.ref, this.range);
      if (d > 0.5) pan = clamp((dx * L.rx + dz * L.rz) / d, -1, 1) * 0.85 * Math.min(1, d / 4);
      lp = distLP(d, this.air);
      if (this.pd >= 0 && dt > 0) {
        var vr = clamp((d - this.pd) / dt, -70, 70);
        this.dop += (343 / (343 + vr) - this.dop) * k;
      }
      this.pd = d; this.d = d;
    } else { this.pd = -1; this.d = 0; this.dop += (1 - this.dop) * k; }
    this.route(!this.has);
    this.g = g * base;
    sp(this.lvl.gain, this.g, 0.05);
    sp(this.lp.frequency, lp, 0.08);
    if (this.pan.pan) sp(this.pan.pan, pan, 0.05);
  };
  Emitter.prototype.free = function () { dc(this.in); dc(this.lvl); dc(this.lp); dc(this.pan); dc(this.echo); };

  function dummyLoop() { return { set: noop, stop: noop, playing: false, dummy: true }; }

  // ------------------------------------------------------------------ graph / mixer
  function comp(c, th, knee, ratio, at, rel) {
    c.threshold.value = th; c.knee.value = knee; c.ratio.value = ratio; c.attack.value = at; c.release.value = rel;
  }
  function build() {
    N.lim = ctx.createDynamicsCompressor(); comp(N.lim, -2.5, 0, 20, 0.001, 0.08); N.lim.connect(ctx.destination);
    N.comp = ctx.createDynamicsCompressor(); comp(N.comp, -14, 10, 3, 0.006, 0.25); N.comp.connect(N.lim);
    N.master = G(muted ? 0 : vol.master, N.comp);
    N.uw = F('lowpass', 20000, 0.7, N.master);
    N.sfx = G(vol.sfx, N.uw);
    N.amb = G(vol.ambience, N.uw);
    N.radio = G(vol.radio, N.master);
    N.ui = G(vol.ui, N.master);
    N.intS = F('lowpass', 20000, 0.6, N.sfx);          // interior muffle for the outside world
    N.sfxWorld = G(1, N.intS);
    N.sfxNear = G(1, N.sfx);
    N.ambG = G(1, N.amb);
    N.intA = F('lowpass', 20000, 0.6, N.ambG);
    N.ambIn = G(1, N.intA);
    // shared street echo: urban slap-back off facades + ~1.2 s tail
    N.echo = ctx.createConvolver();
    N.echo.buffer = makeIR({ dur: 1.5, decay: 0.3, pre: 0.012, damp0: 0.25, damp1: 0.9, tail: 0.4,
      taps: [[0.019, 0.5], [0.041, 0.62], [0.066, 0.42], [0.093, 0.55], [0.127, 0.36], [0.172, 0.3], [0.238, 0.2], [0.33, 0.26], [0.47, 0.12]] });
    N.echoOut = G(0.55, N.intS);
    N.echo.connect(N.echoOut);
    N.echoIn = G(1, N.echo);
    N.sting = G(0.8, N.ui);
    // radio
    N.radioOn = G(0, N.radio);
    N.rverb = ctx.createConvolver();
    N.rverb.buffer = makeIR({ dur: 2.4, decay: 0.55, pre: 0.02, damp0: 0.15, damp1: 0.85, tail: 1, taps: [[0.023, 0.1], [0.037, 0.08]] });
    N.rverbOut = G(0.45, N.radioOn);
    N.rverb.connect(N.rverbOut);
    N.rstatic = G(0.5, N.radioOn);
    noiseBuf('white'); noiseBuf('pink'); noiseBuf('brown');
  }

  HS.init = function () {
    if (inited) {
      if (ctx && !paused && ctx.state === 'suspended') { try { ctx.resume(); } catch (e) { /* ignore */ } }
      return HS.ready;
    }
    inited = true;
    if (!AC) return false;
    try { ctx = new AC({ latencyHint: 'interactive' }); } catch (e) {
      try { ctx = new AC(); } catch (e2) { ctx = null; return false; }
    }
    try {
      build();
      ok = true; HS.ready = true;
    } catch (e3) {
      ok = false; HS.ready = false;
      if (W.console && W.console.warn) W.console.warn('HSAudio init failed', e3);
      return false;
    }
    try { if (ctx.state === 'suspended') ctx.resume(); } catch (e4) { /* ignore */ }
    try { schedTimer = setInterval(schedTick, 25); } catch (e5) { schedTimer = 0; }
    onReady();
    return true;
  };

  function busNode(b) {
    return b === 'master' ? N.master : b === 'sfx' ? N.sfx : b === 'ambience' ? N.amb : b === 'radio' ? N.radio : b === 'ui' ? N.ui : null;
  }
  HS.setVolume = function (bus, v) {
    if (!(bus in vol)) return;
    vol[bus] = clamp(fin(v, vol[bus]), 0, 1);
    if (!ok) return;
    if (bus === 'master') sp(N.master.gain, muted ? 0 : vol.master, 0.03);
    else sp(busNode(bus).gain, vol[bus], 0.03);
    speechVolumeChanged();
  };
  HS.getVolume = function (bus) { return (bus in vol) ? vol[bus] : 0; };
  HS.setMuted = function (b) {
    muted = !!b;
    if (ok) sp(N.master.gain, muted ? 0 : vol.master, 0.03);
    if (muted) speechCancelAll();
  };
  HS.suspend = function () {
    paused = true;
    if (ok) { try { ctx.suspend(); } catch (e) { /* ignore */ } }
    speechPause(true);
  };
  HS.resume = function () {
    paused = false;
    if (ok) { try { ctx.resume(); } catch (e) { /* ignore */ } }
    speechPause(false);
  };
  HS.setUnderwater = function (b) {
    underwater = !!b;
    if (!ok) return;
    sp(N.uw.frequency, underwater ? 420 : 20000, 0.06);
    sp(N.uw.Q, underwater ? 2.5 : 0.7, 0.06);
  };
  HS.setInterior = function (v) {
    interiorAmt = clamp(fin(v, 0), 0, 1);
    if (!ok) return;
    var k = interiorAmt;
    sp(N.intS.frequency, 20000 * Math.pow(650 / 20000, k), 0.12);
    sp(N.intA.frequency, 20000 * Math.pow(420 / 20000, k), 0.12);
    sp(N.ambG.gain, 1 - 0.55 * k, 0.12);
    sp(N.echoOut.gain, 0.55 * (1 - 0.6 * k), 0.12);
  };
  HS.setListener = function (x, z, a) {
    if (isFinite(x)) L.x = +x;
    if (isFinite(z)) L.z = +z;
    if (isFinite(a)) { L.a = +a; L.rx = -Math.cos(L.a); L.rz = Math.sin(L.a); }
  };
  HS.update = function (dt) {
    if (!ok) return;
    dt = clamp(fin(dt, 0.016), 0, 0.25);
    updAcc += dt;
    if (updAcc < 0.03) return;
    var step = Math.min(updAcc, 0.25); updAcc = 0;
    if (!paused && ctx.state !== 'running' && ctx.state !== 'closed') {
      resumeTry -= step;
      if (resumeTry <= 0) { resumeTry = 1; try { ctx.resume(); } catch (e0) { /* needs a gesture */ } }
    }
    try {
      for (var i = loops.length - 1; i >= 0; i--) {
        var l = loops[i];
        if (l.dead) { loops.splice(i, 1); continue; }
        l.tick(step);
      }
      ambTick(step);
    } catch (e) { if (W.console && W.console.warn) W.console.warn('HSAudio update', e); }
  };
  function schedTick() {
    if (!ok || paused || ctx.state !== 'running') return;
    var now = ctx.currentTime, hz = now + 0.12;
    for (var i = scheds.length - 1; i >= 0; i--) {
      var s = scheds[i];
      if (s.dead) { scheds.splice(i, 1); continue; }
      try { s.sched(now, hz); } catch (e) { s.dead = true; if (W.console && W.console.warn) W.console.warn('HSAudio sched', e); }
    }
  }

  // ------------------------------------------------------------------ guns
  function clack(v, t, f, g) {
    hiss(v, { t: t, d: 0.028, g: g, ft: 'bandpass', ff: f, fq: 1.6 });
    tone(v, { t: t, type: 'square', f: f * 0.22, d: 0.02, g: g * 0.12, ft: 'lowpass', ff: 2200 });
  }
  var GUNS = {
    pistol: { range: 380, echo: 0.5, g: 0.62 }, cop: { range: 380, echo: 0.5, g: 0.66 },
    smg: { range: 330, echo: 0.3, g: 0.5 }, rifle: { range: 520, echo: 0.55, g: 0.62 },
    shotgun: { range: 450, echo: 0.7, g: 0.7 }, sniper: { range: 1100, echo: 1.0, g: 0.75 },
    launcher: { range: 420, echo: 0.5, g: 0.66 }, dry: { range: 25, echo: 0, g: 0.5 }, reload: { range: 25, echo: 0, g: 0.5 },
    revolver: { range: 460, echo: 0.65, g: 0.7 }, lmg: { range: 480, echo: 0.5, g: 0.6 }, dmr: { range: 800, echo: 0.85, g: 0.7 },
    rpg: { range: 520, echo: 0.6, g: 0.72 }, swing: { range: 30, echo: 0, g: 0.45 }
  };
  HS.gun = safe(function (kind, pos, vl) {
    var s = GUNS[kind] || GUNS.pistol; kind = GUNS[kind] ? kind : 'pistol';
    var v = voice(pos, { range: s.range, ref: 7, air: 22, echo: s.echo, gain: s.g * clamp(fin(vl, 1), 0, 1.5), sod: true, key: 'g' + kind });
    if (!v) return;
    var t = v.t, r = jit(1, 0.05), far = v.d > 90;
    switch (kind) {
      case 'pistol':
      case 'cop':
        var c = kind === 'cop';
        hiss(v, { t: t, d: 0.012, g: 0.7, ft: 'highpass', ff: 2600 * r });
        hiss(v, { t: t, d: 0.1, g: 0.85, ft: 'bandpass', ff: (c ? 1900 : 1650) * r, ff1: 650, fq: 0.9 });
        hiss(v, { t: t, a: 0.002, d: 0.24, g: 0.32, buf: 'pink', ft: 'lowpass', ff: 1000 });
        tone(v, { t: t, f: (c ? 150 : 172) * r, f1: 48, glide: 0.09, d: 0.14, g: 0.95, sh: 1.6 });
        tone(v, { t: t + 0.045, type: 'square', f: 2300 * r, d: 0.012, g: 0.05, ft: 'bandpass', ff: 3400, fq: 2 });
        break;
      case 'smg':
        hiss(v, { t: t, d: 0.008, g: 0.6, ft: 'highpass', ff: 3200 * r });
        hiss(v, { t: t, d: 0.055, g: 0.65, ft: 'bandpass', ff: 2300 * r, ff1: 900, fq: 1 });
        hiss(v, { t: t, a: 0.002, d: 0.11, g: 0.2, buf: 'pink', ft: 'lowpass', ff: 1300 });
        tone(v, { t: t, f: 215 * r, f1: 72, glide: 0.05, d: 0.06, g: 0.65, sh: 1.4 });
        tone(v, { t: t + 0.01, type: 'square', f: 880 * r, d: 0.01, g: 0.04, ft: 'bandpass', ff: 2600, fq: 3 });
        break;
      case 'rifle':
        hiss(v, { t: t, d: 0.02, g: 1.0, ft: 'highpass', ff: 1900 * r });
        hiss(v, { t: t, d: 0.006, g: 0.5, ft: 'bandpass', ff: 5200, fq: 1.2 });
        hiss(v, { t: t, d: 0.12, g: 0.8, ft: 'bandpass', ff: 1250 * r, ff1: 460, fq: 0.75 });
        hiss(v, { t: t, a: 0.002, d: 0.3, g: 0.3, buf: 'pink', ft: 'lowpass', ff: 1400 });
        tone(v, { t: t, f: 140 * r, f1: 42, glide: 0.11, d: 0.14, g: 0.95, sh: 3 });
        break;
      case 'shotgun':
        hiss(v, { t: t, d: 0.03, g: 1.0, ft: 'highpass', ff: 1500 * r });
        hiss(v, { t: t, d: 0.34, g: 1.0, ft: 'lowpass', ff: 3200 * r, ff1: 480, fq: 0.6 });
        hiss(v, { t: t, a: 0.002, d: 0.26, g: 0.55, buf: 'pink', ft: 'bandpass', ff: 700, fq: 0.6 });
        tone(v, { t: t, f: 108 * r, f1: 36, glide: 0.16, d: 0.34, g: 1.1, sh: 4 });
        if (!far) {
          clack(v, t + 0.42, 2100 * r, 0.22); tone(v, { t: t + 0.43, f: 260, f1: 200, d: 0.04, g: 0.12 });
          clack(v, t + 0.57, 2600 * r, 0.26); tone(v, { t: t + 0.58, f: 300, f1: 230, d: 0.04, g: 0.14 });
        }
        break;
      case 'sniper':
        hiss(v, { t: t, d: 0.05, g: 1.2, ft: 'highpass', ff: 1200 * r });
        hiss(v, { t: t, d: 0.018, g: 0.6, ft: 'bandpass', ff: 4200, fq: 1 });
        hiss(v, { t: t, d: 0.75, g: 1.05, ft: 'lowpass', ff: 4800 * r, ff1: 240, fq: 0.5 });
        tone(v, { t: t, f: 95 * r, f1: 28, glide: 0.3, d: 0.6, g: 1.2, sh: 5 });
        tone(v, { t: t, a: 0.01, f: 48, f1: 30, d: 1.0, g: 0.55 });
        var taps = [0.34, 0.78, 1.36, 2.1];
        for (var i = 0; i < taps.length; i++) {
          hiss(v, { t: t + taps[i] * rnd(0.9, 1.1), a: 0.05, d: 0.7, g: 0.32 * Math.pow(0.68, i), buf: 'pink', ft: 'lowpass', ff: 520, ff1: 200 });
        }
        if (!far) { clack(v, t + 0.95, 2400, 0.2); hiss(v, { t: t + 1.0, d: 0.09, g: 0.07, ft: 'bandpass', ff: 1500, fq: 2 }); clack(v, t + 1.16, 2900, 0.24); }
        break;
      case 'launcher':
        hiss(v, { t: t, d: 0.012, g: 0.35, ft: 'highpass', ff: 2000 });
        tone(v, { t: t, f: 76 * r, f1: 32, glide: 0.25, d: 0.36, g: 1.0, sh: 2 });
        hiss(v, { t: t, d: 0.28, g: 0.6, buf: 'pink', ft: 'lowpass', ff: 650 });
        hiss(v, { t: t + 0.02, a: 0.08, d: 0.7, g: 0.35, ft: 'bandpass', ff: 450, ff1: 2300, fsw: 0.6, fq: 1.3 });
        break;
      case 'revolver':       // a big, round boom, then the hammer cocks
        hiss(v, { t: t, d: 0.018, g: 0.9, ft: 'highpass', ff: 2100 * r });
        hiss(v, { t: t, d: 0.16, g: 0.95, ft: 'bandpass', ff: 1300 * r, ff1: 420, fq: 0.8 });
        hiss(v, { t: t, a: 0.002, d: 0.42, g: 0.4, buf: 'pink', ft: 'lowpass', ff: 900 });
        tone(v, { t: t, f: 120 * r, f1: 38, glide: 0.14, d: 0.22, g: 1.1, sh: 2.4 });
        if (!far) clack(v, t + 0.32, 1800 * r, 0.16);
        break;
      case 'lmg':            // heavier and lower than the rifle, short enough to chain
        hiss(v, { t: t, d: 0.014, g: 0.85, ft: 'highpass', ff: 1700 * r });
        hiss(v, { t: t, d: 0.09, g: 0.8, ft: 'bandpass', ff: 1050 * r, ff1: 420, fq: 0.8 });
        hiss(v, { t: t, a: 0.002, d: 0.2, g: 0.3, buf: 'pink', ft: 'lowpass', ff: 1100 });
        tone(v, { t: t, f: 118 * r, f1: 40, glide: 0.08, d: 0.1, g: 0.95, sh: 3 });
        break;
      case 'dmr':            // a sharp crack with a shorter tail than the sniper
        hiss(v, { t: t, d: 0.035, g: 1.1, ft: 'highpass', ff: 1500 * r });
        hiss(v, { t: t, d: 0.012, g: 0.55, ft: 'bandpass', ff: 4600, fq: 1.1 });
        hiss(v, { t: t, d: 0.4, g: 0.9, ft: 'lowpass', ff: 4000 * r, ff1: 300, fq: 0.55 });
        tone(v, { t: t, f: 110 * r, f1: 34, glide: 0.2, d: 0.32, g: 1.05, sh: 4 });
        hiss(v, { t: t + 0.3 * rnd(0.9, 1.1), a: 0.04, d: 0.6, g: 0.22, buf: 'pink', ft: 'lowpass', ff: 480, ff1: 200 });
        break;
      case 'rpg':            // the launch thump, then the motor roaring away
        hiss(v, { t: t, d: 0.02, g: 0.6, ft: 'highpass', ff: 1600 });
        tone(v, { t: t, f: 62 * r, f1: 28, glide: 0.3, d: 0.4, g: 1.1, sh: 2.5 });
        hiss(v, { t: t, a: 0.003, d: 0.35, g: 0.7, buf: 'pink', ft: 'lowpass', ff: 900 });
        hiss(v, { t: t + 0.01, a: 0.04, d: 1.1, g: 0.55, ft: 'bandpass', ff: 2600 * r, ff1: 500, fsw: 1.0, fq: 1.1 });
        break;
      case 'swing':          // a hockey stick cutting the air
        hiss(v, { t: t, a: 0.06, d: 0.14, g: 0.5, ft: 'bandpass', ff: 600 * r, ff1: 1900, fsw: 0.14, fq: 1.4 });
        break;
      case 'dry':
        tone(v, { t: t, type: 'square', f: 1400 * r, d: 0.01, g: 0.12, ft: 'bandpass', ff: 2500, fq: 2 });
        hiss(v, { t: t, d: 0.014, g: 0.3, ft: 'bandpass', ff: 3200 * r, fq: 2 });
        hiss(v, { t: t + 0.03, d: 0.01, g: 0.12, ft: 'bandpass', ff: 2600, fq: 2 });
        break;
      case 'reload':
        clack(v, t, 1500 * r, 0.3);
        hiss(v, { t: t + 0.06, a: 0.02, d: 0.12, g: 0.08, ft: 'bandpass', ff: 900, fq: 1.5 });
        clack(v, t + 0.45, 1100 * r, 0.4); tone(v, { t: t + 0.45, f: 200, f1: 120, d: 0.04, g: 0.2 });
        hiss(v, { t: t + 0.74, a: 0.01, d: 0.06, g: 0.14, ft: 'bandpass', ff: 2500, fq: 2 });
        clack(v, t + 0.84, 2000 * r, 0.45);
        break;
    }
    seal(v);
  });

  // ------------------------------------------------------------------ explosions
  HS.explosion = safe(function (pos, size) {
    var s = clamp(fin(size, 1), 0.3, 2.5), sq = Math.sqrt(s);
    var v = voice(pos, { range: 650 + 450 * s, ref: 10 + 6 * s, air: 50, echo: 0.9, gain: 0.85 * Math.min(1.25, 0.6 + 0.4 * s), sod: true, key: 'x' });
    if (!v) return;
    var t = v.t, r = jit(1, 0.06), i;
    hiss(v, { t: t, d: 0.07, g: 1.0, ft: 'highpass', ff: 700 * r });
    hiss(v, { t: t, a: 0.004, d: 1.5 * sq, g: 1.15, ft: 'lowpass', ff: 2400 * r, ff1: 110, fsw: 1.1 * sq, fq: 0.6, sh: 3 });
    hiss(v, { t: t, a: 0.03, d: 2.6 * sq, g: 0.95, buf: 'brown', ft: 'lowpass', ff: 320 });
    tone(v, { t: t, f: 64 * r / Math.pow(s, 0.3), f1: 24, glide: 0.6, d: 1.4 * sq, g: 1.2, sh: 2 });
    if (v.d < 220) {
      crackle(v, { t: t + 0.05, d: 1.7 * s, n: Math.round(26 * s), ff: 2600, fq: 0.7, g: 0.5 });
      var nd = Math.round(3 + 3 * s);
      for (i = 0; i < nd; i++) {
        var td = t + rnd(0.45, 2.0 * sq);
        tone(v, { t: td, f: rnd(80, 170), f1: rnd(38, 60), d: 0.12, g: rnd(0.12, 0.28) });
        hiss(v, { t: td, d: 0.05, g: rnd(0.08, 0.16), ft: 'bandpass', ff: rnd(900, 2200), fq: 1 });
      }
      if (s >= 1) for (i = 0; i < 6; i++) tone(v, { t: t + rnd(0.3, 1.6), f: rnd(2800, 6500), d: rnd(0.05, 0.18), g: 0.035 });
    }
    if (s >= 0.9) {
      hiss(v, { t: t + rnd(0.45, 0.6), a: 0.06, d: 0.9, g: 0.3, buf: 'pink', ft: 'lowpass', ff: 420, ff1: 180 });
      hiss(v, { t: t + rnd(1.0, 1.3), a: 0.1, d: 1.0, g: 0.18, buf: 'pink', ft: 'lowpass', ff: 360, ff1: 160 });
    }
    seal(v);
  });

  // ------------------------------------------------------------------ impacts
  function droplets(v, t, n, span, g) {
    for (var i = 0; i < n; i++) {
      var f = rnd(700, 2300);
      tone(v, { t: t + Math.pow(Math.random(), 1.3) * span, f: f, f1: f * rnd(1.2, 1.6), d: rnd(0.03, 0.07), g: g * rnd(0.5, 1) });
    }
  }
  var IMP = {
    thud: [60, 0], crash: [320, 0.35], glass: [160, 0.25], metal: [120, 0.1], concrete: [100, 0.08], ricochet: [160, 0.12],
    punch: [30, 0], body: [40, 0], tire: [250, 0.4], splash: [90, 0.05], bigsplash: [220, 0.2], stick: [45, 0]
  };
  HS.impact = safe(function (kind, pos, vl) {
    var sp0 = IMP[kind]; if (!sp0) { kind = 'thud'; sp0 = IMP.thud; }
    var v = voice(pos, { range: sp0[0], ref: 5, air: 30, echo: sp0[1], gain: 0.6 * clamp(fin(vl, 1), 0, 1.5), key: 'i' + kind });
    if (!v) return;
    var t = v.t, r = jit(1, 0.07), i;
    switch (kind) {
      case 'thud':
        tone(v, { t: t, f: 100 * r, f1: 50, d: 0.12, g: 0.8 });
        hiss(v, { t: t, d: 0.09, g: 0.5, buf: 'pink', ft: 'lowpass', ff: 520 });
        break;
      case 'crash':
        hiss(v, { t: t, d: 0.36, g: 1.0, ft: 'bandpass', ff: 1100 * r, fq: 0.6, sh: 6 });
        tone(v, { t: t, f: 95 * r, f1: 40, d: 0.26, g: 1.0, sh: 2 });
        var cf = [181, 287, 433, 612, 941];
        for (i = 0; i < cf.length; i++) {
          var f = cf[i] * r * rnd(0.9, 1.1);
          tone(v, { t: t + rnd(0, 0.06), type: i % 2 ? 'square' : 'sawtooth', f: f, f1: f * rnd(0.75, 0.9), d: rnd(0.15, 0.45), g: 0.07, ft: 'bandpass', ff: f * 2, fq: 3 });
        }
        crackle(v, { t: t, d: 0.5, n: 20, ff: 3200, fq: 0.7, g: 0.6 });
        for (i = 0; i < 6; i++) tone(v, { t: t + rnd(0.05, 0.5), f: rnd(3000, 6500), d: rnd(0.05, 0.14), g: 0.05 });
        hiss(v, { t: t + 0.03, a: 0.05, d: 0.5, g: 0.12, ft: 'bandpass', ff: 2400, fq: 2 });
        break;
      case 'glass':
        hiss(v, { t: t, d: 0.12, g: 0.8, ft: 'highpass', ff: 2500 * r });
        hiss(v, { t: t, a: 0.002, d: 0.5, g: 0.32, ft: 'bandpass', ff: 6000 * r, fq: 1.4 });
        crackle(v, { t: t, d: 0.65, n: 22, ff: 5200, fq: 0.9, g: 0.5 });
        for (i = 0; i < 13; i++) tone(v, { t: t + 0.9 * Math.pow(Math.random(), 2), f: rnd(2500, 8000), d: rnd(0.04, 0.25), g: rnd(0.04, 0.11) });
        tone(v, { t: t, f: 180 * r, f1: 90, d: 0.06, g: 0.25 });
        break;
      case 'metal':
        var f0 = rnd(1700, 2600);
        bell(v, { t: t, f: f0, d: 0.18, g: 0.32, parts: [[1, 1, 1], [1.58, 0.6, 0.7], [2.31, 0.45, 0.45]] });
        hiss(v, { t: t, d: 0.015, g: 0.6, ft: 'bandpass', ff: 4000, fq: 1 });
        tone(v, { t: t, type: 'square', f: f0 * 0.5, d: 0.03, g: 0.05, ft: 'lowpass', ff: 3000 });
        break;
      case 'concrete':
        hiss(v, { t: t, d: 0.025, g: 0.7, ft: 'bandpass', ff: rnd(1800, 2800), fq: 1 });
        hiss(v, { t: t, a: 0.005, d: 0.15, g: 0.25, buf: 'pink', ft: 'lowpass', ff: 1800 });
        tone(v, { t: t, f: 400 * r, f1: 200, d: 0.02, g: 0.15 });
        break;
      case 'ricochet':
        var rf = rnd(2600, 4200), re = rf * rnd(0.35, 0.55);
        hiss(v, { t: t, d: 0.02, g: 0.5, ft: 'bandpass', ff: 3500, fq: 1 });
        tone(v, { t: t + 0.01, a: 0.005, f: rf, f1: re, glide: 0.42, d: 0.45, g: 0.18 });
        tone(v, { t: t + 0.01, a: 0.005, type: 'triangle', f: rf * 1.03, f1: re * 1.04, glide: 0.42, d: 0.4, g: 0.1 });
        break;
      case 'punch':
        tone(v, { t: t, f: 130 * r, f1: 50, d: 0.09, g: 0.9 });
        hiss(v, { t: t, d: 0.06, g: 0.6, buf: 'pink', ft: 'lowpass', ff: 1500 });
        hiss(v, { t: t, d: 0.012, g: 0.35, ft: 'highpass', ff: 2500 });
        break;
      case 'stick':          // a hockey stick connecting: a hollow wooden crack
        hiss(v, { t: t, d: 0.03, g: 0.8, ft: 'bandpass', ff: 1900 * r, fq: 1.3 });
        tone(v, { t: t, type: 'triangle', f: 520 * r, f1: 300, d: 0.07, g: 0.45 });
        tone(v, { t: t, f: 140 * r, f1: 60, d: 0.1, g: 0.7 });
        hiss(v, { t: t, d: 0.07, g: 0.4, buf: 'pink', ft: 'lowpass', ff: 1400 });
        break;
      case 'body':
        tone(v, { t: t, f: 75 * r, f1: 38, d: 0.2, g: 0.9 });
        hiss(v, { t: t, a: 0.004, d: 0.18, g: 0.7, buf: 'brown', ft: 'lowpass', ff: 420 });
        hiss(v, { t: t, a: 0.01, d: 0.09, g: 0.15, ft: 'bandpass', ff: 1100, fq: 0.8 });
        tone(v, { t: t + rnd(0.1, 0.16), f: 90, f1: 45, d: 0.1, g: 0.35 });
        break;
      case 'tire':
        hiss(v, { t: t, d: 0.06, g: 1.0, ft: 'bandpass', ff: 1200 * r, fq: 0.4 });
        tone(v, { t: t, f: 140 * r, f1: 45, d: 0.15, g: 0.8, sh: 2 });
        hiss(v, { t: t + 0.01, a: 0.01, d: 0.7, g: 0.22, ft: 'highpass', ff: 1800 });
        crackle(v, { t: t + 0.05, d: 0.5, n: 8, ff: 600, fq: 1, g: 0.3 });
        break;
      case 'splash':
        hiss(v, { t: t, a: 0.01, d: 0.45, g: 0.7, ft: 'bandpass', ff: 1500 * r, ff1: 600, fq: 0.6 });
        hiss(v, { t: t, a: 0.02, d: 0.35, g: 0.4, buf: 'pink', ft: 'lowpass', ff: 900 });
        tone(v, { t: t, f: 380 * r, f1: 160, d: 0.08, g: 0.3 });
        droplets(v, t + 0.1, 5, 0.5, 0.08);
        break;
      case 'bigsplash':
        hiss(v, { t: t, a: 0.01, d: 1.3, g: 1.0, ft: 'lowpass', ff: 3500 * r, ff1: 350, fq: 0.5 });
        hiss(v, { t: t, a: 0.03, d: 0.9, g: 0.6, ft: 'bandpass', ff: 1100, fq: 0.5 });
        tone(v, { t: t, f: 85 * r, f1: 35, d: 0.4, g: 0.8 });
        hiss(v, { t: t + 0.5, a: 0.04, d: 0.5, g: 0.35, ft: 'bandpass', ff: 1400, ff1: 700, fq: 0.6 });
        droplets(v, t + 0.15, 10, 1.5, 0.08);
        break;
    }
    seal(v);
  });

  // ------------------------------------------------------------------ footsteps / swim
  HS.footstep = safe(function (surface, pos) {
    var own = !hasPos(pos);
    var v = voice(pos, { range: 45, ref: 3, air: 25, gain: own ? 0.32 : 0.45, key: 'f' + surface });
    if (!v) return;
    var t = v.t, r = jit(1, 0.1);
    switch (surface) {
      case 'grass':
        hiss(v, { t: t, a: 0.01, d: 0.09, g: 0.35, ft: 'highpass', ff: 1500 * r, ft2: 'lowpass', ff2: 6000 });
        hiss(v, { t: t + 0.03, a: 0.01, d: 0.06, g: 0.15, ft: 'bandpass', ff: 3200 * r, fq: 1 });
        break;
      case 'wood':
        tone(v, { t: t, f: 220 * r, f1: 160, d: 0.06, g: 0.5 });
        tone(v, { t: t, type: 'triangle', f: 440 * r, d: 0.03, g: 0.15 });
        hiss(v, { t: t, d: 0.03, g: 0.3, ft: 'bandpass', ff: 900 * r, fq: 1 });
        break;
      case 'metal':
        bell(v, { t: t, f: 650 * r, d: 0.12, g: 0.18, parts: [[1, 1, 1], [1.74, 0.6, 0.8], [2.88, 0.4, 0.5]] });
        hiss(v, { t: t, d: 0.02, g: 0.35, ft: 'bandpass', ff: 3000, fq: 1 });
        break;
      case 'water':
        hiss(v, { t: t, a: 0.01, d: 0.12, g: 0.45, ft: 'bandpass', ff: 1600 * r, ff1: 700, fq: 0.8 });
        tone(v, { t: t + 0.02, f: 500 * r, f1: 250, d: 0.05, g: 0.15 });
        break;
      default:
        hiss(v, { t: t, d: 0.04, g: 0.45, ft: 'bandpass', ff: 1800 * r, fq: 1.2 });
        tone(v, { t: t, f: 110 * r, f1: 60, d: 0.04, g: 0.35 });
        hiss(v, { t: t + 0.035, d: 0.025, g: 0.12, ft: 'highpass', ff: 3500 });
    }
    seal(v);
  });
  HS.swim = safe(function () {
    var v = voice(null, { gain: 0.45 });
    if (!v) return;
    var t = v.t, r = jit(1, 0.12);
    hiss(v, { t: t, a: 0.08, d: 0.35, g: 0.6, ft: 'bandpass', ff: 600 * r, ff1: 1400, fsw: 0.12, fq: 0.6 });
    hiss(v, { t: t + 0.12, a: 0.03, d: 0.3, g: 0.3, buf: 'pink', ft: 'lowpass', ff: 900 });
    for (var i = 0; i < 4; i++) { var f = rnd(380, 700); tone(v, { t: t + rnd(0.05, 0.4), f: f, f1: f * 2.2, d: 0.05, g: 0.06 }); }
    seal(v);
  });

  // ------------------------------------------------------------------ doors
  HS.door = safe(function (kind, pos) {
    var v = voice(pos, { range: kind === 'garage' ? 90 : 45, ref: 4, air: 25, gain: 0.55, echo: kind === 'garage' ? 0.15 : 0 });
    if (!v) return;
    var t = v.t, r = jit(1, 0.06), i;
    switch (kind) {
      case 'car_open':
        hiss(v, { t: t, d: 0.02, g: 0.4, ft: 'bandpass', ff: 2400 * r, fq: 2 });
        tone(v, { t: t, type: 'square', f: 700 * r, f1: 500, d: 0.015, g: 0.06, ft: 'lowpass', ff: 2000 });
        tone(v, { t: t + 0.06, f: 150 * r, f1: 100, d: 0.07, g: 0.35 });
        hiss(v, { t: t + 0.06, d: 0.06, g: 0.2, buf: 'pink', ft: 'lowpass', ff: 900 });
        hiss(v, { t: t + 0.07, a: 0.02, d: 0.12, g: 0.1, ft: 'bandpass', ff: 420, fq: 1 });
        break;
      case 'car_close':
        tone(v, { t: t, f: 86 * r, f1: 52, d: 0.16, g: 0.95, sh: 1.5 });
        hiss(v, { t: t, d: 0.12, g: 0.7, buf: 'brown', ft: 'lowpass', ff: 700 });
        hiss(v, { t: t + 0.015, d: 0.015, g: 0.35, ft: 'bandpass', ff: 2800 * r, fq: 2 });
        tone(v, { t: t + 0.01, type: 'square', f: 240 * r, d: 0.05, g: 0.04, ft: 'bandpass', ff: 700, fq: 2 });
        break;
      case 'locked':
        tone(v, { t: t, f: 120, f1: 80, d: 0.05, g: 0.3 });
        for (i = 0; i < 5; i++) {
          var tt = t + i * 0.07 + rnd(0, 0.015);
          hiss(v, { t: tt, d: 0.02, g: 0.35, ft: 'bandpass', ff: rnd(1800, 2600), fq: 3 });
          tone(v, { t: tt, type: 'square', f: rnd(500, 700), d: 0.015, g: 0.05, ft: 'lowpass', ff: 1800 });
        }
        break;
      case 'shop_bell':
        var bf = rnd(1950, 2150), hits = [[0, 0.13], [0.11, 0.09], [0.26, 0.07], [0.5, 0.04]];
        for (i = 0; i < hits.length; i++) {
          bell(v, { t: t + hits[i][0], f: bf * rnd(0.995, 1.005), d: 0.9, g: hits[i][1], parts: [[1, 1, 1], [2.76, 0.45, 0.5], [5.4, 0.25, 0.3]] });
          if (i < 2) bell(v, { t: t + hits[i][0] + 0.03, f: bf * 1.19, d: 0.7, g: hits[i][1] * 0.6, parts: [[1, 1, 1], [2.76, 0.4, 0.5]] });
        }
        break;
      case 'garage':
        var src = NS('brown'), lp = F('lowpass', 380, 0.8), am = G(0.5), env = G(0.0001, v.out);
        src.connect(lp); lp.connect(am); am.connect(env);
        var lfo = O('square', 13 * r), ld = G(0.35, am.gain); lfo.connect(ld);
        env.gain.setValueAtTime(0.0001, t); env.gain.linearRampToValueAtTime(0.7, t + 0.25);
        env.gain.setValueAtTime(0.7, t + 2.2); env.gain.exponentialRampToValueAtTime(0.0001, t + 2.5);
        v.nodes.push(lp, am, env, ld);
        src.start(t, Math.random()); src.stop(t + 2.55); lfo.start(t); lfo.stop(t + 2.55);
        track(v, src); track(v, lfo);
        crackle(v, { t: t + 0.1, d: 2.3, n: 34, ff: 2200, fq: 2, g: 0.22, pow: 1 });
        tone(v, { t: t + 2.5, f: 120, f1: 70, d: 0.2, g: 0.6 });
        hiss(v, { t: t + 2.5, d: 0.06, g: 0.4, ft: 'bandpass', ff: 1500, fq: 1 });
        bell(v, { t: t + 2.5, f: 330, d: 0.4, g: 0.06, parts: [[1, 1, 1], [1.66, 0.7, 0.8], [2.43, 0.5, 0.6]] });
        break;
      case 'locker':
        bell(v, { t: t + 0.01, f: 310 * r, d: 0.35, g: 0.2, type: 'triangle', parts: [[1, 1, 1], [1.67, 0.7, 0.8], [2.81, 0.45, 0.6], [4.16, 0.3, 0.4]] });
        hiss(v, { t: t, d: 0.02, g: 0.5, ft: 'bandpass', ff: 2000, fq: 1.5 });
        tone(v, { t: t, f: 120, f1: 60, d: 0.08, g: 0.5 });
        break;
      default:
        tone(v, { t: t, f: 120, f1: 70, d: 0.1, g: 0.5 });
    }
    seal(v);
  });

  // ------------------------------------------------------------------ horns
  function hornNotes(v, t, freqs, types, hold, a, rel, g, lp, rise, shape) {
    for (var i = 0; i < freqs.length; i++) {
      var f = freqs[i];
      tone(v, { t: t, type: types[i % types.length], f: f * (rise ? 0.96 : 1), f1: rise ? f : 0, glide: rise ? 0.12 : 0, a: a, hold: hold, d: rel, g: g, ft: 'lowpass', ff: lp, fq: 1.2, sh: shape });
    }
  }
  HS.horn = safe(function (kind, pos) {
    var boat = kind === 'boat';
    var v = voice(pos, { range: boat ? 2500 : (kind === 'truck' ? 520 : 320), ref: boat ? 30 : 8, air: boat ? 120 : 45, echo: boat ? 0.8 : 0.25, gain: boat ? 0.6 : 0.42, sod: boat });
    if (!v) return;
    var t = v.t, r = jit(1, 0.015);
    switch (kind) {
      case 'truck':
        hornNotes(v, t, [185 * r, 233 * r, 277 * r], ['sawtooth'], 0.8, 0.05, 0.25, 0.2, 2600, true, 1.5);
        hiss(v, { t: t, a: 0.05, hold: 0.8, d: 0.25, g: 0.05, ft: 'bandpass', ff: 1200, fq: 1 });
        break;
      case 'bike':
        hornNotes(v, t, [520 * r, 525 * r], ['square', 'sawtooth'], 0.22, 0.01, 0.06, 0.16, 2400, false, 0);
        break;
      case 'boat':
        hornNotes(v, t, [98 * r, 49 * r, 147 * r], ['sawtooth', 'square', 'sawtooth'], 1.8, 0.3, 0.8, 0.3, 700, true, 1.2);
        break;
      case 'bus':
        hornNotes(v, t, [300 * r, 357 * r], ['sawtooth', 'square'], 0.55, 0.02, 0.1, 0.22, 2000, false, 1.3);
        break;
      default:
        hornNotes(v, t, [410 * r, 517 * r], ['sawtooth', 'square'], 0.38, 0.012, 0.08, 0.2, 2800, false, 1.4);
    }
    seal(v);
  });

  // ------------------------------------------------------------------ UI
  function uiTone(v, t, f, d, g, type, f1) { tone(v, { t: t, f: f, f1: f1, d: d, g: g, type: type || 'sine', a: 0.003 }); }
  function mallet(v, t, f, d, g) {        // marimba-ish: sine + quick 4x partial
    tone(v, { t: t, f: f, d: d, g: g, a: 0.002 });
    tone(v, { t: t, f: f * 3.98, d: d * 0.18, g: g * 0.35, a: 0.001 });
  }
  function brass(v, t, notes, hold, g, dest) {
    for (var i = 0; i < notes.length; i++) {
      var f = mtof(notes[i]);
      tone(v, { t: t, type: 'sawtooth', f: f, det: rnd(-7, 7), a: 0.04, hold: hold, d: 0.35, g: g, ft: 'lowpass', ff: 700, ff1: 3200, fsw: 0.08, fq: 1, dest: dest });
      tone(v, { t: t, type: 'sawtooth', f: f, det: rnd(-7, 7) + 9, a: 0.05, hold: hold, d: 0.35, g: g * 0.6, ft: 'lowpass', ff: 2200, dest: dest });
    }
  }
  HS.ui = safe(function (kind) {
    var v = voice(null, { bus: 'ui', gain: 0.5 });
    if (!v) return;
    var t = v.t, i;
    switch (kind) {
      case 'blip': uiTone(v, t, 880, 0.06, 0.3); break;
      case 'move': uiTone(v, t, 1250, 0.025, 0.18, 'triangle'); break;
      case 'select': uiTone(v, t, 660, 0.05, 0.25, 'triangle'); uiTone(v, t + 0.06, 990, 0.12, 0.25, 'triangle'); break;
      case 'back': uiTone(v, t, 700, 0.05, 0.22, 'triangle'); uiTone(v, t + 0.06, 470, 0.1, 0.22, 'triangle'); break;
      case 'error':
        tone(v, { t: t, type: 'square', f: 160, d: 0.09, g: 0.12, ft: 'lowpass', ff: 1200 });
        tone(v, { t: t + 0.12, type: 'square', f: 150, d: 0.12, g: 0.12, ft: 'lowpass', ff: 1200 });
        break;
      case 'cash':
        hiss(v, { t: t, d: 0.03, g: 0.4, ft: 'bandpass', ff: 2000, fq: 2 });
        tone(v, { t: t, type: 'square', f: 300, d: 0.03, g: 0.05, ft: 'lowpass', ff: 1500 });
        hiss(v, { t: t + 0.04, a: 0.02, d: 0.15, g: 0.1, ft: 'bandpass', ff: 900, fq: 1 });
        bell(v, { t: t + 0.12, f: 2637, d: 0.7, g: 0.2, parts: [[1, 1, 1], [1.5, 0.5, 0.8], [2.0, 0.4, 0.6], [3.01, 0.2, 0.4]] });
        bell(v, { t: t + 0.13, f: 3520, d: 0.5, g: 0.1, parts: [[1, 1, 1], [2.0, 0.3, 0.6]] });
        break;
      case 'pickup':
        uiTone(v, t, 1175, 0.06, 0.18); uiTone(v, t + 0.05, 1480, 0.07, 0.18); uiTone(v, t + 0.1, 1760, 0.22, 0.2);
        tone(v, { t: t + 0.1, f: 3520, d: 0.15, g: 0.04 });
        break;
      case 'weapon':
        hiss(v, { t: t, d: 0.03, g: 0.45, ft: 'bandpass', ff: 2200, fq: 1.5 });
        tone(v, { t: t, f: 110, f1: 55, d: 0.2, g: 0.45 });
        tone(v, { t: t + 0.08, type: 'sawtooth', f: 220, d: 0.25, g: 0.08, ft: 'lowpass', ff: 1200 });
        hiss(v, { t: t + 0.1, d: 0.03, g: 0.3, ft: 'bandpass', ff: 3000, fq: 1.5 });
        break;
      case 'phone_open': uiTone(v, t, 520, 0.08, 0.18); uiTone(v, t + 0.07, 780, 0.14, 0.18); break;
      case 'phone_close': uiTone(v, t, 780, 0.07, 0.16); uiTone(v, t + 0.07, 520, 0.12, 0.16); break;
      case 'message': mallet(v, t, 880, 0.3, 0.22); mallet(v, t + 0.1, 1320, 0.3, 0.2); mallet(v, t + 0.2, 1175, 0.45, 0.2); break;
      case 'sent':
        hiss(v, { t: t, a: 0.06, d: 0.18, g: 0.2, ft: 'bandpass', ff: 600, ff1: 3200, fsw: 0.22, fq: 1.5 });
        uiTone(v, t + 0.18, 1400, 0.06, 0.12);
        break;
      case 'notify': mallet(v, t, 1046, 0.4, 0.18); mallet(v, t + 0.13, 1568, 0.6, 0.16); break;
      case 'ringtone_once':
        var rt = [76, 79, 83, 81, 79, 76, 74, 76];
        for (i = 0; i < rt.length; i++) mallet(v, t + i * 0.17, mtof(rt[i]), i === rt.length - 1 ? 0.5 : 0.22, 0.2);
        break;
      case 'call_connect': uiTone(v, t, 600, 0.08, 0.18); uiTone(v, t + 0.12, 900, 0.12, 0.18); break;
      case 'hangup':
        for (i = 0; i < 3; i++) tone(v, { t: t + i * 0.18, type: 'triangle', f: 480 - i * 40, a: 0.005, hold: 0.09, d: 0.03, g: 0.15 });
        break;
      case 'shutter':
        hiss(v, { t: t, d: 0.02, g: 0.5, ft: 'highpass', ff: 2500 });
        tone(v, { t: t, type: 'square', f: 900, d: 0.012, g: 0.05, ft: 'lowpass', ff: 3000 });
        hiss(v, { t: t + 0.03, a: 0.01, d: 0.05, g: 0.08, ft: 'bandpass', ff: 4000, fq: 3 });
        hiss(v, { t: t + 0.09, d: 0.02, g: 0.4, ft: 'highpass', ff: 2200 });
        break;
      case 'wheel_open':
        hiss(v, { t: t, a: 0.08, d: 0.25, g: 0.22, ft: 'bandpass', ff: 1800, ff1: 400, fsw: 0.3, fq: 1 });
        tone(v, { t: t, f: 90, f1: 50, d: 0.3, g: 0.35 });
        break;
      case 'wheel_tick': uiTone(v, t, 2000, 0.015, 0.1, 'triangle'); break;
      case 'stunt':
        brass(v, t, [60, 64, 67], 0.05, 0.05); brass(v, t + 0.13, [62, 65, 69], 0.05, 0.05);
        brass(v, t + 0.26, [64, 67, 72], 0.05, 0.05); brass(v, t + 0.42, [60, 67, 72, 76], 0.55, 0.055);
        tone(v, { t: t + 0.42, f: 65, f1: 45, d: 0.4, g: 0.4 });
        for (i = 0; i < 5; i++) tone(v, { t: t + 0.45 + i * 0.06, f: mtof(84 + i * 2), d: 0.3, g: 0.04 });
        break;
      case 'buy':
        uiTone(v, t, 784, 0.08, 0.18, 'triangle'); uiTone(v, t + 0.08, 1175, 0.2, 0.18, 'triangle');
        for (i = 0; i < 3; i++) bell(v, { t: t + 0.1 + i * 0.05, f: rnd(3000, 4200), d: 0.2, g: 0.05, parts: [[1, 1, 1], [2.4, 0.4, 0.5]] });
        break;
      case 'eat':
        hiss(v, { t: t, d: 0.07, g: 0.45, ft: 'lowpass', ff: 1400, ft2: 'highpass', ff2: 300 });
        crackle(v, { t: t, d: 0.12, n: 6, ff: 2500, fq: 1, g: 0.3 });
        hiss(v, { t: t + 0.18, d: 0.06, g: 0.35, ft: 'lowpass', ff: 1200, ft2: 'highpass', ff2: 300 });
        tone(v, { t: t + 0.01, f: 140, f1: 80, d: 0.05, g: 0.2 });
        break;
      case 'drink':
        tone(v, { t: t, f: 320, f1: 160, d: 0.09, g: 0.3 });
        hiss(v, { t: t, d: 0.08, g: 0.12, buf: 'pink', ft: 'lowpass', ff: 700 });
        tone(v, { t: t + 0.22, f: 300, f1: 150, d: 0.09, g: 0.28 });
        hiss(v, { t: t + 0.22, d: 0.08, g: 0.1, buf: 'pink', ft: 'lowpass', ff: 700 });
        break;
      default: uiTone(v, t, 880, 0.05, 0.2);
    }
    seal(v);
  });

  // ------------------------------------------------------------------ stingers (original short cues)
  function pad(v, t, notes, a, hold, rel, g, type, lp0, lp1, dest) {
    for (var i = 0; i < notes.length; i++) {
      var f = mtof(notes[i]);
      tone(v, { t: t, type: type || 'sawtooth', f: f, det: -6, a: a, hold: hold, d: rel, g: g, ft: 'lowpass', ff: lp0, ff1: lp1, fsw: a + hold, fq: 0.8, dest: dest });
      tone(v, { t: t, type: type || 'sawtooth', f: f, det: 7, a: a, hold: hold, d: rel, g: g, ft: 'lowpass', ff: lp0, ff1: lp1, fsw: a + hold, fq: 0.8, dest: dest });
    }
  }
  function boom(v, t, f, d, g) { tone(v, { t: t, f: f, f1: f * 0.45, glide: d * 0.6, d: d, g: g, sh: 1.5 }); }
  HS.stinger = safe(function (kind) {
    var v = mv(N.sting), t = ctx.currentTime + 0.02, i;
    switch (kind) {
      case 'mission_start':
        boom(v, t, 90, 0.6, 0.6);
        pad(v, t, [38, 50, 53, 57], 0.6, 0.7, 0.9, 0.05, 'sawtooth', 300, 2600);
        var m = [62, 65, 69, 74, 72, 69];
        for (i = 0; i < m.length; i++) tone(v, { t: t + 0.25 + i * 0.13, type: 'square', f: mtof(m[i]), d: 0.18, g: 0.05, ft: 'lowpass', ff: 2400, ff1: 700 });
        for (i = 0; i < 8; i++) hiss(v, { t: t + 0.25 + i * 0.13, d: 0.03, g: 0.05 + (i % 2) * 0.03, ft: 'highpass', ff: 7000 });
        boom(v, t + 1.3, 70, 0.8, 0.55);
        pad(v, t + 1.3, [50, 57, 62, 65], 0.02, 0.4, 0.8, 0.045, 'sawtooth', 2200, 600);
        break;
      case 'mission_pass':
        brass(v, t, [60, 64, 67], 0.18, 0.045, null);
        brass(v, t + 0.3, [60, 65, 69], 0.18, 0.045, null);
        brass(v, t + 0.6, [62, 67, 71], 0.18, 0.045, null);
        brass(v, t + 0.95, [60, 64, 67, 72, 76], 1.3, 0.04, null);
        for (i = 0; i < 6; i++) boom(v, t + 0.75 + i * 0.035, 95 + i * 3, 0.15, 0.18);
        boom(v, t + 0.95, 80, 0.9, 0.6);
        for (i = 0; i < 6; i++) tone(v, { t: t + 1.0 + i * 0.07, f: mtof(88 + [0, 4, 7, 12, 7, 12][i]), d: 0.5, g: 0.035 });
        break;
      case 'mission_fail':
        var fl = [64, 62, 58, 57];
        for (i = 0; i < fl.length; i++) {
          tone(v, { t: t + i * 0.32, type: 'sawtooth', f: mtof(fl[i]), det: -8, a: 0.03, hold: 0.22, d: 0.3, g: 0.06, ft: 'lowpass', ff: 1600 });
          tone(v, { t: t + i * 0.32, type: 'sawtooth', f: mtof(fl[i]), det: 9, a: 0.03, hold: 0.22, d: 0.3, g: 0.05, ft: 'lowpass', ff: 1600 });
        }
        tone(v, { t: t, type: 'sawtooth', f: mtof(33), f1: mtof(31), glide: 1.6, a: 0.2, hold: 1.0, d: 0.9, g: 0.12, ft: 'lowpass', ff: 400 });
        boom(v, t + 1.28, 60, 1.0, 0.6);
        break;
      case 'wasted':
        boom(v, t, 60, 1.6, 0.85);
        hiss(v, { t: t, d: 0.4, g: 0.5, buf: 'brown', ft: 'lowpass', ff: 500 });
        hiss(v, { t: t + 0.3, a: 1.6, d: 0.15, g: 0.18, ft: 'bandpass', ff: 300, ff1: 3000, fsw: 1.7, fq: 1 });
        var dr = [36, 37, 43, 48];
        for (i = 0; i < dr.length; i++) tone(v, { t: t + 0.1, type: 'sawtooth', f: mtof(dr[i]), f1: mtof(dr[i] - 2), glide: 3.2, a: 0.5, hold: 2.0, d: 1.2, g: 0.05, ft: 'lowpass', ff: 900, ff1: 250, fsw: 3.2 });
        boom(v, t + 1.9, 55, 0.25, 0.5); boom(v, t + 2.2, 50, 0.3, 0.4);
        boom(v, t + 3.0, 50, 0.25, 0.3); boom(v, t + 3.3, 46, 0.3, 0.25);
        break;
      case 'busted':
        for (i = 0; i < 2; i++) {
          tone(v, { t: t + i * 0.28, type: 'square', f: mtof(i ? 61 : 67), a: 0.005, hold: 0.14, d: 0.12, g: 0.06, ft: 'lowpass', ff: 2200 });
          tone(v, { t: t + i * 0.28, type: 'square', f: mtof(i ? 55 : 61), a: 0.005, hold: 0.14, d: 0.12, g: 0.06, ft: 'lowpass', ff: 2200 });
          hiss(v, { t: t + i * 0.28, d: 0.12, g: 0.25, ft: 'bandpass', ff: 2500, fq: 0.8 });
        }
        boom(v, t + 0.6, 70, 1.0, 0.65);
        pad(v, t + 0.6, [37, 43, 49], 0.02, 0.5, 0.9, 0.05, 'sawtooth', 1500, 300);
        break;
      case 'wanted_up':
        for (i = 0; i < 2; i++) {
          tone(v, { t: t + i * 0.16, type: 'sawtooth', f: mtof(40), d: 0.12, g: 0.12, ft: 'lowpass', ff: 900 });
          tone(v, { t: t + i * 0.16, type: 'sawtooth', f: mtof(41), d: 0.12, g: 0.1, ft: 'lowpass', ff: 900 });
          boom(v, t + i * 0.16, 85, 0.15, 0.35);
        }
        hiss(v, { t: t + 0.32, d: 0.15, g: 0.12, ft: 'highpass', ff: 6000 });
        break;
      case 'wanted_lost':
        pad(v, t, [60, 64, 67, 71], 0.5, 0.4, 0.8, 0.03, 'triangle', 1200, 3000);
        for (i = 0; i < 4; i++) tone(v, { t: t + 0.3 + i * 0.12, f: mtof([84, 88, 91, 95][i]), d: 0.5, g: 0.03 });
        break;
      case 'cutscene':
        tone(v, { t: t, f: 41, a: 2.4, hold: 0.3, d: 1.2, g: 0.45 });
        hiss(v, { t: t, a: 2.4, d: 0.8, g: 0.25, buf: 'brown', ft: 'lowpass', ff: 200, ff1: 1200, fsw: 2.6 });
        pad(v, t, [38, 45, 50, 57], 2.2, 0.4, 1.4, 0.035, 'sawtooth', 250, 1800);
        boom(v, t + 2.6, 55, 1.2, 0.5);
        break;
      default:
        boom(v, t, 80, 0.5, 0.4);
    }
    seal(v);
  });

  // ------------------------------------------------------------------ transit
  function ding(v, t, f, d, g) { bell(v, { t: t, f: f, d: d, g: g, parts: [[1, 1, 1], [2.32, 0.35, 0.6], [4.25, 0.18, 0.35], [6.8, 0.08, 0.2]] }); }
  function rumble(v, t, a, hold, d, g, f0, f1) {
    hiss(v, { t: t, a: a, hold: hold, d: d, g: g, buf: 'brown', ft: 'lowpass', ff: f0, ff1: f1, fsw: a + hold + d });
  }
  function wheelClacks(v, t, n, gap0, gap1, g) {
    var tt = t;
    for (var i = 0; i < n; i++) {
      var k = i / Math.max(1, n - 1), gap = gap0 + (gap1 - gap0) * k, amp = g * (0.5 + Math.sin(Math.PI * k) * 0.5);
      tone(v, { t: tt, f: 90, f1: 55, d: 0.06, g: amp }); tone(v, { t: tt + 0.11, f: 85, f1: 52, d: 0.06, g: amp * 0.9 });
      hiss(v, { t: tt, d: 0.03, g: amp * 0.5, ft: 'bandpass', ff: 1500, fq: 1 });
      tt += gap;
    }
  }
  var TRANSIT = {
    tram_bell: 220, stop_request: 30, bus_kneel: 80, doors: 50, door_chime: 60, train_arrive: 260, train_depart: 260,
    announce: 70, elevator_ding: 30, turnstile: 25
  };
  HS.transit = safe(function (kind, pos) {
    if (!TRANSIT[kind]) return;
    var big = kind === 'train_arrive' || kind === 'train_depart';
    var v = voice(pos, { range: TRANSIT[kind], ref: big ? 15 : 5, air: 40, echo: big ? 0.35 : 0.08, gain: big ? 0.7 : 0.5 });
    if (!v) return;
    var t = v.t, i;
    switch (kind) {
      case 'tram_bell': ding(v, t, 1310, 1.0, 0.25); ding(v, t + 0.22, 1310, 1.1, 0.25); break;
      case 'stop_request': ding(v, t, 1720, 0.8, 0.22); break;
      case 'bus_kneel':
        hiss(v, { t: t, d: 0.05, g: 0.5, ft: 'highpass', ff: 2500 });
        hiss(v, { t: t + 0.02, a: 0.05, d: 1.4, g: 0.35, ft: 'highpass', ff: 1500, ft2: 'lowpass', ff2: 9000 });
        hiss(v, { t: t + 0.05, a: 0.1, d: 0.6, g: 0.25, buf: 'pink', ft: 'lowpass', ff: 600 });
        tone(v, { t: t + 1.2, f: 90, f1: 60, d: 0.15, g: 0.3 });
        break;
      case 'doors':
        hiss(v, { t: t, a: 0.02, d: 0.4, g: 0.4, ft: 'highpass', ff: 1800 });
        hiss(v, { t: t + 0.15, a: 0.1, hold: 0.3, d: 0.25, g: 0.3, buf: 'brown', ft: 'lowpass', ff: 300 });
        tone(v, { t: t + 0.8, f: 110, f1: 60, d: 0.12, g: 0.5 });
        hiss(v, { t: t + 0.8, d: 0.06, g: 0.3, buf: 'pink', ft: 'lowpass', ff: 800 });
        break;
      case 'door_chime':                 // original three-note chime (vibraphone-ish)
        var ch = [79, 86, 83];
        for (i = 0; i < 3; i++) {
          tone(v, { t: t + i * 0.32, f: mtof(ch[i]), d: 0.9, g: 0.22 });
          tone(v, { t: t + i * 0.32, f: mtof(ch[i]) * 4, d: 0.25, g: 0.04 });
        }
        break;
      case 'train_arrive':
        rumble(v, t, 1.2, 1.8, 1.4, 0.9, 220, 420);
        hiss(v, { t: t, a: 1.5, hold: 1.0, d: 1.2, g: 0.18, ft: 'bandpass', ff: 700, fq: 0.6 });
        wheelClacks(v, t + 0.3, 7, 0.32, 0.6, 0.35);
        tone(v, { t: t + 2.1, a: 0.3, hold: 1.2, d: 0.4, f: 2750, f1: 2620, glide: 1.8, g: 0.045 });
        tone(v, { t: t + 2.3, a: 0.3, hold: 1.0, d: 0.4, f: 3910, f1: 3700, glide: 1.6, g: 0.03 });
        hiss(v, { t: t + 3.9, a: 0.02, d: 0.8, g: 0.3, ft: 'highpass', ff: 2000 });
        break;
      case 'train_depart':
        tone(v, { t: t, type: 'sawtooth', f: 110, f1: 620, glide: 4.5, a: 0.5, hold: 3.5, d: 1.0, g: 0.06, ft: 'bandpass', ff: 700, ff1: 1800, fq: 2 });
        rumble(v, t, 1.5, 2.2, 1.6, 0.9, 260, 520);
        wheelClacks(v, t + 0.6, 10, 0.7, 0.22, 0.35);
        break;
      case 'announce':
        var an = [72, 76, 79];
        for (i = 0; i < 3; i++) { tone(v, { t: t + i * 0.18, f: mtof(an[i]), d: 0.7, g: 0.16 }); tone(v, { t: t + i * 0.18, f: mtof(an[i]) * 2, d: 0.3, g: 0.04 }); }
        break;
      case 'elevator_ding': ding(v, t, 1046, 1.3, 0.25); break;
      case 'turnstile':
        hiss(v, { t: t, d: 0.03, g: 0.4, ft: 'bandpass', ff: 1800, fq: 2 });
        crackle(v, { t: t + 0.02, d: 0.25, n: 6, ff: 2600, fq: 2, g: 0.3, pow: 1 });
        tone(v, { t: t + 0.28, f: 140, f1: 80, d: 0.08, g: 0.45 });
        break;
    }
    seal(v);
  });

  // ------------------------------------------------------------------ store alarm bell (loop)
  var alarmObj = null;
  function Alarm() {
    this.em = new Emitter({ range: 260, ref: 8, air: 60 });
    var sum = G(1), am = G(0), out = G(0.3, this.em.in);
    sum.connect(am); am.connect(out);
    var parts = [[960, 0.5], [2380, 0.3], [3940, 0.2]];
    this.srcs = [];
    for (var i = 0; i < parts.length; i++) { var o = O('sine', parts[i][0] * jit(1, 0.02)), g = G(parts[i][1], sum); o.connect(g); this.srcs.push(o); this.nodes = (this.nodes || []).concat([g]); }
    var lfo = O('sawtooth', 18.5), sh = WS(decayCurve(3.2), am.gain); lfo.connect(sh); this.srcs.push(lfo);
    var nz = NS('white'), bp = F('bandpass', 3200, 1.5), ng = G(0.12, am); nz.connect(bp); bp.connect(ng); this.srcs.push(nz);
    this.nodes = this.nodes.concat([sum, am, out, sh, bp, ng]);
    var t = ctx.currentTime;
    for (i = 0; i < this.srcs.length; i++) this.srcs[i].start(t);
    this.out = out; this.dead = false;
    loops.push(this);
  }
  Alarm.prototype.tick = function (dt) { this.em.place(dt, 1); };
  Alarm.prototype.stop = function () {
    if (this.dead) return;
    this.dead = true;
    var t = ctx.currentTime, self = this;
    sp(this.out.gain, 0, 0.05);
    for (var i = 0; i < this.srcs.length; i++) { try { this.srcs[i].stop(t + 0.4); } catch (e) { /* ignore */ } }
    setTimeout(function () { for (var j = 0; j < self.srcs.length; j++) dc(self.srcs[j]); for (j = 0; j < self.nodes.length; j++) dc(self.nodes[j]); self.em.free(); }, 600);
  };
  HS.alarm = safe(function (on, pos) {
    if (!on) { if (alarmObj) { alarmObj.stop(); alarmObj = null; } return; }
    if (!alarmObj) alarmObj = new Alarm();
    alarmObj.em.setPos(hasPos(pos) ? pos : null);
    alarmObj.tick(0.05);
  });

  // ------------------------------------------------------------------ speech (window.speechSynthesis)
  var SP = { q: [], cur: null, vc: {} };
  var FEMALE = /female|woman|zira|samantha|victoria|karen|moira|tessa|fiona|susan|hazel|jenny|aria|libby|sonia|natasha|clara|linda|heather|emma|ava\b|allison|serena|catherine|kate|amy|joanna|salli|kimberly|ivy|michelle|nancy|elizabeth|ana\b/i;
  var MALE = /male|david|mark|daniel|alex|fred|george|ryan|guy|thomas|james|richard|christopher|eric|liam|brian|matthew|justin|joey|oliver|arthur|aaron|rishi|steffan|andrew|roger|william/i;
  function synth() { try { return W.speechSynthesis || null; } catch (e) { return null; } }
  function speechOK() { return !!(synth() && typeof W.SpeechSynthesisUtterance === 'function'); }
  function pickVoice(kind) {
    var ss = synth(), list;
    if (!ss) return null;
    try { list = ss.getVoices() || []; } catch (e) { list = []; }
    if (!list.length) return null;
    var key = (kind || 'any') + list.length;
    if (SP.vc[key] !== undefined) return SP.vc[key];
    var best = null, bs = -1e9;
    for (var i = 0; i < list.length; i++) {
      var v = list[i], n = v.name || '', lang = v.lang || '', s = 0;
      if (!/^en/i.test(lang)) s -= 20;
      if (/en[-_]CA/i.test(lang)) s += 3; else if (/en[-_]US/i.test(lang)) s += 2; else if (/en[-_]GB/i.test(lang)) s += 1;
      if (/natural|neural|online|google/i.test(n)) s += 2;
      var fem = FEMALE.test(n), mal = !fem && MALE.test(n);
      if (kind === 'female') s += fem ? 6 : (mal ? -6 : 0);
      if (kind === 'male') s += mal ? 6 : (fem ? -6 : 0);
      if (s > bs) { bs = s; best = v; }
    }
    SP.vc[key] = best;
    return best;
  }
  function speechVol(it) {
    if (muted) return 0;
    var o = it.opts, base = clamp(fin(o.volume, 1), 0, 1) * vol.master;
    if (it.ch === 'radio') return clamp(base * vol.radio * 0.9, 0, 1);
    if (it.ch === 'world') return clamp(base * vol.sfx, 0, 1);
    return clamp(base * Math.max(vol.ui, 0.5), 0, 1);
  }
  function speechVolumeChanged() { /* utterances in progress keep their volume; new ones use the new mix */ }
  function speechFinish(it) {
    if (it.state === 2) return;
    it.state = 2;
    if (it.wd) { clearTimeout(it.wd); it.wd = 0; }
    it.h.done = true; it.h.speaking = false;
    var k = SP.q.indexOf(it); if (k >= 0) SP.q.splice(k, 1);
    if (SP.cur === it) { SP.cur = null; if (it.ch === 'radio') radioDuck(false); }
    if (typeof it.h.onend === 'function') { try { it.h.onend(); } catch (e) { /* user cb */ } }
    if (it.cb) { try { it.cb(); } catch (e2) { /* ignore */ } }
    setTimeout(speechPump, 60);
  }
  function speechCancel(it) {
    if (it.state === 2) return;
    if (SP.cur === it) { try { synth().cancel(); } catch (e) { /* ignore */ } }
    speechFinish(it);
  }
  function speechCancelAll() {
    var all = SP.q.slice(); if (SP.cur) all.push(SP.cur);
    for (var i = 0; i < all.length; i++) speechCancel(all[i]);
  }
  function speechCancelChannel(ch) {
    var all = SP.q.slice(); if (SP.cur) all.push(SP.cur);
    for (var i = 0; i < all.length; i++) if (all[i].ch === ch) speechCancel(all[i]);
  }
  function speechPause(b) {
    var ss = synth(); if (!ss) return;
    try { if (b) ss.pause(); else { ss.resume(); setTimeout(speechPump, 30); } } catch (e) { /* ignore */ }
  }
  function speechPump() {
    if (SP.cur || !SP.q.length || paused) return;
    var it = SP.q.shift();
    if (it.state === 2) { speechPump(); return; }
    if (it.ch === 'radio' && !radioAudible(it.station)) { speechFinish(it); return; }
    var ss = synth(), u;
    try { u = new W.SpeechSynthesisUtterance(it.text); } catch (e) { speechFinish(it); return; }
    var o = it.opts;
    u.rate = clamp(fin(o.rate, 1), 0.5, 2);
    u.pitch = clamp(fin(o.pitch, 1), 0, 2);
    u.volume = speechVol(it);
    var vv = pickVoice(o.voice || 'any');
    if (vv) { u.voice = vv; u.lang = vv.lang; } else u.lang = 'en-CA';
    u.onend = function () { speechFinish(it); };
    u.onerror = function () { speechFinish(it); };
    it.state = 1; it.h.speaking = true; SP.cur = it;
    if (it.ch === 'radio') radioDuck(true);
    it.wd = setTimeout(function () { speechFinish(it); }, (2.5 + it.text.length / (12 * u.rate)) * 1000 + 3000);
    try { ss.speak(u); } catch (e2) { speechFinish(it); }
  }
  HS.say = function (text, opts) {
    var h = { cancel: noop, done: true, speaking: false, onend: null };
    try {
      if (!inited || text == null || text === '' || muted || !speechOK()) return h;
      opts = opts || {};
      var ch = (opts.channel === 'radio' || opts.channel === 'world') ? opts.channel : 'ui';
      if (ch === 'radio' && !radioAudible(opts._station)) return h;
      var it = { text: String(text).slice(0, 320), opts: opts, ch: ch, h: h, state: 0, cb: opts._cb || null, station: opts._station };
      h.done = false;
      h.cancel = function () { speechCancel(it); };
      if (ch !== 'radio') {
        if (SP.cur && SP.cur.ch === 'radio') speechCancel(SP.cur);       // world/ui lines pre-empt the DJ
        var at = 0; while (at < SP.q.length && SP.q[at].ch !== 'radio') at++;
        SP.q.splice(at, 0, it);
      } else {
        var rc = 0;
        for (var i = SP.q.length - 1; i >= 0; i--) if (SP.q[i].ch === 'radio' && ++rc >= 2) speechFinish(SP.q[i]);
        SP.q.push(it);
      }
      while (SP.q.length > 6) speechFinish(SP.q[0]);
      speechPump();
    } catch (e) { /* never throw */ }
    return h;
  };

  // ------------------------------------------------------------------ engines
  var ENG = {
    car:    { lo: 26, hi: 185, gears: [9, 17, 26, 36, 48], w1: 'sawtooth', w2: 'square', lp0: 280, lp1: 2400, q: 2.5, nz: 0.08, nf: 900, sh: 1.6, g: 0.4, range: 170 },
    sports: { lo: 34, hi: 265, gears: [11, 21, 32, 44, 57, 72], w1: 'sawtooth', w2: 'sawtooth', lp0: 420, lp1: 4600, q: 3.5, nz: 0.1, nf: 1600, sh: 3, g: 0.42, range: 230, lope: 0.3, pops: true },
    bike:   { lo: 32, hi: 320, gears: [8, 15, 23, 32, 42, 54], w1: 'square', w2: 'square', lp0: 600, lp1: 5200, q: 4, nz: 0.1, nf: 2600, sh: 2.5, g: 0.34, range: 210, lope: 0.45, pops: true },
    muscle: { lo: 22, hi: 200, gears: [10, 20, 31, 43, 56], w1: 'sawtooth', w2: 'sawtooth', lp0: 240, lp1: 2700, q: 3, nz: 0.1, nf: 1100, sh: 3.5, g: 0.48, range: 260, lope: 0.6, pops: true },
    super:  { lo: 40, hi: 330, gears: [12, 24, 36, 49, 63, 80], w1: 'sawtooth', w2: 'square', lp0: 480, lp1: 5600, q: 4, nz: 0.09, nf: 1900, sh: 3, g: 0.44, range: 260, lope: 0.15, pops: true },
    bus:    { lo: 15, hi: 60, gears: [6, 11, 17, 24], w1: 'sawtooth', w2: 'square', lp0: 170, lp1: 850, q: 1.4, nz: 0.14, nf: 1500, diesel: 0.5, turbo: 0.022, sh: 2, g: 0.5, range: 190 },
    truck:  { lo: 14, hi: 56, gears: [6, 11, 17, 24, 32], w1: 'sawtooth', w2: 'sawtooth', lp0: 160, lp1: 900, q: 1.6, nz: 0.16, nf: 1300, diesel: 0.6, turbo: 0.03, sh: 2.4, g: 0.55, range: 230 },
    boat:   { lo: 38, hi: 160, vmax: 22, w1: 'square', w2: 'sawtooth', lp0: 380, lp1: 2300, q: 2, nz: 0.06, nf: 1100, water: 0.5, sh: 1.8, g: 0.4, range: 320 },
    jetski: { lo: 55, hi: 235, vmax: 25, w1: 'sawtooth', w2: 'square', lp0: 550, lp1: 3800, q: 3, nz: 0.08, nf: 2000, water: 0.4, spray: 0.3, sh: 2, g: 0.34, range: 240 },
    plane:  { lo: 28, hi: 100, vmax: 70, w1: 'sawtooth', w2: 'square', lp0: 300, lp1: 1800, q: 1.5, nz: 0.05, nf: 900, prop: 0.3, wind: 0.25, sh: 2, g: 0.45, range: 900 },
    heli:   { heli: true, g: 0.5, range: 800 },
    jet:    { jet: true, g: 0.45, range: 1600 }
  };
  function engineCount() { var n = 0; for (var i = 0; i < loops.length; i++) if (loops[i].isEngine && !loops[i].dead) n++; return n; }
  function Engine(kind) {
    var s = ENG[kind] || ENG.car;
    this.kind = ENG[kind] ? kind : 'car'; this.s = s; this.isEngine = true;
    var air = (s.heli || s.jet || s.prop) ? 140 : 45;
    this.em = new Emitter({ range: s.range, ref: (s.heli || s.jet) ? 25 : 7, air: air });
    this.out = G(0, this.em.in);
    this.srcs = []; this.nodes = [this.out];
    this.speed = 0; this.thr = 0; this.load = 0; this.rpmIn = null; this.rpm = s.heli ? 0.25 : 0.16;
    this.gear = 0; this.shiftT = 0; this.prevThr = 0; this.popCD = 0; this.dead = false; this.fade = 0;
    if (s.heli) this.buildHeli(); else if (s.jet) this.buildJet(); else this.buildPiston();
    var t = ctx.currentTime;
    for (var i = 0; i < this.srcs.length; i++) { if (this.srcs[i].buffer) this.srcs[i].start(t, Math.random()); else this.srcs[i].start(t); }
    loops.push(this);
    this.tick(0.03);
  }
  Engine.prototype.osc = function (type, f, dest, g) { var o = O(type, f), gg = G(g, dest); o.connect(gg); this.srcs.push(o); this.nodes.push(gg); o._g = gg; return o; };
  Engine.prototype.noise = function (kind, ft, f, q, g, dest) {
    var n = NS(kind), fl = F(ft, f, q), gg = G(g, dest); n.connect(fl); fl.connect(gg);
    this.srcs.push(n); this.nodes.push(fl, gg); n._f = fl; n._g = gg; return n;
  };
  Engine.prototype.buildPiston = function () {
    var s = this.s;
    this.mix = G(1); this.shp = WS(s.sh); this.lp = F('lowpass', s.lp0, s.q); this.body = G(s.g);
    this.mix.connect(this.shp); this.shp.connect(this.lp); this.lp.connect(this.body);
    this.nodes.push(this.mix, this.shp, this.lp, this.body);
    if (s.lope) {
      this.am = G(1 - s.lope * 0.5); this.body.connect(this.am); this.am.connect(this.out); this.nodes.push(this.am);
      this.lfo = this.osc('sine', 8, this.am.gain, s.lope * 0.5);
    } else this.body.connect(this.out);
    this.o1 = this.osc(s.w1, s.lo, this.mix, 0.55);
    this.o2 = this.osc(s.w2, s.lo * 0.5, this.mix, 0.45);
    this.o3 = this.osc('sawtooth', s.lo * 2, this.mix, 0.14); this.o3.detune.value = 7;
    this.nz = this.noise('white', 'bandpass', s.nf, 0.9, 0, this.out);
    if (s.diesel) {
      this.kg = G(s.diesel * 0.5, this.out); this.nodes.push(this.kg);
      this.kn = this.noise('white', 'bandpass', 1700, 1.2, 0.5, this.kg);
      this.ko = this.osc('square', s.lo, this.kg.gain, s.diesel * 0.5);
      this.tb = this.osc('sine', 1800, this.out, 0);
    }
    if (s.water) {
      this.wt = this.noise('brown', 'lowpass', 700, 0.7, 0, this.out);
      this.wl = this.osc('sine', 2.3, this.wt._g.gain, 0);
    }
    if (s.spray) this.spr = this.noise('white', 'highpass', 1800, 0.7, 0, this.out);
    if (s.prop) {
      this.prLp = F('lowpass', 900, 1, null); this.prG = G(0, this.out); this.prLp.connect(this.prG); this.nodes.push(this.prLp, this.prG);
      this.pr = this.osc('sawtooth', 60, this.prLp, 1);
    }
    if (s.wind) this.wi = this.noise('pink', 'bandpass', 800, 0.7, 0, this.out);
  };
  Engine.prototype.buildHeli = function () {
    this.chop = this.noise('pink', 'lowpass', 1000, 0.7, 0.1, this.out);
    var pulse = WS(pulseCurve(3)); this.nodes.push(pulse);
    this.lfo = this.osc('sine', 5, pulse, 1);
    var cd = G(0.9, this.chop._g.gain); pulse.connect(cd); this.nodes.push(cd);
    this.thump = this.osc('sine', 58, this.out, 0);
    var td = G(0.85, this.thump._g.gain); pulse.connect(td); this.nodes.push(td);
    this.slap = this.noise('white', 'bandpass', 420, 1.1, 0, this.out);
    var sd = G(0.22, this.slap._g.gain); pulse.connect(sd); this.nodes.push(sd);
    this.tu1 = this.osc('sine', 1150, this.out, 0.03);
    this.tu2 = this.osc('triangle', 2330, this.out, 0.016);
    var tl = F('lowpass', 420, 1, this.out); this.nodes.push(tl);
    this.tr = this.osc('sawtooth', 48, tl, 0.05);
  };
  Engine.prototype.buildJet = function () {
    this.roar = this.noise('white', 'lowpass', 1200, 0.5, 0.3, this.out);
    this.rum = this.noise('brown', 'lowpass', 180, 0.7, 0.5, this.out);
    this.wh1 = this.osc('sine', 3200, this.out, 0.015);
    this.wh2 = this.osc('sine', 4700, this.out, 0.01);
    var bl = F('lowpass', 600, 1, this.out); this.nodes.push(bl);
    this.bz = this.osc('sawtooth', 120, bl, 0.05);
  };
  Engine.prototype.set = function (o) {
    if (this.dead || !o) return;
    if (o.speed !== undefined) this.speed = Math.abs(fin(o.speed, 0));
    if (o.throttle !== undefined) this.thr = clamp(fin(o.throttle, 0), -1, 1);
    if (o.load !== undefined) this.load = clamp(fin(o.load, 0), -1, 1);
    if (o.rpm !== undefined) this.rpmIn = (o.rpm === null) ? null : clamp(fin(o.rpm, 0), 0, 1);
    if (o.pos !== undefined) this.em.setPos(o.pos);
  };
  Engine.prototype.targetRpm = function (dt) {
    var s = this.s, sp0 = this.speed, thr = Math.max(0, this.thr);
    if (this.rpmIn !== null) return this.rpmIn;
    if (s.heli) return 0.86 + 0.14 * thr;
    if (s.jet) return 0.45 + 0.55 * thr;
    if (!s.gears) return 0.16 + 0.84 * clamp(Math.max(Math.abs(this.thr) * 0.85, sp0 / s.vmax), 0, 1);
    var Gs = s.gears, g = this.gear;
    while (g < Gs.length - 1 && sp0 > Gs[g] * 0.97) { g++; this.shiftT = 0.16; }
    while (g > 0 && sp0 < Gs[g - 1] * 0.62) { g--; this.shiftT = 0.08; }
    this.gear = g;
    var r = 0.16 + 0.84 * clamp(sp0 / Gs[g], 0, 1.04);
    if (sp0 < 1.5) r = Math.max(r, 0.16 + 0.6 * thr);
    if (this.shiftT > 0) { this.shiftT -= dt; r *= 0.8; }
    return r;
  };
  Engine.prototype.tick = function (dt) {
    if (this.dead) return;
    var s = this.s, tg = this.targetRpm(dt), up = s.heli ? 0.22 : (s.jet ? 0.5 : 3.2), dn = s.heli ? 0.15 : (s.jet ? 0.35 : 2.4);
    var dr = tg - this.rpm;
    this.rpm += clamp(dr, -dn * dt * (this.shiftT > 0 ? 3 : 1), up * dt);
    var rpm = clamp(this.rpm, 0, 1.05), thr = this.thr, b = clamp(0.25 + 0.75 * Math.max(0, thr) + 0.3 * this.load, 0, 1.2);
    this.em.place(dt, 1);
    var dop = this.em.dop, tc = 0.035;
    if (this.fade < 1) { this.fade = Math.min(1, this.fade + dt * 4); }
    if (s.heli) {
      var cr = 5.3 * rpm * dop;
      sp(this.lfo.frequency, Math.max(0.3, cr), tc);
      sp(this.tu1.frequency, (520 + 700 * rpm) * dop, tc); sp(this.tu2.frequency, (1050 + 1400 * rpm) * dop, tc);
      sp(this.tr.frequency, 50 * rpm * dop + 5, tc);
      sp(this.chop._f.frequency, 700 + 500 * b, 0.1);
      sp(this.out.gain, this.fade * 0.8 * s.g * (0.35 + 0.65 * rpm) * (0.85 + 0.15 * b), 0.08);
    } else if (s.jet) {
      sp(this.roar._f.frequency, 500 + 3600 * rpm * (0.5 + 0.5 * b), 0.08);
      sp(this.roar._g.gain, 0.15 + 0.45 * rpm * b, 0.08);
      sp(this.wh1.frequency, (1800 + 2600 * rpm) * dop, tc); sp(this.wh2.frequency, (2700 + 3900 * rpm) * dop, tc);
      sp(this.bz.frequency, (60 + 90 * rpm) * dop, tc);
      sp(this.out.gain, this.fade * 0.8 * s.g * (0.5 + 0.5 * rpm), 0.08);
    } else {
      var f = (s.lo + (s.hi - s.lo) * rpm) * dop;
      sp(this.o1.frequency, f, tc); sp(this.o2.frequency, f * 0.5, tc); sp(this.o3.frequency, f * 2, tc);
      if (this.lfo) sp(this.lfo.frequency, f * 0.25, tc);
      sp(this.lp.frequency, s.lp0 + (s.lp1 - s.lp0) * rpm * (0.45 + 0.55 * b), tc);
      sp(this.body.gain, s.g * (0.55 + 0.25 * rpm + 0.25 * b), tc);
      sp(this.nz._g.gain, s.nz * (0.3 + 0.7 * b) * (0.4 + rpm), tc);
      sp(this.nz._f.frequency, s.nf * (0.7 + 0.6 * rpm), tc);
      if (s.diesel) {
        sp(this.ko.frequency, f, tc);
        sp(this.tb.frequency, (1500 + 2600 * rpm) * dop, tc);
        sp(this.tb._g.gain, s.turbo * rpm * (0.3 + 0.7 * b), 0.1);
      }
      var spd = clamp(this.speed / (s.vmax || 30), 0, 1);
      if (s.water) { sp(this.wt._g.gain, s.water * (0.15 + 0.85 * spd), 0.1); sp(this.wl._g.gain, s.water * 0.3 * (0.2 + spd), 0.1); }
      if (s.spray) sp(this.spr._g.gain, s.spray * spd * spd, 0.1);
      if (s.prop) { sp(this.pr.frequency, (24 + 95 * rpm) * dop, tc); sp(this.prG.gain, s.prop * (0.3 + 0.7 * rpm), 0.1); }
      if (s.wind) sp(this.wi._g.gain, s.wind * spd * spd, 0.1);
      sp(this.out.gain, this.fade * 0.55, 0.06);
      if (s.pops) {
        this.popCD -= dt;
        if (this.prevThr > 0.55 && thr < 0.15 && rpm > 0.5 && this.popCD <= 0 && this.em.g > 0.01) { this.popCD = 1.2; this.pops(); }
      }
    }
    this.prevThr = thr;
  };
  Engine.prototype.pops = function () {
    var v = mv(this.out), t = ctx.currentTime + 0.05, n = 2 + ((Math.random() * 4) | 0);
    for (var i = 0; i < n; i++) {
      var tt = t + rnd(0, 0.55);
      hiss(v, { t: tt, d: 0.03, g: rnd(0.2, 0.45), ft: 'bandpass', ff: rnd(600, 1300), fq: 0.8 });
      tone(v, { t: tt, f: rnd(90, 150), f1: 50, d: 0.04, g: 0.25 });
    }
    seal(v);
  };
  Engine.prototype.stop = function () {
    if (this.dead) return;
    this.dead = true;
    var t = ctx.currentTime, self = this;
    setNow(this.out.gain, this.out.gain.value);
    try { this.out.gain.linearRampToValueAtTime(0, t + 0.4); } catch (e) { /* ignore */ }
    for (var i = 0; i < this.srcs.length; i++) { try { this.srcs[i].stop(t + 0.5); } catch (e2) { /* ignore */ } }
    setTimeout(function () {
      for (var j = 0; j < self.srcs.length; j++) dc(self.srcs[j]);
      for (j = 0; j < self.nodes.length; j++) dc(self.nodes[j]);
      self.em.free();
    }, 800);
  };
  function wrap(obj) {
    return {
      set: function (o) { if (!obj.dead) { try { obj.set(o); } catch (e) { /* ignore */ } } },
      stop: function () { try { obj.stop(); } catch (e) { /* ignore */ } },
      get playing() { return !obj.dead; }
    };
  }
  HS.engine = function (kind) {
    if (!ok) return dummyLoop();
    try { if (engineCount() >= 12) return dummyLoop(); return wrap(new Engine(kind)); } catch (e) { return dummyLoop(); }
  };

  // ------------------------------------------------------------------ sirens
  var SIREN = {
    police: { lo: 640, hi: 1480, w: ['square', 'sawtooth'], r2: 1.006, lp: 3000, g: 0.15 },
    ambulance: { lo: 770, hi: 960, wlo: 650, whi: 1350, w: ['triangle', 'square'], r2: 2, lp: 2600, g: 0.2 },
    fire: { lo: 280, hi: 1050, w: ['sawtooth', 'sawtooth'], r2: 1.5, lp: 2000, g: 0.2 }
  };
  function Siren(kind) {
    var s = SIREN[kind] || SIREN.police;
    this.kind = SIREN[kind] ? kind : 'police'; this.s = s;
    this.em = new Emitter({ range: 650, ref: 12, air: 70 });
    this.out = G(0, this.em.in);
    var lp = F('lowpass', s.lp, 0.7, this.out), hp = F('highpass', 300, 0.7, lp), sh = WS(1.5, hp);
    this.o1 = O(s.w[0], s.lo); this.o2 = O(s.w[1], s.lo * s.r2);
    var g1 = G(0.6, sh), g2 = G(this.kind === 'ambulance' ? 0.12 : 0.35, sh);
    this.o1.connect(g1); this.o2.connect(g2);
    this.srcs = [this.o1, this.o2]; this.nodes = [this.out, lp, hp, sh, g1, g2];
    this.params = [[this.o1.frequency, 1], [this.o2.frequency, s.r2]];
    if (this.kind === 'fire') {
      var n = NS('pink'), bp = F('bandpass', s.lo, 2), ng = G(0.25, hp);
      n.connect(bp); bp.connect(ng); this.srcs.push(n); this.nodes.push(bp, ng); this.params.push([bp.frequency, 1]);
    }
    var t = ctx.currentTime;
    for (var i = 0; i < this.srcs.length; i++) this.srcs[i].start(t);
    this.on = true; this.applied = null; this.segT = 0; this.lastF = s.lo; this.mode = ''; this.modeEnd = 0; this.dir = -1; this.hornCD = rnd(3, 8);
    this.dead = false;
    loops.push(this); scheds.push(this);
  }
  Siren.prototype.ramp = function (f, tEnd, how, tc) {
    for (var i = 0; i < this.params.length; i++) {
      var p = this.params[i][0], v = f * this.params[i][1];
      if (how === 'set') p.setValueAtTime(v, tEnd);
      else if (how === 'target') p.setTargetAtTime(v, tEnd, tc);
      else p.exponentialRampToValueAtTime(v, tEnd);
    }
    this.lastF = f;
  };
  Siren.prototype.nextSeg = function (t) {
    var s = this.s, k = this.kind;
    if (t >= this.modeEnd) {
      if (k === 'police') { this.mode = this.mode === 'wail' ? 'yelp' : 'wail'; this.modeEnd = t + (this.mode === 'wail' ? rnd(6, 9) : rnd(3, 5)); }
      else if (k === 'ambulance') { this.mode = this.mode === 'hilo' ? 'wail' : 'hilo'; this.modeEnd = t + (this.mode === 'hilo' ? rnd(5, 7) : rnd(4, 5.5)); }
      else { this.mode = 'mech'; this.modeEnd = 1e12; }
    }
    this.dir = -this.dir;
    if (this.mode === 'wail' && k === 'police') { this.ramp(this.dir > 0 ? s.hi : s.lo, t + (this.dir > 0 ? 1.9 : 2.3)); return t + (this.dir > 0 ? 1.9 : 2.3); }
    if (this.mode === 'yelp') { this.ramp(this.dir > 0 ? s.hi : s.lo, t + (this.dir > 0 ? 0.13 : 0.16)); return t + (this.dir > 0 ? 0.13 : 0.16); }
    if (this.mode === 'hilo') { this.ramp(this.dir > 0 ? s.hi : s.lo, t, 'set'); return t + 0.55; }
    if (this.mode === 'wail') { this.ramp(this.dir > 0 ? s.whi : s.wlo, t + (this.dir > 0 ? 1.4 : 1.7)); return t + (this.dir > 0 ? 1.4 : 1.7); }
    // fire: mechanical spin-up / coast-down
    if (this.dir > 0) { this.ramp(s.hi, t, 'target', 0.9); this.lastF = s.hi * 0.97; return t + rnd(3.0, 3.6); }
    this.ramp(s.lo, t, 'target', 1.7); this.lastF = s.lo * 1.3; return t + rnd(3.8, 5.2);
  };
  Siren.prototype.sched = function (now) {
    if (!this.on || this.dead) return;
    if (this.segT < now) {
      for (var i = 0; i < this.params.length; i++) {
        var p = this.params[i][0];
        try { p.cancelScheduledValues(now); p.setValueAtTime(this.lastF * this.params[i][1], now); } catch (e) { /* ignore */ }
      }
      this.segT = now; this.modeEnd = 0;
    }
    var guard = 0;
    while (this.segT < now + 0.3 && guard++ < 16) this.segT = this.nextSeg(this.segT);
  };
  Siren.prototype.set = function (o) {
    if (this.dead || !o) return;
    if (o.on !== undefined) this.on = !!o.on;
    if (o.pos !== undefined) this.em.setPos(o.pos);
  };
  Siren.prototype.tick = function (dt) {
    if (this.dead) return;
    this.em.place(dt, 1);
    if (this.applied !== this.on) { this.applied = this.on; sp(this.out.gain, this.on ? this.s.g : 0, 0.05); if (this.on) this.segT = 0; }
    var cents = 1200 * Math.log(this.em.dop) / Math.LN2;
    sp(this.o1.detune, cents, 0.05); sp(this.o2.detune, cents, 0.05);
    if (this.kind === 'fire' && this.on) {
      this.hornCD -= dt;
      if (this.hornCD <= 0) { this.hornCD = rnd(7, 14); if (this.em.g > 0.01) HS.horn('truck', this.em.has ? this.em.p : null); }
    }
  };
  Siren.prototype.stop = Engine.prototype.stop;
  HS.siren = function (kind) {
    if (!ok) return dummyLoop();
    try { return wrap(new Siren(kind)); } catch (e) { return dummyLoop(); }
  };

  // ------------------------------------------------------------------ tire skid
  function Skid() {
    this.em = new Emitter({ range: 160, ref: 6, air: 40 });
    this.out = G(0, this.em.in);
    var n = NS('white'), am = G(0.8, this.out);
    this.b1 = F('bandpass', 1300, 9, am); this.b2 = F('bandpass', 2150, 11, am); this.b3 = F('bandpass', 850, 3, am);
    var g3 = G(0.5); n.connect(this.b1); n.connect(this.b2); n.connect(g3); g3.connect(this.b3);
    var lfo = O('sine', 23), ld = G(0.25, am.gain); lfo.connect(ld);
    this.srcs = [n, lfo]; this.nodes = [this.out, am, this.b1, this.b2, this.b3, g3, ld];
    var t = ctx.currentTime; n.start(t, Math.random()); lfo.start(t);
    this.amt = 0; this.walk = 0; this.dead = false;
    loops.push(this);
  }
  Skid.prototype.set = function (o) {
    if (this.dead || !o) return;
    if (o.amount !== undefined) this.amt = clamp(fin(o.amount, 0), 0, 1);
    if (o.pos !== undefined) this.em.setPos(o.pos);
  };
  Skid.prototype.tick = function (dt) {
    this.em.place(dt, 1);
    this.walk = clamp(this.walk + (Math.random() - 0.5) * dt * 3, -1, 1);
    var a = this.amt, k = 1 + 0.12 * a + 0.05 * this.walk;
    sp(this.b1.frequency, 1300 * k, 0.05); sp(this.b2.frequency, 2150 * k, 0.05);
    sp(this.out.gain, 1.1 * Math.pow(a, 1.3), 0.03);
  };
  Skid.prototype.stop = Engine.prototype.stop;
  HS.skid = function () {
    if (!ok) return dummyLoop();
    try { return wrap(new Skid()); } catch (e) { return dummyLoop(); }
  };

  // ------------------------------------------------------------------ fire: a low roar, and the crackle and pop of things burning
  //   HSAudio.fire() -> {set({amount 0..1, pos}), stop()}
  function Fire() {
    this.em = new Emitter({ range: 110, ref: 5, air: 30 });
    this.out = G(0, this.em.in);
    var b = NS('brown'), w = NS('white');
    this.lo = F('lowpass', 420, 0.7, this.out); b.connect(this.lo);
    this.cg = G(0, this.out); this.hp = F('highpass', 2600, 0.8, this.cg); w.connect(this.hp);
    this.srcs = [b, w]; this.nodes = [this.out, this.lo, this.cg, this.hp];
    var t = ctx.currentTime; b.start(t, Math.random()); w.start(t, Math.random());
    this.amt = 0; this.pop = 0; this.dead = false;
    loops.push(this);
  }
  Fire.prototype.set = function (o) {
    if (this.dead || !o) return;
    if (o.amount !== undefined) this.amt = clamp(fin(o.amount, 0), 0, 1);
    if (o.pos !== undefined) this.em.setPos(o.pos);
  };
  Fire.prototype.tick = function (dt) {
    this.em.place(dt, 1);
    var a = this.amt;
    sp(this.out.gain, 0.95 * a, 0.08);
    sp(this.lo.frequency, 240 + 420 * a + 90 * Math.random(), 0.06);
    this.pop -= dt;
    if (this.pop <= 0 && a > 0.01) { // a crackle: a few milliseconds of hiss, at random
      this.pop = (0.03 + Math.random() * 0.2) / (0.35 + a);
      var t = ctx.currentTime, g = this.cg.gain, pk = (0.2 + Math.random() * 0.8) * a;
      g.cancelScheduledValues(t); g.setValueAtTime(pk, t); g.linearRampToValueAtTime(0, t + 0.01 + Math.random() * 0.035);
    }
  };
  Fire.prototype.stop = Engine.prototype.stop;
  HS.fire = function () {
    if (!ok) return dummyLoop();
    try { return wrap(new Fire()); } catch (e) { return dummyLoop(); }
  };

  // ------------------------------------------------------------------ city ambience
  var AMBK = ['city', 'night', 'rain', 'wind', 'water', 'crowd', 'birds', 'height'];
  var AMB = {
    tgt: { city: 0, night: 0, rain: 0, wind: 0, water: 0, crowd: 0, birds: 0, height: 0 },
    cur: { city: 0, night: 0, rain: 0, wind: 0, water: 0, crowd: 0, birds: 0, height: 0 },
    lv: { city: 0, night: 0, rain: 0, wind: 0, water: 0, crowd: 0, birds: 0 },
    layers: {},
    ev: { pass: 2, horn: 12, siren: 70, bird: 1, drip: 0.2, gull: 4, clink: 5 }
  };
  var AMB_GAIN = { city: 0.5, night: 0.08, rain: 0.42, wind: 0.5, water: 0.45, crowd: 0.32, birds: 0.5 };
  HS.ambience = function (o) {
    if (!o || typeof o !== 'object') return;
    for (var i = 0; i < AMBK.length; i++) { var k = AMBK[i]; if (o[k] !== undefined) AMB.tgt[k] = clamp(fin(o[k], 0), 0, 1); }
  };
  function lnoise(l, kind, ft, f, q, g, dest) {
    var n = NS(kind), fl = F(ft, f, q), gg = G(g, dest || l.g);
    n.connect(fl); fl.connect(gg); l.srcs.push(n); l.nodes.push(fl, gg);
    n._f = fl; n._g = gg; return n;
  }
  function llfo(l, f, depth, param, type, curve) {
    var o = O(type || 'sine', f), g = G(depth, param);
    if (curve) { var w = WS(curve, g); o.connect(w); l.nodes.push(w); } else o.connect(g);
    l.srcs.push(o); l.nodes.push(g); return o;
  }
  function cricket(l, f, rate, chirp, pan, g) {
    var o = O('sine', f), a1 = G(0), a2 = G(0), p = P(pan, l.g), og = G(g);
    o.connect(og); og.connect(a1); a1.connect(a2); a2.connect(p);
    l.srcs.push(o); l.nodes.push(og, a1, a2, p);
    llfo(l, rate, 1, a1.gain, 'square', pulseCurve(1));
    llfo(l, chirp, 1, a2.gain, 'sine', pulseCurve(6));
  }
  var AMB_BUILD = {
    city: function (l) {
      lnoise(l, 'brown', 'lowpass', 320, 0.7, 0.9);
      var sw = lnoise(l, 'pink', 'bandpass', 750, 0.6, 0.4);
      llfo(l, 0.06, 0.18, sw._g.gain);
      lnoise(l, 'pink', 'highpass', 3000, 0.7, 0.04);
    },
    night: function (l) {
      cricket(l, 4300, 31, 1.4, -0.5, 1);
      cricket(l, 4750, 27, 1.05, 0.6, 0.8);
      cricket(l, 3900, 35, 0.8, 0.1, 0.35);
    },
    birds: function () { /* event driven */ },
    rain: function (l) {
      var r = lnoise(l, 'white', 'highpass', 900, 0.6, 0.5);
      var lpn = F('lowpass', 9000, 0.5); r._g.disconnect(); r._g.connect(lpn); lpn.connect(l.g); l.nodes.push(lpn);
      lnoise(l, 'pink', 'lowpass', 500, 0.7, 0.35);
      lnoise(l, 'white', 'bandpass', 3500, 0.8, 0.06);
    },
    wind: function (l) {
      var w1 = lnoise(l, 'pink', 'bandpass', 500, 0.9, 0.55);
      llfo(l, 0.09, 220, w1._f.frequency);
      llfo(l, 0.11, 0.25, w1._g.gain); llfo(l, 0.173, 0.2, w1._g.gain);
      var w2 = lnoise(l, 'white', 'bandpass', 1700, 5, 0.06);
      llfo(l, 0.05, 500, w2._f.frequency); llfo(l, 0.13, 0.05, w2._g.gain);
      lnoise(l, 'brown', 'lowpass', 150, 0.7, 0.4);
    },
    water: function (l) {
      var lap = lnoise(l, 'brown', 'lowpass', 480, 0.7, 0.5);
      llfo(l, 0.23, 0.25, lap._g.gain); llfo(l, 0.37, 0.2, lap._g.gain);
      var sw = lnoise(l, 'pink', 'bandpass', 1300, 0.7, 0.08);
      llfo(l, 0.31, 0.25, sw._g.gain, 'sine', pulseCurve(2));
    },
    crowd: function (l) {
      var fm = [[480, 1.5, 0.45, 4.7], [1150, 2, 0.3, 5.9], [2500, 2, 0.12, 3.7]];
      for (var i = 0; i < fm.length; i++) {
        var b = lnoise(l, 'pink', 'bandpass', fm[i][0], fm[i][1], fm[i][2]);
        llfo(l, fm[i][3], fm[i][2] * 0.5, b._g.gain);
        llfo(l, 0.21 + i * 0.07, fm[i][0] * 0.12, b._f.frequency);
      }
      lnoise(l, 'pink', 'lowpass', 900, 0.7, 0.25);
    }
  };
  function freeLayer(l) {
    var t = ctx.currentTime, i;
    for (i = 0; i < l.srcs.length; i++) { try { l.srcs[i].stop(t + 0.05); } catch (e) { /* ignore */ } }
    setTimeout(function () { for (var j = 0; j < l.srcs.length; j++) dc(l.srcs[j]); for (j = 0; j < l.nodes.length; j++) dc(l.nodes[j]); dc(l.g); }, 200);
  }
  function setLayer(name, level, dt) {
    var l = AMB.layers[name];
    if (level > 0.004) {
      if (!l) {
        l = AMB.layers[name] = { g: G(0, N.ambIn), srcs: [], nodes: [], idle: 0 };
        AMB_BUILD[name](l);
        var t = ctx.currentTime;
        for (var i = 0; i < l.srcs.length; i++) { if (l.srcs[i].buffer) l.srcs[i].start(t, Math.random() * 1.9); else l.srcs[i].start(t); }
      }
      l.idle = 0;
      sp(l.g.gain, level * AMB_GAIN[name], 0.25);
    } else if (l) {
      sp(l.g.gain, 0, 0.25);
      l.idle += dt;
      if (l.idle > 8) { freeLayer(l); delete AMB.layers[name]; }
    }
  }
  function evVoice(layer, pan) { var p = P(pan, layer.g); return mv(p, [p]); }
  function passBy(l, lvl) {
    var dir = Math.random() < 0.5 ? -1 : 1, p = P(-0.8 * dir, l.g), v = mv(p, [p]), t = ctx.currentTime + 0.05, dur = rnd(2.2, 3.4), h = dur / 2;
    if (p.pan) { p.pan.setValueAtTime(-0.8 * dir, t); p.pan.linearRampToValueAtTime(0.8 * dir, t + dur); }
    var g = 0.12 * rnd(0.6, 1.2), f = rnd(380, 620);
    hiss(v, { t: t, a: h, d: 0.08, g: g, ft: 'bandpass', ff: f, ff1: f * 1.8, fsw: h, fq: 0.7 });
    hiss(v, { t: t + h, a: 0.06, d: h, g: g, ft: 'bandpass', ff: f * 1.5, ff1: f * 0.7, fsw: h, fq: 0.7 });
    tone(v, { t: t, type: 'sawtooth', f: rnd(40, 55), f1: rnd(32, 40), glide: dur, a: h, d: h, g: 0.03, ft: 'lowpass', ff: 220 });
    seal(v);
  }
  function birdPhrase(l) {
    var v = evVoice(l, rnd(-0.85, 0.85)), t = ctx.currentTime + 0.03, ty = (Math.random() * 3) | 0, i, f;
    if (ty === 0) { var n = 3 + ((Math.random() * 4) | 0); f = rnd(2800, 4200); for (i = 0; i < n; i++) tone(v, { t: t + i * rnd(0.07, 0.11), f: f, f1: f * 1.4, glide: 0.05, d: 0.05, g: 0.05 }); }
    else if (ty === 1) { f = rnd(4200, 5600); tone(v, { t: t, f: f, f1: f * 0.6, glide: 0.16, d: 0.16, g: 0.05 }); tone(v, { t: t + 0.2, f: f * 0.9, f1: f * 0.55, glide: 0.14, d: 0.14, g: 0.04 }); }
    else { f = rnd(2400, 3000); tone(v, { t: t, f: f, a: 0.02, hold: 0.12, d: 0.06, g: 0.04 }); tone(v, { t: t + 0.24, f: f * 1.26, a: 0.02, hold: 0.14, d: 0.08, g: 0.04 }); }
    seal(v);
  }
  function gullCall(l) {
    var v = evVoice(l, rnd(-0.8, 0.8)), t = ctx.currentTime + 0.03, n = 2 + ((Math.random() * 3) | 0), f = rnd(1700, 2300);
    for (var i = 0; i < n; i++) {
      var tt = t + i * rnd(0.32, 0.45);
      tone(v, { t: tt, type: 'triangle', f: f, f1: f * 0.7, glide: 0.3, a: 0.03, d: 0.3, g: 0.05, ft: 'bandpass', ff: 2200, fq: 1.5 });
      tone(v, { t: tt, type: 'sawtooth', f: f * 1.01, f1: f * 0.72, glide: 0.3, a: 0.03, d: 0.25, g: 0.012, ft: 'bandpass', ff: 3000, fq: 2 });
    }
    seal(v);
  }
  function ambEvents(dt) {
    var lv = AMB.lv, E = AMB.ev, Ls = AMB.layers, v, t;
    if (Ls.city && lv.city > 0.05) {
      E.pass -= dt; if (E.pass <= 0) { E.pass = rnd(2.5, 8) / (0.4 + lv.city); passBy(Ls.city, lv.city); }
      E.horn -= dt;
      if (E.horn <= 0) {
        E.horn = rnd(12, 35) / (0.3 + lv.city);
        v = evVoice(Ls.city, rnd(-0.9, 0.9)); t = ctx.currentTime + 0.03;
        var hf = rnd(380, 450);
        tone(v, { t: t, type: 'square', f: hf, a: 0.01, hold: rnd(0.15, 0.35), d: 0.06, g: 0.025, ft: 'lowpass', ff: 900 });
        tone(v, { t: t, type: 'square', f: hf * 1.26, a: 0.01, hold: 0.2, d: 0.06, g: 0.02, ft: 'lowpass', ff: 900 });
        seal(v);
      }
      E.siren -= dt;
      if (E.siren <= 0) {
        E.siren = rnd(60, 140);
        v = evVoice(Ls.city, rnd(-0.9, 0.9)); t = ctx.currentTime + 0.05;
        var o = tone(v, { t: t, type: 'square', f: 700, a: 1.0, hold: 3.5, d: 1.5, g: 0.012, ft: 'lowpass', ff: 1100 });
        for (var k = 0; k < 3; k++) { o.frequency.exponentialRampToValueAtTime(1300, t + k * 2 + 1); o.frequency.exponentialRampToValueAtTime(700, t + k * 2 + 2); }
        seal(v);
      }
    }
    if (lv.birds > 0.05) {
      if (!Ls.birds) setLayer('birds', lv.birds, dt);
      E.bird -= dt; if (E.bird <= 0 && Ls.birds) { E.bird = rnd(0.4, 2.6) / (0.3 + lv.birds); birdPhrase(Ls.birds); }
    }
    if (Ls.rain && lv.rain > 0.05) {
      E.drip -= dt;
      if (E.drip <= 0) {
        E.drip = rnd(0.05, 0.22) / (lv.rain + 0.05);
        v = evVoice(Ls.rain, rnd(-0.9, 0.9)); var df = rnd(1400, 3800);
        tone(v, { t: ctx.currentTime + 0.02, f: df, f1: df * 0.7, d: 0.03, g: rnd(0.02, 0.06) });
        seal(v);
      }
    }
    if (Ls.water && lv.water > 0.08) { E.gull -= dt; if (E.gull <= 0) { E.gull = rnd(5, 14) / (0.3 + lv.water); gullCall(Ls.water); } }
    if (Ls.crowd && lv.crowd > 0.1) {
      E.clink -= dt;
      if (E.clink <= 0) {
        E.clink = rnd(2.5, 8) / (0.4 + lv.crowd);
        v = evVoice(Ls.crowd, rnd(-0.8, 0.8)); t = ctx.currentTime + 0.03;
        if (Math.random() < 0.55) bell(v, { t: t, f: rnd(2600, 3600), d: 0.25, g: 0.03, parts: [[1, 1, 1], [2.7, 0.4, 0.5]] });
        else { var lf = rnd(220, 320), n = 3 + ((Math.random() * 3) | 0); for (var j = 0; j < n; j++) tone(v, { t: t + j * 0.13, type: 'sawtooth', f: lf * rnd(1.1, 1.3), f1: lf, d: 0.1, g: 0.012, ft: 'bandpass', ff: 1100, fq: 2 }); }
        seal(v);
      }
    }
  }
  function ambTick(dt) {
    var T = AMB.tgt, C = AMB.cur, k = Math.min(1, dt * 0.8), i;
    for (i = 0; i < AMBK.length; i++) { var key = AMBK[i]; C[key] += (T[key] - C[key]) * k; }
    var h = C.height, lv = AMB.lv;
    lv.city = C.city * (1 - 0.45 * C.night) * (1 - 0.85 * h);
    lv.night = C.night * (1 - h) * (1 - 0.6 * C.rain);
    lv.birds = C.birds * (1 - 0.7 * h) * (1 - 0.8 * C.rain);
    lv.rain = C.rain;
    lv.wind = Math.max(C.wind, h * 0.95);
    lv.water = C.water * (1 - 0.8 * h);
    lv.crowd = C.crowd * (1 - 0.9 * h);
    setLayer('city', lv.city, dt); setLayer('night', lv.night, dt); setLayer('rain', lv.rain, dt);
    setLayer('wind', lv.wind, dt); setLayer('water', lv.water, dt); setLayer('crowd', lv.crowd, dt);
    setLayer('birds', lv.birds, dt);
    ambEvents(dt);
  }

  // ------------------------------------------------------------------ club (muffled music from a building)
  var CLUB_PROGS = [[0, -4, -2, -5], [0, 3, -2, -4], [0, -2, -4, -2], [0, 5, 3, -2]];
  function Club(pos) {
    this.em = new Emitter({ range: 140, ref: 8, air: 35 });
    this.em.setPos(pos);
    this.out = G(0, this.em.in);
    this.lp = F('lowpass', 330, 1.2, this.out);
    this.bleedG = G(0.05, this.out); this.bleed = F('bandpass', 1800, 0.8, this.bleedG);
    this.mix = G(0.8); this.mix.connect(this.lp); this.mix.connect(this.bleed);
    this.srcs = []; this.nodes = [this.out, this.lp, this.bleedG, this.bleed, this.mix];
    this.level = 1; this.bpm = 122 + ((Math.random() * 6) | 0); this.sd = 60 / this.bpm / 4;
    this.step = 0; this.nextT = ctx.currentTime + 0.1; this.key = 45 + ((Math.random() * 5) | 0);
    this.prog = pick(CLUB_PROGS); this.dead = false;
    loops.push(this); scheds.push(this);
  }
  Club.prototype.set = function (o) {
    if (this.dead || !o) return;
    if (o.pos !== undefined) this.em.setPos(o.pos);
    if (o.level !== undefined) this.level = clamp(fin(o.level, 1), 0, 1);
  };
  Club.prototype.tick = function (dt) {
    this.em.place(dt, 1);
    sp(this.out.gain, this.level * 0.45, 0.1);
    sp(this.lp.frequency, 330 + 900 * this.level * this.level * Math.max(0, 1 - this.em.d / 12), 0.2);
  };
  Club.prototype.sched = function (now, hz) {
    if (this.dead) return;
    if (this.nextT < now - 0.2) this.nextT = now + 0.05;
    var silent = this.em.g < 0.002 || this.level < 0.01;
    while (this.nextT < hz) {
      if (!silent) this.play(this.step, this.nextT);
      this.step++; this.nextT += this.sd;
    }
  };
  Club.prototype.play = function (step, t) {
    var s = step % 16, bar = (step >> 4) % 8, root = this.key + this.prog[(bar >> 1) % 4], d = this.mix;
    if (s % 4 === 0) iKick(d, t, { f0: 140, f1: 46, dec: 0.32, g: 0.9 });
    if (s === 4 || s === 12) iClap(d, t, 0.35);
    if (s % 4 === 2) { iHat(d, t, { open: true, g: 0.18 }); iBass(d, t, mtof(root), this.sd * 1.6, { type: 'sawtooth', cut: 380, g: 0.35 }); }
    if (s === 14 && bar % 2 === 1) iBass(d, t, mtof(root + 12), this.sd, { type: 'sawtooth', cut: 500, g: 0.25 });
    if ((s === 6 || s === 3) && bar % 2 === 0) iStab(d, t, [root + 12, root + 15, root + 19, root + 22], this.sd * 1.5, { g: 0.07, cut: 1600 });
  };
  Club.prototype.stop = Engine.prototype.stop;
  HS.club = function (pos) {
    if (!ok) return dummyLoop();
    try {
      var n = 0; for (var i = 0; i < loops.length; i++) if (loops[i] instanceof Club && !loops[i].dead) n++;
      if (n >= 4) return dummyLoop();
      return wrap(new Club(pos));
    } catch (e) { return dummyLoop(); }
  };

  // ------------------------------------------------------------------ music instruments (radio / club / stings)
  // each note is an untracked music voice into a destination node; nodes free themselves when done
  function nv(d, send, amt, send2, amt2) {
    var mix = G(1, d), nodes = [mix];
    if (send) { var s = G(amt == null ? 0.3 : amt, send); mix.connect(s); nodes.push(s); }
    if (send2) { var s2 = G(amt2 == null ? 0.3 : amt2, send2); mix.connect(s2); nodes.push(s2); }
    return mv(mix, nodes);
  }
  function iKick(d, t, o) {
    var v = mv(d), g = o.g || 0.8, dec = o.dec || 0.3;
    tone(v, { t: t, f: o.f0 || 150, f1: o.f1 || 45, glide: dec * 0.4, a: 0.001, d: dec, g: g, sh: o.sat });
    if (o.click !== 0) hiss(v, { t: t, d: 0.006, g: g * (o.click || 0.25), ft: 'highpass', ff: 3000 });
    seal(v);
  }
  function iSnare(d, t, o) {
    var v = nv(d, o.verb, 0.25), g = o.g || 0.5, tn = o.tone || 190;
    tone(v, { t: t, type: 'triangle', f: tn, f1: tn * 0.75, d: 0.09, g: g * 0.7 });
    hiss(v, { t: t, d: o.dec || 0.16, g: g, ft: 'highpass', ff: o.hp || 1200, ft2: 'lowpass', ff2: o.bright || 9000 });
    if (o.gate) hiss(v, { t: t + 0.01, a: 0.004, hold: 0.17, d: 0.025, g: g * 0.4, buf: 'pink', ft: 'bandpass', ff: 1700, fq: 0.5 });
    seal(v);
  }
  function iClap(d, t, g, verb) {
    var v = nv(d, verb, 0.35);
    for (var i = 0; i < 3; i++) hiss(v, { t: t + i * 0.011, d: 0.012, g: g, ft: 'bandpass', ff: 1300, fq: 1.2 });
    hiss(v, { t: t + 0.033, d: 0.14, g: g * 0.8, ft: 'bandpass', ff: 1200, fq: 0.9 });
    seal(v);
  }
  function iHat(d, t, o) {
    var v = mv(d);
    hiss(v, { t: t, d: o.dec || (o.open ? 0.22 : 0.035), g: o.g || 0.2, ft: 'highpass', ff: o.f || 7000, ft2: 'lowpass', ff2: 14000, fq2: 0.5 });
    seal(v);
  }
  function iRim(d, t, g) {
    var v = mv(d);
    tone(v, { t: t, type: 'triangle', f: 1700, d: 0.025, g: g });
    hiss(v, { t: t, d: 0.01, g: g * 0.6, ft: 'bandpass', ff: 3000, fq: 2 });
    seal(v);
  }
  function iShaker(d, t, g) { var v = mv(d); hiss(v, { t: t, a: 0.012, d: 0.05, g: g, ft: 'bandpass', ff: 6500, fq: 1.5 }); seal(v); }
  function iTom(d, t, f, g, verb) { var v = nv(d, verb, 0.3); tone(v, { t: t, f: f, f1: f * 0.6, d: 0.3, g: g }); hiss(v, { t: t, d: 0.03, g: g * 0.3, ft: 'lowpass', ff: 2000 }); seal(v); }
  function i808(d, t, f, len, o) {
    var v = mv(d), osc = ctx.createOscillator(), g = o.g || 0.6;
    osc.frequency.setValueAtTime(f * 2.2, t);
    osc.frequency.exponentialRampToValueAtTime(f, t + 0.035);
    if (o.glideTo) { osc.frequency.setValueAtTime(f, t + o.glideAt); osc.frequency.exponentialRampToValueAtTime(o.glideTo, t + o.glideAt + 0.09); }
    var hold = Math.max(0, len - 0.12), env = envGain(v, t, 0.003, g, hold, 0.22, d);
    var sh = WS(o.sat || 2.2, env); v.nodes.push(sh);
    osc.connect(sh); osc.start(t); osc.stop(t + 0.003 + hold + 0.25);
    track(v, osc);
    hiss(v, { t: t, d: 0.008, g: g * 0.3, ft: 'lowpass', ff: 1500 });
    seal(v);
  }
  function iBass(d, t, f, len, o) {
    var v = mv(d), cut = o.cut || 400, hold = Math.max(0, len - 0.06);
    tone(v, { t: t, type: o.type || 'sawtooth', f: f, a: o.a || 0.005, hold: hold, d: o.rel || 0.08, g: o.g || 0.4, ft: 'lowpass', ff: cut * (o.env || 3), ff1: cut, fsw: 0.12, fq: o.res || 2 });
    if (o.sub) tone(v, { t: t, f: f, a: 0.006, hold: hold, d: 0.08, g: o.sub });
    seal(v);
  }
  function iPad(d, t, notes, len, o) {
    var v = nv(d, o.verb, o.verbAmt || 0.5), a = o.a || 0.4, rel = o.rel || 0.8, hold = Math.max(0, len - a);
    var lp = F('lowpass', o.cut || 1800, 0.7), env = envGain(v, t, a, o.g || 0.05, hold, rel);
    lp.connect(env); v.nodes.push(lp);
    var det = o.det == null ? 8 : o.det;
    for (var i = 0; i < notes.length; i++) {
      for (var k = 0; k < 2; k++) {
        var osc = O(o.type || 'sawtooth', mtof(notes[i]), lp); osc.detune.value = k ? det : -det;
        osc.start(t); osc.stop(t + a + hold + rel + 0.05); track(v, osc);
      }
    }
    seal(v);
  }
  function iEP(d, t, f, len, g, verb) {           // FM tine electric piano
    var v = nv(d, verb, 0.3), c = O('sine', f), m = O('sine', f), mg = G(f * 1.5);
    m.connect(mg); mg.connect(c.frequency);
    mg.gain.setValueAtTime(f * 1.5, t); mg.gain.exponentialRampToValueAtTime(f * 0.06, t + 0.5);
    var hold = Math.min(len * 0.35, 0.6), env = envGain(v, t, 0.004, g, hold, 1.5);
    c.connect(env); v.nodes.push(mg);
    c.start(t); m.start(t); c.stop(t + hold + 1.55); m.stop(t + hold + 1.55);
    track(v, c); track(v, m);
    tone(v, { t: t, f: f * 4.02, d: 0.12, g: g * 0.08 });
    seal(v);
  }
  function iPiano(d, t, f, len, g, verb) {
    var v = nv(d, verb, 0.45), dec = clamp(2.9 - (Math.log(f / 110) / Math.LN2) * 0.5, 0.6, 3.2);
    tone(v, { t: t, type: 'triangle', f: f, a: 0.003, d: dec, g: g });
    tone(v, { t: t, f: f * 2.003, a: 0.002, d: dec * 0.5, g: g * 0.35 });
    tone(v, { t: t, f: f * 3.007, a: 0.002, d: dec * 0.25, g: g * 0.14 });
    hiss(v, { t: t, d: 0.018, g: g * 0.12, ft: 'bandpass', ff: Math.min(f * 6, 8000), fq: 1 });
    seal(v);
  }
  function iBell(d, t, f, len, g, verb) {         // FM bell
    var v = nv(d, verb, 0.5), c = O('sine', f), m = O('sine', f * 3.5), mg = G(f * 2.2), dur = clamp(len, 0.4, 2.5);
    m.connect(mg); mg.connect(c.frequency);
    mg.gain.setValueAtTime(f * 2.2, t); mg.gain.exponentialRampToValueAtTime(f * 0.1, t + dur);
    var env = envGain(v, t, 0.002, g, 0, dur);
    c.connect(env); v.nodes.push(mg);
    c.start(t); m.start(t); c.stop(t + dur + 0.05); m.stop(t + dur + 0.05);
    track(v, c); track(v, m);
    seal(v);
  }
  function iPluck(d, t, f, len, o) {
    var v = nv(d, o.dly, 0.5, o.verb, 0.2);
    tone(v, { t: t, type: o.type || 'square', f: f, a: 0.003, d: o.dec || 0.22, g: o.g || 0.06, ft: 'lowpass', ff: (o.cut || 1500) * 3, ff1: o.cut || 1500, fsw: 0.1, fq: 3 });
    seal(v);
  }
  function iLead(d, t, f, len, o) {               // saw/square lead with delayed vibrato
    var v = nv(d, o.verb, 0.35, o.dly, 0.35), hold = Math.max(0, len - 0.05);
    var lp = F('lowpass', o.cut || 2400, 1.5), env = envGain(v, t, 0.015, o.g || 0.05, hold, 0.18);
    lp.connect(env); v.nodes.push(lp);
    var lfo = O('sine', o.vib || 5.5), lg = G(0);
    lfo.connect(lg); lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.012, t + 0.25 + hold * 0.3);
    var a = O(o.type || 'sawtooth', f, lp), b = O(o.type2 || 'square', f, lp); b.detune.value = 6;
    lg.connect(a.frequency); lg.connect(b.frequency); v.nodes.push(lg);
    var end = t + 0.015 + hold + 0.22;
    a.start(t); b.start(t); lfo.start(t); a.stop(end); b.stop(end); lfo.stop(end);
    track(v, a); track(v, b); track(v, lfo);
    seal(v);
  }
  function iSkank(d, t, notes, o) {
    var v = nv(d, o.verb, 0.25, o.dly, o.dlyAmt || 0);
    for (var i = 0; i < notes.length; i++) tone(v, { t: t, type: 'square', f: mtof(notes[i]), a: 0.002, hold: 0.04, d: 0.06, g: o.g || 0.05, ft: 'bandpass', ff: 1400, fq: 0.9 });
    seal(v);
  }
  function iOrgan(d, t, notes, len, o) {
    var v = mv(d);
    for (var i = 0; i < notes.length; i++) {
      var f = mtof(notes[i]);
      tone(v, { t: t, f: f, a: 0.004, hold: len * 0.6, d: 0.05, g: o.g || 0.03 });
      tone(v, { t: t, f: f * 2, a: 0.004, hold: len * 0.6, d: 0.05, g: (o.g || 0.03) * 0.5 });
      tone(v, { t: t, f: f * 3, a: 0.004, hold: len * 0.6, d: 0.05, g: (o.g || 0.03) * 0.3 });
    }
    seal(v);
  }
  function iStab(d, t, notes, len, o) {
    var v = mv(d), hold = Math.max(0, len - 0.05);
    for (var i = 0; i < notes.length; i++) {
      var f = mtof(notes[i]);
      tone(v, { t: t, type: 'sawtooth', f: f, det: -9, a: 0.003, hold: hold, d: 0.12, g: o.g || 0.05, ft: 'lowpass', ff: (o.cut || 2000) * 1.8, ff1: o.cut || 2000, fsw: 0.15, fq: 2 });
      tone(v, { t: t, type: 'sawtooth', f: f, det: 9, a: 0.003, hold: hold, d: 0.12, g: (o.g || 0.05) * 0.8, ft: 'lowpass', ff: o.cut || 2000, fq: 1 });
    }
    seal(v);
  }
  function iRiser(d, t, len, g) {
    var v = mv(d);
    hiss(v, { t: t, a: len, d: 0.05, g: g, ft: 'bandpass', ff: 400, ff1: 7000, fsw: len, fq: 1.2 });
    seal(v);
  }

  // ------------------------------------------------------------------ song generation helpers
  var SC = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], harm: [0, 2, 3, 5, 7, 8, 11] };
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hashStr(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rpick(R, a) { return a[(R() * a.length) | 0]; }
  function rint(R, a, b) { return a + ((R() * (b - a + 1)) | 0); }
  function deg(s, i) { var o = Math.floor(i / 7), k = i - o * 7; return s.key + s.scale[k] + 12 * o; }
  function chord(s, d, n) { var out = []; for (var j = 0; j < (n || 3); j++) out.push(deg(s, d + 2 * j)); return out; }
  function chordAt(s, bar) { return s.prog[Math.floor(bar / s.cb) % s.prog.length]; }
  function shift(notes, k) { var o = []; for (var i = 0; i < notes.length; i++) o.push(notes[i] + k); return o; }
  // melodic motif: array of scale-degree indices or null (rest)
  function motif(R, len, dens, range, stepwise, evenOnly) {
    var m = [], cur = rint(R, 2, Math.min(5, range));
    for (var i = 0; i < len; i++) {
      var w = i % 4 === 0 ? 1.4 : (i % 2 === 0 ? 1 : 0.55);
      if ((!evenOnly || i % 2 === 0) && R() < dens * w) {
        cur += stepwise ? rpick(R, [-2, -1, -1, 1, 1, 2, 0, 3, -3]) : rint(R, -4, 4);
        if (cur < 0) cur = -cur; if (cur > range) cur = range - (cur - range);
        m.push(cur);
      } else m.push(null);
    }
    if (m[0] === null) m[0] = rint(R, 0, 4);
    return m;
  }
  function fitDeg(m, cd, x) {          // snap strong-beat melody notes onto chord tones
    if (x % 4 !== 0) return m;
    var best = m, bd = 99;
    for (var o = -7; o <= 14; o += 7) for (var j = 0; j < 3; j++) { var c = cd + 2 * j + o, dd = Math.abs(c - m); if (dd < bd) { bd = dd; best = c; } }
    return best;
  }
  function noteLen(mel, i, max) { var n = 1; while (n < max && mel[(i + n) % mel.length] === null) n++; return n; }

  // ------------------------------------------------------------------ genres
  var GEN = {};
  GEN.six = {                                  // talk radio bed
    form: ['bed'], target: [45, 70],
    make: function (s, R) { s.bpm = 90; s.key = rint(R, 55, 62); s.scale = SC.major; s.prog = rpick(R, [[0, 5, 3, 4], [0, 3, 5, 4], [3, 4, 0, 0]]); s.cb = 2; },
    play: function (s, step, t, c) {
      var x = step & 15, bar = step >> 4, cd = chordAt(s, bar), sd = s.sd;
      if (x === 0 && bar % 2 === 0) iPad(c.dry, t, chord(s, cd, 4), sd * 32, { g: 0.018, cut: 1100, a: 1, rel: 1.5, type: 'triangle', verb: c.verb });
      if (x % 4 === 0) iKick(c.dry, t, { f0: 80, f1: 45, dec: 0.16, g: 0.14, click: 0 });
      if (x % 2 === 0 && bar % 4 >= 2) iHat(c.dry, t, { g: 0.018 });
      if (x === 0 && bar % 4 === 0) iBell(c.dry, t, mtof(deg(s, cd) + 24), sd * 8, 0.02, c.verb);
    },
    sting: function (c, t) { newsSting(c, t); }
  };
  var P808 = [
    [[0, 0], [6, 0], [10, 0, 12], [14, 7]],
    [[0, 0], [3, 0], [7, 0, -2], [11, 0], [14, 12, 0]],
    [[0, 0], [5, 0], [8, 0], [10, 7, 0], [13, 0]],
    [[0, 0], [6, 0, 5], [11, 0], [13, 12, 0]]
  ];
  GEN.drill = {
    make: function (s, R) {
      s.bpm = rint(R, 138, 144); s.key = rint(R, 56, 62); s.scale = SC[R() < 0.6 ? 'minor' : 'harm'];
      s.prog = rpick(R, [[0, 5, 2, 6], [0, 3, 5, 4], [0, 5, 3, 4], [0, 0, 5, 6], [0, 6, 5, 4]]); s.cb = 2;
      s.p808 = rpick(R, P808); s.mel = motif(R, 16, 0.3, 7, true); s.mel2 = motif(R, 32, 0.4, 9, false);
      s.inst = R() < 0.55 ? 'bell' : 'piano';
    },
    play: function (s, step, t, c) {
      var bar = step >> 4, x = step & 15, sec = s.sec[bar], cd = chordAt(s, bar), root = deg(s, cd), sd = s.sd;
      var drums = sec === 'verse' || sec === 'hook', last = s.secBar[bar] === s.secLen[bar] - 1, st = c.st;
      var m = s.mel[x];
      if (m !== null && (sec !== 'break' || x % 8 === 0)) {
        var nt = deg(s, fitDeg(m, cd, x)), ln = noteLen(s.mel, x, 8) * sd;
        if (s.inst === 'bell') iBell(c.dry, t, mtof(nt + 12), ln * 2, 0.11, c.verb); else iPiano(c.dry, t, mtof(nt), ln, 0.15, c.verb);
      }
      var m2 = s.mel2[(bar & 1) * 16 + x];
      if (sec === 'hook' && m2 !== null && x % 2 === 0) iBell(c.dry, t, mtof(deg(s, fitDeg(m2, cd, x)) + 24), sd * 3, 0.04, c.verb);
      if (x === 0 && bar % s.cb === 0) iPad(c.dry, t, shift(chord(s, cd, 3), -12), sd * 16 * s.cb, { g: 0.022, cut: 800, a: 0.6, rel: 1, verb: c.verb });
      var bnote = root - 24; while (bnote > 45) bnote -= 12; while (bnote < 31) bnote += 12;
      if (!drums) {
        if (sec === 'break' && x === 0 && s.secBar[bar] === 0) i808(c.dry, t, mtof(bnote), sd * 16, { g: 0.55 });
        return;
      }
      if (x === 0) {
        st.rolls = {};
        if (Math.random() < (sec === 'hook' ? 0.8 : 0.5)) st.rolls[rpick(Math.random, [6, 10, 14])] = rpick(Math.random, [3, 4, 6]);
        if (last) st.rolls[14] = 6;
      }
      var p = s.p808;
      for (var i = 0; i < p.length; i++) {
        if (p[i][0] !== x) continue;
        var nx = i + 1 < p.length ? p[i + 1][0] : 16 + p[0][0], len = (nx - x) * sd;
        i808(c.dry, t, mtof(bnote + p[i][1]), len, { g: 0.55, glideTo: p[i][2] != null ? mtof(bnote + p[i][2]) : 0, glideAt: len * 0.55 });
        if (x === 0) iKick(c.dry, t, { f0: 130, f1: 50, dec: 0.12, g: 0.45, click: 0.5 });
      }
      if (x === 8) iSnare(c.dry, t, { g: 0.42, tone: 210, dec: 0.17, verb: c.verb, hp: 1500 });
      if ((last && x === 15) || (sec === 'hook' && x === 13 && (bar & 1))) iSnare(c.dry, t, { g: 0.2, tone: 210, dec: 0.1, hp: 1500 });
      if (x % 2 === 0) {
        var n = (st.rolls && st.rolls[x]) || 1;
        for (var k = 0; k < n; k++) iHat(c.dry, t + k * (2 * sd / n), { g: (n > 1 ? 0.07 : 0.1) * (k % 2 ? 0.8 : 1), dec: 0.028, f: 8000 });
      }
    },
    sting: function (c, t) {
      i808(c.dry, t, mtof(33), 1.2, { g: 0.55, glideTo: mtof(28), glideAt: 0.6 });
      var mm = [75, 74, 70];
      for (var i = 0; i < 3; i++) iBell(c.dry, t + 0.12 + i * 0.2, mtof(mm[i]), i === 2 ? 1.2 : 0.4, 0.09, c.verb);
      for (i = 0; i < 6; i++) iHat(c.dry, t + 0.7 + i * 0.045, { g: 0.06, dec: 0.025, f: 8000 });
    }
  };
  GEN.lakeshore = {
    make: function (s, R) {
      s.bpm = rint(R, 100, 118); s.key = rint(R, 55, 62); s.scale = SC.minor;
      s.prog = rpick(R, [[0, 5, 2, 6], [0, 6, 5, 6], [5, 6, 0, 0], [0, 3, 5, 4], [0, 5, 6, 4]]); s.cb = 1;
      s.arp = rpick(R, [[0, 1, 2, 3, 2, 1, 0, 1], [0, 1, 2, 1], [0, 2, 1, 3], [0, 1, 2, 3, 4, 3, 2, 1]]);
      s.arpType = R() < 0.5 ? 'square' : 'sawtooth'; s.mel = motif(R, 32, 0.22, 8, true); s.seventh = R() < 0.5;
    },
    play: function (s, step, t, c) {
      var bar = step >> 4, x = step & 15, sec = s.sec[bar], cd = chordAt(s, bar), sd = s.sd, notes = chord(s, cd, s.seventh ? 4 : 3);
      var full = sec === 'verse' || sec === 'hook', hook = sec === 'hook', last = s.secBar[bar] === s.secLen[bar] - 1;
      if (x === 0) iPad(c.dry, t, notes, sd * 16, { g: 0.026, cut: hook ? 2400 : 1500, a: 0.25, rel: 0.6, verb: c.verb, det: 11 });
      if (sec !== 'outro' || bar % 2 === 0) {
        var ai = s.arp[x % s.arp.length], an = notes[ai % notes.length] + 12 * (1 + Math.floor(ai / notes.length));
        iPluck(c.dry, t, mtof(an), sd, { g: 0.045, cut: sec === 'intro' ? 900 : 1800, type: s.arpType, dly: c.dly });
      }
      if (full) {
        if (x === 0 || x === 8 || (hook && (x === 4 || x === 12))) iKick(c.dry, t, { f0: 130, f1: 48, dec: 0.3, g: 0.72 });
        if (x === 4 || x === 12) iSnare(c.dry, t, { g: 0.38, tone: 180, dec: 0.12, gate: true, verb: c.verb });
        if (hook || x % 2 === 0) iHat(c.dry, t, { g: x % 2 ? 0.035 : 0.06, dec: 0.03 });
        if (hook && x === 14) iHat(c.dry, t, { open: true, g: 0.06 });
        if (x % 2 === 0) iBass(c.dry, t, mtof(notes[0] - 24 + (x % 4 === 2 ? 12 : 0)), sd * 1.6, { type: 'sawtooth', cut: 480, env: 3, g: 0.28, sub: 0.14 });
        if (last && x >= 12) iTom(c.dry, t, 150 - (x - 12) * 22, 0.35, c.verb);
      } else if (sec === 'break' && x === 0) iBass(c.dry, t, mtof(notes[0] - 24), sd * 15, { type: 'sawtooth', cut: 300, env: 1.5, g: 0.22, sub: 0.15 });
      if (hook) {
        var mi = (bar & 1) * 16 + x, m = s.mel[mi];
        if (m !== null) iLead(c.dry, t, mtof(deg(s, fitDeg(m, cd, x)) + 12), sd * noteLen(s.mel, mi, 6), { g: 0.04, cut: 2600, verb: c.verb, dly: c.dly });
      }
    },
    sting: function (c, t) {
      var n = [57, 64, 69, 72, 76];
      for (var i = 0; i < n.length; i++) iPluck(c.dry, t + i * 0.09, mtof(n[i]), 0.1, { g: 0.06, cut: 2200, type: 'sawtooth', dly: c.dly });
      iSnare(c.dry, t + 0.5, { g: 0.45, tone: 180, dec: 0.15, gate: true, verb: c.verb });
      iPad(c.dry, t + 0.5, [57, 64, 69, 72], 1.0, { g: 0.03, cut: 2200, a: 0.05, rel: 0.8, verb: c.verb });
    }
  };
  var BASS_REG = [
    [[2, 0, 2], [4, 0, 1], [6, 4, 2], [10, 2, 2], [12, 0, 3]],
    [[0, 0, 3], [3, 0, 1], [6, 4, 2], [8, 0, 2], [11, 2, 1], [12, 4, 2], [14, 7, 2]],
    [[2, 0, 2], [6, 0, 1], [7, 2, 1], [8, 4, 4], [14, 7, 2]],
    [[0, 0, 2], [3, 4, 1], [4, 7, 2], [8, 0, 3], [12, 2, 2], [14, 4, 2]]
  ];
  GEN.island = {
    make: function (s, R) {
      s.style = R() < 0.55 ? 'onedrop' : 'dembow';
      s.bpm = s.style === 'onedrop' ? rint(R, 72, 84) : rint(R, 92, 102);
      s.key = rint(R, 55, 62); s.scale = R() < 0.7 ? SC.major : SC.dorian;
      s.prog = s.scale === SC.major ? rpick(R, [[0, 3, 4, 3], [0, 4, 5, 3], [0, 3], [0, 5, 3, 4]]) : rpick(R, [[0, 3], [0, 6], [0, 3, 6, 3]]);
      s.cb = s.prog.length === 2 ? 2 : 1;
      s.bassPat = rpick(R, BASS_REG); s.mel = motif(R, 32, 0.28, 7, true);
    },
    play: function (s, step, t, c) {
      var bar = step >> 4, x = step & 15, sec = s.sec[bar], cd = chordAt(s, bar), sd = s.sd, notes = chord(s, cd, 3);
      var full = sec === 'verse' || sec === 'hook', hook = sec === 'hook', last = s.secBar[bar] === s.secLen[bar] - 1, up = shift(notes, 12);
      if (s.style === 'onedrop') {
        if (full) {
          if (x === 8) { iKick(c.dry, t, { f0: 110, f1: 45, dec: 0.3, g: 0.8 }); iRim(c.dry, t, 0.22); }
          if (x % 2 === 0) iHat(c.dry, t + (x % 4 === 2 ? sd * 0.33 : 0), { g: x % 4 === 0 ? 0.06 : 0.045, dec: 0.03 });
          if (hook && x === 14 && (bar & 1)) iHat(c.dry, t + sd * 0.33, { open: true, g: 0.06 });
        }
        if (x === 4 || x === 12) iSkank(c.dry, t, up, { g: 0.05, verb: c.verb, dly: c.dly, dlyAmt: last && x === 12 ? 0.8 : 0.1 });
        if (hook && x % 4 === 2) iOrgan(c.dry, t, notes, sd, { g: 0.02 });
      } else {
        if (full) {
          if (x % 4 === 0) iKick(c.dry, t, { f0: 120, f1: 45, dec: 0.25, g: 0.8 });
          if (x === 3 || x === 6 || x === 11 || x === 14) iSnare(c.dry, t, { g: 0.3, tone: 230, dec: 0.1, hp: 1800 });
          if (x % 2 === 0) iHat(c.dry, t, { g: 0.05 });
          if (x % 4 === 2) iShaker(c.dry, t, 0.05);
        }
        if (x === 2 || x === 10 || (hook && (x === 7 || x === 15))) iSkank(c.dry, t, up, { g: 0.045, verb: c.verb, dly: c.dly, dlyAmt: 0.15 });
      }
      if (sec !== 'intro' || s.secBar[bar] >= 2) {
        var bp = s.bassPat;
        for (var i = 0; i < bp.length; i++) if (bp[i][0] === x) iBass(c.dry, t, mtof(deg(s, cd + bp[i][1]) - 24), sd * bp[i][2] * 0.9, { type: 'triangle', cut: 320, env: 1.5, g: 0.55, sub: 0.25, res: 1 });
      }
      if (hook) {
        var mi = (bar & 1) * 16 + x, m = s.mel[mi];
        if (m !== null) iLead(c.dry, t, mtof(deg(s, fitDeg(m, cd, x)) + 12), sd * noteLen(s.mel, mi, 4), { g: 0.035, cut: 1700, type: 'square', type2: 'triangle', vib: 4.5, verb: c.verb, dly: c.dly });
      }
    },
    sting: function (c, t) {
      var v = nv(c.dry, c.dly, 0.4), f = [233, 277, 349];
      for (var i = 0; i < 3; i++) tone(v, { t: t, type: 'sawtooth', f: f[i] * 0.94, f1: f[i], glide: 0.15, a: 0.03, hold: 0.45, d: 0.15, g: 0.03, ft: 'lowpass', ff: 2500 });
      seal(v);
      iSkank(c.dry, t + 0.7, [67, 71, 74], { g: 0.06, verb: c.verb, dly: c.dly, dlyAmt: 0.8 });
    }
  };
  GEN.smooth = {
    make: function (s, R) {
      s.bpm = rint(R, 70, 88); s.key = rint(R, 53, 60); s.scale = SC.major;
      s.prog = rpick(R, [[1, 4, 0, 5], [1, 4, 0, 0], [3, 2, 1, 0], [0, 5, 1, 4], [3, 4, 2, 5]]); s.cb = 1;
      s.ext = R() < 0.6; s.walk = R() < 0.5; s.kick7 = R() < 0.5; s.rehit = R() < 0.5; s.sw = 0.3 + R() * 0.12;
      s.mel = motif(R, 32, 0.2, 9, true);
    },
    play: function (s, step, t, c) {
      var bar = step >> 4, x = step & 15, sec = s.sec[bar], cd = chordAt(s, bar), sd = s.sd;
      var full = sec === 'verse' || sec === 'hook', tt = (x % 4 === 2) ? t + s.sw * sd : t;
      if (x === 0 || (x === 10 && s.rehit && (bar & 1))) {
        var ns = chord(s, cd, s.ext ? 5 : 4).slice(1);
        for (var i = 0; i < ns.length; i++) { var n = ns[i]; while (n > 74) n -= 12; while (n < 57) n += 12; iEP(c.dry, tt + i * 0.014, mtof(n), sd * (x === 0 ? 10 : 6), 0.055, c.verb); }
      }
      if (full) {
        if (x === 0 || x === 10 || (s.kick7 && x === 7)) iKick(c.dry, tt, { f0: 95, f1: 42, dec: 0.28, g: 0.65, click: 0.1 });
        if (x === 4 || x === 12) iSnare(c.dry, tt, { g: 0.24, tone: 180, dec: 0.14, bright: 4200, hp: 900, verb: c.verb });
        if (x % 2 === 0) iHat(c.dry, tt, { g: x % 4 === 0 ? 0.05 : 0.035, dec: 0.04, f: 6000 });
        else if (Math.random() < 0.25) iHat(c.dry, t, { g: 0.015, dec: 0.02, f: 6000 });
      }
      if (sec !== 'intro') {
        var root = deg(s, cd), bn = null;
        if (s.walk) {
          if (x % 4 === 0) {
            var beat = x >> 2;
            if (beat === 0) bn = root;
            else if (beat === 1) bn = deg(s, cd + (Math.random() < 0.5 ? 2 : 4));
            else if (beat === 2) bn = deg(s, cd + 4);
            else { var nr = deg(s, chordAt(s, bar + 1)); bn = nr + (Math.random() < 0.5 ? -1 : 1); }
          }
        } else if (x === 0) bn = root; else if (x === 10) bn = deg(s, cd + 4);
        if (bn !== null) { while (bn > 52) bn -= 12; while (bn < 40) bn += 12; iBass(c.dry, tt, mtof(bn), sd * (s.walk ? 3.6 : 6), { type: 'triangle', cut: 420, env: 1.3, g: 0.5, sub: 0.2, res: 0.7 }); }
      }
      if (sec === 'hook') {
        var mi = (bar & 1) * 16 + x, m = s.mel[mi];
        if (m !== null) iEP(c.dry, tt, mtof(deg(s, fitDeg(m, cd, x)) + 12), sd * 3, 0.04, c.verb);
      }
    },
    sting: function (c, t) {
      var ns = [62, 65, 69, 72, 76];
      for (var i = 0; i < ns.length; i++) iEP(c.dry, t + i * 0.03, mtof(ns[i]), 1.5, 0.05, c.verb);
      iKick(c.dry, t, { f0: 90, f1: 42, dec: 0.3, g: 0.5, click: 0.1 });
    }
  };
  GEN.club = {
    make: function (s, R) {
      s.bpm = rint(R, 120, 126); s.key = rint(R, 55, 61); s.scale = R() < 0.5 ? SC.minor : SC.dorian;
      s.prog = rpick(R, [[0, 6, 5, 6], [0, 3], [0, 5, 3, 4], [0, 0, 3, 3]]); s.cb = 2;
      s.stabPat = rpick(R, [[3, 6, 10], [2, 7, 10, 13], [0, 3, 6], [6, 14]]);
      var bp = rpick(R, [[null, null, 0, null, null, null, 0, null, null, null, 0, null, null, null, 0, 12],
        [null, null, 0, 0, null, null, 12, null, null, null, 0, 0, null, null, 7, null],
        [null, null, 0, null, null, 0, null, null, null, null, 0, null, 12, null, 0, null]]);
      s.bassPat = bp; s.nine = R() < 0.5;
    },
    play: function (s, step, t, c) {
      var bar = step >> 4, x = step & 15, sec = s.sec[bar], cd = chordAt(s, bar), sd = s.sd;
      var full = sec === 'verse' || sec === 'hook', hook = sec === 'hook', brk = sec === 'break', sb = s.secBar[bar], sl = s.secLen[bar];
      if (x === 0) {
        var cut = sec === 'intro' ? 350 + 2200 * (sb + 1) / sl : sec === 'verse' ? 1900 : hook ? 7500 : brk ? 300 + 5000 * (sb + 1) / sl : 1200 - 800 * (sb + 1) / sl;
        try { c.filt.frequency.setTargetAtTime(Math.max(200, cut), t, sd * 4); } catch (e) { /* ignore */ }
      }
      if (!brk && x % 4 === 0) {
        iKick(c.dry, t, { f0: 150, f1: 48, dec: 0.3, g: 0.95, click: 0.3 });
        try { c.pump.gain.setValueAtTime(0.3, t); c.pump.gain.setTargetAtTime(1, t + 0.02, sd * 0.9); } catch (e2) { /* ignore */ }
      }
      if (full && (x === 4 || x === 12)) iClap(c.pump, t, 0.32, c.verb);
      if (!brk && x % 4 === 2) iHat(c.pump, t, { open: true, g: 0.09, dec: 0.17 });
      if (hook && x % 2 === 1) iHat(c.pump, t, { g: 0.035, dec: 0.025, f: 9000 });
      var root = deg(s, cd);
      if (!brk && sec !== 'intro' && s.bassPat[x] != null) iBass(c.pump, t, mtof(root - 24 + s.bassPat[x]), sd * 1.5, { type: 'sawtooth', cut: 330, env: 4, g: 0.36, sub: 0.25, res: 3 });
      if (s.stabPat.indexOf(x) >= 0 && sec !== 'outro') {
        var ch = chord(s, cd, s.nine ? 5 : 4).slice(1);
        iStab(c.pump, t, ch, sd * 1.2, { g: 0.045, cut: 2600 });
      }
      if (brk) {
        if (x === 0 && sb % 2 === 0) iPad(c.pump, t, chord(s, cd, 4), sd * 32, { g: 0.035, cut: 1400, a: 0.8, rel: 1, verb: c.verb });
        if (x === 0 && sb === sl - 2) iRiser(c.dry, t, sd * 32, 0.07);
      }
    },
    sting: function (c, t) {
      iRiser(c.dry, t, 0.9, 0.08);
      iKick(c.dry, t + 0.9, { f0: 150, f1: 48, dec: 0.4, g: 0.9 });
      iStab(c.dry, t + 0.9, [60, 63, 67, 70], 0.25, { g: 0.06, cut: 3000 });
    }
  };
  GEN.classical = {
    form: ['A', 'A', 'B', 'A2', 'coda'],
    make: function (s, R) {
      s.bpm = rint(R, 60, 78); s.key = rint(R, 55, 64); var maj = R() < 0.65; s.scale = maj ? SC.major : SC.harm;
      s.prog = maj ? rpick(R, [[0, 5, 3, 4], [0, 3, 4, 0], [0, 5, 1, 4], [0, 2, 3, 4], [5, 3, 0, 4]]) : rpick(R, [[0, 3, 4, 0], [0, 5, 3, 4], [0, 3, 6, 4]]);
      s.cb = 1; s.lh = rpick(R, [[0, 2, 1, 2], [0, 2, 3, 2], [0, 1, 2, 3], [0, 2, 3, 1]]);
      s.melA = motif(R, 32, 0.42, 9, true, true); s.melB = motif(R, 32, 0.38, 10, true, true);
    },
    play: function (s, step, t, c) {
      var bar = step >> 4, x = step & 15, sec = s.sec[bar], cd = chordAt(s, bar), sd = s.sd, notes = chord(s, cd, 3);
      var coda = sec === 'coda';
      if (coda) cd = 0, notes = chord(s, 0, 3);
      if (!coda && x % 2 === 0) {
        var li = s.lh[(x >> 1) % s.lh.length], ln = li === 3 ? notes[0] + 12 : notes[li];
        iPiano(c.dry, t, mtof(ln - 12), sd * 4, 0.075 * (x % 8 === 0 ? 1.25 : 1), c.verb);
      } else if (coda && x === 0 && s.secBar[bar] === 0) {
        for (var i = 0; i < 3; i++) iPiano(c.dry, t + i * 0.05, mtof(notes[i] - 12), sd * 16, 0.08, c.verb);
      }
      var mel = sec === 'B' ? s.melB : s.melA, mi = (bar & 1) * 16 + x, m = mel[mi];
      if (m !== null && !(coda && s.secBar[bar] > 0)) iPiano(c.dry, t, mtof(deg(s, coda && x === 0 ? 7 : fitDeg(m, cd, x)) + 12), sd * 4, 0.12, c.verb);
      if (x === 0 && sec !== 'A') iPad(c.dry, t, shift(notes, -12), sd * 16, { g: 0.018, cut: 1300, a: 0.8, rel: 1.4, verb: c.verb, det: 6 });
    },
    sting: function (c, t) {
      var n = [55, 59, 62, 67, 71, 74, 79];
      for (var i = 0; i < n.length; i++) iPiano(c.dry, t + i * 0.08, mtof(n[i]), 1, 0.08, c.verb);
    }
  };
  function newsSting(c, t) {
    var v = mv(c.dry), i;
    for (i = 0; i < 3; i++) tone(v, { t: t + i * 0.16, type: 'square', f: mtof([72, 76, 79][i]), d: 0.25, g: 0.045, ft: 'lowpass', ff: 3000 });
    tone(v, { t: t + 0.5, type: 'sawtooth', f: mtof(84), d: 0.6, g: 0.035, ft: 'lowpass', ff: 3500 });
    for (i = 0; i < 8; i++) hiss(v, { t: t + i * 0.125, d: 0.02, g: 0.05, ft: 'highpass', ff: 6000 });
    tone(v, { t: t, f: 70, f1: 45, d: 0.3, g: 0.25 });
    seal(v);
  }

  // ------------------------------------------------------------------ radio: names and words (all original)
  var NM = {
    drill: {
      t: [['Scarborough', 'Rexdale', 'Northside', 'Eastside', 'Downsview', 'Malvern', 'Weston', 'Lawrence', 'Finch'], ['Smoke', 'Winter', 'Ghosts', 'Pressure', 'Freestyle', 'Story', 'Mentality', 'Cold', 'Lights', 'Nights']],
      x: ['Parka Season', 'Shovel Szn', 'Line 2 Freestyle', 'Raccoon Mentality', 'No Days Off', 'TTC Delays', 'Double Double', 'Minus Twenty', 'Cold Like February', 'Up The 401', 'Snowbank Shooter', 'Black Ice'],
      a: [['Lil', 'Yung', 'Big', 'OT', 'Baby', 'Northside', 'Kid', 'Slim'], ['Gardiner', 'Ravine', 'Streetcar', 'Kipling', 'Pape', 'Keele', 'Tuque', 'Parka', 'Snowbank', 'Bloor']]
    },
    lakeshore: {
      t: [['Lakeshore', 'Neon', 'Midnight', 'Harbourfront', 'Chrome', 'Skyline', 'Afterglow', 'Velvet'], ['Drive', 'Dreams', 'Heat', 'Lights', 'Run', 'Pulse', 'Horizon', 'Static']],
      x: ['Gardiner at 3AM', 'Laser Tower', 'Midnight Streetcar', 'Humber Bay Sunset', 'Union Station 1986', 'Lake Effect', 'Rooftop on Front Street', 'Ferry Lights', 'Expressway Romance'],
      a: [['Vector', 'Chrome', 'Laser', 'Neon', 'Palisade', 'Velvet', 'Night'], ['Ferry', 'Raccoon', 'Lakeshore', 'Condo', 'Skyway', 'Harbour', 'Lagoon']], suf: ['', ' 84', ' Unit', ' Collective', '', ' 2000']
    },
    island: {
      t: [['Kensington', 'Eglinton', 'Ward\'s Island', 'Little Jamaica', 'Rexdale', 'Sunday', 'Ferry', 'Parkdale'], ['Sunshine', 'Riddim', 'Skank', 'Love', 'Bounce', 'Vibes', 'Roots', 'Fever']],
      x: ['Carnival Weekend', 'Patty Line', 'Island Ferry Riddim', 'Curry Goat Sunday', 'Summer on Eglinton', 'Bless the 6ix', 'Sound Clash at the Beach', 'Hot Sauce Lover'],
      a: [['Selecta', 'Irie', 'Big', 'Sister', 'Prince', 'Bobby', 'Ranking'], ['Ossington', 'Danforth', 'Lakeshore', 'Ravine', 'Bathurst', 'Islington', 'Kipling']]
    },
    smooth: {
      t: [['rainy', 'late', 'slow', 'snowy', 'sleepy', 'quiet', 'sunday', 'foggy'], ['streetcar', 'spadina', 'queen west', 'laundromat', 'window seat', 'coffee', 'ossington', 'library', 'balcony', 'parkdale']],
      x: ['study session at the library', 'last train on line 1', 'snowfall over spadina', 'leslieville coffee', 'laundromat lullaby', 'fog on the lake', 'raccoon on the porch', 'window seat on the 504'],
      a: [['lowkey', 'sleepy', 'cozy', 'mellow', 'soft', 'hazy'], ['raccoon', 'streetcar', 'condo', 'tuque', 'beanie', 'tapes', 'ravine']], sep: ' '
    },
    club: {
      t: [['Queen West', 'King Street', 'Liberty Village', 'Portlands', 'Bathurst', 'Distillery', 'Warehouse', 'After Hours'], ['Pulse', 'Strut', 'Bounce', 'Groove', 'Jack', 'Body', 'Fever', '4AM']],
      x: ['Body On The Gardiner', 'Two Four Weekend', 'Last Call at 2', 'Strobe Lights on Spadina', 'Lake Effect (Club Mix)', 'Patio Season', 'Condo Party', 'Sunrise at the Portlands'],
      flat: ['DJ Two Four', 'Tuque & Loop', 'Rinkside', 'The Patio Club', 'Kaz Avenue', 'Midnight Maple', 'Strobe Ravine', 'DJ Snowbank', 'Portlands Sound System', 'Lady Lakeshore']
    },
    classical: {
      t: [['Nocturne', 'Prelude', 'Etude', 'Sonatina', 'Pavane', 'Romance', 'Reverie', 'Elegy'], ['for the Don Valley', 'in Lake Ontario', 'for Late Subways', 'of the Ravines', 'for Falling Snow', 'on a Streetcar Bell', 'for the Harbour Fog', 'for an Empty Rink']],
      flat: ['Ensemble Bathurst', 'The Bloor Street Chamber Players', 'The Humber Quartet', 'Antonia Ravine, piano', 'Orchestra of the 6ix', 'Felix Kipling, piano', 'The High Park Strings', 'Margaret Spadina, piano']
    },
    six: {
      x: ['The Gridlock Report', 'Six O\'Clock Grumble', 'Raccoon Watch', 'Condo Corner', 'Hockey Heartbreak Hotline', 'Weather and Whining', 'Transit Talk', 'Island Ferry Update', 'Rent Check', 'The Pothole Hour'],
      flat: ['with Dougie and Priya', 'with Big Sal and Meena', 'with Gord and Fatima', 'with Trev and Anjali']
    }
  };
  function songName(id, R) {
    var n = NM[id], title, artist;
    if (n.x && (!n.t || R() < 0.45)) title = rpick(R, n.x); else title = rpick(R, n.t[0]) + (n.sep || ' ') + rpick(R, n.t[1]);
    if (id === 'classical' && R() < 0.4) title += ' No. ' + rint(R, 2, 9);
    if (n.flat) artist = rpick(R, n.flat);
    else {
      artist = rpick(R, n.a[0]) + ' ' + rpick(R, n.a[1]) + (n.suf ? rpick(R, n.suf) : '');
      if (id === 'drill' && R() < 0.35) artist += ' ft. ' + rpick(R, n.a[0]) + ' ' + rpick(R, n.a[1]);
    }
    return [title, artist];
  }
  var TALK = [
    'Good morning Toronto. It is another beautiful day to sit completely still on the Gardiner.',
    'Traffic update: the Don Valley Parkway is currently a parking lot with a scenic view.',
    'A raccoon has been spotted opening a green bin with what witnesses describe as a tiny crowbar. Police say he is not a suspect. Yet.',
    'A new condo tower went up downtown overnight. Experts estimate there are now more cranes than people.',
    'Commuters on Line 1 should expect delays, which, honestly, you were already expecting.',
    'The Island ferry is running on schedule today. Officials are investigating.',
    'Rent update: a one bedroom in Liberty Village now costs one kidney, plus utilities.',
    'Hockey talk. The boys gave it everything last night. Unfortunately, everything was not enough. Again.',
    'Weather: it is currently minus twelve, feels like minus twenty, looks like a personal insult.',
    'Friendly reminder: if you hear a streetcar bell behind you, that is not a suggestion.',
    'A caller from Scarborough says the best patty in the city is on his street. A caller from Etobicoke says he is wrong. More after the break.',
    'City council has voted to study the possibility of maybe considering a plan for a subway extension. Shovels expected in twenty forty nine.',
    'Today\'s forecast: sun in the morning, snow at lunch, and a heat wave by dinner. Classic spring.',
    'A man on Queen West was overheard saying he knew this neighbourhood before it was cool. He has been asked to stop.',
    'The tower is still the tallest thing in the city, for now. Developers have been notified.',
    'Construction season update: it is always construction season.',
    'Lost and found: someone left a single mitten on a fence post on Bloor. Please collect it. It looks cold.',
    'Patio season has officially started. It is eight degrees. We are a hardy people.',
    'Police are asking anyone responsible for the recent string of downtown heists to, quote, please stop doing heists.',
    'Traffic on the four oh one is moving at a brisk walking pace in the express lanes, and a gentle crawl in the collectors.',
    'We asked listeners what they would do with a million dollars. Most said put a down payment on a parking spot.',
    'Fun fact: the raccoon population of this city now outnumbers its tow trucks. Barely.',
    'A seagull has stolen a hot dog from a tourist at Harbourfront. The tourist says he is pressing charges.',
    'The basketball team won last night, and the entire city honked in celebration until three in the morning.',
    'Transit tip: if your streetcar short turns, think of it as a surprise walking tour.',
    'Coming up after the break: is it pronounced Toronto, or Tronno? Our panel of experts will argue for an hour.',
    'Condo listing of the week: three hundred and ninety square feet, floor to ceiling windows, and a lovely view of another condo.',
    'Heading to the Islands this weekend? Pack sunscreen, snacks, and the patience of a saint for the ferry line.',
    'Wildlife alert: a coyote was spotted in a ravine wearing what appeared to be a tiny toque. Unconfirmed.',
    'Humidex of forty one today. Please check on your neighbours, and their window air conditioners.',
    'Breaking: a pothole on Dufferin has been declared a heritage site.',
    'Listener poll: forty percent of you say the city is too expensive. The other sixty percent could not afford to call in.',
    'The playoffs are coming, and so is our annual tradition of hope, followed by tears.',
    'Reminder: the Gardiner is closed this weekend for repairs. And next weekend. And the one after that.',
    'Food news: a new spot on Ossington serves only toast. There is a two hour wait.',
    'Local man shovels his entire sidewalk and his neighbour\'s too. Neighbours are suspicious.',
    'Police chases downtown are up this week. Experts recommend not being downtown, or being faster.',
    'Our traffic helicopter reports that everything looks very small, and very stuck, from up here.',
    'The King Street streetcar is flying today. Witnesses clocked it at slightly faster than walking.',
    'That is the news. Stay warm, stay safe, and for the love of everything, signal when you change lanes.',
    'This hour of talk radio is brought to you by nobody. We are just doing this for fun.',
    'A listener writes in: is it normal for my landlord to charge extra for the view of the parking garage? Yes. Next question.'
  ];
  var NEWS_IN = ['This just in: ', 'Breaking news: ', 'We are getting reports: ', 'News update: '];
  var NEWS_OUT = ['', ' Stay safe out there.', ' More as it develops.', ' Wow. Okay.', ' Avoid the area if you can.'];
  var IDS = {
    drill: ['{S}. Turn it up.', 'You are locked into {S}. 6ix side, stand up.', '{S}. Straight from the ends to your speakers.'],
    lakeshore: ['You are locked into {S}.', '{S}. Windows down, neon up.', 'Cruising the lakeshore after midnight. This is {S}.'],
    island: ['{S}. Big tunes for the whole city.', 'Bless up, Toronto. You are on {S}.', 'From the Islands to Eglinton West, this is {S}.'],
    smooth: ['{S}. Take it easy.', 'Rainy streets and smooth beats. {S}.', 'You are in the {S}. No rush.'],
    club: ['{S}. Keep it moving.', 'It is always two in the morning on {S}.', 'Hands up, downtown. {S}.'],
    classical: ['You are listening to {S}.', '{S}. Breathe in. Breathe out.', 'Music for the long commute. {S}.']
  };

  // ------------------------------------------------------------------ radio: stations, timelines, sequencer
  var SDEF = [
    { id: 'six', name: 'THE 6IX 96.6', freq: '96.6', genre: 'Talk & News', color: '#e8443a', say: 'The Six, ninety six point six' },
    { id: 'drill', name: 'DRILL 6IX 101.9', freq: '101.9', genre: 'Toronto Drill', color: '#8f5cff', say: 'Drill Six, one oh one point nine' },
    { id: 'lakeshore', name: 'LAKESHORE NIGHTS 88.1', freq: '88.1', genre: 'Synthwave', color: '#ff4fd8', say: 'Lakeshore Nights, eighty eight point one' },
    { id: 'island', name: 'ISLAND VIBES 104.3', freq: '104.3', genre: 'Reggae & Dancehall', color: '#2fd06b', say: 'Island Vibes, one oh four point three' },
    { id: 'smooth', name: 'SMOOTH LANE 91.1', freq: '91.1', genre: 'Lo-fi & Jazz', color: '#f2a541', say: 'Smooth Lane, ninety one point one' },
    { id: 'club', name: 'CLUB 6IX 99.9', freq: '99.9', genre: 'House', color: '#27c3f2', say: 'Club Six, ninety nine point nine' },
    { id: 'classical', name: 'TRUE NORTH CLASSICAL 94.1', freq: '94.1', genre: 'Classical', color: '#d9d3c4', say: 'True North Classical, ninety four point one' }
  ];
  function nowMs() { try { return (W.performance && W.performance.now) ? W.performance.now() : Date.now(); } catch (e) { return Date.now(); } }
  var T0 = nowMs();
  var PUB = [], STN = [];
  for (var si = 0; si < SDEF.length; si++) {
    var dd = SDEF[si];
    PUB.push({ id: dd.id, name: dd.name, freq: dd.freq, genre: dd.genre, color: dd.color });
    STN.push({ def: dd, i: si, seed: (Math.random() * 4294967296) >>> 0, offset: 60 + Math.random() * 900, segStart: 0, songIdx: 0, song: null, gap: dd.id === 'six' ? 2.5 : 3.5 });
  }
  var RSTATE = { on: false, idx: -1, ducked: false, userOff: false, news: [], talkBag: [] };
  var RS = { st: null, chain: null, song: null, step: 0, songStartAbs: 0, live: false, talkNext: 0, host: 0, pendingDJ: null, talkCount: 0 };
  function clk() { return ok ? ctx.currentTime : (nowMs() - T0) / 1000; }

  function makeSong(st, idx) {
    var id = st.def.id, g = GEN[id], R = rng((hashStr(id) ^ Math.imul(idx + 1, 2654435761) ^ st.seed) >>> 0), s = { idx: idx }, i;
    g.make(s, R);
    s.sd = 60 / s.bpm / 4;
    var barDur = s.sd * 16, tg = g.target || [92, 148], target = tg[0] + R() * (tg[1] - tg[0]);
    var form = g.form || ['intro', 'verse', 'hook', 'verse', 'hook', 'break', 'hook', 'outro'];
    var lens = [], total = 0, ext = [], grow = id === 'classical' ? 4 : 8;
    for (i = 0; i < form.length; i++) {
      var f = form[i], l = f === 'coda' ? 2 : (/intro|outro|break/.test(f) ? 4 : (id === 'classical' ? 4 : 8));
      lens.push(l); total += l;
      if (/verse|hook|^A|^B|bed/.test(f)) ext.push(i);
    }
    var k = 0, guard = 0;
    while (ext.length && total * barDur < target && (total + grow) * barDur <= tg[1] + 4 && guard++ < 40) { lens[ext[k % ext.length]] += grow; total += grow; k++; }
    s.sec = []; s.secBar = []; s.secLen = [];
    for (i = 0; i < form.length; i++) for (var b = 0; b < lens[i]; b++) { s.sec.push(form[i]); s.secBar.push(b); s.secLen.push(lens[i]); }
    s.bars = total; s.steps = total * 16; s.len = s.steps * s.sd;
    var nm = songName(id, R); s.title = nm[0]; s.artist = nm[1];
    return s;
  }
  function stSong(st) { if (!st.song) st.song = makeSong(st, st.songIdx); return st.song; }
  function advance(st, T) {
    var g = 0;
    while (T >= st.segStart + st.gap + stSong(st).len && g++ < 2000) { st.segStart += st.gap + st.song.len; st.songIdx++; st.song = null; }
    return stSong(st);
  }
  function nowPlaying() {
    if (RSTATE.idx < 0) return { station: 'Radio Off', freq: '', title: '', artist: '', genre: '', color: '#888888', index: -1 };
    var st = STN[RSTATE.idx], s = advance(st, clk() + st.offset);
    return { station: st.def.name, freq: st.def.freq, title: s.title, artist: s.artist, genre: st.def.genre, color: st.def.color, index: RSTATE.idx };
  }
  function fireChange() {
    var cb = HS.radio && HS.radio.onChange;
    if (typeof cb === 'function') { try { cb(nowPlaying()); } catch (e) { if (W.console && W.console.warn) W.console.warn('radio.onChange', e); } }
  }
  function radioAudible(si) {
    return ok && RSTATE.on && RSTATE.idx >= 0 && !muted && !paused && (si === undefined || si === RSTATE.idx);
  }
  function duckLevel() { return RS.st && RS.st.def.id === 'six' ? 0.5 : 0.3; }
  function radioDuck(on) {
    RSTATE.ducked = !!on;
    if (ok && RS.chain) sp(RS.chain.duck.gain, on ? duckLevel() : 1, on ? 0.12 : 0.35);
  }
  function makeChain(id) {
    var c = { nodes: [], srcs: [], st: {} }, t = ctx.currentTime;
    c.out = G(0, N.radioOn);
    c.duck = G(RSTATE.ducked ? (id === 'six' ? 0.5 : 0.3) : 1, c.out);
    c.tone = F('lowpass', id === 'smooth' ? 4200 : (id === 'six' ? 9000 : 16000), 0.5, c.duck);
    c.dry = G(0.5, c.tone);
    c.verb = G(id === 'classical' ? 0.9 : 0.6, N.rverb);
    c.filt = F('lowpass', 18000, 1.2, c.dry); c.pump = G(1, c.filt);
    c.dly = G(1); c.dl = ctx.createDelay(2); c.dl.delayTime.value = 0.35;
    c.fb = G(0.32); c.dlp = F('lowpass', 2800, 0.7); c.dret = G(0.45, c.dry);
    c.dly.connect(c.dl); c.dl.connect(c.dlp); c.dlp.connect(c.fb); c.fb.connect(c.dl); c.dlp.connect(c.dret);
    c.nodes.push(c.out, c.duck, c.tone, c.dry, c.verb, c.filt, c.pump, c.dly, c.dl, c.fb, c.dlp, c.dret);
    if (id === 'smooth') {
      var cr = NS('crackle'), cg = G(0.35, c.tone), hs = NS('pink'), hf = F('highpass', 2500, 0.5), hg = G(0.012, c.tone);
      cr.connect(cg); hs.connect(hf); hf.connect(hg);
      c.srcs.push(cr, hs); c.nodes.push(cg, hf, hg);
    }
    for (var i = 0; i < c.srcs.length; i++) c.srcs[i].start(t, Math.random() * 2);
    c.out.gain.setValueAtTime(0, t); c.out.gain.linearRampToValueAtTime(1, t + 0.35);
    return c;
  }
  function freeChain(c) {
    if (!c) return;
    var t = ctx.currentTime, i;
    try { c.out.gain.cancelScheduledValues(t); c.out.gain.setValueAtTime(c.out.gain.value, t); c.out.gain.linearRampToValueAtTime(0, t + 0.08); } catch (e) { /* ignore */ }
    for (i = 0; i < c.srcs.length; i++) { try { c.srcs[i].stop(t + 0.12); } catch (e2) { /* ignore */ } }
    setTimeout(function () { for (var j = 0; j < c.srcs.length; j++) dc(c.srcs[j]); for (j = 0; j < c.nodes.length; j++) dc(c.nodes[j]); }, 3000);
  }
  function setSongFx(s) {
    if (!RS.chain) return;
    try { RS.chain.dl.delayTime.setValueAtTime(clamp(s.sd * 3, 0.05, 1.9), ctx.currentTime); } catch (e) { /* ignore */ }
  }
  function syncStation(ta) {
    var st = RS.st, s = advance(st, ta + st.offset);
    RS.song = s;
    RS.songStartAbs = st.segStart + st.gap - st.offset;
    RS.step = ta <= RS.songStartAbs ? 0 : Math.ceil((ta - RS.songStartAbs) / s.sd);
    setSongFx(s);
  }
  function stopStation() {
    var c = RS.chain;
    RS.live = false; RS.chain = null; RS.pendingDJ = null;
    if (c) freeChain(c);
  }
  function startStation() {
    stopStation();
    if (!ok || RSTATE.idx < 0 || !RSTATE.on) return;
    RS.st = STN[RSTATE.idx];
    RS.chain = makeChain(RS.st.def.id);
    var ta = ctx.currentTime + 0.25;
    syncStation(ta);
    if (RS.songStartAbs - ta > 1.0) GEN[RS.st.def.id].sting(RS.chain, ta + 0.05);
    RS.talkNext = ctx.currentTime + 1.4;
    RS.live = true;
  }
  function djText(st, prev, next) {
    var ids = IDS[st.def.id], line = (ids ? rpick(Math.random, ids) : '{S}.').replace('{S}', st.def.say), r = Math.random();
    if (prev && r < 0.4) line = 'That was ' + prev.title + ', by ' + prev.artist + '. ' + line;
    else if (next && r < 0.7) line = line + ' Up next, ' + next.title + ', from ' + next.artist + '.';
    return line;
  }
  function nextSegment() {
    var st = RS.st, old = RS.song, endAbs = RS.songStartAbs + old.len;
    st.segStart += st.gap + old.len; st.songIdx++; st.song = null;
    var s = stSong(st);
    RS.song = s; RS.step = 0; RS.songStartAbs = endAbs + st.gap;
    setSongFx(s);
    var now = ctx.currentTime;
    if (endAbs + 0.1 > now - 0.5) GEN[st.def.id].sting(RS.chain, Math.max(now + 0.02, endAbs + 0.1));
    if (st.def.id !== 'six' && Math.random() < 0.5 && speechOK()) RS.pendingDJ = { at: endAbs + 1.2, text: djText(st, old, s), si: st.i };
    fireChange();
  }
  function hostSay(text, cb) {
    RS.host = 1 - RS.host;
    return HS.say(text, { channel: 'radio', voice: RS.host ? 'female' : 'male', rate: 1.03, pitch: RS.host ? 1.06 : 0.9, volume: 1, _station: RSTATE.idx, _cb: cb });
  }
  function talkLine() {
    if (RSTATE.news.length) {
      var n = RSTATE.news.shift().replace(/[.!\s]+$/, '');
      return rpick(Math.random, NEWS_IN) + n + '.' + rpick(Math.random, NEWS_OUT);
    }
    RS.talkCount++;
    if (RS.talkCount % 5 === 0) return 'You are listening to ' + SDEF[0].say + '. Talk, traffic, and complaining.';
    if (!RSTATE.talkBag.length) {
      RSTATE.talkBag = TALK.slice();
      for (var i = RSTATE.talkBag.length - 1; i > 0; i--) { var j = (Math.random() * (i + 1)) | 0, tmp = RSTATE.talkBag[i]; RSTATE.talkBag[i] = RSTATE.talkBag[j]; RSTATE.talkBag[j] = tmp; }
    }
    return RSTATE.talkBag.pop();
  }
  function talkTick(now) {
    if (now < RS.talkNext) return;
    if (SP.cur && SP.cur.ch === 'radio') return;
    if (speechOK()) {
      RS.talkNext = now + 45;
      var h = hostSay(talkLine(), function () { if (ok) RS.talkNext = ctx.currentTime + rnd(1.0, 2.4); });
      if (h.done) RS.talkNext = now + 6;
    } else {
      newsSting(RS.chain, now + 0.05);
      RS.talkNext = now + rnd(14, 22);
    }
  }
  function radioSched(now, hz) {
    if (!RS.live || !RS.chain) return;
    var s = RS.song, id = RS.st.def.id, g = GEN[id], guard = 0;
    if (RS.songStartAbs + RS.step * s.sd < now - 0.25) { syncStation(now + 0.05); s = RS.song; }
    while (guard++ < 96) {
      if (RS.step >= s.steps) { nextSegment(); s = RS.song; continue; }
      var t = RS.songStartAbs + RS.step * s.sd;
      if (t >= hz) break;
      g.play(s, RS.step, t, RS.chain);
      RS.step++;
    }
    if (RS.pendingDJ && now >= RS.pendingDJ.at) {
      var p = RS.pendingDJ; RS.pendingDJ = null;
      if (p.si === RSTATE.idx) hostSay(p.text, null);
    }
    if (id === 'six') talkTick(now);
  }
  function staticBurst() {
    if (!ok || !RSTATE.on) return;
    var v = mv(N.rstatic), t = ctx.currentTime;
    hiss(v, { t: t, a: 0.01, hold: 0.2, d: 0.08, g: 0.35, ft: 'bandpass', ff: rnd(500, 1500), ff1: rnd(2000, 4000), fsw: 0.28, fq: 0.8 });
    hiss(v, { t: t, a: 0.005, hold: 0.22, d: 0.05, g: 0.1, ft: 'highpass', ff: 3000 });
    tone(v, { t: t + 0.03, f: rnd(900, 1800), f1: rnd(1900, 3200), glide: 0.22, a: 0.01, hold: 0.15, d: 0.05, g: 0.02 });
    crackle(v, { t: t, d: 0.28, n: 10, ff: 2000, fq: 0.5, g: 0.3, pow: 1 });
    seal(v);
  }
  function radioOn(b) {
    if (b === RSTATE.on) return;
    RSTATE.on = b;
    if (b && RSTATE.idx < 0 && !RSTATE.userOff) { RSTATE.idx = (Math.random() * STN.length) | 0; HS.radio.index = RSTATE.idx; fireChange(); }
    if (!ok) return;
    sp(N.radioOn.gain, b ? 1 : 0, b ? 0.1 : 0.15);
    if (b) { if (RSTATE.idx >= 0) startStation(); }
    else {
      speechCancelChannel('radio');
      setTimeout(function () { if (!RSTATE.on) stopStation(); }, 700);
    }
  }
  function radioSet(i) {
    var n = STN.length;
    i = Math.round(fin(+i, -1));
    if (i < 0) {
      RSTATE.userOff = true;
      if (RSTATE.idx === -1) return;
      RSTATE.idx = -1; HS.radio.index = -1;
      if (ok) { speechCancelChannel('radio'); stopStation(); }
      fireChange();
      return;
    }
    i = ((i % n) + n) % n;
    RSTATE.idx = i; HS.radio.index = i;
    if (ok) {
      speechCancelChannel('radio');
      staticBurst();
      startStation();
    }
    fireChange();
  }

  HS.radio = {
    stations: PUB,
    index: -1,
    onChange: null,
    on: function (b) { try { radioOn(!!b); } catch (e) { /* ignore */ } },
    set: function (i) { try { radioSet(i); } catch (e) { /* ignore */ } },
    next: function () { try { radioSet(RSTATE.idx < 0 ? 0 : RSTATE.idx + 1); } catch (e) { /* ignore */ } },
    prev: function () { try { radioSet(RSTATE.idx < 0 ? STN.length - 1 : RSTATE.idx - 1); } catch (e) { /* ignore */ } },
    nowPlaying: function () {
      try { return nowPlaying(); } catch (e) { return { station: '', freq: '', title: '', artist: '', genre: '', color: '#888888', index: RSTATE.idx }; }
    },
    pushNews: function (text) {
      if (text == null || text === '') return;
      RSTATE.news.push(String(text).slice(0, 200));
      while (RSTATE.news.length > 6) RSTATE.news.shift();
    },
    isOn: function () { return RSTATE.on; }
  };

  function onReady() {
    var el = (nowMs() - T0) / 1000 - ctx.currentTime;
    for (var i = 0; i < STN.length; i++) STN[i].offset += el;
    scheds.push({ dead: false, sched: function (now, hz) { try { radioSched(now, hz); } catch (e) { if (W.console && W.console.warn) W.console.warn('HSAudio radio', e); stopStation(); } } });
    if (underwater) HS.setUnderwater(true);
    if (interiorAmt) HS.setInterior(interiorAmt);
    if (RSTATE.on) { sp(N.radioOn.gain, 1, 0.2); if (RSTATE.idx >= 0) startStation(); }
  }
})();
