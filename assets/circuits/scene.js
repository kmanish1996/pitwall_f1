// The 3D circuit explorer (/tracks/<circuit>): a scale model of the circuit, built in the browser from one pole lap
// (data/tracks/<slug>.json). The track, its height, the car's speed and position are real; the ground between the
// track's own heights is interpolated, and the trees, buildings, stands and lights are illustrative.
// index.html loads this file when a circuit is opened and drives it through the object create() returns.
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { buildCar } from "/assets/data-journey/car.js";

const W = 6.5;                       // half the track's width, metres
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const C = (h) => new THREE.Color(h);

// what each place looks like: ground kind, how many trees and buildings
const PARK = { k: "park", trees: 2300, blocks: 0 }, DRY = { k: "dry", trees: 650, blocks: 0 }, DESERT = { k: "desert", trees: 130, blocks: 0 }, CITY = { k: "city", trees: 260, blocks: 330 };
const PLACE = {
  bahrain: { ...DESERT }, jeddah: { ...CITY, blocks: 260, sand: 1 }, lusail: { ...DESERT }, "yas-marina": { ...DESERT, blocks: 70 },
  "marina-bay": { ...CITY }, "las-vegas": { ...CITY, sand: 1 }, monaco: { ...CITY, blocks: 300, trees: 300 }, baku: { ...CITY, blocks: 380 }, miami: { ...CITY, blocks: 120, trees: 420 },
  madring: { ...CITY, blocks: 150, sand: 1 }, sochi: { ...CITY, blocks: 90, trees: 500 }, "albert-park": { ...PARK, trees: 1300, blocks: 40 }, montreal: { ...PARK, trees: 1300 }, "mexico-city": { ...PARK, trees: 900, blocks: 140 },
  interlagos: { ...PARK, trees: 900, blocks: 120 }, portimao: DRY, istanbul: DRY, "paul-ricard": DRY, barcelona: { ...DRY, trees: 900 }, cota: DRY, hungaroring: { ...DRY, trees: 1100 }, imola: { ...PARK, trees: 1300, blocks: 40 },
  zandvoort: { ...DRY, trees: 420, sand: 1 },
};
const GROUND = { // [low, high, beside the track]
  park: { day: ["#2C4A2B", "#5F7A3E", "#47632F"], night: ["#0A1A1C", "#123029", "#10231F"] },
  dry: { day: ["#5E6438", "#A08C58", "#7A7443"], night: ["#0F1720", "#1F2A2E", "#182124"] },
  desert: { day: ["#A67C48", "#D9B27A", "#BF9661"], night: ["#0F1626", "#26304A", "#1A2338"] },
  city: { day: ["#8D8A80", "#B4AD9C", "#A09C90"], night: ["#0A0F1A", "#182134", "#111827"] },
};

// ------------------------------------------------------------------ small helpers
function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function hash2(x, y) { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); }
function noise(x, y) { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return mix(mix(hash2(i, j), hash2(i + 1, j), a), mix(hash2(i, j + 1), hash2(i + 1, j + 1), a), b); }
const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.1 + 7, y * 2.1 + 3) * 0.3 + noise(x * 4.3 + 1, y * 4.3 + 9) * 0.15;
function canvasTex(w, h, draw, repeat, srgb = true) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const glowTex = () => canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.25, "rgba(255,255,255,.45)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
const SPEED = [[90, "#FF1A0F"], [150, "#FF7A00"], [210, "#FFC61F"], [270, "#1FE08A"], [330, "#1FA8FF"]].map(([v, c]) => [v, C(c)]);
export function speedColour(v, out = new THREE.Color()) {
  if (v <= SPEED[0][0]) return out.copy(SPEED[0][1]);
  for (let i = 1; i < SPEED.length; i++) if (v <= SPEED[i][0]) return out.copy(SPEED[i - 1][1]).lerp(SPEED[i][1], (v - SPEED[i - 1][0]) / (SPEED[i][0] - SPEED[i - 1][0]));
  return out.copy(SPEED[SPEED.length - 1][1]);
}

