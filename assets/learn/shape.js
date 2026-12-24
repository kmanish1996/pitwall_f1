// Learn F1: the shared modelling tools (lofted bodies, wings, plates, struts, tubes). Units are metres:
// +x forward, +y up, z across. The lofting code comes from assets/data-journey/car.js.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

// ---- lofting ----------------------------------------------------------------------------
const cr = (p0, p1, p2, p3, t) => {           // Catmull-Rom
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
};
export function resample(st, res) {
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
export function loft(stations, { seg = 64, res = 6, colorFn = null, capStart = false, capEnd = false } = {}) {
  const st = resample(stations.map((s) => ({ cz: 0, nt: 2.4, nb: 5, pinch: 0, ...s })), res);
  const pos = [], col = [], idx = [], uv = [];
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
      pos.push(s.x, y, s.cz + z); uv.push(i / (st.length - 1), j / seg);
      if (colorFn) { const k = colorFn(s.x, y, s.cz + z, sn, s); col.push(k.r, k.g, k.b); }
    }
    if (i) for (let j = 0; j < seg; j++) {
      const a = (i - 1) * ring + j, b = a + ring;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  if (colorFn) g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  // ensure outward winding for sections ordered front→back (x decreasing)
  if (st[0].x > st[st.length - 1].x) for (let k = 0; k < idx.length; k += 3) { const t = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = t; }
  g.setIndex(idx); g.computeVertexNormals();
  const parts = [g];
  const cap = (si, flip) => {
    const s = st[si], base = si * ring, cpos = [...pos], ccol = [...col], cuv = [...uv, si ? 1 : 0, .75];
    const cy = (s.t + s.b) / 2, ci = cpos.length / 3;
    cpos.push(s.x, cy, s.cz); if (colorFn) { const k = colorFn(s.x, cy, s.cz, 0, s); ccol.push(k.r, k.g, k.b); }
    const ci2 = []; for (let j = 0; j < seg; j++) flip ? ci2.push(ci, base + j + 1, base + j) : ci2.push(ci, base + j, base + j + 1);
    const cg = new THREE.BufferGeometry(); cg.setAttribute("position", new THREE.Float32BufferAttribute(cpos, 3)); cg.setAttribute("uv", new THREE.Float32BufferAttribute(cuv, 2));
    if (colorFn) cg.setAttribute("color", new THREE.Float32BufferAttribute(ccol, 3));
    cg.setIndex(ci2); cg.computeVertexNormals(); return cg;
  };
  if (capStart) parts.push(cap(0, false));
  if (capEnd) parts.push(cap(st.length - 1, true));
  return parts.length > 1 ? mergeGeometries(parts.map((p) => p.toNonIndexed())) : g;
}

// Cambered aerofoil swept across the span. Section is drawn in x-y (chord along -x from the leading edge).
export function airfoilPts(n = 26, thick = 0.1, camber = 0.06) {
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
export function sweep(zs, spec, { thick = 0.1, camber = 0.07 } = {}) {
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
export const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);

// plate from an x-y outline extruded across z
export function plate(outline, depth, bevel = 0.004) {
  const sh = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 12 });
  g.translate(0, 0, -depth / 2); return g;
}
// streamlined strut between two points (elliptical section)
export function strut(a, b, r = 0.016, flat = 2.6, mat) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B);
  const g = new THREE.CylinderGeometry(r, r, L, 10, 1); g.scale(1, 1, 1 / flat);
  const m = new THREE.Mesh(g, mat); m.position.copy(A).add(B).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  m.castShadow = true; return m;
}


export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const curve = (pts, closed = false, tension = .5) => new THREE.CatmullRomCurve3(pts.map((p) => V(...p)), closed, "catmullrom", tension);
export const tube = (pts, r = .02, seg = 40, rad = 10, closed = false) => new THREE.TubeGeometry(curve(pts, closed), seg, r, rad, closed);
export const rbox = (w, h, d, r = .02, s = 3) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const cyl = (r0, r1, h, seg = 32, open = false) => new THREE.CylinderGeometry(r0, r1, h, seg, 1, open);
export const lathe = (pts, seg = 64) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);
export const merge = (list) => mergeGeometries(list.map((g) => { const q = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(q.attributes)) if (!["position", "normal", "color"].includes(k)) q.deleteAttribute(k); return q; }));
export const put = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => { const m = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), typeof s === "number" ? V(s, s, s) : V(...s)); return g.applyMatrix4(m); };
export const tint = (g, c) => { const k = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = k.r; a[i * 3 + 1] = k.g; a[i * 3 + 2] = k.b; } g.setAttribute("color", new THREE.BufferAttribute(a, 3)); return g; };
// a toothed wheel, for the gearbox
export function gear(r, teeth, w, bore = .3) {
  const sh = new THREE.Shape(), n = teeth * 4, dr = r * .1;
  for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, q = i % 4 < 2 ? r + dr / 2 : r - dr / 2; i ? sh.lineTo(Math.cos(a) * q, Math.sin(a) * q) : sh.moveTo(Math.cos(a) * q, Math.sin(a) * q); }
  const h = new THREE.Path(); h.absarc(0, 0, r * bore, 0, Math.PI * 2, true); sh.holes.push(h);
  const g = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false, curveSegments: 20 }); g.translate(0, 0, -w / 2); g.rotateY(Math.PI / 2); return g;
}
export function canvasTex(w, h, draw, srgb = true) { const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); draw(x, w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.userData = { c, x, redraw: (d) => { (d || draw)(x, w, h); t.needsUpdate = true; } }; return t; }
