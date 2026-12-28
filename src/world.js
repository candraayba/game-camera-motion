// Dunia 3D: karakter, lintasan, rintangan, pemandangan. Semua bentuk dibuat dari kode.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Lengkungkan dunia ke bawah di kejauhan (bayangan tetap memakai versi asli).
const flat = THREE.ShaderChunk.project_vertex;
THREE.ShaderLib.depth.vertexShader = THREE.ShaderLib.depth.vertexShader.replace('#include <project_vertex>', flat);
THREE.ShaderChunk.project_vertex = flat.replace('gl_Position =', 'mvPosition.y -= mvPosition.z * mvPosition.z * 0.0011;\ngl_Position =');

export const LANE = 2.3;
const VIEW = 125;

export const THEMES = {
  putri: {
    sky: ['#4fa9d8', '#a9dcec', '#ffe3bd'], fog: '#ffe3bd', ground: '#8ccf6a', ground2: '#7cc25b',
    path: ['#fff3dc', '#ffe2c4'], line: '#f0b98d', edge: '#e8566f', sun: '#fff2d6',
  },
  robot: {
    sky: ['#2b62c9', '#5fb4ee', '#d3f3f4'], fog: '#d3f3f4', ground: '#58c3ba', ground2: '#4ab4ad',
    path: ['#e9eef6', '#d3dcea'], line: '#8fa3c4', edge: '#ff9f1c', sun: '#ffffff',
  },
};

const mats = new Map();
const mat = (color, o = {}) => {
  const k = color + JSON.stringify(o);
  if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color, roughness: 0.72, ...o }));
  return mats.get(k);
};
const geos = new Map();
const geo = (k, f) => { if (!geos.has(k)) geos.set(k, f()); return geos.get(k); };
const mesh = (g, m, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(g, typeof m === 'string' ? mat(m) : m);
  o.position.set(x, y, z); o.castShadow = true; return o;
};
const ball = (r, c, x, y, z, sx = 1, sy = 1, sz = 1) => {
  const o = mesh(geo('ball', () => new THREE.SphereGeometry(1, 24, 18)), c, x, y, z);
  o.scale.set(r * sx, r * sy, r * sz); return o;
};
const box = (w, h, d, c, x, y, z, r = 0.12) =>
  mesh(geo(`b${w},${h},${d},${r}`, () => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2))), c, x, y, z);
const cyl = (a, b, h, c, x, y, z, n = 20) =>
  mesh(geo(`c${a},${b},${h},${n}`, () => new THREE.CylinderGeometry(a, b, h, n)), c, x, y, z);
const pill = (r, h, c, x, y, z) =>
  mesh(geo(`p${r},${h}`, () => new THREE.CapsuleGeometry(r, h, 6, 14)), c, x, y, z);
const ring = (r, t, c, x, y, z) =>
  mesh(geo(`t${r},${t}`, () => new THREE.TorusGeometry(r, t, 10, 28)), c, x, y, z);
const group = (...kids) => { const g = new THREE.Group(); g.add(...kids); return g; };
const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };

