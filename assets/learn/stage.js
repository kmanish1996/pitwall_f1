// Learn F1: the 3D stage. One renderer and one camera; each episode brings its own set (car.js, track.js, tyres.js ...).
// A set is { root, stops: { id: { cam:[x,y,z], at:[x,y,z], ...state } }, enter(id, stop), update(dt, t, k) }.
// The camera glides between stops. Drag to turn the scene all the way round; it stays where you leave it until the next stop.
import * as THREE from "three";
import { canvasTex } from "./shape.js";

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a, b, k) => a + (b - a) * k;
export const ease = (x) => (x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const damp = (a, b, r, dt) => mix(b, a, Math.exp(-r * dt));
export const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---- light: a dark studio with long softboxes, turned into reflections for everything glossy
function studio(renderer) {
  const s = new THREE.Scene(); s.background = new THREE.Color("#05070b");
  const box = (w, h, d, x, y, z, c, k) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), toneMapped: false })); m.position.set(x, y, z); s.add(m); };
  box(9, .1, .7, 0, 5, 0, "#ffffff", 16); box(9, .1, .28, 0, 4.6, 2.6, "#dfe9ff", 11); box(9, .1, .28, 0, 4.6, -2.6, "#dfe9ff", 11);
  box(.1, 2.6, 4, -8, 1.8, 0, "#9fc0ff", 2.6); box(.1, 1.4, 5, 8, 2.2, 0, "#fff0dc", 3); box(6, 1.2, .1, 0, 1, 9, "#aebfe0", .9); box(6, 1.2, .1, 0, 1, -9, "#ff3a2a", 1.2);
  box(30, .1, 30, 0, -4, 0, "#12161f", 1);
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, .02, .1, 60).texture; p.dispose(); return t;
}

