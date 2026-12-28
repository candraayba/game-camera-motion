// Simulasi pose 20 detik untuk menjaga deteksi gerakan. Jalankan: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { Body, measure } from '../src/body.js';

const T = 0.2; // panjang torso di layar
function play({ fps = 30, run = 0, jumps = [], shift = () => 0 }) {
  const body = new Body(), lanes = [];
  const pose = (t, moving) => {
    const p = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.9 }));
    let up = moving && run ? Math.abs(Math.sin(t * run * Math.PI)) * 0.05 * T : 0;
    for (const j of jumps) { const u = (t - j) / 0.45; if (moving && u > 0 && u < 1) up += 2 * u * (1 - u) * T; }
    const y = 0.35 - up, dx = moving ? shift(t) * T : 0;
    const k = moving && run ? Math.sin(t * run * Math.PI) * 0.35 * T : 0;
    const set = (i, x, yy) => { p[i] = { x: 0.5 + (x * T - dx) / 1.333, y: yy, visibility: 0.9 }; }; // kamera belum dicerminkan
    set(0, 0, y - T / 2); set(11, 0.35, y); set(12, -0.35, y); set(23, 0.2, y + T); set(24, -0.2, y + T);
    set(25, 0.2, y + 1.9 * T - Math.max(0, k)); set(26, -0.2, y + 1.9 * T - Math.max(0, -k)); set(15, 0.5, y + T); set(16, -0.5, y + T);
    return measure(p, 1.333);
  };
  let t = 0, count = 0;
  while (!body.cal && t < 5) { t += 1 / fps; body.calibrate(pose(t, false), t); }
  assert.ok(body.cal, 'kalibrasi selesai');
  const start = t;
  while (t < start + 20) {
    t += 1 / fps;
    if (body.update(pose(t - start, true), t).jump) count++;
    if (body.lane !== (lanes.at(-1) ?? 0)) lanes.push(body.lane);
  }
  return { jumps: count, lanes, run: body.run };
}

for (const fps of [30, 15]) {
  test(`diam tidak memicu apa pun (${fps} fps)`, () => {
    const r = play({ fps }); assert.equal(r.jumps, 0); assert.deepEqual(r.lanes, []); assert.ok(r.run < 0.05);
  });
  test(`lari di tempat bukan lompat (${fps} fps)`, () => {
    const r = play({ fps, run: 3 }); assert.equal(r.jumps, 0); assert.ok(r.run > 0.8);
  });
  test(`lompat sambil lari terhitung semua (${fps} fps)`, () => {
    assert.equal(play({ fps, run: 3, jumps: [4, 6.5, 9, 11, 14] }).jumps, 5);
  });
  test(`geser kanan lalu kiri (${fps} fps)`, () => {
    const r = play({ fps, shift: t => (t > 3 && t < 6 ? 1.2 : t > 9 && t < 12 ? -1.2 : 0) });
    assert.deepEqual(r.lanes, [1, 0, -1, 0]);
  });
}
