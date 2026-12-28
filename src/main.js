// Alur permainan: menu, kamera, kalibrasi, lari, selesai.
import { World, LANE } from './world.js';
import { Body } from './body.js';

const $ = id => document.getElementById(id);
const POSE = new URL('pose/', document.baseURI).href; // isi folder public/pose
const FIELDS = ['kid', 'speed', 'dur', 'sens', 'sound'];
const ICON = {
  putri: 'M12 2l3 6.500 7 .800-5.200 4.800 1.400 7L12 17.600 5.800 21.100l1.400-7L2 9.300l7-.800z',
  robot: 'M14 1.500 4.500 13.500h6L9 22.500l10.500-13h-6.300z',
};
const world = new World($('view'));
const body = new Body();
const G = {
  mode: 'menu', hero: 'putri', cam: false, dist: 0, dx: 0, speed: 0, x: 0, y: 0, lane: 0,
  jumpAt: -9, stumble: 0, stars: 0, arms: [0, 0], t: 0, paused: false, length: 400, lazy: 0,
};

/* ---------- simpan pilihan ---------- */
const prefs = () => ({ hero: G.hero, ...Object.fromEntries(FIELDS.map(f => [f, f === 'sound' ? $(f).checked : $(f).value])) });
function applyPrefs(p) {
  for (const f of FIELDS) if (p?.[f] !== undefined) f === 'sound' ? $(f).checked = !!p[f] : $(f).value = p[f];
  setHero(p?.hero === 'robot' ? 'robot' : 'putri');
}
const save = () => { try { localStorage.setItem('ayo-lari', JSON.stringify(prefs())); } catch {} };
FIELDS.forEach(f => $(f).addEventListener('input', save));

function setHero(h) {
  G.hero = h; document.documentElement.dataset.hero = h;
  document.querySelectorAll('.pick button').forEach(b => b.setAttribute('aria-pressed', b.dataset.hero === h));
  $('iconPath').setAttribute('d', ICON[h]); world.setTheme(h); world.length = 400;
}
document.querySelectorAll('.pick button').forEach(b => b.addEventListener('click', () => { setHero(b.dataset.hero); save(); blip(660); }));

/* ---------- suara ---------- */
let ac, bus, tune;
function audio() {
  if (!ac) { try { ac = new AudioContext(); bus = ac.createGain(); bus.gain.value = 0.5; bus.connect(ac.destination); } catch { return; } }
  ac.resume?.();
}
function note(f, at = 0, len = 0.18, type = 'triangle', vol = 0.25) {
  if (!ac || !$('sound').checked) return;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
  o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.001, t + len);
  o.connect(g).connect(bus); o.start(t); o.stop(t + len + 0.02);
}
const blip = f => { audio(); note(f); };
const C = [523, 587, 659, 784, 880, 1047];
const LEAD = [0, 2, 3, 2, 4, 3, 2, -1, 1, 2, 3, 1, 0, 2, 0, -1, 3, 4, 5, 4, 3, 2, 3, -1, 2, 1, 2, 3, 1, 0, 0, -1];
const BASS = [131, 175, 196, 131];
function music(on) {
  clearInterval(tune); if (!on) return; let i = 0;
  tune = setInterval(() => {
    if (G.paused || document.hidden) return;
    const n = LEAD[i % 32]; if (n >= 0) note(C[n], 0, 0.2, 'triangle', 0.07);
    if (i % 4 === 0) note(BASS[(i >> 3) % 4], 0, 0.3, 'sine', 0.2); i++;
  }, 210);
}
let voice = null;
const findVoice = () => { try { voice = speechSynthesis.getVoices().find(v => /^(id|in)\b/i.test(v.lang)) || null; } catch {} };
findVoice(); try { speechSynthesis.addEventListener('voiceschanged', findVoice); } catch {}
function say(text) { // hanya bila ada suara bahasa Indonesia di perangkat
  if (!voice || !$('sound').checked) return;
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.voice = voice; u.lang = voice.lang; u.pitch = 1.25; u.rate = 1.05; speechSynthesis.speak(u); } catch {}
}