export class Stage {
  constructor(host, { capture = false } = {}) {
    this.host = host; this.capture = capture; this.small = Math.min(innerWidth, innerHeight) < 620;
    const r = this.r = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance", preserveDrawingBuffer: capture });
    r.setClearColor(0, 0); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    host.prepend(r.domElement); r.domElement.className = "le-gl"; r.domElement.setAttribute("aria-hidden", "true");
    this.scene = new THREE.Scene(); this.scene.environment = studio(r); this.head = new THREE.DirectionalLight("#dfe8ff", .9); this.scene.add(this.head, this.head.target); this.cam = new THREE.PerspectiveCamera(30, 1, .05, 400);
    this.pos = new THREE.Vector3(6, 3, 8); this.at = new THREE.Vector3(); this.t = 0; this.k = 0; this.fov = 30; this.drag = { a: 0, p: 0, z: 1, ta: 0, tp: 0, tz: 1, v: 0 }; this.set = null; this.labels = [];
    this.labelHost = document.createElement("div"); this.labelHost.className = "le-labels"; host.append(this.labelHost);
    this.bindDrag(); this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(host); this.resize();
  }
  resize() {
    const w = this.host.clientWidth, h = this.host.clientHeight; if (!w || !h) return; this.w = w; this.h = h; const tall = this.tall = w / h < .95;
    this.r.setPixelRatio(this.capture ? 1.5 : Math.min(devicePixelRatio || 1, w * h > 1.4e6 ? 1.35 : this.small ? 1.6 : 1.75)); this.r.setSize(w, h, false); this.cam.aspect = w / h;
    const sh = this.shift || {}; if (this.free) this.cam.clearViewOffset(); else this.cam.setViewOffset(w, h, tall ? 0 : -w * (sh.x ?? .15), tall ? h * (sh.y ?? .17) : h * (sh.dy ?? 0), w, h);
    this.cam.updateProjectionMatrix(); this.dirty = true;
  }
  use(set) { if (this.set === set) return; if (this.set) { this.scene.remove(this.set.root); this.set.leave && this.set.leave(); } this.set = set; this.scene.add(set.root); this.scene.fog = set.fog || null; this.scene.environmentIntensity = set.env ?? .7; this.head.intensity = set.head ?? .9; this.r.toneMappingExposure = set.exposure ?? 1.05; this.host.style.background = set.back || ""; this.stop = null; }
  go(id, instant) {
    const s = this.set.stops[id]; if (!s) return; const same = this.stop === s; this.stop = s; this.id = id; if (!same) { this.settle(); this.set.enter && this.set.enter(id, s); this.setLabels(s.labels || []); }
    if (instant) { this.k = 0; const g = this.goal(); this.pos.copy(g.p); this.at.copy(g.a); this.fov = g.f; for (let i = 0; i < 90; i++) { this.t += 1 / 30; this.set.update(1 / 30, this.t, 0); } }
  }
  goal() { // where the camera wants to be, allowing for a narrow screen and the reader's drag
    const s = this.stop, a = new THREE.Vector3(...(this.tall && s.tallAt || s.at)), v = new THREE.Vector3(...s.cam).sub(a), asp = this.w / this.h, need = (s.wide ?? 1.35) * (this.tall ? s.tall ?? .82 : 1); let m = asp < need ? Math.pow(need / asp, s.fit ?? .82) : 1; if (this.free && !this.tall) m *= .92;
    const sp = new THREE.Spherical().setFromVector3(v); sp.radius *= m * (s.zoom || this.set.zoom || 1) * this.drag.z * (this.near || 1); sp.theta += this.drag.a + (still ? 0 : (this.k - .5) * (s.sway ?? -.3)); sp.phi = clamp(sp.phi + this.drag.p, .08, s.under ? 2.6 : 1.53);
    const F = this.set.fog; if (F) { F.userData0 ??= [F.near, F.far]; const q = Math.max(1, m); F.near = F.userData0[0] * q; F.far = F.userData0[1] * q; } return { p: new THREE.Vector3().setFromSpherical(sp).add(a), a, f: s.fov || 30 };
  }
  frame(dt) {
    if (!this.set || !this.stop) return; dt = clamp(dt, 0, .05); this.t += dt; const D = this.drag; if (!this.held && Math.abs(D.v) > .02) { D.ta = this.lim(D.ta + D.v * dt); D.v *= Math.exp(-3.2 * dt); } D.a = damp(D.a, D.ta, 18, dt); D.p = damp(D.p, D.tp, 18, dt); D.z = damp(D.z, D.tz, 9, dt);
    const g = this.goal(), r = still ? 60 : this.hot ? 26 : this.stop.pace || 3.1; this.at.lerp(g.a, 1 - Math.exp(-r * dt));
    const c = new THREE.Spherical().setFromVector3(this.pos.clone().sub(this.at)), q = new THREE.Spherical().setFromVector3(g.p.clone().sub(g.a)), k = 1 - Math.exp(-r * dt); let da = q.theta - c.theta; da = Math.atan2(Math.sin(da), Math.cos(da));
    c.theta += da * k; c.phi += (q.phi - c.phi) * k; c.radius += (q.radius - c.radius) * k; this.pos.setFromSpherical(c).add(this.at); this.fov += (g.f - this.fov) * k;
    this.cam.position.copy(this.pos); if (this.shake) this.cam.position.add(new THREE.Vector3((Math.random() - .5), (Math.random() - .5), 0).multiplyScalar(this.shake)); this.cam.lookAt(this.at); this.head.position.copy(this.pos).add(new THREE.Vector3(0, 1.5, 0)); this.head.target.position.copy(this.at); this.head.target.updateMatrixWorld(); if (Math.abs(this.cam.fov - this.fov) > .01) { this.cam.fov = this.fov; this.cam.updateProjectionMatrix(); }
    this.set.update(dt, this.t, this.k, this); if (this.set.mirror && !this.low && !this.small) this.reflect(this.set.mirror); this.r.render(this.scene, this.cam); this.place();
  }
  reflect(f) { // the shiny studio floor: the scene drawn once more from below it
    if (!this.vc) { this.vc = new THREE.PerspectiveCamera(); this.vt = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, samples: 2 }); }
    const w = Math.round(this.w * .6), h = Math.round(this.h * .6); if (this.vt.width !== w) this.vt.setSize(w, h); const c = this.cam, v = this.vc; v.fov = Math.min(80, c.fov * 1.45); v.aspect = w / h; v.near = c.near; v.far = c.far; v.position.set(c.position.x, -c.position.y, c.position.z); v.up.set(0, -1, 0); v.lookAt(this.at.x, -this.at.y, this.at.z); v.updateProjectionMatrix(); v.updateMatrixWorld();
    const u = f.userData.mir; u.uM.value.multiplyMatrices(v.projectionMatrix, v.matrixWorldInverse); u.uR.value = this.vt.texture; u.uK.value = f.userData.k ?? .5; f.visible = false; const sh = this.r.shadowMap.autoUpdate; this.r.shadowMap.autoUpdate = false; this.r.setRenderTarget(this.vt); this.r.clear(); this.r.render(this.scene, v); this.r.setRenderTarget(null); this.r.shadowMap.autoUpdate = sh; f.visible = true;
  }
  start() { if (this.raf) return; let last = performance.now(); const f = (now) => { this.raf = requestAnimationFrame(f); if (document.hidden) { last = now; return; } const dt = Math.max(0, now - last) / 1000; last = now; if (dt < .2) this.slow = (this.slow ?? .016) * .95 + dt * .05; /* a longer gap is the browser pausing the page, not a slow device */ if (this.low && this.slow > .1 && this.t > this.lowAt + 6 && this.onSlow) { this.onSlow(); return; } if (this.slow > .045 && !this.low && this.t > 3) { this.low = true; this.lowAt = this.t; this.r.setPixelRatio(1); this.r.setSize(this.w, this.h, false); } this.frame(dt); }; this.raf = requestAnimationFrame(f); }
  halt() { cancelAnimationFrame(this.raf); this.raf = 0; }
  lim(a) { const t = this.stop && this.stop.turn || this.set && this.set.turn; return t ? clamp(a, -t, t) : a; } // some sets have a back you shouldn't see
  settle() { Object.assign(this.drag, { ta: 0, tp: 0, tz: 1, v: 0 }); const D = this.drag; D.a = Math.atan2(Math.sin(D.a), Math.cos(D.a)); this.hot = false; }
  zoomBy(f) { this.drag.tz = clamp(this.drag.tz * f, .42, 1.7); this.hot = true; }
  turnBy(a, p = 0) { this.drag.ta = this.lim(this.drag.ta + a); this.drag.tp = clamp(this.drag.tp + p, -1.3, 1.3); this.hot = true; }
  bindDrag() { // a mouse turns it both ways; a finger turns it sideways, so up and down still scrolls the page
    const el = this.host; let d = null; el.addEventListener("dragstart", (e) => e.preventDefault());
    el.addEventListener("pointerdown", (e) => { if (e.button || e.target.closest("a,button:not(.pin),input") || !this.set) return; d = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, lt: performance.now(), a: this.drag.ta, p: this.drag.tp, m: 0, t: e.pointerType }; this.drag.v = 0; this.held = true; if (d.t === "mouse" && !e.target.closest("button")) e.preventDefault(); });
    addEventListener("pointermove", (e) => { if (!d) { if (e.pointerType === "mouse" && this.raf && this.set && this.set.hover && el.contains(e.target)) this.set.hover(this.pick(e)); return; } if (e.pointerId !== d.id) return; d.m = Math.max(d.m, Math.hypot(e.clientX - d.x, e.clientY - d.y)); if (d.m < 5) return; const K = 5.2 / Math.min(this.w, 1000), n = performance.now(); this.hot = true; this.drag.ta = this.lim(d.a - (e.clientX - d.x) * K); if (d.t === "mouse") this.drag.tp = clamp(d.p - (e.clientY - d.y) / this.h * 2.2, -1.3, 1.3); const dt = Math.max(8, n - d.lt) / 1000; this.drag.v = this.drag.v * .6 - (e.clientX - d.lx) * K / dt * .4; d.lx = e.clientX; d.lt = n; el.classList.add("dragging"); if (this.onTurn) this.onTurn(); });
    const up = (e) => { if (!d || e.pointerId !== d.id) return; const tap = d.m < 7 && !e.target.closest?.("button"); if (d.m >= 7) this.turned = performance.now(); if (performance.now() - d.lt > 90) this.drag.v = 0; this.drag.v = clamp(this.drag.v, -5, 5); d = null; this.held = false; el.classList.remove("dragging"); if (tap && e.type === "pointerup" && this.set && this.set.tap && el.contains(e.target)) this.set.tap(this.pick(e), this); }; addEventListener("pointerup", up); addEventListener("pointercancel", up);
  }
  pick(e) { const b = this.host.getBoundingClientRect(), p = new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, -(e.clientY - b.top) / b.height * 2 + 1), R = this.ray || (this.ray = new THREE.Raycaster()); if (Math.abs(p.x) > 1 || Math.abs(p.y) > 1 || !this.set.targets) return null; R.setFromCamera(p, this.cam); const h = R.intersectObjects(this.set.targets, true)[0]; let o = h && h.object; while (o && !o.userData.id) o = o.parent; return o ? o.userData.id : null; }
  setLabels(L) { this.labels = L.map((l) => { const e = document.createElement(l.go ? "button" : "span"); e.className = "le-lb" + (l.k ? " " + l.k : ""); e.innerHTML = l.t; if (l.go) { e.type = "button"; e.dataset.go = l.go; e.setAttribute("aria-label", l.n || l.t); if (l.n) e.title = l.n; } return Object.assign({ e }, l); }); this.labelHost.replaceChildren(...this.labels.map((l) => l.e)); this.lt = this.t; }
  marks() { const v = new THREE.Vector3(); return this.labels.map((l) => { v.copy(typeof l.at === "function" ? l.at() : new THREE.Vector3(...l.at)).project(this.cam); return { t: l.t, k: l.k, go: l.go, x: +((v.x + 1) * 50).toFixed(1), y: +((1 - v.y) * 50).toFixed(1), z: v.z }; }).filter((m) => m.z < 1 && m.x > 1 && m.x < 99 && m.y > 1 && m.y < 99); } // where the labels are, in per cent, for the still pictures
  place() { const v = new THREE.Vector3(), on = this.t - this.lt > .5; for (const l of this.labels) { v.copy(typeof l.at === "function" ? l.at() : new THREE.Vector3(...l.at)).project(this.cam); const x = (v.x + 1) / 2 * this.w, y = (1 - v.y) / 2 * this.h, ok = on && v.z < 1 && x > 4 && x < this.w - 4 && y > 10 && y < this.h - 6; l.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; l.e.classList.toggle("in", ok); if (!l.go) l.e.classList.toggle("lft", x > this.w - 24 - (l.wd ??= l.e.offsetWidth)); } }
  dispose() { this.halt(); this.ro.disconnect(); this.r.dispose(); this.r.domElement.remove(); this.labelHost.remove(); }
}

