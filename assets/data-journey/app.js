// The Journey of Data: interactive 3D explainer. Pit Wall F1 (unofficial).
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { buildCar } from "./car.js";
import { buildWorld } from "./world.js";
import { CATEGORIES, SOURCES, CONF, NODES, LINKS, CAR_SPOTS, TOUR } from "./data.js";

const root = document.getElementById("dj");
const canvas = root.querySelector("canvas");
const $ = (s, el = root) => el.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const CAPTURE = new URLSearchParams(location.search).has("capture");
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const CAT = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

// ---------------------------------------------------------------- renderer & scene
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", preserveDrawingBuffer: CAPTURE, logarithmicDepthBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2("#727c98", 0.0003);
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 6000);
camera.position.set(-140, 330, -340);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.55;

// sky dome: dusk gradient with a low sun
const sunDir = new THREE.Vector3(-0.55, 0.32, -0.77).normalize();
const sky = new THREE.Mesh(new THREE.SphereGeometry(4000, 48, 24), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
  uniforms: { uSun: { value: sunDir } },
  vertexShader: "varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }",
  fragmentShader: `uniform vec3 uSun; varying vec3 vD;
    void main(){ float h = clamp(vD.y, -0.2, 1.0);
      vec3 hor = vec3(0.96,0.62,0.42), mid = vec3(0.24,0.34,0.56), zen = vec3(0.04,0.07,0.16);
      vec3 c = mix(hor, mid, smoothstep(0.0, 0.18, h)); c = mix(c, zen, smoothstep(0.18, 0.85, h));
      c = mix(vec3(0.12,0.13,0.17), c, smoothstep(-0.2, 0.0, vD.y));
      float s = max(dot(normalize(vD), uSun), 0.0); c += vec3(1.0,0.75,0.5) * (pow(s, 900.0) * 1.6 + pow(s, 12.0) * 0.18);
      gl_FragColor = vec4(c, 1.0); }`,
}));
sky.renderOrder = -1; scene.add(sky);
scene.add(new THREE.HemisphereLight("#a9bdf0", "#3a3426", 0.95));
const sun = new THREE.DirectionalLight("#ffd6ad", 2.0);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);
const fill = new THREE.DirectionalLight("#8fb2ff", 0.5); fill.position.set(200, 120, 300); scene.add(fill);