/* ---------- karakter (menghadap +z) ---------- */
function princess() {
  const skin = '#d99a6c', hair = '#3a2230', dress = '#e8566f', trim = '#ffd45e', cream = '#fff3dc';
  const limb = (r, h, c, foot) => { // engsel di atas
    const g = group(pill(r, h, c, 0, -h / 2 - r * 0.4, 0));
    if (foot) g.add(ball(0.15, foot, 0, -h - r - 0.02, 0.06, 0.95, 0.7, 1.35));
    return g;
  };
  const legL = at(limb(0.1, 0.34, skin, trim), 0.17, 0.62, 0), legR = at(limb(0.1, 0.34, skin, trim), -0.17, 0.62, 0);
  const arm = () => group(ball(0.17, dress, 0, -0.02, 0), pill(0.08, 0.34, skin, 0, -0.28, 0), ball(0.1, skin, 0, -0.52, 0));
  const armL = at(arm(), 0.33, 1.28, 0), armR = at(arm(), -0.33, 1.28, 0);
  const skirt = group(
    cyl(0.24, 0.62, 0.68, dress, 0, 0.8, 0, 28), ring(0.6, 0.055, cream, 0, 0.47, 0), ring(0.27, 0.05, trim, 0, 1.12, 0));
  skirt.children[1].rotation.x = skirt.children[2].rotation.x = Math.PI / 2;
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; skirt.add(ball(0.055, trim, Math.sin(a) * 0.52, 0.68, Math.cos(a) * 0.52)); }
  const torso = pill(0.25, 0.2, dress, 0, 1.2, 0);
  const head = at(group(
    ball(0.52, skin, 0, 0, 0, 1, 0.94, 0.95),
    ball(0.56, hair, 0, 0.09, -0.09, 1.03, 0.98, 0.95),
    ball(0.2, hair, 0.3, 0.33, 0.32, 1.4, 0.7, 0.7), ball(0.2, hair, -0.3, 0.33, 0.32, 1.4, 0.7, 0.7),
    ball(0.07, '#2a1a22', 0.19, -0.04, 0.46, 0.8, 1.15, 0.5), ball(0.07, '#2a1a22', -0.19, -0.04, 0.46, 0.8, 1.15, 0.5),
    ball(0.02, '#ffffff', 0.21, 0, 0.5), ball(0.02, '#ffffff', -0.17, 0, 0.5),
    ball(0.08, '#ee8a78', 0.31, -0.17, 0.37, 1, 0.6, 0.4), ball(0.08, '#ee8a78', -0.31, -0.17, 0.37, 1, 0.6, 0.4),
  ), 0, 1.86, 0);
  const smile = mesh(geo('smile', () => new THREE.TorusGeometry(0.09, 0.018, 8, 16, Math.PI)), '#9c3b45', 0, -0.17, 0.48);
  smile.rotation.z = Math.PI; head.add(smile);
  const crown = at(group(cyl(0.27, 0.24, 0.14, mat(trim, { metalness: 0.35, roughness: 0.35 }), 0, 0, 0)), 0, 0.62, -0.04);
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * 6.283, c = cyl(0, 0.085, 0.2, mat(trim, { metalness: 0.35, roughness: 0.35 }), Math.sin(a) * 0.22, 0.15, Math.cos(a) * 0.22, 8);
    crown.add(c, ball(0.04, '#4fc3d9', Math.sin(a) * 0.22, 0.27, Math.cos(a) * 0.22));
  }
  head.add(crown);
  // Kepang panjang di punggung, terlihat saat berlari.
  const braid = at(new THREE.Group(), 0, 0, -0.5);
  for (let i = 0; i < 5; i++) braid.add(ball(0.17 - i * 0.017, hair, 0, -0.06 - i * 0.2, -0.05 - i * 0.03, 1.1, 0.8, 0.9));
  braid.add(ball(0.1, trim, 0, -1.06, -0.18), ball(0.1, hair, 0, -1.18, -0.2, 0.9, 1.2, 0.9));
  for (let i = 0; i < 3; i++) braid.add(ball(0.055, '#ffffff', i % 2 ? 0.1 : -0.1, -0.1 - i * 0.28, -0.2));
  head.add(braid);
  return { root: group(legL, legR, armL, armR, skirt, torso, head), legL, legR, armL, armR, head, tail: braid };
}

