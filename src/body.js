// Mengubah titik tubuh MediaPipe menjadi aksi game: geser, lompat, lari, angkat tangan.
// Semua jarak dihitung relatif terhadap panjang torso, jadi cocok untuk anak kecil maupun orang dewasa.

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

// Ringkas 33 titik menjadi ukuran yang dipakai game. x sudah dicerminkan.
export function measure(lm, aspect) {
  const p = i => ({ x: (1 - lm[i].x) * aspect, y: lm[i].y, v: lm[i].visibility ?? 1 });
  const shL = p(11), shR = p(12), hipL = p(23), hipR = p(24), knL = p(25), knR = p(26);
  const wrL = p(15), wrR = p(16), nose = p(0);
  const sh = mid(shL, shR), hip = mid(hipL, hipR);
  const torso = Math.hypot(sh.x - hip.x, sh.y - hip.y);
  const inFrame = q => q.v > 0.5 && q.y < 1.02 && q.y > -0.02;
  const armAngle = (s, w) => Math.atan2(Math.abs(w.x - s.x), w.y - s.y); // 0 = turun, PI = ke atas
  return {
    x: (sh.x + hip.x) / 2,
    y: (sh.y + hip.y) / 2,
    torso,
    knee: knL.y - knR.y,
    ok: torso > 0.07 && [shL, shR, hipL, hipR].every(inFrame),
    kneesOk: inFrame(knL) && inFrame(knR),
    armL: wrL.v > 0.4 ? armAngle(shL, wrL) : 0,
    armR: wrR.v > 0.4 ? armAngle(shR, wrR) : 0,
    handsUp: wrL.v > 0.4 && wrR.v > 0.4 && wrL.y < nose.y && wrR.y < nose.y,
  };
}

export class Body {
  constructor() {
    this.sens = 1;            // >1 = lebih peka
    this.reset();
  }

  reset() {
    this.cal = null; this.hold = []; this.lane = 0; this.run = 0; this.steps = [];
    this.side = 0; this.armed = true; this.lastJump = -9; this.highSince = null;
    this.prev = null; this.lastSeen = -9; this.handsSince = null; this.m = null;
  }

  // Dari beberapa orang di kamera, pilih anak yang sedang dikunci (atau yang paling tengah).
  pick(people, aspect) {
    const list = people.map(lm => ({ lm, m: measure(lm, aspect) })).filter(o => o.m.ok);
    if (!list.length) return null;
    const cx = this.prev ? this.prev.x : aspect / 2;
    const size = this.cal ? this.cal.torso : 0;
    const cost = o => Math.abs(o.m.x - cx) + (size ? Math.abs(o.m.torso - size) * 1.5 : 0);
    return list.sort((a, b) => cost(a) - cost(b))[0];
  }

  // Panggil terus selama kalibrasi; hasil 0..1, selesai saat 1.
  calibrate(m, t, seconds = 2.2) {
    if (!m) { this.hold = []; return 0; }
    this.prev = m; this.lastSeen = t;
    this.hold.push({ t, m });
    const xs = this.hold.map(h => h.m.x), ys = this.hold.map(h => h.m.y);
    const spread = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
    if (spread > m.torso * 0.45) { this.hold = this.hold.slice(-3); return 0; }
    const p = (t - this.hold[0].t) / seconds;
    if (p >= 1) {
      const med = k => { const a = this.hold.map(h => h.m[k]).sort((x, y) => x - y); return a[a.length >> 1]; };
      this.cal = { x: med('x'), y: med('y'), torso: med('torso') };
      this.hold = [];
    }
    return clamp(p, 0, 1);
  }

  // Satu frame kamera. Mengembalikan { jump } dan memperbarui lane, run, m.
  update(m, t) {
    if (!m || !this.cal) { this.run *= 0.9; return { jump: false }; }
    const c = this.cal, prev = this.prev || m;
    const dt = clamp(t - this.lastSeen, 0.001, 0.25);
    this.lastSeen = t;
    const s = { ...m, x: prev.x + (m.x - prev.x) * 0.65, y: prev.y + (m.y - prev.y) * 0.75 };
    this.prev = s; this.m = m;

    // Geser: posisi badan menentukan jalur, dengan jarak kembali yang lebih kecil agar tidak bergetar.
    const dx = (s.x - c.x) / c.torso, go = 0.8 / this.sens, back = 0.45 / this.sens;
    if (this.lane === 0) this.lane = dx > go ? 1 : dx < -go ? -1 : 0;
    else if (dx * this.lane < -go) this.lane = -this.lane;
    else if (dx * this.lane < back) this.lane = 0;

    // Lompat: badan naik cukup tinggi dan cukup cepat.
    const up = (c.y - s.y) / c.torso, vel = (prev.y - s.y) / dt / c.torso;
    const need = 0.22 / this.sens;
    let jump = false;
    if (this.armed && up > need && vel > 0.5 && t - this.lastJump > 0.55) {
      jump = true; this.armed = false; this.lastJump = t;
    }
    if (up < need * 0.6) { this.armed = true; this.highSince = null; }
    else this.highSince ??= t;
    // Garis dasar ikut pelan-pelan saat anak maju atau mundur.
    const stuck = this.highSince !== null && t - this.highSince > 1.1;
    if (up < need * 0.6 || stuck) c.y += (s.y - c.y) * clamp(dt / (stuck ? 0.4 : 1.4), 0, 1);
    c.torso += (m.torso - c.torso) * clamp(dt / 4, 0, 1);

    // Lari di tempat: lutut kiri dan kanan naik bergantian.
    if (m.kneesOk) {
      const k = m.knee / c.torso, lim = 0.09 / this.sens;
      const side = k > lim ? 1 : k < -lim ? -1 : 0;
      if (side && side !== this.side) { this.side = side; this.steps.push(t); }
      this.steps = this.steps.filter(x => t - x < 1.6);
      const target = clamp((this.steps.length - 1) / 4, 0, 1);
      this.run += (target - this.run) * clamp(dt * 5, 0, 1);
    } else this.run += (0.5 - this.run) * clamp(dt * 3, 0, 1);

    this.handsSince = m.handsUp ? this.handsSince ?? t : null;
    return { jump };
  }

  handsHeld(t) { return this.handsSince === null ? 0 : t - this.handsSince; }
  lost(t) { return t - this.lastSeen > 1.2; }
}