// ---------------------------------------------------------------- world & car
const W = buildWorld(scene);
const car = buildCar(); scene.add(car);
const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 60, 12, 1, true), new THREE.MeshBasicMaterial({ color: "#38D2FF", transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
beacon.position.y = 30; car.add(beacon);

// lap model: speed from curvature (4 g cornering limit), then accel / braking passes
const lap = (() => {
  const n = 2000, L = W.L, ds = L / n, v = new Float32Array(n), kappa = new Float32Array(n);
  const pts = []; for (let i = 0; i < n; i++) pts.push(W.curve.getPointAt(i / n));
  for (let i = 0; i < n; i++) {
    const a = pts[(i - 6 + n) % n], b = pts[i], c = pts[(i + 6) % n];
    const ab = a.distanceTo(b), bc = b.distanceTo(c), ca = c.distanceTo(a);
    const area = Math.abs((b.x - a.x) * (c.z - a.z) - (c.x - a.x) * (b.z - a.z)) / 2;
    kappa[i] = (4 * area) / (ab * bc * ca + 1e-6);
    v[i] = Math.min(88, Math.sqrt(40 / Math.max(kappa[i], 1e-4)));
  }
  for (let k = 0; k < 2; k++) {
    for (let i = 1; i < n * 2; i++) { const p = (i - 1) % n, q = i % n; v[q] = Math.min(v[q], Math.sqrt(v[p] ** 2 + 2 * 14 * ds)); }
    for (let i = n * 2; i > 0; i--) { const p = i % n, q = (i - 1 + n) % n; v[q] = Math.min(v[q], Math.sqrt(v[p] ** 2 + 2 * 42 * ds)); }
  }
  const tAt = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) tAt[i + 1] = tAt[i] + ds / v[i];
  const T = tAt[n];
  const sAt = (t) => { t = ((t % T) + T) % T; let lo = 0, hi = n; while (hi - lo > 1) { const m = (lo + hi) >> 1; tAt[m] <= t ? (lo = m) : (hi = m); } const f = (t - tAt[lo]) / (tAt[hi] - tAt[lo]); return (lo + f) * ds; };
  const vAt = (s) => v[Math.floor((s / L) * n) % n];
  return { T, sAt, vAt, L };
})();
const carState = { pos: new THREE.Vector3(), dir: new THREE.Vector3(1, 0, 0), u: 0, v: 0, aero: 0 };
function poseCar(simT) {
  const s = lap.sAt(simT), u = s / lap.L;
  const p = W.curve.getPointAt(u), t = W.curve.getTangentAt(u);
  car.position.set(p.x, 0, p.z); car.rotation.y = Math.atan2(-t.z, t.x);
  const v = lap.vAt(s);
  // Straight Mode only on fast, straight running (deterministic from position)
  let open = 0; for (const k of [0, 0.01, 0.02]) open += lap.vAt((s + k * lap.L) % lap.L) > 70 ? 1 : 0;
  const aero = clamp(open / 3, 0, 1);
  car.userData.setAero(aero);
  car.userData.wheels.forEach((w) => (w.rotation.z = -s / 0.36));
  Object.assign(carState, { u, v, aero }); carState.pos.copy(car.position); carState.dir.copy(t);
}

// ---------------------------------------------------------------- data flows
const linkVS = "#include <common>\n#include <logdepthbuf_pars_vertex>\nvarying vec2 vUv; varying float vD; void main(){ vUv = uv; vec4 mv = modelViewMatrix*vec4(position,1.); vD = -mv.z; gl_Position = projectionMatrix*mv;\n#include <logdepthbuf_vertex>\n}";
const linkFS = `#include <logdepthbuf_pars_fragment>
uniform vec3 uColor; uniform float uOpacity, uDash, uLen, uTime, uDashLen; varying vec2 vUv; varying float vD;
  void main(){
#include <logdepthbuf_fragment>
    float s = vUv.x * uLen;
    if (uDash > 0.5 && fract(s / uDashLen) > 0.55) discard;
    float pulse = pow(0.5 + 0.5 * sin((s / uDashLen - uTime * 1.6) * 3.14159), 8.0);
    gl_FragColor = vec4(uColor * (0.55 + 0.35 * pulse), uOpacity * smoothstep(6.0, 40.0, vD)); }`;
const anchor = (id) => (id === "car" ? carState.pos.clone().add(new THREE.Vector3(0, 0.9, 0)) : W.anchors[id].clone());
const isWorld = (id) => NODES[id]?.zone === "world";
const links = [];
const packetGeo = new THREE.SphereGeometry(1, 12, 8);
const pk = {}; // per category instanced packets
for (const c of CATEGORIES) {
  const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(c.color).multiplyScalar(3.2), toneMapped: false });
  const im = new THREE.InstancedMesh(packetGeo, m, 400); im.frustumCulled = false; im.count = 0; scene.add(im); pk[c.id] = im;
}
function linkCurve(a, b, L, alt = 0) {
  const longHaul = a.distanceTo(b) > 220;
  const mid = a.clone().lerp(b, 0.5);
  const d = a.distanceTo(b);
  mid.y = Math.max(a.y, b.y) + (longHaul ? 70 + d * 0.22 : 4 + d * 0.14);
  if (alt) { const side = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3(0, 1, 0)).normalize(); mid.addScaledVector(side, (longHaul ? 22 : 3) * alt); mid.y += longHaul ? 14 : 1; }
  return new THREE.QuadraticBezierCurve3(a, mid, b);
}
for (const L of LINKS) {
  const dynamic = L.from === "car" || L.to === "car";
  const rec = { ...L, dynamic, color: new THREE.Color(CAT[L.cat].color), long: isWorld(L.from) || isWorld(L.to) || (L.from === "etc" && isWorld(L.to)) };
  if (!dynamic) {
    rec.curve = linkCurve(anchor(L.from), anchor(L.to), L, L.alt || 0);
    rec.len = rec.curve.getLength();
    const r = rec.len > 220 ? 0.42 : 0.12;
    const mat = new THREE.ShaderMaterial({ vertexShader: linkVS, fragmentShader: linkFS, transparent: true, depthWrite: false,
      uniforms: { uColor: { value: rec.color }, uOpacity: { value: 0.6 }, uDash: { value: L.conf === "asm" ? 1 : 0 }, uLen: { value: rec.len }, uTime: { value: 0 }, uDashLen: { value: rec.len > 220 ? 26 : 3 } } });
    rec.mesh = new THREE.Mesh(new THREE.TubeGeometry(rec.curve, Math.max(24, Math.floor(rec.len / 3)), r, 6), mat); scene.add(rec.mesh);
    rec.mat = mat; rec.travel = rec.len > 220 ? 5.2 : 2.4; rec.K = rec.len > 220 ? 9 : 5;
  } else {
    const g = new THREE.BufferGeometry().setFromPoints(new Array(33).fill(0).map(() => new THREE.Vector3()));
    const mat = L.conf === "asm" ? new THREE.LineDashedMaterial({ color: rec.color, dashSize: 1, gapSize: 0.8, transparent: true, opacity: 0.8 }) : new THREE.LineBasicMaterial({ color: rec.color, transparent: true, opacity: 0.8 });
    rec.line = new THREE.Line(g, mat); rec.line.frustumCulled = false; scene.add(rec.line); rec.lmat = mat;
    rec.travel = 0.9; rec.K = 6;
  }
  links.push(rec);
}
// island name tags (places away from the circuit)
const islandLabels = Object.entries(W.islands).map(([id, I]) => {
  const el = document.createElement("div"); el.className = "dj-isl"; el.innerHTML = `<b>${esc(I.title)}</b><small>${esc(I.sub)}</small>`; $(".dj-labels").appendChild(el);
  return { el, p: new THREE.Vector3(I.p[0], I.p[1] - 8, I.p[2] - I.r) };
});
// long-haul labels: the break between the circuit and the rest of the world
const haulLabels = [];
for (const [lid, txt] of [["b3", "F1 fibre backbone · 180–250 ms"], ["h1", "Team's private link · ~10–181 ms"], ["r6", "Link to FIA ROC"], ["b4", "AWS Direct Connect ×2"], ["b6", "World feed · 180+ territories"]]) {
  const rec = links.find((l) => l.id === lid); if (!rec) continue;
  const el = document.createElement("div"); el.className = "dj-haul"; el.textContent = txt; $(".dj-labels").appendChild(el);
  haulLabels.push({ rec, el, u: lid === "r6" ? 0.42 : 0.5 });
}