function robot() {
  const shell = mat('#f4f7fb', { roughness: 0.35 }), blue = mat('#2f6fe0', { roughness: 0.4 }), org = '#ff9f1c', dark = '#23324f';
  const glow = mat('#6ff3e4', { emissive: '#36e0cd', emissiveIntensity: 0.9 });
  const leg = () => group(cyl(0.08, 0.08, 0.4, dark, 0, -0.2, 0), ball(0.1, org, 0, -0.2, 0), box(0.27, 0.18, 0.4, blue, 0, -0.5, 0.05, 0.07));
  const arm = () => group(ball(0.14, org, 0, 0, 0), cyl(0.07, 0.07, 0.34, dark, 0, -0.22, 0), box(0.22, 0.26, 0.22, blue, 0, -0.46, 0, 0.08));
  const legL = at(leg(), 0.2, 0.6, 0), legR = at(leg(), -0.2, 0.6, 0);
  const armL = at(arm(), 0.5, 1.26, 0), armR = at(arm(), -0.5, 1.26, 0);
  const torso = group(box(0.82, 0.78, 0.6, shell, 0, 1, 0, 0.2), box(0.46, 0.3, 0.08, dark, 0, 1.06, 0.29, 0.04),
    ball(0.06, glow, -0.12, 1.06, 0.34), ball(0.06, org, 0.02, 1.06, 0.34), ball(0.06, '#ff5d5d', 0.16, 1.06, 0.34),
    box(0.56, 0.52, 0.24, blue, 0, 1.04, -0.38, 0.09), cyl(0.1, 0.13, 0.18, dark, 0.15, 0.72, -0.4), cyl(0.1, 0.13, 0.18, dark, -0.15, 0.72, -0.4),
    ball(0.12, glow, 0, 1.1, -0.48, 1, 1, 0.4));
  const antenna = at(group(cyl(0.03, 0.03, 0.3, dark, 0, 0.15, 0), ball(0.1, mat('#ff5d5d', { emissive: '#ff3030', emissiveIntensity: 0.5 }), 0, 0.34, 0)), 0, 0.4, 0);
  const head = at(group(box(1.05, 0.8, 0.8, shell, 0, 0, 0, 0.26), box(0.82, 0.5, 0.1, dark, 0, -0.02, 0.38, 0.05),
    ball(0.1, glow, 0.2, 0.03, 0.43, 0.9, 1.2, 0.4), ball(0.1, glow, -0.2, 0.03, 0.43, 0.9, 1.2, 0.4),
    cyl(0.17, 0.17, 0.12, org, 0.56, 0, 0), cyl(0.17, 0.17, 0.12, org, -0.56, 0, 0), box(0.6, 0.1, 0.06, blue, 0, 0.1, -0.4, 0.03), antenna), 0, 1.84, 0);
  head.children[4].rotation.z = head.children[5].rotation.z = Math.PI / 2;
  const smile = mesh(geo('smile', () => new THREE.TorusGeometry(0.09, 0.018, 8, 16, Math.PI)), glow, 0, -0.1, 0.44);
  smile.rotation.z = Math.PI; head.add(smile);
  return { root: group(legL, legR, armL, armR, torso, head), legL, legR, armL, armR, head, tail: antenna };
}