/* ---------- tulisan besar ---------- */
let cueUntil = 0;
function cue(text, secs = 0.9, speak = true) {
  const c = $('cue'); c.textContent = text; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop');
  cueUntil = G.t + secs; if (speak && text) say(text);
}
const kid = () => $('kid').value.trim();
const praise = () => { const w = ['Hebat!', 'Keren!', 'Mantap!', 'Asyik!'][Math.random() * 4 | 0]; return w; };

/* ---------- lintasan ---------- */
function makeCourse(base, secs) {
  const length = base * 0.85 * secs, items = [], gap = base * 2.6;
  const line = (d, lane, n = 4) => { for (let i = 0; i < n; i++) items.push({ type: 'star', d: d + i * 1.8, lane }); };
  // Perkenalan: tengah, kanan, kiri, lalu lompat.
  const intro = [['line', 0], ['line', 1], ['line', -1], ['hurdle'], ['line', 0], ['block', 0]];
  let d = base * 2.2, i = 0, last = '';
  while (d < length - base * 1.8) {
    let [kind, lane] = intro[i] || [];
    if (!kind) {
      const r = Math.random(); kind = r < 0.36 ? 'hurdle' : r < 0.72 ? 'block' : 'line';
      if (kind === last && kind !== 'line' && Math.random() < 0.6) kind = 'line';
      lane = (Math.random() * 3 | 0) - 1;
    }
    if (kind === 'hurdle') { items.push({ type: 'hurdle', d }); for (let k = -1; k < 2; k++) items.push({ type: 'star', d: d + k * 1.1, lane: 0, up: k ? 1 : 1.5, wide: true }); }
    else if (kind === 'block') { const free = lane === 0 ? (Math.random() < 0.5 ? -1 : 1) : 0; items.push({ type: 'block', d, lane }); line(d - 1.8, free, 3); }
    else line(d - 3, lane, 4);
    last = kind; i++; d += gap;
  }
  items.push({ type: 'arch', d: length });
  return { items, length };
}

/* ---------- mulai dan selesai ---------- */
const show = (...ids) => ['menu', 'hud', 'end'].forEach(i => { $(i).hidden = !ids.includes(i); });
function startRun() {
  const base = +$('speed').value; body.sens = +$('sens').value;
  const c = makeCourse(base, +$('dur').value); world.build(c.items, c.length);
  Object.assign(G, { mode: 'run', base, length: c.length, dist: 0, dx: 0, speed: 0, x: 0, y: 0, lane: 0, jumpAt: -9, stumble: 0, stars: 0, paused: false, lazy: 0, hold: 2.6 });
  $('count').textContent = '0'; $('bar').style.width = '0'; show('hud'); $('hud').classList.remove('cal');
  for (const id of ['starBox', 'road']) $(id).hidden = false;
  $('calib').hidden = true; $('pip').hidden = $('steps').hidden = !G.cam;
  cue(kid() ? `Ayo ${kid()}!` : 'Ayo mulai!', 2.2); music(true);
}
function finish() {
  G.mode = 'done'; G.paused = false; music(false); $('cue').textContent = ''; G.doneAt = G.t; body.handsSince = null;
  [0, 2, 3, 5, 3, 5].forEach((n, i) => note(C[n], i * 0.14, 0.3, 'triangle', 0.25));
  $('endTitle').textContent = kid() ? `Hore, ${kid()} sampai!` : 'Hore, sampai!';
  $('endText').textContent = `Dapat ${G.stars} ${G.hero === 'putri' ? 'bintang' : 'petir'}. ${G.cam ? 'Minum dulu, lalu angkat dua tangan untuk main lagi.' : 'Mau coba lagi?'}`;
  say($('endTitle').textContent); $('hud').hidden = true; $('end').hidden = false; $('again').focus({ preventScroll: true });
}
function toMenu() {
  G.mode = 'menu'; G.dx = G.dist = G.x = G.y = 0; G.arms = [0, 0]; music(false); stopCam(); world.build([], 400); show('menu'); $('cue').textContent = '';
}
$('quit').onclick = $('home').onclick = toMenu;
$('again').onclick = () => { audio(); startRun(); };
$('goKey').onclick = () => { audio(); $('msg').hidden = true; G.cam = false; startRun(); };