let active = new Set(CATEGORIES.map((c) => c.id));
const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpS = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
function nearestAntenna(p) { let best = W.antennaTops[0], d = 1e9; for (const a of W.antennaTops) { const k = a.distanceToSquared(p); if (k < d) { d = k; best = a; } } return best; }
function nearestLoop(u) { let best = null, d = 1e9; for (const l of W.loops) { let k = ((l.u - u + 1) % 1) * lap.L; if (k > lap.L / 2) k -= lap.L; if (Math.abs(k) < d) { d = Math.abs(k); best = l; } } return { loop: best, dist: d }; }
function updateFlows(simT, t) {
  const counts = Object.fromEntries(CATEGORIES.map((c) => [c.id, 0]));
  const camPos = camera.position;
  const carP = anchor("car");
  for (const rec of links) {
    const on = active.has(rec.cat);
    let curve = rec.curve, visible = on;
    if (rec.dynamic) {
      let a, b;
      const other = rec.from === "car" ? rec.to : rec.from;
      let target;
      if (other === "antennas") target = nearestAntenna(carP);
      else if (other === "loops") { const { loop, dist } = nearestLoop(carState.u); target = loop.pos.clone().setY(0.1); visible = visible && dist < 45; }
      else target = W.anchors[other];
      a = rec.from === "car" ? carP : target.clone(); b = rec.from === "car" ? target.clone() : carP;
      curve = linkCurve(a, b, rec);
      rec.curveNow = curve;
      const arr = rec.line.geometry.attributes.position;
      for (let i = 0; i <= 32; i++) { const p = curve.getPoint(i / 32); arr.setXYZ(i, p.x, p.y, p.z); }
      arr.needsUpdate = true; rec.line.geometry.computeBoundingSphere(); if (rec.conf === "asm") rec.line.computeLineDistances();
      rec.line.visible = visible; rec.lmat.opacity = 0.75;
    } else {
      rec.mat.uniforms.uTime.value = t;
      rec.mat.uniforms.uOpacity.value = on ? (rec.long ? 0.55 : 0.7) : 0.05;
    }
    if (!visible) continue;
    const im = pk[rec.cat];
    const dirs = rec.both ? [1, -1] : [1];
    for (const dir of dirs) for (let k = 0; k < rec.K; k++) {
      const n = counts[rec.cat]; if (n >= im.instanceMatrix.count) break;
      let u = ((t / rec.travel + k / rec.K + (dir < 0 ? 0.5 / rec.K : 0)) % 1);
      if (dir < 0) u = 1 - u;
      const p = curve.getPoint(u), dv = curve.getPoint(clamp(u + 0.01 * dir, 0, 1)).sub(p);
      if (dv.lengthSq() < 1e-10) dv.copy(up);
      const size = clamp(camPos.distanceTo(p) * 0.0032, 0.03, 1.5);
      tmpQ.setFromUnitVectors(up, dv.normalize());
      tmpS.set(size * 0.75, size * 1.9, size * 0.75);
      tmpM.compose(p, tmpQ, tmpS); im.setMatrixAt(n, tmpM); counts[rec.cat]++;
    }
  }
  for (const c of CATEGORIES) { pk[c.id].count = counts[c.id]; pk[c.id].instanceMatrix.needsUpdate = true; }
}