export async function create(host, { reduced = false } = {}) {
  const phone = matchMedia("(pointer:coarse)").matches;
  const r = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  r.toneMapping = THREE.NeutralToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = false;
  host.appendChild(r.domElement);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(36, 1, 1, 20000);
  const pm = new THREE.PMREMGenerator(r); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  const hemi = new THREE.HemisphereLight(0xffffff, 0x445544, 1), sun = new THREE.DirectionalLight(0xffffff, 2);
  sun.castShadow = true; sun.shadow.mapSize.set(phone ? 1024 : 2048, phone ? 1024 : 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 1.2; scene.add(hemi, sun, sun.target);
  const ctr = new OrbitControls(cam, r.domElement); ctr.enableDamping = true; ctr.dampingFactor = 0.07; ctr.maxPolarAngle = Math.PI * 0.485; ctr.minDistance = 18; ctr.screenSpacePanning = false; ctr.panSpeed = 1.2; ctr.autoRotateSpeed = 0.35;
  const composer = new EffectComposer(r), renderPass = new RenderPass(scene, cam), bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.62, 0.55, 0.92);
  composer.addPass(renderPass); composer.addPass(bloom); composer.addPass(new OutputPass());
  const U = { wide: { value: 1 }, head: { value: 0 }, line: { value: 1 }, trail: { value: 1 }, spill: { value: 1 }, contour: { value: 1 }, step: { value: 10 }, night: { value: 0 } }; // shared by the shaders below
  const glow = glowTex();

  const car = buildCar(); car.traverse((o) => { o.castShadow = false; o.receiveShadow = false; });
  const paints = []; car.traverse((o) => { const c = o.isMesh && o.material.vertexColors && o.geometry.attributes.color; if (c) paints.push([c, c.array.slice()]); });
  const carBox = new THREE.Group(); carBox.add(car); scene.add(carBox);
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 3.2), new THREE.MeshBasicMaterial({ map: canvasTex(64, 32, (g) => { const q = g.createRadialGradient(32, 16, 2, 32, 16, 30); q.addColorStop(0, "rgba(0,0,0,.75)"); q.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = q; g.fillRect(0, 0, 64, 32); }), transparent: true, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.06; carBox.add(blob);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, opacity: 0.7 })); scene.add(halo);

  const S = { d: null, place: PARK, night: false, ex: 1, speed: true, mode: "orbit", model: null, low: false, slow: 0, frames: 0, intro: 0, touched: false, bg: {}, tv: [], tvAt: -1, shake: 0 };
  ctr.addEventListener("start", () => { S.touched = true; S.intro = 0; ctr.autoRotate = false; S.onTouch && S.onTouch(); });

  // ---------------------------------------------------------------- the lap as a smooth curve
  let P, n, cum, L, Z;
  const at = (s) => { // position and direction at s metres into the lap
    s = ((s % L) + L) % L; let lo = 0, hi = n; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= s) lo = m; else hi = m; }
    const a = P[lo], b = P[(lo + 1) % n], f = (s - cum[lo]) / Math.max(1e-6, cum[lo + 1] - cum[lo]);
    return [mix(a[0], b[0], f), mix(a[2], b[2], f) * S.ex, -mix(a[1], b[1], f)];
  };
  const pose = (s, w = 4) => { // averaged over a few metres, so the car doesn't twitch at each data point
    const p = at(s), a = at(s - w), b = at(s + w), dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], h = Math.hypot(dx, dz);
    return { x: (p[0] * 2 + a[0] + b[0]) / 4, y: (p[1] * 2 + a[1] + b[1]) / 4, z: (p[2] * 2 + a[2] + b[2]) / 4, yaw: Math.atan2(-dz, dx), pitch: Math.atan2(dy, h), fx: dx / h, fz: dz / h };
  };
  const nrm = (i) => { const a = P[(i - 1 + n) % n], b = P[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, -dx / l]; }; // to the left, in x and z

  // distance to the track: a coarse grid of lap points makes thousands of lookups cheap
  const near = { cell: 60, map: new Map() };
  const buildNear = () => { near.map.clear(); for (let i = 0; i < n; i++) { const k = Math.floor(P[i][0] / near.cell) + "," + Math.floor(-P[i][1] / near.cell); (near.map.get(k) || near.map.set(k, []).get(k)).push(i); } };
  const nearest = (x, z, rad = 60) => { let best = 1e9, bi = -1; const cx = Math.floor(x / near.cell), cz = Math.floor(z / near.cell), q = Math.ceil(rad / near.cell); for (let a = -q; a <= q; a++) for (let b = -q; b <= q; b++) { const L0 = near.map.get(cx + a + "," + (cz + b)); if (L0) for (const i of L0) { const dx = P[i][0] - x, dz = -P[i][1] - z, dd = dx * dx + dz * dz; if (dd < best) { best = dd; bi = i; } } } return [Math.sqrt(best), bi]; };

  // ---------------------------------------------------------------- ribbons that follow the track
  // They widen when seen from far away (U.wide), so the circuit stays easy to read at model size.
  const widen = (m, extra = 0, by = U.wide) => { m.onBeforeCompile = (sh) => { sh.uniforms.uWide = by; sh.vertexShader = "attribute vec3 aOut;uniform float uWide;\n" + sh.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>\ntransformed+=aOut*(uWide-1.0)${extra ? `;transformed.y+=(uWide-1.0)*${extra.toFixed(2)}` : ""};`); }; m.customProgramCacheKey = () => "wide" + extra; return m; };
  function strip(o1, o2, lift, { ids = null, col = null, vStep = 0, h2 = null } = {}) {
    const N = ids ? ids.length : n + 1, pos = [], out = [], uv = [], co = [], ind = [], nm = []; let run = 0;
    for (let k = 0; k < N; k++) {
      const i = ids ? ids[k] : k % n, p = P[i], [nx, nz] = nrm(i), y = p[2] * S.ex + lift;
      if (k) { const q = P[ids ? ids[k - 1] : (k - 1) % n]; run += Math.hypot(p[0] - q[0], p[1] - q[1]); }
      for (const [j, o] of [[0, o1], [1, o2]]) { pos.push(p[0] + nx * o, h2 !== null && j ? y + h2 : y, -p[1] + nz * o); out.push(nx * o, 0, nz * o); nm.push(0, 1, 0); uv.push(j, vStep ? run / vStep : (ids ? k / (N - 1) : cumN(k))); if (col) { const c = col(i, k); co.push(c.r, c.g, c.b); } }
      if (k < N - 1) { const a = k * 2; ind.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nm, 3)); g.setAttribute("aOut", new THREE.Float32BufferAttribute(out, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); if (col) g.setAttribute("color", new THREE.Float32BufferAttribute(co, 3)); g.setIndex(ind); if (h2 !== null) g.computeVertexNormals(); return g;
  }
  const cumN = (k) => (k >= n ? 1 : cum[k] / L);

  // ---------------------------------------------------------------- the ground
  let T; // { x0, z0, nx, nz, cell, H, cx, cz, hx, hz, r, base }
  function terrain() {
    const xs = P.map((p) => p[0]), zs = P.map((p) => -p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), span = Math.max(x1 - x0, z1 - z0);
    const M = clamp(span * 0.06, 85, 140), hx = (x1 - x0) / 2 + M, hz = (z1 - z0) / 2 + M, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const cell = Math.sqrt((4 * hx * hz) / (phone ? 26000 : 46000)), nx = Math.ceil((2 * hx) / cell) + 1, nz = Math.ceil((2 * hz) / cell) + 1, H = new Float32Array(nx * nz), D = new Float32Array(nx * nz);
    const step = Math.max(1, Math.round(n / 260)), q = []; for (let i = 0; i < n; i += step) q.push([P[i][0], -P[i][1], P[i][2]]);
    const zmax = Math.max(...Z), rough = S.place.k === "city" ? 0.4 : S.place.k === "desert" ? 5 : 9;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = cx - hx + (i * 2 * hx) / (nx - 1), z = cz - hz + (j * 2 * hz) / (nz - 1); let sw = 0, sh = 0;
      for (const p of q) { const dx = p[0] - x, dz = p[1] - z, w = 1 / (dx * dx + dz * dz + 900), ww = w * w; sw += ww; sh += ww * p[2]; }
      let h = (sh / sw) * S.ex; const [dm, k] = nearest(x, z, 120), far = smooth(35, 260, dm);
      h += (fbm(x / 190 + 40, z / 190 + 11) - 0.45) * 2 * rough * (1 + zmax * 0.025) * far * Math.min(2.2, 1 + S.ex * 0.12);
      if (k >= 0 && dm < 90) { // next to the track the ground sits just under it; where two parts cross, under the lower one
        let hz0 = P[k][2]; for (const [a, b] of [[0, 0]]) { const c0 = Math.floor(x / near.cell), c1 = Math.floor(z / near.cell); for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) { const L0 = near.map.get(c0 + u + "," + (c1 + v)); if (L0) for (const m of L0) { const gap = Math.abs(m - k), g2 = Math.min(gap, n - gap); if (g2 > 14 && P[m][2] < hz0 - 1.5 && Math.hypot(P[m][0] - x, -P[m][1] - z) < 24 + cell) hz0 = P[m][2]; } } }
        const slope = Math.abs(P[(k + 2) % n][2] - P[(k - 2 + n) % n][2]) / 20;
        h = mix(hz0 * S.ex - 0.45 - slope * S.ex * cell * 0.75, h, smooth(15 + cell, 85, dm));
      }
      H[j * nx + i] = h; D[j * nx + i] = dm;
    }
    let lo = 1e9; for (const h of H) lo = Math.min(lo, h);
    return { nx, nz, cell, H, D, cx, cz, hx, hz, r: Math.min(hx, hz) * 0.22, base: lo - span * 0.035, lo, span };
  }
  const ground = (x, z) => { const u = clamp(((x - T.cx + T.hx) / (2 * T.hx)) * (T.nx - 1), 0, T.nx - 1.001), v = clamp(((z - T.cz + T.hz) / (2 * T.hz)) * (T.nz - 1), 0, T.nz - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, H = T.H, k = j * T.nx + i; return mix(mix(H[k], H[k + 1], a), mix(H[k + T.nx], H[k + T.nx + 1], a), b); };
  const inside = (x, z, pad = 0) => { const a = Math.abs(x - T.cx) - (T.hx - T.r), b = Math.abs(z - T.cz) - (T.hz - T.r); return Math.hypot(Math.max(a, 0), Math.max(b, 0)) < T.r - pad && Math.abs(x - T.cx) < T.hx - pad && Math.abs(z - T.cz) < T.hz - pad; };

  function groundMeshes(g) {
    const pal = GROUND[S.place.k][S.night ? "night" : "day"].map(C), sand = C(S.night ? "#1D2338" : "#D2B682"), green = C(S.night ? "#10292A" : "#587440"), pos = [], col = [], ind = [], dist = [], c = new THREE.Color(), top = Math.max(...T.H), rg = Math.max(1, top - T.lo);
    for (let j = 0; j < T.nz; j++) for (let i = 0; i < T.nx; i++) {
      const k = j * T.nx + i, x = T.cx - T.hx + (i * 2 * T.hx) / (T.nx - 1), z = T.cz - T.hz + (j * 2 * T.hz) / (T.nz - 1), h = T.H[k]; pos.push(x, h, z);
      c.copy(pal[0]).lerp(pal[1], clamp((h - T.lo) / rg, 0, 1) * 0.75 + (fbm(x / 60, z / 60) - 0.5) * 0.7); if (S.place.k === "city" && !S.place.sand) c.lerp(green, smooth(0.52, 0.62, fbm(x / 110 + 21, z / 110 + 4)) * 0.85); if (S.place.sand) c.lerp(sand, smooth(0.45, 0.6, fbm(x / 130 + 5, z / 130)) * 0.8);
      c.lerp(pal[2], 1 - smooth(16, 60, T.D[k])); col.push(c.r, c.g, c.b);
      dist.push(Math.min(T.D[k], 400)); if (i < T.nx - 1 && j < T.nz - 1) ind.push(k, k + T.nx, k + 1, k + 1, k + T.nx, k + T.nx + 1);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); geo.setAttribute("aD", new THREE.Float32BufferAttribute(dist, 1)); geo.setIndex(ind); geo.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0, envMapIntensity: 0.25 });
    m.onBeforeCompile = (sh) => { // rounded corners, and contour lines like a hiking map
      Object.assign(sh.uniforms, { uStep: U.step, uNight: U.night, uBox: { value: new THREE.Vector4(T.cx, T.cz, T.hx, T.hz) }, uR: { value: T.r }, uLine: { value: C(S.place.k === "desert" ? "#FF9A4A" : S.place.k === "city" ? "#5E8CFF" : "#3FE0B4") } });
      sh.vertexShader = "attribute float aD;varying float vD;varying vec3 vW;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvW=position;vD=aD;");
      sh.fragmentShader = "varying float vD;varying vec3 vW;uniform float uStep,uNight,uR;uniform vec4 uBox;uniform vec3 uLine;float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}\n" + sh.fragmentShader
        .replace("#include <clipping_planes_fragment>", "vec2 qb=max(abs(vW.xz-uBox.xy)-(uBox.zw-uR),0.0);if(length(qb)>uR)discard;\n#include <clipping_planes_fragment>")
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\nfloat hq=vW.y/uStep,fw=max(fwidth(hq),1e-4),ln=1.0-smoothstep(0.6,1.7,abs(fract(hq-0.5)-0.5)/fw);ln*=(1.0-smoothstep(0.18,0.5,fw))*smoothstep(22.0,60.0,vD);\nfloat gr=ns(vW.xz*0.9)*0.55+ns(vW.xz*0.17)*0.45;diffuseColor.rgb*=0.72+gr*0.56;\ntotalEmissiveRadiance+=uLine*ln*0.13*uNight;diffuseColor.rgb*=1.0-ln*0.3*(1.0-uNight);");
    };
    const land = new THREE.Mesh(geo, m); land.receiveShadow = true; g.add(land);
    // the cut edge of the model, with layers, and a lit base line
    const N = 260, wp = [], wc = [], wi = [], a = C(S.night ? "#141A26" : "#8C7B66"), b = C(S.night ? "#1E2636" : "#A8967D"), edge = [];
    for (let i = 0; i <= N; i++) { const [x, z] = rim(i / N); edge.push([x, z]); }
    const rows = 7; edge.forEach(([x, z], i) => { const h = ground(x, z); for (let q = 0; q <= rows; q++) { const y = mix(h, T.base, q / rows); wp.push(x, y, z); const cc = q % 2 ? a : b; wc.push(cc.r, cc.g, cc.b); if (i < N && q < rows) { const k = i * (rows + 1) + q, k2 = k + rows + 1; wi.push(k, k + 1, k2, k2, k + 1, k2 + 1); } } });
    const wg = new THREE.BufferGeometry(); wg.setAttribute("position", new THREE.Float32BufferAttribute(wp, 3)); wg.setAttribute("color", new THREE.Float32BufferAttribute(wc, 3)); wg.setIndex(wi); wg.computeVertexNormals();
    g.add(new THREE.Mesh(wg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide, envMapIntensity: 0.3 })));
    const line = (y, w, colr, k) => { const lp = [], li = []; edge.forEach(([x, z], i) => { lp.push(x, y, z, T.cx + (x - T.cx) * (1 + w / T.hx), y, T.cz + (z - T.cz) * (1 + w / T.hz)); if (i < N) { const q = i * 2; li.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }); const lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.Float32BufferAttribute(lp, 3)); lg.setIndex(li); g.add(new THREE.Mesh(lg, new THREE.MeshBasicMaterial({ color: C(colr).multiplyScalar(k), side: THREE.DoubleSide }))); };
    line(T.base + 0.4, T.span * 0.004, "#FF1408", S.night ? 2.6 : 1.1);
    // the table it stands on
    const R = T.span * 1.5, floor = new THREE.Mesh(new THREE.CircleGeometry(R, 64), new THREE.MeshBasicMaterial({ map: canvasTex(512, 512, (x) => { const q = x.createRadialGradient(256, 256, 40, 256, 256, 256), s = S.night; q.addColorStop(0, s ? "rgba(120,12,20,1)" : "rgba(60,72,92,.95)"); q.addColorStop(0.26, s ? "rgba(74,10,22,.9)" : "rgba(84,98,120,.75)"); q.addColorStop(0.45, s ? "rgba(34,14,34,.55)" : "rgba(150,166,186,.25)"); q.addColorStop(1, "rgba(20,20,40,0)"); x.fillStyle = q; x.fillRect(0, 0, 512, 512); }), transparent: true, depthWrite: false, fog: false, toneMapped: false }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(T.cx, T.base - 0.5, T.cz); floor.renderOrder = -1; g.add(floor);
  }
  const rim = (t) => { // a point on the rounded rectangle, t from 0 to 1
    const a = T.hx - T.r, b = T.hz - T.r, arc = (Math.PI / 2) * T.r, seg = [2 * a, arc, 2 * b, arc, 2 * a, arc, 2 * b, arc], tot = seg.reduce((p, q) => p + q); let s = t * tot, k = 0; while (k < 7 && s > seg[k]) s -= seg[k++];
    const f = s / T.r, q = [[-a + s, -T.hz], [a + Math.sin(f) * T.r, -b - Math.cos(f) * T.r], [T.hx, -b + s], [a + Math.cos(f) * T.r, b + Math.sin(f) * T.r], [a - s, T.hz], [-a - Math.sin(f) * T.r, b + Math.cos(f) * T.r], [-T.hx, b - s], [-a - Math.cos(f) * T.r, -b - Math.sin(f) * T.r]][k]; return [T.cx + q[0], T.cz + q[1]];
  };

  // ---------------------------------------------------------------- the track itself
  function trackMeshes(g) {
    const nt = S.night, add = (geo, mat, cast) => { const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.castShadow = !!cast; g.add(m); return m; };
    const road = canvasTex(128, 256, (x) => { x.fillStyle = "#3A3D45"; x.fillRect(0, 0, 128, 256); for (let i = 0; i < 5200; i++) { const v = 45 + Math.random() * 34; x.fillStyle = `rgba(${v},${v + 2},${v + 8},.5)`; x.fillRect(Math.random() * 128, Math.random() * 256, 1.4, 1.4); } const q = x.createLinearGradient(20, 0, 108, 0); q.addColorStop(0, "rgba(10,10,14,0)"); q.addColorStop(0.35, "rgba(10,10,14,.42)"); q.addColorStop(0.5, "rgba(10,10,14,.2)"); q.addColorStop(0.65, "rgba(10,10,14,.42)"); q.addColorStop(1, "rgba(10,10,14,0)"); x.fillStyle = q; x.fillRect(0, 0, 128, 256); }, true);
    const lit = nt ? { emissive: C("#8C97B0"), emissiveMap: road, emissiveIntensity: 0.34 } : {};
    add(strip(W, -W, 0, { vStep: 30 }), widen(new THREE.MeshStandardMaterial({ map: road, roughness: 0.86, metalness: 0.02, envMapIntensity: 0.5, side: THREE.DoubleSide, ...lit })));
    const white = widen(new THREE.MeshStandardMaterial({ color: "#F4F6F8", roughness: 0.6, side: THREE.DoubleSide, emissive: "#ffffff", emissiveIntensity: nt ? 0.3 : 0.12 }), 0.05);
    add(strip(W, W - 0.42, 0.04), white); add(strip(-W + 0.42, -W, 0.04), white);
    // the side of the road bed, so hills and bridges have some body
    const bed = widen(new THREE.MeshStandardMaterial({ color: nt ? "#1B202B" : "#6E6A62", roughness: 0.95, side: THREE.DoubleSide }));
    const deep = 2.2 + S.ex * 0.9; add(strip(W + 0.02, W + 2.4, 0, { h2: -deep }), bed, true); add(strip(-W - 0.02, -W - 2.4, 0, { h2: -deep }), bed, true);
    // barriers
    const board = (flip) => canvasTex(64, 1024, (x) => { x.fillStyle = nt ? "#0D1220" : "#F2F4F7"; x.fillRect(0, 0, 64, 1024); x.fillStyle = "#E10600"; x.fillRect(0, 0, 64, 300); x.save(); x.translate(32, 512); x.rotate(flip ? Math.PI / 2 : -Math.PI / 2); if (!flip) x.scale(1, -1); x.textAlign = "center"; x.textBaseline = "middle"; x.font = "italic 900 46px Arial, sans-serif"; const sd = flip ? -1 : 1; x.fillStyle = "#fff"; x.fillText("PIT WALL F1", sd * 362, 2); x.fillStyle = nt ? "#8FA3C8" : "#39424F"; x.fillText("pitwallf1.in", sd * -150, 2); x.restore(); }, true);
    const wallM = (flip) => { const t = board(flip); return widen(new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, side: flip ? THREE.FrontSide : THREE.BackSide, emissive: "#ffffff", emissiveMap: t, emissiveIntensity: nt ? 0.45 : 0.05 })); };
    const off = S.place.k === "city" ? W + 1.6 : W + 7.5, w1 = strip(off, off + 0.05, S.place.k === "city" ? 0 : -0.5, { h2: 1.15, vStep: 26 }), w2 = strip(-off, -off - 0.05, S.place.k === "city" ? 0 : -0.5, { h2: 1.15, vStep: 26 }); // a low wall both sides
    const rear = (flip) => widen(new THREE.MeshStandardMaterial({ color: nt ? "#1A2132" : "#8D949E", roughness: 0.8, side: flip ? THREE.BackSide : THREE.FrontSide })); add(w1, wallM(false)); add(w1, rear(false)); add(w2, wallM(true)); add(w2, rear(true));
    // kerbs: the inside of each corner, and the outside on the way out
    const kerb = canvasTex(8, 64, (x) => { x.fillStyle = "#F5F5F5"; x.fillRect(0, 0, 8, 64); x.fillStyle = "#E10600"; x.fillRect(0, 0, 8, 32); }, true), km = widen(new THREE.MeshStandardMaterial({ map: kerb, roughness: 0.55, side: THREE.DoubleSide, emissive: "#ffffff", emissiveMap: kerb, emissiveIntensity: nt ? 0.34 : 0.08 }), 0.07);
    for (const c of S.d.corners) { const s = c.dir === "L" ? 1 : -1, r1 = [], r2 = []; for (let k = -8; k <= 8; k++) r1.push((c.i + k + n) % n); for (let k = 7; k <= 19; k++) r2.push((c.i + k) % n);
      const lane = (sg, ids) => add(strip(sg > 0 ? W + 1.7 : -W, sg > 0 ? W : -W - 1.7, 0.06, { ids, vStep: 4 }), km); lane(s, r1); lane(-s, r2); }
    // the pole lap's speed, as light on the racing line
    const lineM = widen(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.92 }), 0.12, U.line), k0 = nt ? 1.25 : 1;
    const ln = add(strip(0.5, -0.5, 0.09, { col: (i) => speedColour(P[i][4]).clone().multiplyScalar(k0) }), lineM); ln.name = "speed"; ln.visible = S.speed; ln.receiveShadow = false;
    if (nt) { // the same colours spill onto the ground, like light from the track
      const gm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uFar: U.spill, uOn: (S.spill = { value: S.speed ? 1 : 0 }) }, vertexShader: "attribute vec3 color;varying vec3 vC;varying vec2 vU;void main(){vC=color;vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}", fragmentShader: "uniform float uOn,uFar;varying vec3 vC;varying vec2 vU;void main(){float e=1.0-abs(vU.x-0.5)*2.0;gl_FragColor=vec4(mix(vec3(.35,.45,.8),vC,uOn),e*e*(0.05+0.27*uFar));}" });
      const sp = new THREE.Mesh(strip(46, -46, 2.2, { col: (i) => speedColour(P[i][4]).clone() }), gm); S.sp = sp; sp.renderOrder = 1; g.add(sp);
    }
    // the light trail behind the car
    const tm = new THREE.ShaderMaterial({ uniforms: { uWide: U.wide, uHead: U.head, uK: U.trail, uCol: { value: C(S.d.source.colour).lerp(C("#ffffff"), 0.25).multiplyScalar(nt ? 2.0 : 1.3) } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: nt ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: "attribute vec3 aOut;uniform float uWide;varying vec2 vU;void main(){vU=uv;vec3 p=position+aOut*(uWide-1.0);p.y+=(uWide-1.0)*0.2;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}",
      fragmentShader: "uniform float uHead,uK;uniform vec3 uCol;varying vec2 vU;void main(){float b=fract(uHead-vU.y);float a=(1.0-smoothstep(0.0,0.075,b))*uK;float e=1.0-abs(vU.x-0.5)*2.0;gl_FragColor=vec4(uCol,a*a*smoothstep(0.0,0.5,e));}" });
    const tr = new THREE.Mesh(strip(3.1, -3.1, 0.14), tm); tr.renderOrder = 3; g.add(tr);
    // start and finish: chequered line and a gantry with five red lights
    const p0 = P[0], [nx, nz] = nrm(0), yaw = Math.atan2(-nz, nx), chk = canvasTex(64, 8, (x) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? "#0E0F12" : "#FAFAFA"; x.fillRect(i * 4, j * 4, 4, 4); } }); chk.magFilter = THREE.NearestFilter;
    const sf = new THREE.Group(); sf.position.set(p0[0], p0[2] * S.ex, -p0[1]); sf.rotation.y = yaw; sf.name = "gantry";
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(W * 2, 2.6), new THREE.MeshStandardMaterial({ map: chk, roughness: 0.7, emissive: "#ffffff", emissiveMap: chk, emissiveIntensity: nt ? 0.5 : 0.05 })); fl.rotation.x = -Math.PI / 2; fl.position.y = 0.16; sf.add(fl);
    const steel = new THREE.MeshStandardMaterial({ color: nt ? "#3A4356" : "#DDE3EA", roughness: 0.45, metalness: 0.4 }), bx = (w, h, dd, x, y, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, dd), m); o.position.set(x, y, 0); o.castShadow = true; sf.add(o); };
    bx(1, 9, 1, W + 2.6, 4.5, steel); bx(1, 9, 1, -W - 2.6, 4.5, steel); bx(W * 2 + 6.2, 1.9, 1.3, 0, 9.4, new THREE.MeshStandardMaterial({ color: "#14171E", roughness: 0.5 }));
    for (let i = -2; i <= 2; i++) { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.5, 16), new THREE.MeshBasicMaterial({ color: C("#FF1A10").multiplyScalar(nt ? 3 : 1.2) })); o.rotation.x = Math.PI / 2; o.position.set(i * 2.1, 9.4, 0); sf.add(o); }
    g.add(sf);
  }

  // ---------------------------------------------------------------- trees, buildings, stands, lights
  function scenery(g) {
    const rnd = rng(S.d.slug.split("").reduce((a, c) => a * 31 + c.charCodeAt(0), 7)), k = S.place, nt = S.night, o = new THREE.Object3D(), col = new THREE.Color(), low = S.low || phone;
    const blocks = (x, z, r0) => S.tv.some((q) => Math.hypot(q.x - x, q.z - z) < 290 && q.see.some((c) => { const dx = c[0] - q.x, dz = c[2] - q.z, u = clamp(((x - q.x) * dx + (z - q.z) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(q.x + dx * u - x, q.z + dz * u - z) < r0 + 5; }));
    const taken = S.tv.map((q) => [q.x, q.z, 13]); const free = (x, z, r0) => inside(x, z, r0 + 4) && nearest(x, z)[0] > r0 + W * 2 + 6 && !taken.some((t) => Math.hypot(t[0] - x, t[1] - z) < t[2] + r0) && !blocks(x, z, r0);
    const put = (mesh, i) => { o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); };
    // grandstands along the start straight and outside the slowest corners
    const crowd = canvasTex(128, 32, (x) => { x.fillStyle = "#2C3444"; x.fillRect(0, 0, 128, 32); const cs = ["#E10600", "#FF8000", "#1FA8FF", "#F4F6F8", "#FFC61F", "#27D3A2", "#38445A"]; for (let i = 0; i < 128; i += 2) for (let j = 0; j < 32; j += 3) if (Math.random() < 0.86) { x.fillStyle = cs[(Math.random() * cs.length) | 0]; x.fillRect(i, j, 1.5, 2); } }, true);
    const sm = new THREE.MeshStandardMaterial({ map: crowd, roughness: 0.9, emissive: "#ffffff", emissiveMap: crowd, emissiveIntensity: nt ? 0.42 : 0 }), conc = new THREE.MeshStandardMaterial({ color: nt ? "#2A3242" : "#C9CED4", roughness: 0.85 }), roofM = new THREE.MeshStandardMaterial({ color: nt ? "#394459" : "#F2F4F7", roughness: 0.5, side: THREE.DoubleSide });
    const seat = new THREE.PlaneGeometry(38, 13), base = new THREE.BoxGeometry(38, 7.5, 11), roof = new THREE.BoxGeometry(39, 0.5, 11);
    const stand = (i, side) => { const p = P[(i + n) % n], [nx, nz] = nrm((i + n) % n), dd = W * 2 + 14, x = p[0] + nx * side * dd, z = -p[1] + nz * side * dd; if (!inside(x, z, 24) || blocks(x, z, 9) || nearest(x, z)[0] < dd - 4 || taken.some((t) => Math.hypot(t[0] - x, t[1] - z) < 16 + t[2])) return;
      const q = new THREE.Group(); q.position.set(x, ground(x, z), z); q.rotation.y = Math.atan2(-nx * side, -nz * side); const a = new THREE.Mesh(base, conc), b = new THREE.Mesh(seat, sm), c = new THREE.Mesh(roof, roofM); a.position.set(0, 1.5, -3); a.scale.y = 1.1; b.rotation.x = -Math.PI / 3.4; b.position.set(0, 6, 0.4); c.position.set(0, 14.5, -3.4); c.rotation.x = 0.1; const post = new THREE.Mesh(new THREE.BoxGeometry(37, 10, 0.5), conc); post.position.set(0, 9.5, -8); q.add(a, b, c, post); q.traverse((m) => { m.castShadow = m.isMesh; }); g.add(q); taken.push([x, z, 24]); };
    for (let q = -7; q <= 5; q++) { stand(q * 9, 1); if (q % 2) stand(q * 9, -1); }
    [...S.d.corners].sort((a, b) => a.v - b.v).slice(0, 7).forEach((c) => { stand(c.i, c.dir === "L" ? -1 : 1); stand(c.i + 9, c.dir === "L" ? -1 : 1); });
    // city blocks: a few shapes repeated many times, with lit windows
    if (k.blocks) {
      const win = (c, rw, night) => canvasTex(c * 10, rw * 10, (x) => { x.fillStyle = night ? "#000" : "#fff"; x.fillRect(0, 0, c * 10, rw * 10); for (let i = 0; i < c; i++) for (let j = 0; j < rw; j++) { if (night) { if (rnd() < 0.42) { x.fillStyle = rnd() < 0.25 ? "#9FD0FF" : "#FFC98A"; x.globalAlpha = 0.35 + rnd() * 0.65; x.fillRect(i * 10 + 2, j * 10 + 2, 6, 6); x.globalAlpha = 1; } } else { x.fillStyle = "#8FA3B8"; x.fillRect(i * 10 + 2, j * 10 + 2, 6, 6); } } });
      const kinds = [[22, 12, 18, 6, 3], [18, 24, 18, 5, 6], [26, 17, 20, 7, 4], [16, 40, 16, 5, 10], [20, 62, 20, 6, 15]].map(([w, h, dd, c, rw]) => { const geo = new THREE.BoxGeometry(w, h, dd); geo.translate(0, h / 2 - 3, 0); const m = nt ? new THREE.MeshStandardMaterial({ color: "#34415F", roughness: 0.7, emissive: "#ffffff", emissiveMap: win(c, rw, true), emissiveIntensity: 1.15 }) : new THREE.MeshStandardMaterial({ color: "#ffffff", map: win(c, rw, false), roughness: 0.8, envMapIntensity: 0.4 }); return { r: Math.max(w, dd) * 0.62, at: [], geo, m }; });
      const lots = [], ga = rnd() * 1.2, cg = Math.cos(ga), sg = Math.sin(ga), R = Math.hypot(T.hx, T.hz); for (let a = -R; a < R; a += 33) for (let b = -R; b < R; b += 31) { if (Math.round(a / 33) % 5 === 0 || Math.round(b / 31) % 6 === 0) continue; lots.push([T.cx + a * cg - b * sg, T.cz + a * sg + b * cg, rnd()]); } lots.sort((a, b) => a[2] - b[2]);
      let left = Math.round(k.blocks * (low ? 1.1 : 1.8)); for (const [x, z] of lots) { if (left <= 0) break; const u = rnd(), q = kinds[u < 0.36 ? 0 : u < 0.62 ? 1 : u < 0.84 ? 2 : u < 0.95 ? 3 : 4]; if (fbm(x / 170 + 9, z / 170) < 0.36 || !free(x, z, q.r)) continue; q.at.push([x, z]); taken.push([x, z, q.r]); left--; }
      for (const q of kinds) if (q.at.length) { const im = new THREE.InstancedMesh(q.geo, q.m, q.at.length); im.castShadow = im.receiveShadow = true; q.at.forEach(([x, z], i) => { o.position.set(x, ground(x, z), z); o.rotation.set(0, -ga, 0); o.scale.set(0.9 + rnd() * 0.3, 0.75 + rnd() * 0.7, 0.9 + rnd() * 0.3); put(im, i); im.setColorAt(i, col.set(nt ? "#ffffff" : ["#F0ECE4", "#E2E6EA", "#EAD9C6", "#D9DFE4", "#F6F4F0"][(rnd() * 5) | 0])); }); g.add(im); }
    }
    // trees: two little cones, grouped into woods by a noise pattern
    let nT = Math.round(k.trees * (low ? 0.5 : 1)); if (nT) {
      const c1 = new THREE.ConeGeometry(4.2, 9, 6), c2 = new THREE.ConeGeometry(3.1, 7.5, 6); c1.translate(0, 5.5, 0); c2.translate(0, 10, 0); let tg = mergeGeometries([c1, c2]);
      if (k.k === "desert" || k.sand) { tg = new THREE.IcosahedronGeometry(2.8, 0); tg.scale(1, 0.75, 1); tg.translate(0, 1.8, 0); }
      const im = new THREE.InstancedMesh(tg, new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true, envMapIntensity: 0.3 }), nT), cs = (nt ? ["#123A33", "#17483B", "#0E2C2A"] : k.k === "park" ? ["#23492A", "#2F5C30", "#1D3F26", "#4A6E31"] : ["#55743A", "#6B8444", "#48652F"]).map(C); im.castShadow = true; im.receiveShadow = true; let i = 0;
      for (let t = 0; t < nT * 30 && i < nT; t++) { const x = T.cx + (rnd() * 2 - 1) * T.hx, z = T.cz + (rnd() * 2 - 1) * T.hz; if (k.k !== "desert" && fbm(x / 120 + 3, z / 120 + 17) < 0.5 + rnd() * 0.07) continue; if (!free(x, z, 3)) continue; o.position.set(x, ground(x, z) - 0.6, z); o.rotation.set(0, rnd() * 6.3, 0); const s = 0.95 + rnd() * 1.0; o.scale.set(s, s * (0.85 + rnd() * 0.4), s); put(im, i); im.setColorAt(i, col.copy(cs[(rnd() * cs.length) | 0])); i++; }
      im.count = i; g.add(im);
    }
    // floodlights round the lap; at night each has a glow
    const every = Math.max(14, Math.round(n / (nt ? 74 : 40))), spots = []; for (let i = 6, s = 1; i < n; i += every, s = -s) { const p = P[i], [nx, nz] = nrm(i); for (const sd of [s, -s]) { const x = p[0] + nx * sd * (W * 2 + 9), z = -p[1] + nz * sd * (W * 2 + 9); if (nearest(x, z)[0] > W * 2 + 6 && inside(x, z, 6) && !S.tv.some((q) => Math.hypot(q.x - x, q.z - z) < 34)) { spots.push([x, z, Math.atan2(-nx * sd, -nz * sd)]); break; } } }
    const pole = new THREE.CylinderGeometry(0.35, 0.6, 20, 6); pole.translate(0, 10, 0); const head = new THREE.BoxGeometry(5, 1.6, 0.8); head.translate(0, 20.4, 0.4); const pi = new THREE.InstancedMesh(pole, steelM(nt), spots.length), hi = new THREE.InstancedMesh(head, new THREE.MeshBasicMaterial({ color: nt ? C("#EAF2FF").multiplyScalar(2.4) : C("#F4F7FA") }), spots.length), gp = [];
    spots.forEach(([x, z, a], i) => { const y = ground(x, z); o.position.set(x, y, z); o.rotation.set(0, a, 0); o.scale.setScalar(1); put(pi, i); put(hi, i); gp.push(x, y + 20.4, z); }); pi.castShadow = true; g.add(pi, hi);
    if (nt) { const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.Float32BufferAttribute(gp, 3)); const pts = new THREE.Points(pg, new THREE.PointsMaterial({ map: glow, size: T.span * 0.03, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: C("#9FBDFF"), opacity: 0.32 })); g.add(pts);
      const pool = new THREE.InstancedMesh(new THREE.PlaneGeometry(74, 74), new THREE.MeshBasicMaterial({ map: glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: C("#7D93C8"), opacity: 0.2 }), spots.length); spots.forEach(([x, z, a], i) => { o.position.set(x + Math.sin(a) * 16, ground(x, z) + 1.6, z + Math.cos(a) * 16); o.rotation.set(-Math.PI / 2, 0, 0); put(pool, i); }); pool.renderOrder = 2; g.add(pool); }
  }
  const steelM = (nt) => new THREE.MeshStandardMaterial({ color: nt ? "#4A556B" : "#C5CCD4", roughness: 0.5, metalness: 0.4 });

  // ---------------------------------------------------------------- putting a circuit on the table
  function build() {
    if (S.model) { scene.remove(S.model); S.model.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { for (const k of ["map", "emissiveMap"]) if (o.material[k] && o.material[k] !== glow) o.material[k].dispose(); o.material.dispose(); } if (o.isInstancedMesh) o.dispose(); }); }
    T = terrain(); U.night.value = S.night ? 1 : 0; const relief = Math.max(...T.H) - T.lo; U.step.value = Math.max(1.2, relief / 11);
    S.sp = null; S.spill = null; const g = (S.model = new THREE.Group()); groundMeshes(g); trackMeshes(g); tvSpots(); scenery(g); scene.add(g);
    // light
    const nt = S.night, R = Math.hypot(T.hx, T.hz) * 1.05; hemi.color.set(nt ? "#8FA8E0" : "#DCEBFF"); hemi.groundColor.set(nt ? "#1A1420" : "#8A8468"); hemi.intensity = nt ? 1.5 : 1.0; sun.color.set(nt ? "#A9BEFF" : "#FFF0D6"); sun.intensity = nt ? 1.1 : 3.6; scene.environmentIntensity = nt ? 0.35 : 0.5; r.toneMappingExposure = nt ? 1.12 : 0.98;
    sun.target.position.set(T.cx, 0, T.cz); sun.position.set(T.cx - R * 0.95, R * 0.72, T.cz + R * 0.35); Object.assign(sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: R * 0.1, far: R * 3 }); sun.shadow.camera.updateProjectionMatrix(); r.shadowMap.needsUpdate = true;
    const key = nt ? "n" : "d"; scene.background = S.bg[key] || (S.bg[key] = canvasTex(16, 512, (x) => { const q = x.createLinearGradient(0, 0, 0, 512); (nt ? [[0, "#04060D"], [0.45, "#0A1024"], [0.75, "#1A1630"], [1, "#26142A"]] : [[0, "#4F86B8"], [0.45, "#93B9D6"], [0.72, "#E3D9C8"], [1, "#C9CFD6"]]).forEach(([a, c]) => q.addColorStop(a, c)); x.fillStyle = q; x.fillRect(0, 0, 16, 512); }));
    scene.fog = new THREE.Fog(nt ? 0x10132a : 0xbccbd6, T.span * 1.9, T.span * 5); cam.near = 0.4; cam.far = T.span * 8; cam.updateProjectionMatrix(); ctr.maxDistance = T.span * 2.6;
    halo.material.color.set(S.d.source.colour).lerp(C("#ffffff"), 0.3); halo.material.opacity = nt ? 0.75 : 0;
  }
  function tvSpots() { // trackside cameras outside the corners, like a broadcast
    S.tv = []; let last = -1e9; for (const c of [...S.d.corners].sort((a, b) => a.i - b.i)) { if (cum[c.i] - last < 260) continue; const p = P[c.i], [nx, nz] = nrm(c.i), inn = c.dir === "L" ? 1 : -1; for (const [sd, dd] of [[inn, 25], [inn, 32], [inn, 19], [-inn, 22], [-inn, 40]]) { const x = p[0] + nx * sd * dd, z = -p[1] + nz * sd * dd; if (nearest(x, z)[0] > 14.5 && inside(x, z, 4)) { S.tv.push({ s: cum[c.i], x, y: Math.max(ground(x, z), p[2] * S.ex) + 6.5, z }); last = cum[c.i]; break; } } }
    // and one or two along any long stretch without corners
    for (const q of [...S.tv]) { const nx0 = S.tv.filter((o) => o.s > q.s).sort((a, b) => a.s - b.s)[0], end = nx0 ? nx0.s : S.tv.reduce((m, o) => Math.min(m, o.s), 1e9) + L, k = Math.floor((end - q.s) / 380); for (let a = 1; a <= k; a++) { const s0 = q.s + ((end - q.s) * a) / (k + 1), c = pose(s0); for (const sd of [1, -1]) { const x = c.x + c.fz * 21 * sd, z = c.z - c.fx * 21 * sd; if (nearest(x, z)[0] > 14.5 && inside(x, z, 4)) { S.tv.push({ s: s0 % L, x, y: Math.max(ground(x, z), c.y) + 6.5, z }); break; } } } }
    for (const q of S.tv) q.see = [-230, -170, -115, -65, -20, 20, 65, 115, 170].map((o) => at(q.s + o)); // the views that scenery must not block
    if (!S.tv.length) { const [x, y, z] = at(0); S.tv.push({ s: 0, x: x + 30, y: y + 10, z: z + 30, see: [at(0)] }); }
  }
  function paintCar(hex) { const team = C(hex), tint = C("#ffffff"), v = new THREE.Color(); const lum = team.getHSL({}).l; for (const [attr, src] of paints) { for (let i = 0; i < src.length; i += 3) { v.setRGB(src[i], src[i + 1], src[i + 2]); const mx = Math.max(v.r, v.g, v.b), mn = Math.min(v.r, v.g, v.b); if (mn > 0.6) v.copy(team); else if (mx > 0.6) v.copy(lum > 0.75 ? C("#E10600") : tint); attr.array[i] = v.r; attr.array[i + 1] = v.g; attr.array[i + 2] = v.b; } attr.needsUpdate = true; } }

  // ---------------------------------------------------------------- cameras
  const V = new THREE.Vector3(), look = new THREE.Vector3();
  const shift = (on) => { if (on && S.w) cam.setViewOffset(S.w, S.h, cam.aspect > 1.15 ? -S.w * 0.035 : 0, -S.h * (cam.aspect > 1.15 ? 0.1 : 0.13), S.w, S.h); else cam.clearViewOffset(); }; // leaves room for the title
  function overview() { // the angle and distance that fill the frame best, whatever the circuit's shape
    const el = cam.aspect > 1.15 ? 0.66 : 0.9, tgt = new THREE.Vector3(T.cx, T.lo + (Math.max(...T.H) - T.lo) * 0.3, T.cz), keep = cam.position.clone(), kq = cam.quaternion.clone(), kf = cam.fov; let best = null; cam.fov = 36; cam.updateProjectionMatrix();
    const pts = []; for (let i = 0; i < n; i += 6) pts.push([P[i][0], P[i][2] * S.ex, -P[i][1]]);
    const rm = []; for (let i = 0; i < 28; i++) { const [x, z] = rim(i / 28); rm.push([x, T.base, z]); }
    const wideV = cam.aspect > 1.15, bx = wideV ? 0.82 : 0.92, top = wideV ? 0.46 : 0.34, bot = wideV ? -0.82 : -0.66;
    for (let a = 0; a < 24; a++) { const az = (a / 24) * Math.PI * 2, dir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)); let lo = T.span * 0.3, hi = T.span * 6; for (let k = 0; k < 13; k++) { const m = (lo + hi) / 2; cam.position.copy(tgt).addScaledVector(dir, m); cam.lookAt(tgt); cam.updateMatrixWorld(); let ok = true; for (const p of pts) { V.set(...p).project(cam); if (Math.abs(V.x) > bx || V.y > top || V.y < bot) { ok = false; break; } } if (ok) for (const p of rm) { V.set(...p).project(cam); if (Math.abs(V.x) > 1.12 || V.y < -1.12) { ok = false; break; } } ok ? (hi = m) : (lo = m); } const turn = Math.min(a, 24 - a) / 12, cost = hi * (1 + 0.1 * turn); if (!best || cost < best.cost) best = { cost, dist: hi, dir: dir.clone(), az, el }; }
    cam.position.copy(keep); cam.quaternion.copy(kq); cam.fov = kf; cam.updateProjectionMatrix(); return { ...best, tgt };
  }
  function setCam(mode, { intro = false } = {}) {
    S.mode = mode; ctr.enabled = mode === "orbit" || mode === "follow"; ctr.autoRotate = false; S.tvAt = -1; S.first = true; shift(mode === "orbit");
    if (mode === "orbit") { const o = (S.view = overview()); cam.fov = 36; cam.updateProjectionMatrix(); ctr.target.copy(o.tgt); cam.position.copy(o.tgt).addScaledVector(o.dir, o.dist); ctr.update(); S.touched = false; S.intro = intro && !reduced ? 1 : 0; ctr.autoRotate = !reduced; }
    if (mode === "follow") { const p = pose(S.s || 0); cam.fov = 40; cam.updateProjectionMatrix(); ctr.target.set(p.x, p.y, p.z); cam.position.set(p.x - p.fx * 78, p.y + 46, p.z - p.fz * 78); ctr.update(); }
  }
  function frame(c, dt) { // c: the lap position from the page (dist in metres, spd in km/h, thr, brk)
    if (!S.d) return; const s = (S.s = c.dist), p = pose(s), v = c.spd; U.head.value = (((s / L) % 1) + 1) % 1;
    carBox.position.set(p.x, p.y + 0.05, p.z); carBox.rotation.set(0, p.yaw, p.pitch, "YXZ");
    if (dt) { for (const w of car.userData.wheels) w.rotation.z -= (v / 3.6 / 0.36) * dt; }
    if (S.mode === "follow") { V.set(p.x, p.y, p.z).sub(ctr.target); ctr.target.add(V); cam.position.add(V); ctr.update(); }
    else if (S.mode === "orbit") {
      if (S.intro > 0) { S.intro = Math.max(0, S.intro - dt / 2.8); const t = 1 - S.intro, e = 1 - Math.pow(1 - t, 4), o = S.view, az = o.az - (1 - e) * 1.5, el = mix(0.2, o.el, e), ds = o.dist * mix(0.42, 1, e); cam.position.set(o.tgt.x + Math.sin(az) * Math.cos(el) * ds, o.tgt.y + Math.sin(el) * ds, o.tgt.z + Math.cos(az) * Math.cos(el) * ds); cam.lookAt(o.tgt); } else ctr.update(dt || undefined);
    } else if (S.mode === "tv") {
      let k = 0, bd = 1e9; S.tv.forEach((q, i) => { let g = q.s - s; if (g < -L / 2) g += L; if (g > L / 2) g -= L; const w = g > 0 ? g : -g * 1.7; if (w < bd) { bd = w; k = i; } }); const q = S.tv[k]; cam.position.set(q.x, q.y, q.z); V.set(p.x + p.fx * 3, p.y + 1, p.z + p.fz * 3); if (k !== S.tvAt || !dt) { look.copy(V); S.tvAt = k; } else look.lerp(V, Math.min(1, dt * 9)); cam.lookAt(look); cam.fov = clamp((2 * Math.atan(11 / Math.max(12, cam.position.distanceTo(V))) * 180) / Math.PI, 7, 58); cam.updateProjectionMatrix();
    } else { const on = S.mode === "onboard", f = pose(s + (on ? 24 : 20), 8), back = on ? 0.35 : 8.2 + v * 0.008, up = on ? 1.12 : 2.5, jit = on && dt ? (Math.random() - 0.5) * 0.012 * (v / 300) : 0; V.set(p.x - p.fx * back, p.y + up + jit, p.z - p.fz * back);
      if (on || S.first || !dt) cam.position.copy(V); else { cam.position.lerp(V, Math.min(1, dt * 11)); cam.position.y = Math.max(cam.position.y, p.y + 2); } look.set(f.x, f.y + (on ? 0.7 : 0.9), f.z); cam.lookAt(look); const fov = on ? 72 : 48 + (v / 340) * 18; cam.fov = S.first || !dt ? fov : mix(cam.fov, fov, Math.min(1, dt * 4)); cam.updateProjectionMatrix(); S.first = false; }
    const dist = cam.position.distanceTo(carBox.position), far = S.mode === "orbit" || S.mode === "follow"; const fw = far ? smooth(160, 800, dist) : 0; U.spill.value = fw; U.wide.value = 1 + fw * clamp(T.span / 1500, 0.8, 1.7); U.line.value = 1 + fw * 3.4; U.trail.value = { orbit: 1, follow: 0.55, tv: 0.18 }[S.mode] || 0; carBox.scale.setScalar(far ? clamp(dist / 105, 1, 9) : 1);
    if (S.sp) S.sp.visible = far; halo.visible = far && S.night; halo.position.set(p.x, p.y + 6, p.z); halo.scale.setScalar(clamp(dist * 0.09, 12, 150)); halo.material.opacity = S.night ? 0.2 + 0.5 * U.spill.value : 0;
    if (S.night && !S.low) composer.render(); else r.render(scene, cam);
    if (dt) { S.frames++; if (S.frames > 20 && S.frames <= 80) { S.slow += dt; if (S.frames === 80 && S.slow / 60 > 0.034 && !S.low) { S.low = true; size(S.w, S.h); } } } // a slow device: no glow, fewer pixels
  }
  function size(w, h) { S.w = w; S.h = h; const pr = Math.min(devicePixelRatio || 1, S.low ? 1 : phone ? 1.75 : 2); r.setPixelRatio(pr); r.setSize(w, h, false); composer.setPixelRatio(pr); composer.setSize(w, h); cam.aspect = w / h; shift(S.mode === "orbit"); cam.updateProjectionMatrix(); }

  return {
    dom: r.domElement, ctr, S, cam,
    set(d, { ex, night, colour }) { S.d = d; S.place = PLACE[d.slug] || PARK; P = d.pts; n = P.length; cum = [0]; for (let i = 1; i <= n; i++) cum.push(cum[i - 1] + Math.hypot(P[i % n][0] - P[i - 1][0], P[i % n][1] - P[i - 1][1])); L = cum[n]; Z = P.map((p) => p[2]); S.ex = ex; S.night = night ?? true; S.s = 0; S.frames = S.slow = 0; buildNear(); paintCar(colour || d.source.colour); build(); return S.night; },
    setNight(v) { S.night = v; build(); }, setEx(v) { S.ex = v; build(); }, setSpeed(v) { S.speed = v; const m = S.model && S.model.getObjectByName("speed"); if (m) m.visible = v; if (S.spill) S.spill.value = v ? 1 : 0; },
    setCam, frame, size, onTouch(f) { S.onTouch = f; },
    drag(move) { const M = THREE.MOUSE, TT = THREE.TOUCH; ctr.mouseButtons = { LEFT: move ? M.PAN : M.ROTATE, MIDDLE: M.DOLLY, RIGHT: move ? M.ROTATE : M.PAN }; ctr.touches = { ONE: move ? TT.PAN : TT.ROTATE, TWO: TT.DOLLY_PAN }; },
    project(i, up = 7) { V.set(P[i][0], P[i][2] * S.ex + up, -P[i][1]).project(cam); return V.z < 1 ? [V.x, V.y] : null; },
  };
}