/* ---------- kamera ---------- */
let landmarker = null, stream = null, loading = null, camToken = 0;
const vid = $('vid'), ctx = $('cam').getContext('2d');
async function grab(url, onBytes) {
  const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status);
  const parts = [], rd = r.body.getReader();
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); onBytes(value.length); }
  return new Uint8Array(await new Blob(parts).arrayBuffer());
}
function loadPose() {
  return loading ??= (async () => {
    const total = 20532558; let got = 0;
    const step = n => { got += n; if (G.mode === 'load') { $('calBar').style.width = Math.min(100, got / total * 100) + '%'; } };
    const [vision, model] = await Promise.all([import('@mediapipe/tasks-vision'), grab(POSE + 'pose_landmarker_lite.bin', step), grab(POSE + 'vision_wasm_internal.wasm', step)]);
    const files = { wasmLoaderPath: POSE + 'vision_wasm_internal.js', wasmBinaryPath: POSE + 'vision_wasm_internal.wasm' };
    const opt = d => ({ baseOptions: { modelAssetBuffer: model.slice(), delegate: d }, runningMode: 'VIDEO', numPoses: 2, minPoseDetectionConfidence: 0.5, minTrackingConfidence: 0.5 });
    try { landmarker = await vision.PoseLandmarker.createFromOptions(files, opt('GPU')); }
    catch (e) { console.warn('GPU tidak tersedia, memakai CPU', e); landmarker = await vision.PoseLandmarker.createFromOptions(files, opt('CPU')); }
  })().catch(e => { loading = null; throw e; });
}
function stopCam() { camToken++; stream?.getTracks().forEach(t => t.stop()); stream = null; vid.srcObject = null; G.cam = false; }
function fail(text) { toMenu(); $('msg').textContent = text; $('msg').hidden = false; }

$('goCam').onclick = async () => {
  audio(); $('msg').hidden = true; save(); stopCam(); const me = ++camToken;
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error(), { name: 'NotAllowedError' });
    const s = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 }, facingMode: 'user' }, audio: false });
    if (me !== camToken) return s.getTracks().forEach(t => t.stop());
    stream = s; vid.srcObject = s; await vid.play();
  } catch (e) {
    if (me !== camToken) return;
    return fail(e.name === 'NotFoundError' ? 'Kamera tidak ditemukan. Colokkan webcam, atau coba dengan keyboard dulu.'
      : e.name === 'NotReadableError' ? 'Kamera sedang dipakai aplikasi lain. Tutup dulu, lalu tekan lagi.'
      : 'Kamera belum diizinkan. Kalau barusan sudah diizinkan, tekan tombolnya sekali lagi. Kalau tetap tidak bisa, buka halaman ini di Chrome laptop.');
  }
  G.cam = true; G.mode = 'load'; show('hud'); $('hud').classList.add('cal'); $('pip').hidden = false; $('steps').hidden = true;
  $('starBox').hidden = $('road').hidden = true; $('calib').hidden = false; $('calBar').style.width = '0';
  $('calText').textContent = 'Menyiapkan kamera (sekali saja, sekitar 20 MB)';
  try { await loadPose(); } catch (e) { console.error(e); if (me === camToken) fail('Pembaca gerakan gagal dimuat. Cek internet, lalu coba lagi.'); return; }
  if (me !== camToken) return;
  body.reset(); G.mode = 'cal'; $('calBar').style.width = '0'; say('Berdiri di tengah, ya');
};