// ---------------------------------------------------------------- labels & hotspots
const labelsEl = $(".dj-labels");
const nodeLabels = Object.entries(NODES).map(([id, n]) => {
  const el = document.createElement("button"); el.type = "button"; el.className = "dj-node " + (n.zone === "world" ? "is-world" : "is-track");
  el.innerHTML = `<i></i><span>${esc(n.name)}</span>`; el.setAttribute("aria-label", `${n.name}: open details`);
  el.addEventListener("click", (e) => { e.stopPropagation(); openNode(id); });
  labelsEl.appendChild(el); return { id, el };
});
const spotEls = CAR_SPOTS.map((s, i) => {
  const el = document.createElement("button"); el.type = "button"; el.className = "dj-spot"; el.innerHTML = `<b>${i + 1}</b><span>${esc(s.name)}</span>`;
  el.setAttribute("aria-label", s.name);
  el.addEventListener("click", (e) => { e.stopPropagation(); openSpot(s); });
  labelsEl.appendChild(el); return { s, el };
});
const v3 = new THREE.Vector3();
let showSpots = new Set(), labelMode = "all", stepNodes = new Set(Object.keys(NODES));
function project(p) { v3.copy(p).project(camera); const r = canvas.getBoundingClientRect(); return { x: (v3.x * 0.5 + 0.5) * r.width, y: (-v3.y * 0.5 + 0.5) * r.height, ok: v3.z < 1 && Math.abs(v3.x) < 1.05 && Math.abs(v3.y) < 1.05 }; }
function updateLabels() {
  const carNear = camera.position.distanceTo(carState.pos) < 40;
  beacon.material.opacity = clamp((camera.position.distanceTo(carState.pos) - 30) / 200, 0, 0.35);
  const placed = [];
  for (const { id, el } of nodeLabels) {
    const p = id === "car" ? carState.pos.clone().add(new THREE.Vector3(0, carNear ? 1.6 : 6, 0)) : anchor(id).add(new THREE.Vector3(0, isWorld(id) ? 6 : 2.5, 0));
    const q = project(p);
    const near = mode !== "tour" ? camera.position.distanceTo(p) < Math.max(420, camera.position.distanceTo(controls.target) * 2.2) : stepNodes.has(id) && camera.position.distanceTo(p) < camera.position.distanceTo(controls.target) * 1.6 + 60;
    let show = q.ok && near && labelMode !== "none" && !(id === "car" && carNear) && (labelMode === "all" || labelMode === id);
    if (show) { const w = el._w || (el._w = Math.max(60, el.textContent.length * 6.6 + 26)); const r = [q.x - 8, q.y - 11, q.x + w, q.y + 11];
      if (placed.some((o) => r[0] < o[2] && r[2] > o[0] && r[1] < o[3] && r[3] > o[1])) show = false; else placed.push(r); }
    el.style.display = show ? "" : "none";
    if (show) el.style.transform = `translate(${q.x}px,${q.y}px)`;
  }
  for (const { s, el } of spotEls) {
    const p = car.localToWorld(new THREE.Vector3(...s.at)); const q = project(p);
    const show = q.ok && showSpots.has(s.id) && carNear;
    el.style.display = show ? "" : "none"; if (show) el.style.transform = `translate(${q.x}px,${q.y}px)`;
  }
  for (const il of islandLabels) { const q = project(il.p); const show = q.ok && labelMode !== "none" && (mode !== "tour" || camera.position.distanceTo(il.p) < camera.position.distanceTo(controls.target) * 1.6 + 60); il.el.style.display = show ? "" : "none"; if (show) il.el.style.transform = `translate(${q.x}px,${q.y}px)`; }
  for (const h of haulLabels) {
    const q = project(h.rec.curve.getPoint(h.u));
    const show = q.ok && mode === "tour" && active.has(h.rec.cat) && camera.position.distanceTo(carState.pos) > 60;
    h.el.style.display = show ? "" : "none"; if (show) h.el.style.transform = `translate(${q.x}px,${q.y}px)`;
  }
}

// ---------------------------------------------------------------- camera poses for the tour
const P = (x, y, z) => new THREE.Vector3(x, y, z);
const sf = W.curve.getPointAt(0.255);
function carPose(off, look, simT) {
  const fw = carState.dir.clone(), side = new THREE.Vector3(-fw.z, 0, fw.x);
  const at = (o) => carState.pos.clone().addScaledVector(fw, o[0]).add(new THREE.Vector3(0, o[1], 0)).addScaledVector(side, o[2]);
  return { pos: at(off), target: at(look) };
}
const POSES = {
  overview: () => ({ pos: P(-30, 290, -330), target: P(160, 20, 240) }),
  car: () => carPose([4.6, 1.9, 4.4], [0.2, 0.45, 0]),
  carNose: () => carPose([3.6, 1.35, 2.1], [1.3, 0.45, 0]),
  antennas: () => ({ pos: P(-205, 30, -14), target: P(-128, 14, 44) }),
  garage: () => ({ pos: P(-48, 13, 52), target: P(-26, 3.6, 80) }),
  loops: () => ({ pos: P(sf.x + 30, 11, sf.z - 22), target: P(sf.x - 6, 0, sf.z + 6) }),
  rc: () => ({ pos: P(52, 38, 22), target: P(8, 14, 88) }),
  etc: () => ({ pos: P(22, 42, 70), target: P(72, 4, 128) }),
  longhaul: () => ({ pos: P(330, 200, -170), target: P(90, 50, 330) }),
  mtc: () => ({ pos: P(150, 95, 450), target: P(70, 46, 568) }),
  aws: () => ({ pos: P(240, 165, 380), target: P(350, 110, 500) }),
  hq: () => ({ pos: P(-130, 95, 380), target: P(-240, 38, 470) }),
  fans: () => ({ pos: P(390, 100, 190), target: P(520, 34, 320) }),
};
const STEP_POSE = ["overview", "car", "carNose", "antennas", "garage", "loops", "rc", "etc", "longhaul", "mtc", "aws", "hq", "fans", "overview"];
const STEP_SCALE = [1, 0.06, 0.05, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1];          // slow motion while we look at the car
const STEP_DUR = TOUR.map((s) => clamp(4.2 + s.b.split(" ").length * 0.16, 7, 12));
const STEP_START = STEP_DUR.reduce((a, d, i) => (a.push(a[i] + d), a), [0]);
const TOUR_LEN = STEP_START[STEP_START.length - 1];
const TRANS = 2.2;
const stepAt = (tt) => { for (let i = TOUR.length - 1; i >= 0; i--) if (tt >= STEP_START[i]) return i; return 0; };
// simulated time as a pure function of tour time (integrates the per-step time scale with eased changes)
const SIM_TAB = (() => { const dt = 1 / 120, n = Math.ceil(TOUR_LEN / dt) + 2, a = new Float64Array(n); let s = 0, sc = 1;
  for (let i = 1; i < n; i++) { const tt = i * dt, k = stepAt(tt); sc += (STEP_SCALE[k] - sc) * Math.min(1, dt * 2.2); s += dt * sc; a[i] = s; } return { a, dt }; })();
