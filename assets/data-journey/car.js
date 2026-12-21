// A generic 2026-regulation Formula 1 car, built procedurally from lofted cross-sections.
// Units are metres. +x points forward, +y up, z across the car. Origin: ground level, midway between the axles.
// Key 2026 dimensions used: 3400 mm wheelbase, 1900 mm overall width, 18-inch wheels, front tyres 25 mm and
// rear tyres 30 mm narrower than 2025, no beam wing, no front wheel arches or "eyebrow" winglets,
// regulated in-wash boards ahead of the sidepods, a flatter floor with a larger diffuser,
// a three-element front wing with a moving two-element flap and a three-element moving rear wing.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const WB = 3.4, FA = WB / 2, RA = -WB / 2;          // axle x positions
const R_TYRE = 0.36, R_RIM = 0.2286;                // ~720 mm tyre, 18-inch rim (approximate tyre size)
const W_FRONT = 0.28, W_REAR = 0.375;               // tyre widths (approx.)
const ZF = 0.95 - W_FRONT / 2, ZR = 0.95 - W_REAR / 2;

const C = (h) => new THREE.Color(h);
const LIV = { white: C("#E9EDF3"), graphite: C("#1B2029"), red: C("#FF1E3C"), cyan: C("#38D2FF"), carbon: C("#17191E") };

function carbonTexture() {
  const s = 128, cv = document.createElement("canvas"); cv.width = cv.height = s;
  const g = cv.getContext("2d"); g.fillStyle = "#808080"; g.fillRect(0, 0, s, s);
  const n = 8, q = s / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const hor = (i + j) % 2 === 0, gr = g.createLinearGradient(i * q, j * q, hor ? i * q : (i + 1) * q, hor ? (j + 1) * q : j * q);
    gr.addColorStop(0, "#6a6a6a"); gr.addColorStop(.5, "#9a9a9a"); gr.addColorStop(1, "#6a6a6a");
    g.fillStyle = gr; g.fillRect(i * q + 1, j * q + 1, q - 2, q - 2);
  }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 10); t.colorSpace = THREE.NoColorSpace;
  return t;
}

function materials() {
  const weave = carbonTexture();
  return {
    paint: new THREE.MeshPhysicalMaterial({ vertexColors: true, metalness: 0.05, roughness: 0.46, clearcoat: 0.55, clearcoatRoughness: 0.22, envMapIntensity: 0.6 }),
    carbon: new THREE.MeshPhysicalMaterial({ color: LIV.carbon, metalness: 0.2, roughness: 0.52, clearcoat: 0.3, clearcoatRoughness: 0.3, envMapIntensity: 0.5, bumpMap: weave, bumpScale: 0.6 }),
    satin: new THREE.MeshStandardMaterial({ color: "#11141a", metalness: 0.1, roughness: 0.62 }),
    rubber: new THREE.MeshStandardMaterial({ color: "#17181b", metalness: 0, roughness: 0.92 }),
    tread: new THREE.MeshStandardMaterial({ color: "#1e1f22", metalness: 0, roughness: 0.8 }),
    band: new THREE.MeshStandardMaterial({ color: "#FFD12E", metalness: 0, roughness: 0.6 }),
    rim: new THREE.MeshStandardMaterial({ color: "#2b2f37", metalness: 0.85, roughness: 0.32 }),
    titanium: new THREE.MeshStandardMaterial({ color: "#9aa3ad", metalness: 0.9, roughness: 0.28 }),
    black: new THREE.MeshStandardMaterial({ color: "#050608", metalness: 0, roughness: 0.75 }),
    glass: new THREE.MeshPhysicalMaterial({ color: "#0b1018", metalness: 0.6, roughness: 0.08, clearcoat: 1 }),
    red: new THREE.MeshPhysicalMaterial({ color: LIV.red, metalness: 0.1, roughness: 0.35, clearcoat: 1 }),
    cyan: new THREE.MeshStandardMaterial({ color: LIV.cyan, emissive: LIV.cyan, emissiveIntensity: 0.35, roughness: 0.4 }),
    light: new THREE.MeshStandardMaterial({ color: "#ff2a2a", emissive: "#ff1a1a", emissiveIntensity: 3 }),
    helmet: new THREE.MeshPhysicalMaterial({ color: "#F4F6F9", metalness: 0.2, roughness: 0.25, clearcoat: 1 }),
    visor: new THREE.MeshPhysicalMaterial({ color: "#10151f", metalness: 0.9, roughness: 0.05, clearcoat: 1, iridescence: 0.6 }),
  };
}