// ---- shared bits every set can use
export function key(root, { pos = [4, 9, 5], k = 2.4, area = 5, size = 2048, col = "#fff4e6", small = false } = {}) { const l = new THREE.DirectionalLight(col, k); l.position.set(...pos); l.castShadow = true; l.shadow.mapSize.setScalar(small ? 1024 : size); const c = l.shadow.camera; c.left = c.bottom = -area; c.right = c.top = area; c.near = .5; c.far = 40; l.shadow.bias = -.0004; l.shadow.normalBias = .02; l.shadow.radius = 5; root.add(l, l.target); return l; }
export const glowTex = (() => { let t; return () => t || (t = canvasTex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(.25, "rgba(255,255,255,.45)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 128); })); })();
export function glow(col, size = 1, a = 1) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: col, transparent: true, opacity: a, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(size); return s; }
// a dark, softly lit floor that fades to nothing at the edges
export function floor(root, size = 24, col = "#080b12") {
  const m = new THREE.Mesh(new THREE.CircleGeometry(size / 2, 72), new THREE.MeshStandardMaterial({ color: col, roughness: .62, metalness: .1, transparent: true, envMapIntensity: .22 })); m.rotation.x = -Math.PI / 2; m.receiveShadow = true;
  m.material.alphaMap = canvasTex(256, 256, (x) => { const g = x.createRadialGradient(128, 128, 10, 128, 128, 128); g.addColorStop(0, "#fff"); g.addColorStop(.45, "#bbb"); g.addColorStop(1, "#000"); x.fillStyle = g; x.fillRect(0, 0, 256, 256); }, false); root.add(m);
  const u = m.userData.mir = { uM: { value: new THREE.Matrix4() }, uR: { value: null }, uK: { value: 0 } };
  m.material.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform mat4 uM; varying vec4 vRp;").replace("#include <project_vertex>", "#include <project_vertex>\nvRp = uM * modelMatrix * vec4(transformed, 1.);"); s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D uR; uniform float uK; varying vec4 vRp;").replace("#include <opaque_fragment>", "#include <opaque_fragment>\nif (uK > 0.) { vec2 q = vRp.xy / vRp.w * .5 + .5; vec3 c = vec3(0.); for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) { float g = exp(-float(i * i + j * j) * .3); c += min(texture2D(uR, q + vec2(float(i), float(j)) * vec2(.0024, .0036)).rgb, vec3(.9)) * g; } gl_FragColor.rgb += c / 9.6 * uK * (.35 + .65 * pow(1. - max(dot(normalize(normal), normalize(vViewPosition)), 0.), 1.5)); }"); };
  return m;
}
// tubes whose light runs along them: airflow, energy, data
export function flowMat(col, { dash = 7, speed = .6, width = .35, base = .08, add = true } = {}) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color(col) }, uA: { value: 0 }, uDash: { value: dash }, uS: { value: speed }, uW: { value: width }, uB: { value: base }, uMix: { value: 0 } },
    vertexShader: "attribute float seed; attribute vec3 alt; uniform float uMix; varying float vU; varying float vS; void main(){ vU = uv.x; vS = seed; vec3 p = mix(position, position + alt, uMix); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }",
    fragmentShader: "uniform float uT,uA,uDash,uS,uW,uB; uniform vec3 uC; varying float vU; varying float vS; void main(){ float q = fract(vU * uDash - uT * uS + vS); float d = smoothstep(1. - uW, 1., q) * smoothstep(1., .985, q); float e = smoothstep(0., .08, vU) * smoothstep(1., .9, vU); gl_FragColor = vec4(uC * (1. + d), (d + uB) * e * uA); }" });
}
export function flowGeo(paths, r = .006, seg = 60, alts) { // many curves in one mesh
  const P = [], U = [], S = [], A = [], I = []; let base = 0; paths.forEach((pts, i) => { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, 5, false), n = g.attributes.position.count, h = alts && new THREE.TubeGeometry(new THREE.CatmullRomCurve3(alts[i]), seg, r, 5, false), sd = (i * .618) % 1; for (let k = 0; k < n; k++) { P.push(g.attributes.position.getX(k), g.attributes.position.getY(k), g.attributes.position.getZ(k)); U.push(g.attributes.uv.getX(k), 0); S.push(sd); A.push(...(h ? [h.attributes.position.getX(k) - g.attributes.position.getX(k), h.attributes.position.getY(k) - g.attributes.position.getY(k), h.attributes.position.getZ(k) - g.attributes.position.getZ(k)] : [0, 0, 0])); } for (const q of g.index.array) I.push(q + base); base += n; });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setAttribute("seed", new THREE.Float32BufferAttribute(S, 1)); g.setAttribute("alt", new THREE.Float32BufferAttribute(A, 3)); g.setIndex(I); return g;
}
// materials that can turn to glass (x-ray) or step back into the dark, for one group of meshes
export function xray(group) {
  const u = { g: { value: 0 }, d: { value: 0 }, f: { value: 0 }, c: { value: new THREE.Color("#7fb6ff") } }, seen = new Map(), mats = [], plain = [];
  group.traverse((o) => { if (!o.isMesh || o.userData.keep) return; let m = seen.get(o.material); if (!m) { m = o.material.clone(); seen.set(o.material, m); if (!m.isMeshStandardMaterial) { m.transparent = true; plain.push(m); o.material = m; return; } mats.push(m); m.onBeforeCompile = (s) => { s.uniforms.uGh = u.g; s.uniforms.uDm = u.d; s.uniforms.uFa = u.f; s.uniforms.uGc = u.c; s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uGh,uDm,uFa; uniform vec3 uGc;").replace("#include <opaque_fragment>", "#include <opaque_fragment>\n{ float f = pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 2.2); gl_FragColor.rgb = mix(gl_FragColor.rgb, uGc * (.2 + f * 1.2), uGh); gl_FragColor.a *= mix(1., .05 + f * .75, uGh) * (1. - uFa); gl_FragColor.rgb *= mix(1., .2, uDm); }"); }; m.customProgramCacheKey = () => "xr"; } o.material = m; });
  const set = (k) => { const on = k > .004; for (const m of plain) m.opacity = 1 - k; for (const m of mats) if (m.transparent !== on) { m.transparent = on; m.depthWrite = !on; m.needsUpdate = true; } u.g.value = k; };
  return { u, mats, set, fade: (k) => { u.f.value = k; group.visible = k < .985; }, dim: (k) => { u.d.value = k; } };
}