/* ---------- benda di lintasan ---------- */
const starGeo = () => geo('star', () => {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.2 : 0.42, a = i / 10 * 6.283 + 1.571; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  return new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 3 }).center();
});
const boltGeo = () => geo('bolt', () => {
  const s = new THREE.Shape([[0.1, 0.5], [-0.28, -0.08], [-0.02, -0.08], [-0.12, -0.5], [0.28, 0.1], [0.03, 0.1]].map(p => new THREE.Vector2(...p)));
  return new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3 }).center();
});
const gold = mat('#ffc928', { emissive: '#ff9d00', emissiveIntensity: 0.35, roughness: 0.35 });
export const make = {
  star: t => mesh(t === 'putri' ? starGeo() : boltGeo(), gold),
  hurdle(t) {
    const g = new THREE.Group(), w = LANE * 3;
    if (t === 'putri') {
      g.add(box(w, 0.55, 0.55, '#3f9a55', 0, 0.28, 0, 0.24));
      for (let i = 0; i < 12; i++) {
        const x = (i / 11 - 0.5) * (w - 0.5), c = ['#ff7d8f', '#ffd45e', '#ffffff'][i % 3];
        g.add(ball(0.17, c, x, 0.55 + (i % 2) * 0.06, 0.12, 1, 0.8, 1), ball(0.06, '#f09a2c', x, 0.62 + (i % 2) * 0.06, 0.25));
      }
    } else {
      const bar = cyl(0.26, 0.26, w, '#ff9f1c', 0, 0.42, 0); bar.rotation.z = Math.PI / 2; g.add(bar);
      for (let i = 0; i < 6; i++) { const s = cyl(0.275, 0.275, 0.45, '#ffffff', (i / 5 - 0.5) * (w - 1), 0.42, 0); s.rotation.z = Math.PI / 2; g.add(s); }
      for (const x of [-w / 2, w / 2]) g.add(box(0.4, 0.85, 0.6, '#2f6fe0', x, 0.42, 0, 0.1), ball(0.15, mat('#ff5d5d', { emissive: '#ff3030', emissiveIntensity: 0.6 }), x, 0.95, 0));
    }
    return g;
  },
  block(t) {
    const g = new THREE.Group();
    if (t === 'putri') { // naga kecil yang ketiduran
      const c = '#7a62c9', b = '#ffe2a8';
      g.add(ball(0.85, c, 0, 0.7, 0, 1.05, 0.85, 0.95), ball(0.6, b, 0, 0.58, 0.36, 1, 0.9, 0.8), ball(0.55, c, 0, 1.45, 0.35, 1.05, 0.9, 1), ball(0.32, '#9780de', 0, 1.3, 0.78, 1.2, 0.75, 0.8));
      for (const s of [-1, 1]) {
        const eye = mesh(geo('lid', () => new THREE.TorusGeometry(0.1, 0.025, 8, 14, Math.PI)), '#2f2257', s * 0.25, 1.55, 0.82); eye.rotation.z = Math.PI;
        const horn = cyl(0, 0.1, 0.34, b, s * 0.28, 2, 0.2, 10); horn.rotation.z = -s * 0.25;
        const wing = ball(0.5, '#ff9d7a', s * 0.95, 1.1, -0.25, 0.9, 0.7, 0.16); wing.rotation.z = s * 0.6;
        g.add(eye, horn, wing, ball(0.2, c, s * 0.5, 0.18, 0.6, 1, 0.8, 1.3), ball(0.035, '#2f2257', s * 0.1, 1.38, 1.03));
      }
    } else { // kerucut raksasa yang tersenyum
      g.add(box(1.7, 0.2, 1.7, '#23324f', 0, 0.1, 0, 0.08), cyl(0.16, 0.7, 2, '#ff7a2f', 0, 1.2, 0, 28), cyl(0.37, 0.5, 0.42, '#ffffff', 0, 1.42, 0, 28), cyl(0.545, 0.65, 0.36, '#ffffff', 0, 0.72, 0, 28));
      for (const s of [-1, 1]) g.add(ball(0.08, '#23324f', s * 0.16, 1.5, 0.42, 0.8, 1.2, 0.6));
      const sm = mesh(geo('smile', () => new THREE.TorusGeometry(0.09, 0.018, 8, 16, Math.PI)), '#23324f', 0, 1.36, 0.47); sm.rotation.z = Math.PI; g.add(sm);
    }
    return g;
  },
  arch(t) {
    const [a, b] = t === 'putri' ? ['#e8566f', '#ffd45e'] : ['#2f6fe0', '#ff9f1c'];
    const g = group(cyl(0.3, 0.36, 4.4, a, -4.1, 2.2, 0), cyl(0.3, 0.36, 4.4, a, 4.1, 2.2, 0));
    for (let i = 0; i <= 14; i++) { const p = i / 14 * Math.PI; g.add(ball(0.46, i % 2 ? a : b, -Math.cos(p) * 4.1, 4.4 + Math.sin(p) * 1.5, 0)); }
    return g;
  },
};