const BONES = [[11, 12], [11, 23], [12, 24], [23, 24], [11, 13], [13, 15], [12, 14], [14, 16], [23, 25], [25, 27], [24, 26], [26, 28]];
let lastFrame = -1;
function readCamera(now) {
  if (!stream || vid.readyState < 2) return;
  const cv = $('cam'), W = cv.width, H = Math.round(W * vid.videoHeight / vid.videoWidth) || 360; if (cv.height !== H) cv.height = H;
  if (vid.currentTime === lastFrame) return; lastFrame = vid.currentTime;
  ctx.save(); ctx.translate(W, 0); ctx.scale(-1, 1); ctx.drawImage(vid, 0, 0, W, H); ctx.restore();
  if (!landmarker || G.mode === 'load') return;
  const aspect = vid.videoWidth / vid.videoHeight;
  const res = landmarker.detectForVideo(vid, now * 1000), found = body.pick(res.landmarks, aspect), m = found?.m || null;
  if (body.cal) { // garis batas jalur
    const go = 0.8 / body.sens * body.cal.torso; ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.setLineDash([12, 10]);
    const L = (body.cal.x - go) / aspect * W, R = (body.cal.x + go) / aspect * W;
    ctx.fillStyle = 'rgba(255,212,94,.35)'; body.lane < 0 ? ctx.fillRect(0, 0, L, H) : body.lane > 0 ? ctx.fillRect(R, 0, W - R, H) : ctx.fillRect(L, 0, R - L, H);
    for (const x of [L, R]) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); } ctx.setLineDash([]);
  }
  if (found) {
    const q = i => [(1 - found.lm[i].x) * W, found.lm[i].y * H]; ctx.lineCap = 'round';
    for (const [w, c] of [[13, '#fff'], [7, '#ff5d7a']]) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); for (const [a, b] of BONES) { ctx.moveTo(...q(a)); ctx.lineTo(...q(b)); } ctx.stroke(); }
  }
  if (G.mode === 'cal') {
    const p = body.calibrate(m && m.kneesOk ? m : null, now);
    $('calBar').style.width = p * 100 + '%';
    $('calText').textContent = !m ? 'Berdiri di tengah, ya' : !m.kneesOk ? 'Mundur sedikit, lututmu belum terlihat' : 'Bagus! Diam sebentar…';
    if (body.cal) startRun();
    return;
  }
  const r = body.update(m, now);
  if (G.mode === 'run') { G.lane = body.lane; if (r.jump) jump(); G.arms = m ? [m.armL, m.armR] : [0, 0]; $('runBar').style.width = body.run * 100 + '%'; }
  if (G.mode === 'done' && G.t - G.doneAt > 2.5 && body.handsHeld(now) > 0.9) startRun();
}

/* ---------- kontrol ---------- */
function jump() { if (G.mode !== 'run' || G.paused || G.t - G.jumpAt < 0.9) return; G.jumpAt = G.t; note(420, 0, 0.12, 'sine', 0.25); note(640, 0.07, 0.18, 'sine', 0.25); }
const move = d => { if (G.mode === 'run' && !G.cam) G.lane = Math.max(-1, Math.min(1, G.lane + d)); };
addEventListener('keydown', e => {
  if (e.key === 'Escape' && G.mode !== 'menu') return toMenu();
  if (G.mode !== 'run') return;
  const a = { ArrowLeft: () => move(-1), a: () => move(-1), ArrowRight: () => move(1), d: () => move(1), ArrowUp: jump, w: jump, ' ': jump }[e.key];
  if (a) { e.preventDefault(); if (!e.repeat) a(); }
});
let sx, sy;
$('view').addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; });
$('view').addEventListener('pointerup', e => { const x = e.clientX - sx, y = e.clientY - sy; if (Math.max(Math.abs(x), Math.abs(y)) < 24 || (y < 0 && -y > Math.abs(x))) jump(); else if (Math.abs(x) > Math.abs(y)) move(Math.sign(x)); });