const simAtTour = (tt) => { const f = clamp(tt, 0, TOUR_LEN) / SIM_TAB.dt, i = Math.floor(f), r = f - i; return SIM_TAB.a[i] + ((SIM_TAB.a[i + 1] ?? SIM_TAB.a[i]) - SIM_TAB.a[i]) * r + 40; };
function tourPose(tt, simT) {
  const i = stepAt(tt), local = tt - STEP_START[i];
  const cur = POSES[STEP_POSE[i]](simT);
  if (local >= TRANS || (i === 0 && !blendFrom)) return cur;
  const prev = blendFrom && blendFrom.step === i ? blendFrom : POSES[STEP_POSE[Math.max(0, i - 1)]](simT);
  const k = ease(clamp(local / TRANS, 0, 1));
  // lift the camera mid-transition when travelling far, so it never cuts through buildings
  const pos = prev.pos.clone().lerp(cur.pos, k), target = prev.target.clone().lerp(cur.target, k);
  const d = prev.pos.distanceTo(cur.pos); pos.y += Math.sin(k * Math.PI) * Math.min(120, d * 0.25);
  return { pos, target };
}
let blendFrom = null;

// ---------------------------------------------------------------- UI: tour card, filters, panels
const ui = {
  card: $(".dj-card"), title: $(".dj-card h2"), body: $(".dj-card p"), count: $(".dj-count"), src: $(".dj-card .dj-src"), dots: $(".dj-dots"),
  play: $("[data-act=play]"), info: $(".dj-info"), sources: $(".dj-sources"), chips: $(".dj-chips"), modeBtns: root.querySelectorAll("[data-mode]"), aero: $(".dj-aero"),
};
TOUR.forEach((_, i) => { const b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-label", `Step ${i + 1}`); b.addEventListener("click", () => goStep(i)); ui.dots.appendChild(b); });
const allChip = document.createElement("button"); allChip.type = "button"; allChip.className = "dj-chip on"; allChip.textContent = "All flows"; ui.chips.appendChild(allChip);
const chipEls = CATEGORIES.map((c) => { const b = document.createElement("button"); b.type = "button"; b.className = "dj-chip on"; b.style.setProperty("--c", c.color); b.innerHTML = `<i></i>${esc(c.short)}`; b.title = c.name; b.dataset.cat = c.id; ui.chips.appendChild(b); return b; });
function setActive(cats, fromUser) {
  active = new Set(cats);
  chipEls.forEach((b) => b.classList.toggle("on", active.has(b.dataset.cat)));
  allChip.classList.toggle("on", active.size === CATEGORIES.length);
  if (fromUser && mode === "tour") setMode("explore", true);
}
allChip.addEventListener("click", () => setActive(CATEGORIES.map((c) => c.id), true));
chipEls.forEach((b) => b.addEventListener("click", () => {
  const id = b.dataset.cat;
  if (active.size === CATEGORIES.length) setActive([id], true);
  else { const n = new Set(active); n.has(id) ? n.delete(id) : n.add(id); setActive(n.size ? [...n] : CATEGORIES.map((c) => c.id), true); }
}));
const srcChip = (id) => SOURCES[id] ? `<a href="${esc(SOURCES[id].u)}" target="_blank" rel="noopener" title="${esc(SOURCES[id].t)}">${esc(SOURCES[id].t.split(":")[0])}</a>` : "";
const confTag = (c) => `<span class="dj-conf c-${c}" title="${esc(CONF[c].desc)}">${esc(CONF[c].label)}</span>`;
function renderStep(i) {
  const s = TOUR[i];
  ui.title.textContent = s.t; ui.body.textContent = s.b;
  ui.count.textContent = `${i + 1} / ${TOUR.length}`;
  ui.src.innerHTML = s.src ? "Sources: " + s.src.map(srcChip).join(" · ") : "";
  [...ui.dots.children].forEach((d, k) => d.classList.toggle("on", k === i));
  setActive(s.show === "all" ? CATEGORIES.map((c) => c.id) : s.show, false);
  showSpots = new Set(s.spots || []);
  stepNodes = new Set(s.show === "all" ? Object.keys(NODES) : LINKS.filter((l) => s.show.includes(l.cat)).flatMap((l) => [l.from, l.to]));
  stepNodes.delete("car");
  labelMode = STEP_POSE[i] === "car" || STEP_POSE[i] === "carNose" ? "none" : "all";
  root.classList.toggle("is-compact", i > 0);
  ui.card.classList.remove("swap"); void ui.card.offsetWidth; ui.card.classList.add("swap");
}
function openNode(id) {
  const n = NODES[id]; if (!n) return;
  const ins = LINKS.filter((l) => l.to === id || (l.both && l.from === id)), outs = LINKS.filter((l) => l.from === id || (l.both && l.to === id));
  const flow = (arr, dir) => arr.length ? `<h4>${dir}</h4><ul class="dj-flows">${arr.map((l) => `<li style="--c:${CAT[l.cat].color}"><i></i><span>${esc(l.label)}</span>${confTag(l.conf)}</li>`).join("")}</ul>` : "";
  ui.info.innerHTML = `<button type="button" class="dj-x" aria-label="Close">×</button>
    <div class="dj-zone ${n.zone === "world" ? "is-world" : "is-track"}">${n.zone === "world" ? "Away from the circuit" : "At the circuit"} · ${esc(n.where)}</div>
    <h3>${esc(n.name)}</h3><p>${esc(n.role)}</p>
    <ul class="dj-facts">${n.facts.map(([f, s, c]) => `<li>${esc(f)} ${confTag(c)} ${s ? srcChip(s) : ""}</li>`).join("")}</ul>
    ${flow(outs, "Sends")}${flow(ins, "Receives")}`;
  ui.info.hidden = false; ui.info.querySelector(".dj-x").onclick = () => (ui.info.hidden = true);
  if (mode !== "tour") flyTo(id === "car" ? null : nodePose(id), id === "car");
}
function openSpot(s) {
  ui.info.innerHTML = `<button type="button" class="dj-x" aria-label="Close">×</button><div class="dj-zone is-track">On the car</div><h3>${esc(s.name)}</h3><p>${esc(s.text)}</p><p>${confTag(s.conf)} ${srcChip(s.src)}</p>`;
  ui.info.hidden = false; ui.info.querySelector(".dj-x").onclick = () => (ui.info.hidden = true);
}
function nodePose(id) {
  const key = { antennas: "antennas", garage: "garage", pitwall: "garage", loops: "loops", rc: "rc", etc: "etc", marshals: null, cams: null, mtc: "mtc", roc: "mtc", aws: "aws", hq: "hq", fans: "fans" }[id];
  if (key) return POSES[key]();
  const a = anchor(id); return { pos: a.clone().add(P(-40, 30, -40)), target: a };
}
// sources drawer
ui.sources.querySelector(".dj-srclist").innerHTML = Object.entries(SOURCES).map(([id, s]) => `<li id="src-${id}"><a href="${esc(s.u)}" target="_blank" rel="noopener">${esc(s.t)}</a><small>${esc(s.k)}</small></li>`).join("");
root.querySelector("[data-act=resume]").addEventListener("click", () => { setMode("tour"); playing = true; syncPlay(); });
$(".dj-keycats").innerHTML = CATEGORIES.map((c) => `<div><i style="--c:${c.color}"></i>${esc(c.name)}</div>`).join("");
root.querySelectorAll("[data-act=sources]").forEach((b) => b.addEventListener("click", () => { ui.sources.hidden = !ui.sources.hidden; ui.info.hidden = true; }));
ui.sources.querySelector(".dj-x").addEventListener("click", () => (ui.sources.hidden = true));

// ---------------------------------------------------------------- modes and interaction
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.dampingFactor = 0.08; controls.maxPolarAngle = Math.PI * 0.495; controls.minDistance = 3; controls.maxDistance = 1400;
controls.target.set(40, 10, 190);
controls.zoomToCursor = false; controls.screenSpacePanning = false; controls.panSpeed = 1.1;
let dragMove = true;
function setDrag(move) {
  dragMove = move;
  controls.mouseButtons = move ? { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE } : { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
  controls.touches = move ? { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE } : { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
  root.querySelectorAll("[data-drag]").forEach((b) => b.setAttribute("aria-pressed", String((b.dataset.drag === "move") === move)));
  const h = $(".dj-hint"); if (h) h.textContent = move ? "Drag to move · right-drag or two fingers to rotate · scroll or pinch to zoom" : "Drag to rotate · right-drag to move · scroll or pinch to zoom";
}
setDrag(true);
root.querySelectorAll("[data-drag]").forEach((b) => b.addEventListener("click", () => setDrag(b.dataset.drag === "move")));
const zoomBy = (k) => { if (mode === "tour") setMode("explore", true); fly = null; followCar = mode === "car" && followCar; const d = camera.position.clone().sub(controls.target); const len = clamp(d.length() * k, controls.minDistance, controls.maxDistance); camera.position.copy(controls.target).add(d.setLength(len)); };
root.querySelector("[data-act=zin]").addEventListener("click", () => zoomBy(0.7));
root.querySelector("[data-act=zout]").addEventListener("click", () => zoomBy(1.45));
root.querySelector("[data-act=home]").addEventListener("click", () => { if (mode === "car") flyTo(null, true); else { if (mode === "tour") setMode("explore", true); flyTo(POSES.overview()); } });
let mode = "tour", tourT = 0, playing = !REDUCED, simT = 40, followCar = false, fly = null;
function setMode(m, keepCam) {
  if (m !== mode) ui.info.hidden = true;
  mode = m;
  ui.modeBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === m)));
  root.classList.toggle("is-tour", m === "tour"); root.classList.toggle("is-car", m === "car");
  ui.aero.hidden = m !== "car";
  if (m === "tour") { blendFrom = { pos: camera.position.clone(), target: controls.target.clone(), step: stepAt(tourT) }; tourT = STEP_START[stepAt(tourT)]; renderStep(stepAt(tourT)); }
  if (m === "explore") { labelMode = "all"; showSpots = new Set(); followCar = false; setDrag(true); if (!keepCam) flyTo(POSES.overview()); }
  if (m === "car") { labelMode = "none"; showSpots = new Set(CAR_SPOTS.map((s) => s.id)); followCar = true; setDrag(false); setActive(CATEGORIES.map((c) => c.id)); flyTo(null, true); }
  root.classList.toggle("is-explore", m === "explore");
}
ui.modeBtns.forEach((b) => b.addEventListener("click", () => setMode(b.dataset.mode)));
function flyTo(pose, toCar) { fly = { from: { pos: camera.position.clone(), target: controls.target.clone() }, to: pose, toCar, t: 0 }; followCar = !!toCar; }
function goStep(i) { if (mode !== "tour") setMode("tour"); blendFrom = { pos: camera.position.clone(), target: controls.target.clone(), step: i }; tourT = STEP_START[i] + 0.001; renderStep(i); }
root.querySelector("[data-act=prev]").addEventListener("click", () => goStep(Math.max(0, stepAt(tourT) - (tourT - STEP_START[stepAt(tourT)] < 1.5 ? 1 : 0))));
root.querySelector("[data-act=next]").addEventListener("click", () => goStep((stepAt(tourT) + 1) % TOUR.length));
ui.play.addEventListener("click", () => { if (mode !== "tour") { setMode("tour"); playing = true; } else playing = !playing; syncPlay(); });
function syncPlay() { ui.play.setAttribute("aria-label", playing ? "Pause tour" : "Play tour"); ui.play.classList.toggle("is-playing", playing); }
let aeroForce = null;
ui.aero.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => { aeroForce = b.dataset.aero === "auto" ? null : Number(b.dataset.aero); ui.aero.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); }));
// user takes over the camera during the tour
canvas.addEventListener("pointerdown", () => { if (mode === "tour") { setMode("explore", true); } fly = null; });
// Map-style wheel zoom: move the camera and its target together toward the ground point under the cursor.
const zRay = new THREE.Raycaster(), zNdc = new THREE.Vector2(), zGround = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), zP = new THREE.Vector3();
canvas.parentElement.addEventListener("wheel", (e) => {
  if (e.target !== canvas && !e.target.closest(".dj-labels")) return;
  e.preventDefault(); e.stopPropagation();
  if (mode === "tour") setMode("explore", true); fly = null;
  const k = Math.exp(clamp(e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY, -240, 240) * 0.0016);
  if (mode === "car") { zoomBy(k); return; }
  const r = canvas.getBoundingClientRect();
  zNdc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  zRay.setFromCamera(zNdc, camera);
  const dist = camera.position.distanceTo(controls.target);
  const hit = zRay.ray.intersectPlane(zGround, zP);
  if (!hit || camera.position.distanceTo(zP) > dist * 4) zP.copy(controls.target);
  const nd = clamp(dist * k, controls.minDistance, controls.maxDistance), f = 1 - nd / dist;
  camera.position.lerp(zP, f); controls.target.lerp(zP, f);
}, { capture: true, passive: false });
// A drag that starts on a label still moves the map; a click without movement opens it.
let lblDown = null, lblDrag = false;
labelsEl.addEventListener("pointerdown", (e) => {
  if (!e.target.closest(".dj-node,.dj-spot") || e.button > 2) return;
  lblDown = e; lblDrag = false;
});
addEventListener("pointermove", (e) => {
  if (!lblDown || lblDrag || e.pointerId !== lblDown.pointerId || Math.hypot(e.clientX - lblDown.clientX, e.clientY - lblDown.clientY) < 6) return;
  lblDrag = true; canvas.dispatchEvent(new PointerEvent("pointerdown", lblDown)); canvas.dispatchEvent(new PointerEvent("pointermove", e));
});
addEventListener("pointerup", () => { if (!lblDrag) lblDown = null; });
labelsEl.addEventListener("click", (e) => { if (lblDrag) { e.stopPropagation(); e.preventDefault(); } lblDown = null; lblDrag = false; }, true);
root.querySelector("[data-act=full]").addEventListener("click", () => { document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen?.(); });
addEventListener("keydown", (e) => {
  if (!root.matches(":hover") && document.activeElement && !root.contains(document.activeElement)) return;
  if (e.key === "ArrowRight") goStep((stepAt(tourT) + 1) % TOUR.length);
  if (e.key === "ArrowLeft") goStep(Math.max(0, stepAt(tourT) - 1));
  if (e.key === "Escape") { ui.info.hidden = true; ui.sources.hidden = true; }
});