/* ---------- pemandangan ---------- */
const pickR = a => a[Math.random() * a.length | 0];
const scenery = {
  putri: [
    () => { const c = pickR(['#4aa75d', '#5fb765', '#3f9a68']), s = 0.8 + Math.random() * 0.5; const g = group(cyl(0.22, 0.32, 1.6, '#a9704a', 0, 0.8, 0), ball(1.3, c, 0, 2.5, 0), ball(0.95, c, 0.8, 2.1, 0.2), ball(0.95, c, -0.8, 2.2, -0.1), ball(0.8, c, 0.1, 3.4, 0)); for (let i = 0; i < 6; i++) g.add(ball(0.16, '#ff6b5e', Math.sin(i * 1.7) * 1.1, 2 + (i % 3) * 0.6, 1 - (i % 2) * 0.2)); g.scale.setScalar(s); return g; },
    () => { const g = new THREE.Group(); for (let i = 0; i < 6; i++) { const x = (Math.random() - 0.5) * 2.4, z = (Math.random() - 0.5) * 2, h = 0.6 + Math.random() * 0.6, c = pickR(['#ff7d8f', '#ffd45e', '#ff9d5c', '#ffffff']); g.add(cyl(0.05, 0.05, h, '#3f9a55', x, h / 2, z, 6), ball(0.24, c, x, h + 0.12, z, 0.85, 1.15, 0.85), ball(0.16, c, x + 0.12, h + 0.2, z, 0.7, 1.2, 0.7)); } return g; },
    () => { const g = group(cyl(0.9, 0.9, 1.6, '#fff3dc', 0, 0.8, 0), cyl(0, 1.35, 1.4, '#e8566f', 0, 2.3, 0), box(0.5, 0.9, 0.12, '#a9704a', 0, 0.45, 0.88, 0.05), ball(0.18, '#7fd0e8', 0.5, 1.1, 0.72, 1, 1, 0.4), ball(0.18, '#7fd0e8', -0.5, 1.1, 0.72, 1, 1, 0.4), cyl(0.03, 0.03, 0.8, '#a9704a', 0, 3.3, 0, 6), box(0.5, 0.28, 0.04, '#ffd45e', 0.27, 3.52, 0, 0.02)); return g; },
    () => { const g = new THREE.Group(); for (let i = 0; i < 4; i++) g.add(ball(0.6 + Math.random() * 0.3, pickR(['#4aa75d', '#5fb765']), i * 0.8 - 1.2, 0.35, Math.random() * 0.5)); return g; },
  ],
  robot: [
    () => { const h = 3 + Math.random() * 3.5, c = pickR(['#2f6fe0', '#7a5cd6', '#ff9f1c', '#f4f7fb', '#ee5a6f']); const g = group(box(2.2, 6, 2, c, 0, 0, 0, 0.3), box(1.2, 0.3, 1.2, '#23324f', 0, h + 0.1, 0, 0.1), cyl(0.05, 0.05, 0.9, '#23324f', 0, h + 0.6, 0, 6), ball(0.15, gold, 0, h + 1.1, 0)); g.children[0].scale.y = h / 6; g.children[0].position.y = h / 2; for (let y = 1; y < h - 0.5; y += 1) for (const x of [-0.55, 0.55]) g.add(box(0.6, 0.5, 0.1, mat('#fff3a6', { emissive: '#ffd84a', emissiveIntensity: 0.4 }), x, y, 1.01, 0.05)); return g; },
    () => { const g = group(cyl(0.12, 0.16, 2, '#23324f', 0, 1, 0)); const w = new THREE.Group(), c = pickR(['#ff9f1c', '#ee5a6f', '#ffd23f']); w.add(ring(0.75, 0.22, c, 0, 0, 0)); for (let i = 0; i < 8; i++) { const b = box(0.32, 0.36, 0.34, c, Math.cos(i * 0.785) * 1.02, Math.sin(i * 0.785) * 1.02, 0, 0.05); b.rotation.z = i * 0.785; w.add(b); } w.add(ball(0.25, '#f4f7fb', 0, 0, 0)); w.position.y = 2.6; g.add(w); g.userData.spin = w; return g; },
    () => { const g = group(cyl(0.1, 0.14, 2.6, '#f4f7fb', 0, 1.3, 0), ball(0.42, mat('#6ff3e4', { emissive: '#36e0cd', emissiveIntensity: 0.6 }), 0, 2.9, 0), ring(0.44, 0.07, '#ff9f1c', 0, 2.9, 0)); g.children[2].rotation.x = 1.57; return g; },
    () => { const g = new THREE.Group(); const c = ['#ff9f1c', '#2f6fe0', '#ee5a6f']; g.add(box(0.9, 0.9, 0.9, c[0], -0.5, 0.45, 0, 0.12), box(0.9, 0.9, 0.9, c[1], 0.5, 0.45, 0.1, 0.12), box(0.9, 0.9, 0.9, c[2], 0, 1.35, 0, 0.12)); return g; },
  ],
};