// ---- lofting ----------------------------------------------------------------------------
const cr = (p0, p1, p2, p3, t) => {           // Catmull-Rom
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
};
function resample(st, res) {
  const keys = Object.keys(st[0]); const out = [];
  for (let i = 0; i < st.length - 1; i++) {
    const a = st[Math.max(0, i - 1)], b = st[i], c = st[i + 1], d = st[Math.min(st.length - 1, i + 2)];
    for (let k = 0; k < res; k++) {
      const t = k / res, o = {};
      for (const key of keys) o[key] = cr(a[key] ?? b[key], b[key], c[key], d[key] ?? c[key], t);
      out.push(o);
    }
  }
  out.push({ ...st[st.length - 1] });
  return out;
}
const spow = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);

// stations: {x, w (half width), t (top y), b (bottom y), cz (centre z), nt, nb (superellipse exponents top/bottom), pinch (narrows the lower half)}
function loft(stations, { seg = 64, res = 6, colorFn = null, capStart = false, capEnd = false } = {}) {
  const st = resample(stations.map((s) => ({ cz: 0, nt: 2.4, nb: 5, pinch: 0, ...s })), res);
  const pos = [], col = [], idx = [];
  const ring = seg + 1;
  st.forEach((s, i) => {
    const cy = (s.t + s.b) / 2, hh = (s.t - s.b) / 2;
    for (let j = 0; j <= seg; j++) {
      const th = -Math.PI / 2 + (j / seg) * Math.PI * 2;        // seam at the bottom
      const c = Math.cos(th), sn = Math.sin(th), top = sn >= 0;
      const e = 2 / (top ? s.nt : s.nb);
      let z = s.w * spow(c, e);
      if (!top) z *= 1 - s.pinch * Math.pow(-sn, 0.8);
      const y = cy + hh * spow(sn, e);
      pos.push(s.x, y, s.cz + z);
      if (colorFn) { const k = colorFn(s.x, y, s.cz + z, sn, s); col.push(k.r, k.g, k.b); }
    }
    if (i) for (let j = 0; j < seg; j++) {
      const a = (i - 1) * ring + j, b = a + ring;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  if (colorFn) g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  // ensure outward winding for sections ordered front→back (x decreasing)
  if (st[0].x > st[st.length - 1].x) for (let k = 0; k < idx.length; k += 3) { const t = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = t; }
  g.setIndex(idx); g.computeVertexNormals();
  const parts = [g];
  const cap = (si, flip) => {
    const s = st[si], base = si * ring, cpos = [...pos], ccol = [...col];
    const cy = (s.t + s.b) / 2, ci = cpos.length / 3;
    cpos.push(s.x, cy, s.cz); if (colorFn) { const k = colorFn(s.x, cy, s.cz, 0, s); ccol.push(k.r, k.g, k.b); }
    const ci2 = []; for (let j = 0; j < seg; j++) flip ? ci2.push(ci, base + j + 1, base + j) : ci2.push(ci, base + j, base + j + 1);
    const cg = new THREE.BufferGeometry(); cg.setAttribute("position", new THREE.Float32BufferAttribute(cpos, 3));
    if (colorFn) cg.setAttribute("color", new THREE.Float32BufferAttribute(ccol, 3));
    cg.setIndex(ci2); cg.computeVertexNormals(); return cg;
  };
  if (capStart) parts.push(cap(0, false));
  if (capEnd) parts.push(cap(st.length - 1, true));
  return parts.length > 1 ? mergeGeometries(parts.map((p) => p.toNonIndexed())) : g;
}

// Cambered aerofoil swept across the span. Section is drawn in x-y (chord along -x from the leading edge).
function airfoilPts(n = 26, thick = 0.1, camber = 0.06) {
  const up = [], lo = [];
  for (let i = 0; i <= n; i++) {
    const x = (1 - Math.cos((i / n) * Math.PI)) / 2;
    const yt = 5 * thick * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4);
    const yc = camber * 4 * x * (1 - x);
    up.push([x, yc + yt]); lo.push([x, yc - yt]);
  }
  return [...up.reverse(), ...lo.slice(1)];      // TE(upper) → LE → TE(lower)
}
// spec(z) -> {x (LE x), y (LE y), c (chord), a (angle, rad: positive = TE up), flip (inverted, downforce)}
function sweep(zs, spec, { thick = 0.1, camber = 0.07 } = {}) {
  const af = airfoilPts(24, thick, camber), m = af.length;
  const pos = [], idx = [];
  zs.forEach((z, i) => {
    const s = spec(z), ca = Math.cos(s.a), sa = Math.sin(s.a);
    for (const [u, v0] of af) {
      const v = -v0;                                   // inverted wing: camber downward
      const lx = -u * s.c, ly = v * s.c;
      pos.push(s.x + lx * ca + ly * sa, s.y - lx * sa + ly * ca, z);
    }
    if (i) for (let j = 0; j < m - 1; j++) { const a = (i - 1) * m + j, b = a + m; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);

// plate from an x-y outline extruded across z
function plate(outline, depth, bevel = 0.004) {
  const sh = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 12 });
  g.translate(0, 0, -depth / 2); return g;
}
// streamlined strut between two points (elliptical section)
function strut(a, b, r = 0.016, flat = 2.6, mat) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B);
  const g = new THREE.CylinderGeometry(r, r, L, 10, 1); g.scale(1, 1, 1 / flat);
  const m = new THREE.Mesh(g, mat); m.position.copy(A).add(B).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  m.castShadow = true; return m;
}

// ---- livery -----------------------------------------------------------------------------
function bodyColor(x, y, z, sn) {
  if (sn > 0.32) {
    if (x > 2.05 && Math.abs(z) < 0.06) return LIV.red;                     // red nose blaze
    if (x > -0.6 && x < 0.9 && sn > 0.86 && Math.abs(z) < 0.03) return LIV.red;
    return LIV.white;
  }
  if (sn > 0.22) return LIV.cyan;
  return LIV.graphite;
}
function podColor(x, y, z, sn) {
  if (sn > 0.45) return x > 0.15 && x < 0.5 && sn > 0.9 ? LIV.red : LIV.white;
  if (sn > 0.36) return LIV.cyan;
  return LIV.graphite;
}
function coverColor(x, y, z, sn) {
  if (x < -1.25 && sn > 0.2) return LIV.graphite;
  if (sn > 0.97 && x < -0.2) return LIV.red;
  return sn > 0.15 ? LIV.white : LIV.graphite;
}

// ---- build ---------------------------------------------------------------------------------
export function buildCar() {
  const M = materials();
  const car = new THREE.Group(); car.name = "car";
  const body = new THREE.Group(); car.add(body);
  const add = (geo, mat, parent = body) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };

  // survival cell and nose
  add(loft([
    { x: 2.63, w: 0.05, b: 0.175, t: 0.235, nb: 3 },
    { x: 2.47, w: 0.09, b: 0.158, t: 0.30 },
    { x: 2.22, w: 0.13, b: 0.146, t: 0.385 },
    { x: 1.95, w: 0.165, b: 0.138, t: 0.455 },
    { x: 1.68, w: 0.195, b: 0.128, t: 0.525 },
    { x: 1.38, w: 0.225, b: 0.108, t: 0.585 },
    { x: 1.08, w: 0.265, b: 0.088, t: 0.622 },
    { x: 0.86, w: 0.30, b: 0.072, t: 0.635 },
    { x: 0.56, w: 0.35, b: 0.062, t: 0.618 },
    { x: 0.25, w: 0.375, b: 0.06, t: 0.605 },
    { x: -0.05, w: 0.37, b: 0.06, t: 0.61 },
    { x: -0.35, w: 0.34, b: 0.06, t: 0.6 },
  ], { colorFn: bodyColor, capStart: true, capEnd: true }), M.paint);

  // cockpit opening (dark interior + rim), headrest
  const cockpit = new THREE.Mesh(loft([
    { x: 0.97, w: 0.02, b: 0.6, t: 0.628, nt: 2, nb: 2 },
    { x: 0.86, w: 0.2, b: 0.59, t: 0.64, nt: 2, nb: 2 },
    { x: 0.55, w: 0.245, b: 0.58, t: 0.625, nt: 2, nb: 2 },
    { x: 0.22, w: 0.245, b: 0.57, t: 0.615, nt: 2, nb: 2 },
    { x: 0.1, w: 0.03, b: 0.58, t: 0.612, nt: 2, nb: 2 },
  ], { seg: 40, res: 5 }), M.black);
  body.add(cockpit);
  const rimCurve = new THREE.CatmullRomCurve3([[0.98, 0.632, 0], [0.86, 0.642, 0.2], [0.55, 0.628, 0.25], [0.22, 0.618, 0.25], [0.1, 0.615, 0], [0.22, 0.618, -0.25], [0.55, 0.628, -0.25], [0.86, 0.642, -0.2]].map((p) => new THREE.Vector3(...p)), true);
  add(new THREE.TubeGeometry(rimCurve, 80, 0.012, 8, true), M.satin);
  // driver helmet
  const helmet = new THREE.Group(); helmet.position.set(0.36, 0.69, 0); body.add(helmet);
  const hg = new THREE.SphereGeometry(0.125, 32, 24); hg.scale(1.12, 1, 0.94);
  add(hg, M.helmet, helmet);
  const vg = new THREE.SphereGeometry(0.127, 32, 12, -0.95, 1.9, 1.15, 0.5); vg.scale(1.12, 1, 0.94); vg.rotateY(Math.PI / 2);
  add(vg, M.visor, helmet);
  const hs = new THREE.TorusGeometry(0.118, 0.012, 8, 40, Math.PI * 1.2); hs.rotateY(Math.PI / 2); hs.rotateX(-0.3);
  add(hs, M.red, helmet).position.set(-0.01, 0.02, 0);

  // engine cover and airbox
  add(loft([
    { x: 0.3, w: 0.16, b: 0.56, t: 0.62, nt: 2.2, nb: 2 },
    { x: 0.1, w: 0.2, b: 0.53, t: 0.92, nt: 2.4, nb: 2 },
    { x: -0.12, w: 0.235, b: 0.49, t: 0.935, nt: 2.4, nb: 2 },
    { x: -0.45, w: 0.255, b: 0.44, t: 0.83, nt: 2.3, nb: 2 },
    { x: -0.82, w: 0.245, b: 0.39, t: 0.71, nt: 2.2, nb: 2 },
    { x: -1.22, w: 0.2, b: 0.35, t: 0.59, nt: 2.2, nb: 2 },
    { x: -1.6, w: 0.14, b: 0.33, t: 0.49, nt: 2.2, nb: 2 },
    { x: -1.95, w: 0.09, b: 0.32, t: 0.43, nt: 2.2, nb: 2 },
    { x: -2.12, w: 0.055, b: 0.33, t: 0.4, nt: 2.2, nb: 2 },
  ], { colorFn: coverColor, capEnd: true }), M.paint);
  // airbox intake above the driver's head (roll hoop)
  const intake = new THREE.Mesh(new THREE.CircleGeometry(0.085, 32), M.black);
  intake.scale.set(1, 0.85, 1); intake.rotation.y = Math.PI / 2; intake.position.set(0.155, 0.85, 0); body.add(intake);
  add(new THREE.TorusGeometry(0.087, 0.012, 8, 32), M.satin).position.set(0.15, 0.85, 0);
  body.children[body.children.length - 1].rotation.y = Math.PI / 2; body.children[body.children.length - 1].scale.set(1, 0.85, 1);
  // shark fin
  add(plate([[-0.3, 0.88], [-1.55, 0.56], [-1.6, 0.5], [-0.3, 0.8]], 0.008, 0.002), M.paint).geometry.computeVertexNormals();
  body.children[body.children.length - 1].material = M.satin;
  // T-cam on top of the airbox
  const tcam = add(new THREE.BoxGeometry(0.11, 0.045, 0.07), M.cyan); tcam.position.set(0.02, 0.957, 0);

  // sidepods (with undercut) and inlets
  for (const s of [-1, 1]) {
    add(loft([
      { x: 0.66, w: 0.19, b: 0.22, t: 0.56, cz: 0.52 * s, nt: 3, nb: 2.6, pinch: 0.35 },
      { x: 0.48, w: 0.215, b: 0.17, t: 0.6, cz: 0.515 * s, nt: 3, nb: 2.4, pinch: 0.4 },
      { x: 0.1, w: 0.235, b: 0.12, t: 0.585, cz: 0.5 * s, nt: 2.8, nb: 2.2, pinch: 0.45 },
      { x: -0.32, w: 0.225, b: 0.12, t: 0.53, cz: 0.46 * s, nt: 2.6, nb: 2.2, pinch: 0.45 },
      { x: -0.72, w: 0.18, b: 0.13, t: 0.46, cz: 0.38 * s, nt: 2.4, nb: 2.2, pinch: 0.35 },
      { x: -1.12, w: 0.12, b: 0.15, t: 0.385, cz: 0.28 * s, nt: 2.4, nb: 2.2, pinch: 0.2 },
      { x: -1.47, w: 0.065, b: 0.18, t: 0.32, cz: 0.2 * s, nt: 2.2, nb: 2.2, pinch: 0 },
    ], { colorFn: podColor, capStart: false, capEnd: true }), M.paint);
    // inlet mouth: dark letterbox recessed into the front face
    const mouth = new THREE.Mesh(loft([
      { x: 0.672, w: 0.165, b: 0.34, t: 0.54, cz: 0.53 * s, nt: 4, nb: 4 },
      { x: 0.6, w: 0.16, b: 0.345, t: 0.535, cz: 0.53 * s, nt: 4, nb: 4 },
    ], { seg: 40, res: 1, capStart: true }), M.black);
    body.add(mouth);
    // mirrors
    const mh = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.1, 6, 12), M.paint.clone());
    mh.material.vertexColors = false; mh.material.color = LIV.graphite;
    mh.rotation.x = Math.PI / 2; mh.scale.set(1, 1, 0.75); mh.position.set(0.72, 0.71, 0.43 * s); mh.castShadow = true; body.add(mh);
    const mg = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.045), M.glass); mg.position.set(0.689, 0.71, 0.43 * s); mg.rotation.y = -Math.PI / 2; body.add(mg);
    body.add(strut([0.73, 0.6, 0.3 * s], [0.72, 0.7, 0.4 * s], 0.009, 2.5, M.satin));
    // nose cameras
    add(new THREE.CapsuleGeometry(0.018, 0.05, 4, 8), M.satin).position.set(2.05, 0.33, 0.125 * s);
    body.children[body.children.length - 1].rotation.z = Math.PI / 2;
  }

  // halo (titanium, painted)
  const haloMat = M.paint.clone(); haloMat.vertexColors = false; haloMat.color = LIV.graphite;
  const halo = new THREE.CatmullRomCurve3([[0.02, 0.6, -0.325], [0.08, 0.73, -0.325], [0.33, 0.795, -0.3], [0.6, 0.81, -0.2], [0.79, 0.81, 0], [0.6, 0.81, 0.2], [0.33, 0.795, 0.3], [0.08, 0.73, 0.325], [0.02, 0.6, 0.325]].map((p) => new THREE.Vector3(...p)));
  add(new THREE.TubeGeometry(halo, 96, 0.022, 12), haloMat);
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[1.04, 0.61, 0], [0.95, 0.74, 0], [0.86, 0.8, 0], [0.77, 0.812, 0]].map((p) => new THREE.Vector3(...p))), 24, 0.022, 10), haloMat);

  // floor: plank, edges, in-wash boards and diffuser
  const fl = new THREE.Shape();
  const half = [[1.28, 0.26], [1.12, 0.52], [0.92, 0.7], [0.62, 0.76], [-1.05, 0.76], [-1.3, 0.7], [-1.42, 0.55], [-2.02, 0.52]];
  fl.moveTo(half[0][0], -half[0][1]); half.forEach(([x, z]) => fl.lineTo(x, z)); [...half].reverse().forEach(([x, z]) => fl.lineTo(x, -z));
  const floorG = new THREE.ExtrudeGeometry(fl, { depth: 0.018, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.006, bevelSegments: 2 });
  floorG.rotateX(Math.PI / 2); floorG.translate(0, 0.05, 0);
  add(floorG, M.carbon);
  add(new THREE.BoxGeometry(2.0, 0.012, 0.3), M.satin).position.set(-0.2, 0.026, 0);   // plank
  for (const s of [-1, 1]) {
    // floor edge, slightly upturned
    const edge = new THREE.CatmullRomCurve3([[0.85, 0.07, 0.735 * s], [0.2, 0.075, 0.755 * s], [-0.6, 0.08, 0.757 * s], [-1.05, 0.08, 0.755 * s]].map((p) => new THREE.Vector3(...p)));
    add(new THREE.TubeGeometry(edge, 30, 0.014, 6), M.carbon).scale.set(1, 1.6, 1);
    // in-wash boards (regulated for 2026), toed in at the rear
    for (const [x0, z0, x1, z1, h] of [[1.18, 0.62, 0.82, 0.55, 0.27], [1.05, 0.7, 0.72, 0.64, 0.2]]) {
      const g = plate([[0, 0.05], [Math.hypot(x0 - x1, z0 - z1), 0.05], [Math.hypot(x0 - x1, z0 - z1) - 0.04, h], [0.05, h * 0.92]], 0.008, 0.002);
      const m = add(g, M.carbon); m.position.set(x0, 0, z0 * s); m.rotation.y = Math.PI - Math.atan2((z1 - z0) * s, x1 - x0) + Math.PI;
      m.rotation.y = -Math.atan2((z1 - z0) * s, x1 - x0) + Math.PI;
    }
    // diffuser side wall
    add(plate([[-1.42, 0.05], [-2.06, 0.05], [-2.06, 0.34], [-1.85, 0.3], [-1.42, 0.1]], 0.008, 0.002), M.carbon).position.z = 0.52 * s;
  }
  // diffuser ramp + strakes
  const ramp = new THREE.PlaneGeometry(0.66, 1.02, 16, 2);
  ramp.rotateX(-Math.PI / 2); ramp.translate(-1.73, 0, 0);
  const rp = ramp.attributes.position;
  for (let i = 0; i < rp.count; i++) { const x = rp.getX(i), t = (-1.4 - x) / 0.66; rp.setY(i, 0.055 + 0.27 * Math.pow(Math.max(0, t), 1.6)); }
  ramp.computeVertexNormals();
  const rm = add(ramp, M.carbon); rm.material = M.carbon.clone(); rm.material.side = THREE.DoubleSide;
  for (const z of [-0.3, 0, 0.3]) add(plate([[-1.55, 0.06], [-2.03, 0.1], [-2.03, 0.31], [-1.55, 0.075]], 0.006, 0.0015), M.carbon).position.z = z;

  // rear crash structure, gearbox fairing, rain light, exhaust
  add(loft([{ x: -1.85, w: 0.1, b: 0.27, t: 0.43 }, { x: -2.2, w: 0.075, b: 0.29, t: 0.41 }, { x: -2.42, w: 0.055, b: 0.3, t: 0.4 }], { capEnd: true, colorFn: () => LIV.graphite }), M.paint);
  const rain = add(new THREE.BoxGeometry(0.02, 0.05, 0.075), M.light); rain.position.set(-2.43, 0.35, 0);
  const ex = new THREE.CylinderGeometry(0.045, 0.05, 0.18, 24, 1, true); ex.rotateZ(Math.PI / 2);
  add(ex, M.titanium).position.set(-2.12, 0.47, 0);

  // ---- front wing (three elements; the two-element flap moves) ----
  const fw = new THREE.Group(); fw.name = "frontWing"; body.add(fw);
  const zsF = span(-0.9, 0.9, 60);
  const outer = (z) => Math.min(1, Math.max(0, (Math.abs(z) - 0.25) / 0.65));
  fw.add(Object.assign(new THREE.Mesh(sweep(zsF, (z) => ({ x: 2.62 - 0.05 * outer(z), y: 0.11 - 0.03 * outer(z) ** 1.5, c: 0.3 - 0.04 * outer(z), a: 0.05 + 0.12 * outer(z) }), { thick: 0.1, camber: 0.07 }), M.paint.clone()), { castShadow: true }));
  fw.children[0].material.vertexColors = false; fw.children[0].material.color = LIV.graphite;
  const flaps = [];
  for (const [lx, ly, ch, a0] of [[2.36, 0.165, 0.18, 0.32], [2.22, 0.235, 0.14, 0.55]]) {
    const piv = new THREE.Group(); piv.position.set(lx, ly, 0); fw.add(piv);
    const g = sweep(span(-0.88, 0.88, 56), (z) => ({ x: 0, y: 0.04 * outer(z) ** 2, c: ch * (1 - 0.15 * outer(z)), a: 0 }), { thick: 0.09, camber: 0.08 });
    const m = new THREE.Mesh(g, M.carbon); m.castShadow = true; piv.add(m); piv.rotation.z = -a0 * 0 ; piv.userData.a0 = a0; flaps.push(piv);
    m.rotation.z = 0;
  }
  // endplates and footplates
  for (const s of [-1, 1]) {
    const ep = add(plate([[2.64, 0.035], [2.1, 0.035], [2.06, 0.1], [2.1, 0.27], [2.2, 0.3], [2.36, 0.28], [2.56, 0.16], [2.64, 0.09]], 0.01, 0.003), M.carbon, fw);
    ep.position.z = 0.915 * s; ep.rotation.y = -0.05 * s;
    const ft = add(new THREE.BoxGeometry(0.42, 0.01, 0.07), M.carbon, fw); ft.position.set(2.42, 0.035, 0.88 * s);
  }
  // nose pylons onto the mainplane
  for (const s of [-1, 1]) fw.add(strut([2.5, 0.12, 0.09 * s], [2.45, 0.2, 0.08 * s], 0.012, 4, M.carbon));
  // stripe on the mainplane: a hint of the data colour
  const stripe = add(new THREE.BoxGeometry(0.01, 0.006, 1.5), M.cyan, fw); stripe.position.set(2.33, 0.104, 0);

  // ---- rear wing (three elements, upper two move), simplified endplates, swan-neck pylon, no beam wing ----
  const rw = new THREE.Group(); rw.name = "rearWing"; body.add(rw);
  const zsR = span(-0.48, 0.48, 40);
  rw.add(Object.assign(new THREE.Mesh(sweep(zsR, (z) => ({ x: -1.97, y: 0.775, c: 0.29, a: 0.16 + 0.05 * (1 - Math.abs(z) / 0.48) }), { thick: 0.11, camber: 0.08 }), M.carbon), { castShadow: true }));
  const rflaps = [];
  for (const [lx, ly, ch, a0] of [[-2.21, 0.845, 0.18, 0.42], [-2.34, 0.905, 0.13, 0.7]]) {
    const piv = new THREE.Group(); piv.position.set(lx, ly, 0); rw.add(piv);
    const m = new THREE.Mesh(sweep(zsR, () => ({ x: 0, y: 0, c: ch, a: 0 }), { thick: 0.1, camber: 0.09 }), M.carbon); m.castShadow = true;
    piv.add(m); piv.userData.a0 = a0; rflaps.push(piv);
  }
  for (const s of [-1, 1]) {
    const ep = add(plate([[-1.93, 0.64], [-1.96, 0.97], [-2.46, 0.97], [-2.49, 0.74], [-2.32, 0.62]], 0.012, 0.003), M.paint, rw);
    ep.material = M.paint.clone(); ep.material.vertexColors = false; ep.material.color = LIV.graphite; ep.position.z = 0.49 * s;
    const edge = add(new THREE.BoxGeometry(0.5, 0.035, 0.016), M.red, rw); edge.position.set(-2.21, 0.985, 0.49 * s);
    const lite = add(new THREE.BoxGeometry(0.012, 0.16, 0.014), M.light, rw); lite.position.set(-2.505, 0.86, 0.49 * s);
  }
  add(plate([[-1.98, 0.4], [-2.22, 0.4], [-2.16, 0.82], [-2.02, 0.84]], 0.016, 0.003), M.carbon, rw);

  // ---- wheels, brake ducts, suspension ----
  const wheels = [];
  const tyreProfile = (w) => {
    const r0 = R_RIM + 0.012, r1 = R_TYRE, hw = w / 2, p = [];
    p.push(new THREE.Vector2(r0, -hw * 0.8));
    for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI / 2; p.push(new THREE.Vector2(r0 + (r1 - r0 - 0.03) * Math.sin(a) + 0.002, -hw + 0.03 * (1 - Math.sin(a)) * 0)); }
    for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI / 2; p.push(new THREE.Vector2(r1 - 0.03 + 0.03 * Math.sin(a), -hw + 0.03 - 0.03 * Math.cos(a) + 0.0)); }
    for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI / 2; p.push(new THREE.Vector2(r1 - 0.03 * (1 - Math.cos(a)), hw - 0.03 + 0.03 * Math.sin(a))); }
    for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI / 2; p.push(new THREE.Vector2(r1 - 0.03 - (r1 - r0 - 0.03) * Math.sin(a), hw)); }
    p.push(new THREE.Vector2(r0, hw * 0.8));
    return p;
  };
  const mkWheel = (x, z, w, front) => {
    const s = Math.sign(z);
    const hub = new THREE.Group(); hub.position.set(x, R_TYRE, z); car.add(hub);
    const spin = new THREE.Group(); hub.add(spin);
    const tg = new THREE.LatheGeometry(tyreProfile(w), 72); tg.rotateX(Math.PI / 2);
    const tyre = new THREE.Mesh(tg, M.rubber); tyre.castShadow = true; tyre.receiveShadow = true; spin.add(tyre);
    // compound band on the outer sidewall
    const band = new THREE.Mesh(new THREE.RingGeometry(0.29, 0.305, 72), M.band); band.position.z = s * (w / 2 + 0.002); band.rotation.y = s > 0 ? 0 : Math.PI; spin.add(band);
    const band2 = band.clone(); band2.position.z = -band.position.z; band2.rotation.y += Math.PI; spin.add(band2);
    // rim + wheel cover
    const rimG = new THREE.LatheGeometry([new THREE.Vector2(R_RIM, -w * 0.42), new THREE.Vector2(R_RIM + 0.01, -w * 0.38), new THREE.Vector2(R_RIM + 0.01, w * 0.38), new THREE.Vector2(R_RIM, w * 0.42)], 48);
    rimG.rotateX(Math.PI / 2); spin.add(new THREE.Mesh(rimG, M.rim));
    const cover = new THREE.Mesh(new THREE.CircleGeometry(R_RIM + 0.004, 48), M.carbon); cover.position.z = s * w * 0.4; cover.rotation.y = s > 0 ? 0 : Math.PI; spin.add(cover);
    const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.04, 6), M.titanium); nut.rotation.x = Math.PI / 2; nut.position.z = s * (w * 0.4 + 0.015); spin.add(nut);
    // brake duct drum on the inboard side (static)
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(front ? 0.2 : 0.19, front ? 0.21 : 0.2, 0.13, 32), M.carbon);
    drum.rotation.x = Math.PI / 2; drum.position.z = -s * (w / 2 - 0.02); drum.castShadow = true; hub.add(drum);
    const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.07), M.carbon); scoop.position.set(0.16, -0.03, -s * (w / 2 + 0.01)); hub.add(scoop);
    const sm = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.08), M.black); sm.position.set(0.221, -0.03, -s * (w / 2 + 0.01)); sm.rotation.y = Math.PI / 2; hub.add(sm);
    wheels.push(spin);
    return hub;
  };
  for (const s of [-1, 1]) {
    mkWheel(FA, ZF * s, W_FRONT, true); mkWheel(RA, ZR * s, W_REAR, false);
    const S = (p) => [p[0], p[1], p[2] * s];
    // front: double wishbone, pushrod, steering arm
    body.add(strut(S([1.96, 0.5, 0.16]), S([1.71, 0.485, 0.66]), 0.014, 2.8, M.carbon), strut(S([1.48, 0.49, 0.2]), S([1.69, 0.485, 0.66]), 0.014, 2.8, M.carbon));
    body.add(strut(S([2.0, 0.24, 0.15]), S([1.72, 0.17, 0.7]), 0.015, 2.8, M.carbon), strut(S([1.42, 0.22, 0.18]), S([1.69, 0.17, 0.7]), 0.015, 2.8, M.carbon));
    body.add(strut(S([1.68, 0.19, 0.66]), S([1.58, 0.53, 0.17]), 0.012, 2.2, M.carbon));
    body.add(strut(S([1.86, 0.31, 0.14]), S([1.8, 0.28, 0.69]), 0.01, 2.2, M.carbon));
    // rear: double wishbone, pullrod, driveshaft
    body.add(strut(S([-1.42, 0.5, 0.2]), S([-1.69, 0.52, 0.6]), 0.014, 2.8, M.carbon), strut(S([-1.95, 0.48, 0.16]), S([-1.71, 0.52, 0.6]), 0.014, 2.8, M.carbon));
    body.add(strut(S([-1.38, 0.19, 0.22]), S([-1.69, 0.15, 0.63]), 0.015, 2.8, M.carbon), strut(S([-1.98, 0.2, 0.15]), S([-1.71, 0.15, 0.63]), 0.015, 2.8, M.carbon));
    body.add(strut(S([-1.72, 0.48, 0.6]), S([-1.6, 0.2, 0.2]), 0.012, 2.2, M.carbon));
    body.add(strut(S([-1.7, 0.33, 0.12]), S([-1.7, 0.36, 0.58]), 0.024, 1, M.titanium));
  }

  // telemetry antenna fin on the nose (position as reported by reference sources)
  add(plate([[1.66, 0.5], [1.56, 0.5], [1.6, 0.57]], 0.006, 0.0015), M.satin);

  let aero = 0;
  const setAero = (t) => {                    // 0 = Corner Mode (closed), 1 = Straight Mode (open)
    aero = t;
    flaps.forEach((p) => (p.rotation.z = -p.userData.a0 * (1 - 0.65 * t) + 0.0));
    rflaps.forEach((p) => (p.rotation.z = -p.userData.a0 * (1 - 0.72 * t)));
  };
  setAero(0);
  car.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  car.userData = { wheels, setAero, get aero() { return aero; }, length: 5.1 };
  return car;
}