/* ---------- satu langkah permainan ---------- */
const JUMP = 0.95;
function step(dt) {
  G.t += dt;
  if (G.mode === 'run') {
    if (G.cam && body.lost(performance.now() / 1000)) { if (!G.paused) { G.paused = true; cue('Kamu di mana?', 1e9); } G.dx = 0; return; }
    if (G.paused) { G.paused = false; cue('Lanjut!', 1); }
    const run = G.cam ? body.run : 0.8;
    G.hold = Math.max(0, G.hold - dt); G.stumble = Math.max(0, G.stumble - dt);
    const target = G.hold > 1.2 ? 0 : G.base * (0.6 + 0.4 * run) * (G.stumble > 0 ? 0.45 : 1);
    G.speed += (target - G.speed) * Math.min(1, dt * 4); G.dx = G.speed * dt; G.dist += G.dx;
    G.x += (G.lane * LANE - G.x) * Math.min(1, dt * 10);
    const a = (G.t - G.jumpAt) / JUMP; G.y = a < 1 ? 4 * 2.1 * a * (1 - a) : 0;
    G.lazy = run < 0.2 ? G.lazy + dt : 0;
    if (G.cam && G.lazy > 5 && G.t > cueUntil) { cue('Lari di tempat!', 1.4); G.lazy = 0; }

    for (const it of world.items) {
      const ahead = it.d - G.dist; if (it.done || ahead > G.speed * 1.7 + 2) continue;
      if (it.type === 'star') {
        if (Math.abs(ahead) < 0.8 && (it.wide || Math.abs(it.lane * LANE - G.x) < 1.2) && (!it.up || G.y > 0.5)) {
          it.done = it.got = true; G.stars++; $('count').textContent = G.stars; note(C[G.stars % 6], 0, 0.16, 'triangle', 0.2); world.burst(5, it.wide ? G.x : it.lane * LANE, 1.4 + (it.up || 0), 0, 2.5);
        } else if (ahead < -1.5) it.done = true;
      } else if (it.type === 'hurdle') {
        if (!it.told && ahead < G.speed * 1.25 + 1) { it.told = true; cue('Lompat!', 0.9); }
        if (ahead < -G.speed * 0.1) { it.done = true; G.t - G.jumpAt < 1.1 ? win() : bump(); }
      } else if (it.type === 'block') {
        const inWay = Math.abs(it.lane * LANE - G.x) < 1.3;
        if (!it.told && ahead < G.speed * 1.6 + 1) { it.told = true; if (it.lane === G.lane) { it.warned = true; cue(it.lane === 0 ? 'Geser!' : 'Ke tengah!', 1); } }
        if (ahead < 0.9) { it.done = true; inWay ? bump() : it.warned && win(); }
      } else if (ahead < 0) { it.done = true; world.burst(90, 0, 3, -2, 7); finish(); }
    }
    $('bar').style.width = Math.min(100, G.dist / G.length * 100) + '%';
  } else { G.dx = 0; G.y = 0; G.x += (0 - G.x) * Math.min(1, dt * 5); }
  if (G.t > cueUntil && $('cue').textContent) $('cue').textContent = '';
  if (G.mode === 'done' && Math.random() < dt * 2.5) world.burst(12, (Math.random() - 0.5) * 6, 3.5, -1, 4);
}
function win() { cue(praise(), 0.8); world.burst(26, G.x, 1.6, 0, 5); }
function bump() { G.stumble = 1; cue('Ups! Ayo lagi', 0.9); note(180, 0, 0.2, 'sine', 0.35); note(130, 0.1, 0.25, 'sine', 0.3); }

const draw = (dt, snap) => world.update(dt, G.t, { ...G, mode: G.mode === 'load' || G.mode === 'cal' ? 'menu' : G.mode, wide: innerWidth > innerHeight, snap });
let last = 0;
function frame(ms) {
  const dt = Math.min(0.05, (ms - last) / 1000 || 0.016); last = ms;
  readCamera(performance.now() / 1000); step(dt); draw(dt);
}

function boot() {
  let p = null;
  try { p = JSON.parse(localStorage.getItem('ayo-lari')); } catch {}
  applyPrefs(p); world.build([], 400); draw(0.016, true); world.renderer.setAnimationLoop(frame);
}
window.ayoLari = { G, body, world, step, draw, startRun }; // untuk pengujian dari konsol
boot();