function castle() {
  const wall = '#fff3dc', roof = '#e8566f', g = group(box(16, 8, 5, wall, 0, 4, 0, 0.3), box(3, 4.4, 0.6, '#a9704a', 0, 2.2, 2.5, 0.3));
  for (const [x, h, r] of [[-9, 13, 2.2], [9, 13, 2.2], [-4, 17, 1.9], [4, 17, 1.9], [0, 23, 2.6]]) {
    g.add(cyl(r, r, h, wall, x, h / 2, -0.5), cyl(0, r * 1.45, r * 2.6, roof, x, h + r * 1.3, -0.5), ball(r * 0.22, '#ffd45e', x, h + r * 2.7, -0.5), box(r * 0.6, 1.6, 0.3, '#4a8fb8', x, h * 0.78, r - 0.55, 0.14));
  }
  return g;
}
function rocket() {
  const g = group(cyl(2.4, 3, 13, mat('#f4f7fb', { roughness: 0.4 }), 0, 9.5, 0, 32), cyl(0, 2.4, 6, '#ee5a6f', 0, 19, 0, 32), ball(1.2, '#2f6fe0', 0, 12.5, 2.1, 1, 1, 0.5), ring(1.25, 0.24, '#ff9f1c', 0, 12.5, 2.45), cyl(2, 1.5, 1.6, '#23324f', 0, 2.3, 0, 24), box(14, 1.4, 9, '#8fa3c4', 0, 0.7, 0, 0.3), box(1.4, 18, 1.4, '#ff9f1c', -7, 9, -1, 0.1), box(4, 0.7, 0.9, '#ff9f1c', -4.8, 14, -1, 0.1));
  for (let i = 0; i < 4; i++) { const f = box(0.5, 5, 3.2, '#2f6fe0', Math.sin(i * 1.571 + 0.785) * 3.2, 4.6, Math.cos(i * 1.571 + 0.785) * 3.2, 0.2); f.rotation.y = i * 1.571 + 0.785; g.add(f); }
  return g;
}

const canvasTex = (w, h, draw) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};