// ---------------------------------------------------------------- post-processing & sizing
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.55, 0.4, 1.6); composer.addPass(bloom);
composer.addPass(new OutputPass());
let useComposer = true;
function resize() {
  const r = root.getBoundingClientRect(), w = Math.max(320, r.width), h = Math.max(320, r.height);
  renderer.setSize(w, h, false); composer.setSize(w, h); camera.aspect = w / h;
  camera.fov = w < 700 ? 58 : 42; camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(root); resize();

// ---------------------------------------------------------------- frame
function shadowFollow(target, dist) {
  const size = clamp(dist * 0.55, 6, 240);
  sun.position.copy(target).addScaledVector(sunDir, 400); sun.target.position.copy(target);
  const c = sun.shadow.camera; c.left = -size; c.right = size; c.top = size; c.bottom = -size; c.near = 1; c.far = 900; c.updateProjectionMatrix();
}
function frame(t, simTime, cam) {
  poseCar(simTime);
  if (aeroForce !== null && mode === "car") car.userData.setAero(aeroForce);
  if (cam) { camera.position.copy(cam.pos); controls.target.copy(cam.target); camera.lookAt(cam.target); }
  camera.updateMatrixWorld();
  shadowFollow(controls.target, camera.position.distanceTo(controls.target));
  updateFlows(simTime, t);
  // timing loops flash as the car passes; marshal panels during the race-control step
  for (const l of W.loops) { let d = ((carState.u - l.u + 1) % 1) * lap.L; l.mat.emissiveIntensity = 0.25 + 1.1 * Math.exp(-d / 12); }
  const rcStep = mode === "tour" && STEP_POSE[stepAt(tourT)] === "rc";
  W.panels.forEach((m, k) => (m.emissiveIntensity = rcStep || k === 1 ? (Math.sin(t * 6 + k) > 0 ? 1.2 : 0.1) : 0.02));
  W.blink.forEach((m, k) => (m.material.emissiveIntensity = 0.4 + 0.6 * (Math.sin(t * 3 + k * 1.7) > 0.6 ? 1 : 0)));
  W.screens.forEach((m, k) => (m.emissiveIntensity = (m.userData.base ??= m.emissiveIntensity) * (0.85 + 0.15 * Math.sin(t * 2 + k))));
  updateLabels();
  useComposer ? composer.render() : renderer.render(scene, camera);
}
let timeScale = 1, last = performance.now(), wall = 0, frames = 0, slow = 0, tier = 0;
function loop(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now; wall += dt;
  let cam = null;
  if (mode === "tour") {
    if (playing) tourT += dt;
    if (tourT >= TOUR_LEN) { tourT = 0.001; blendFrom = { pos: camera.position.clone(), target: controls.target.clone(), step: 0 }; }
    const i = stepAt(tourT); if (i !== renderStep.cur) { renderStep.cur = i; renderStep(i); }
    timeScale += (STEP_SCALE[i] - timeScale) * Math.min(1, dt * 2.2); simT += dt * timeScale;
    poseCar(simT); cam = tourPose(tourT, simT);
  } else {
    simT += dt * (mode === "car" ? 0.08 : 1);
    if (fly) {
      fly.t = Math.min(1, fly.t + dt / 1.8); const k = ease(fly.t);
      const to = fly.toCar ? POSES.car() : fly.to;
      camera.position.lerpVectors(fly.from.pos, to.pos, k); controls.target.lerpVectors(fly.from.target, to.target, k);
      if (fly.t >= 1) fly = null;
    } else if (followCar) {
      const d = carState.pos.clone().sub(controls.target); d.y = 0; camera.position.add(d); controls.target.add(d);
    }
    controls.update();
    const tg = controls.target; const r = Math.hypot(tg.x - 120, tg.z - 230);
    if (r > 620) { const k = 620 / r, nx = 120 + (tg.x - 120) * k, nz = 230 + (tg.z - 230) * k; camera.position.x += nx - tg.x; camera.position.z += nz - tg.z; tg.x = nx; tg.z = nz; }
    if (tg.y < 0) { camera.position.y -= tg.y; tg.y = 0; }
  }
  frame(wall, simT, cam);
  // adaptive quality: drop bloom, then pixel ratio, then shadows on slow GPUs
  frames++; if (dt > 0.034) slow++;
  if (frames === 90) { if (slow > 45 && tier < 3) { tier++; if (tier === 1) useComposer = false; if (tier === 2) renderer.setPixelRatio(1); if (tier === 3) renderer.shadowMap.enabled = false; } frames = slow = 0; }
  requestAnimationFrame(loop);
}

// ---------------------------------------------------------------- start
renderStep.cur = 0; renderStep(0); syncPlay(); setMode("tour");
root.classList.add("is-ready"); if (CAPTURE) root.classList.add("is-capture"); $(".dj-loading")?.remove();
if (CAPTURE) {
  // pure function of time for frame-by-frame recording: the tour plays at its own pace
  window.__dj = {
    TOUR_LEN, STEP_START,
    renderAt(tt) {
      mode = "tour"; tourT = tt; const i = stepAt(tt);
      if (i !== renderStep.cur) { renderStep.cur = i; renderStep(i); }
      const st = simAtTour(tt); poseCar(st); frame(tt, st, tourPose(tt, st));
      return true;
    },
    still(name) { const p = POSES[name](); camera.position.copy(p.pos); controls.target.copy(p.target); camera.lookAt(p.target); frame(1, 40, p); },
    car: () => carState,
    lookCar(off, look, simTime = 40, aero = null) { poseCar(simTime); const p = carPose(off, look); aeroForce = aero; mode = aero === null ? "tour" : "car"; frame(1, simTime, p); frame(1, simTime, p); },
    pose(px, py, pz, tx, ty, tz, simTime = 40) { const p = { pos: P(px, py, pz), target: P(tx, ty, tz) }; frame(1, simTime, p); },
  };
  blendFrom = null;
} else requestAnimationFrame(loop);