export class World {
  constructor(canvas) {
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
    r.shadowMap.enabled = true;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(52, 1, 0.1, 220);
    this.look = new THREE.Vector3(0, 1.4, 0);
    this.hemi = new THREE.HemisphereLight('#ffffff', '#9fc49a', 2.1);
    const sun = this.sun = new THREE.DirectionalLight('#fff2d6', 2.6);
    sun.position.set(-7, 14, 8); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 12, bottom: -12, near: 1, far: 45 });
    sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03;
    this.scene.add(this.hemi, sun, sun.target);
    this.course = new THREE.Group(); this.scene.add(this.course);
    this.heroes = { putri: princess(), robot: robot() };
    this.phase = 0; this.items = []; this.props = [];
    this.confetti = new THREE.InstancedMesh(new THREE.BoxGeometry(0.13, 0.13, 0.04), new THREE.MeshBasicMaterial(), 110);
    this.confetti.frustumCulled = false; this.bits = [];
    for (let i = 0; i < 110; i++) { this.bits.push({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3() }); this.confetti.setColorAt(i, new THREE.Color(pickR(['#ffd23f', '#ff6b7d', '#4fc3d9', '#ffffff', '#8f6fe0']))); }
    this.scene.add(this.confetti); this.nextBit = 0; this.dummy = new THREE.Object3D();
    this.resize(); addEventListener('resize', () => this.resize());
  }

  resize() {
    const w = innerWidth, h = innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.fov = w / h < 0.8 ? 68 : 52; this.camera.updateProjectionMatrix();
  }

  setTheme(name) {
    this.theme = name; const T = THEMES[name];
    if (this.set) this.scene.remove(this.set);
    const s = this.set = new THREE.Group(); this.scene.add(s);
    this.scene.background = canvasTex(16, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, T.sky[0]); g.addColorStop(0.35, T.sky[1]); g.addColorStop(0.62, T.sky[2]); c.fillStyle = g; c.fillRect(0, 0, w, h); });
    this.scene.fog = new THREE.Fog(T.fog, 45, 135);
    this.hemi.groundColor.set(T.ground);
    const strip = (w, tex, y, m = {}) => {
      const o = new THREE.Mesh(new THREE.PlaneGeometry(w, 150, 1, 60).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, ...m }));
      o.position.set(0, y, -62); o.receiveShadow = true; s.add(o); return o;
    };
    const rep = (t, x, y) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); t.anisotropy = 8; return t; };
    this.gTex = rep(canvasTex(128, 128, c => { c.fillStyle = T.ground; c.fillRect(0, 0, 128, 128); c.fillStyle = T.ground2; c.fillRect(0, 0, 128, 64); }), 1, 150 / 8);
    strip(240, this.gTex, -0.03);
    this.pTex = rep(canvasTex(384, 256, c => {
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
        c.fillStyle = T.line; c.fillRect(i * 128, j * 128, 128, 128);
        c.fillStyle = T.path[(i + j) % 2]; c.beginPath(); c.roundRect(i * 128 + 4, j * 128 + 4, 120, 120, 16); c.fill();
      }
    }), 1, 150 / 4.6);
    strip(LANE * 3, this.pTex, 0);
    this.eTex = rep(canvasTex(32, 128, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 32, 128); c.fillStyle = T.edge; c.fillRect(0, 0, 32, 64); }), 1, 150 / 2);
    for (const x of [-1, 1]) {
      const e = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.3, 150, 1, 1, 60), new THREE.MeshStandardMaterial({ map: this.eTex, roughness: 0.6 }));
      const uv = e.geometry.attributes.uv, pos = e.geometry.attributes.position; // garis mengikuti arah lari
      for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5, (75 - pos.getZ(i)) / 150);
      e.position.set(x * (LANE * 1.5 + 0.17), 0.12, -62); e.receiveShadow = true; s.add(e);
    }
    // bukit, awan, tujuan
    for (let i = 0; i < 9; i++) { const h = ball(16 + (i * 7 % 9), T.ground2, (i - 4) * 27, -2, -112 - (i % 2) * 8, 1.4, 0.9, 0.5); h.castShadow = false; s.add(h); }
    this.clouds = [];
    for (let i = 0; i < 9; i++) {
      const c = group(...[[-1.4, 0, 1], [0, 0.5, 1.5], [1.5, 0, 1.1], [0.4, -0.3, 1.2]].map(([x, y, r]) => { const b = ball(r, mat('#ffffff', { fog: false, emissive: '#ffffff', emissiveIntensity: 0.25 }), x, y, 0, 1.2, 0.8, 0.8); b.castShadow = false; return b; }));
      c.position.set((i - 4) * 15 + (i % 3) * 3, 21 + (i * 5 % 8), -60 - (i % 3) * 12); s.add(c); this.clouds.push(c);
    }
    this.goal = name === 'putri' ? castle() : rocket(); s.add(this.goal);
    this.props = [];
    for (let i = 0; i < 44; i++) {
      const side = i % 2 ? 1 : -1, near = i % 4 < 2, list = scenery[name];
      const o = (near ? list[[1, 3, 2, 2][Math.random() * 4 | 0] % list.length] : list[Math.random() * list.length | 0])();
      o.position.set(side * (near ? 5.6 + Math.random() * 1.8 : 10 + Math.random() * 13), 0, 6 - (i >> 1) * (VIEW / 22) - Math.random() * 2);
      if (!near) o.scale.multiplyScalar(1.25);
      o.rotation.y = -side * 0.35; o.traverse(m => { m.castShadow = false; }); s.add(o); this.props.push(o);
    }
    for (const [k, h] of Object.entries(this.heroes)) k === name ? this.scene.add(h.root) : this.scene.remove(h.root);
    this.hero = this.heroes[name]; this.hero.root.scale.setScalar(1.15);
  }

  build(items, length) {
    this.course.clear(); this.items = items; this.length = length;
    for (const it of items) {
      it.o = make[it.type](this.theme); it.o.position.set((it.lane || 0) * LANE, it.type === 'star' ? 1.1 + (it.up || 0) : 0, -it.d);
      this.course.add(it.o);
    }
  }

  burst(n, x, y, z = 0, power = 4) {
    for (let i = 0; i < n; i++) {
      const b = this.bits[this.nextBit++ % this.bits.length];
      b.life = 1; b.p.set(x, y, z); b.v.set((Math.random() - 0.5) * power * 1.6, Math.random() * power + 1.5, (Math.random() - 0.3) * power);
    }
  }

  // s: { mode:'menu'|'run'|'done', dist, dx, speed, x, y, stumble, arms, wide }
  update(dt, t, s) {
    for (const k of ['pTex', 'gTex', 'eTex']) { const p = k === 'pTex' ? 4.6 : k === 'gTex' ? 8 : 2; this[k].offset.y = (s.dist / p) % 1; }
    this.course.position.z = s.dist;
    for (const it of this.items) {
      const z = s.dist - it.d; it.o.visible = !it.got && z > -VIEW && z < 9;
      if (it.o.visible && it.type === 'star') { it.o.rotation.y = t * 2.4 + it.d; it.o.position.y = 1.1 + (it.up || 0) + Math.sin(t * 3 + it.d) * 0.08; }
    }
    for (const o of this.props) { o.position.z += s.dx; if (o.position.z > 12) o.position.z -= VIEW; if (o.userData.spin) o.userData.spin.rotation.z = t * 0.7; }
    this.clouds.forEach((c, i) => { c.position.x += dt * (0.25 + i * 0.03); if (c.position.x > 75) c.position.x = -75; });
    this.goal.position.z = -Math.max(24, Math.min(100, this.length - s.dist + 24)); this.goal.position.y = 0;

    // karakter
    const h = this.hero, run = s.mode === 'run', pace = run ? s.speed * 0.95 : 0;
    this.phase += dt * pace;
    const sw = Math.sin(this.phase), air = s.y > 0.05, idle = Math.sin(t * 2.2);
    h.root.position.set(s.x, s.y + (run && !air ? Math.abs(Math.cos(this.phase)) * 0.13 : 0), 0);
    const face = run ? Math.PI : 0;
    h.root.rotation.y += (face - h.root.rotation.y) * Math.min(1, dt * 7);
    h.root.rotation.z = run ? (s.x - (this.px ?? s.x)) * -0.9 : 0; this.px = s.x;
    h.root.rotation.x = s.stumble > 0 ? Math.sin(s.stumble * 9) * 0.18 : 0;
    const amp = run ? (air ? 0.25 : 0.85) : 0;
    h.legL.rotation.x = air ? 0.7 : sw * amp; h.legR.rotation.x = air ? -0.5 : -sw * amp;
    const arm = (a, sgn, live) => {
      const wave = !run && sgn > 0;
      const z = air || s.mode === 'done' ? 2.5 + idle * 0.15 : live > 0.8 ? live : wave ? 2.45 + Math.sin(t * 6) * 0.25 : 0.28;
      a.rotation.z += (sgn * z - a.rotation.z) * Math.min(1, dt * 14);
      a.rotation.x = run && !air && live <= 0.8 ? -sgn * sw * 0.8 : 0;
    };
    arm(h.armL, 1, s.arms[0]); arm(h.armR, -1, s.arms[1]);
    h.head.rotation.z = run ? 0 : idle * 0.06; h.tail.rotation.x = run ? 0.25 + Math.sin(this.phase * 2) * 0.12 : 0;
    if (!run) h.root.position.y += s.mode === 'done' ? Math.abs(Math.sin(t * 5)) * 0.5 : idle * 0.02;

    // kamera
    const cam = run ? [s.x * 0.45, 4.3, 8.2, s.x * 0.45, 1.5, -5] : s.mode === 'done' ? (s.wide ? [-1, 2.2, 7.6, -1.9, 2, 0] : [0, 2.4, 9, 0, 0.6, 0]) : s.wide ? [-0.9, 2.1, 6.3, -1.75, 1.6, 0] : [0, 2.2, 8.2, 0, -0.35, 0];
    const k = s.snap ? 1 : 1 - Math.exp(-dt * 4);
    this.camera.position.lerp(new THREE.Vector3(...cam.slice(0, 3)), k);
    this.look.lerp(new THREE.Vector3(...cam.slice(3)), k); this.camera.lookAt(this.look);

    this.bits.forEach((b, i) => {
      if (b.life > 0) { b.life -= dt * 0.8; b.v.y -= dt * 7; b.p.addScaledVector(b.v, dt); }
      this.dummy.position.copy(b.p); this.dummy.rotation.set(t * 5 + i, t * 4 + i, i); this.dummy.scale.setScalar(Math.max(0, Math.min(1, b.life * 2)));
      this.dummy.updateMatrix(); this.confetti.setMatrixAt(i, this.dummy.matrix);
    });
    this.confetti.instanceMatrix.needsUpdate = true;
    this.renderer.render(this.scene, this.camera);
  }
}
