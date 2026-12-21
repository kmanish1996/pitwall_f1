// The scene around the car: a section of circuit with its pit building, race control, ETC, trackside
// antennas, timing loops, marshal posts and cameras, plus "elsewhere" islands for places that are not at
// the circuit (Biggin Hill, the team factory, the cloud, broadcasters). Distances to those islands are
// symbolic: the islands float beyond the circuit's boundary ring and every long link is labelled.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export const TRACK_PTS = [[-140, 60], [-40, 60], [60, 60], [128, 58], [163, 41], [172, 12], [156, -14], [120, -29], [64, -37], [26, -31], [-6, -44], [-48, -70], [-108, -82], [-158, -58], [-182, -14], [-172, 33]];
export const TRACK_W = 13;

function noiseTex(base, amp, size = 256, rep = 40, speck = 0) {
  const cv = document.createElement("canvas"); cv.width = cv.height = size; const g = cv.getContext("2d");
  const img = g.createImageData(size, size); const [r, gg, b] = base;
  for (let i = 0; i < size * size; i++) {
    let n = (Math.random() - 0.5) * amp;
    if (speck && Math.random() < speck) n += amp * 1.5;
    img.data[i * 4] = r + n; img.data[i * 4 + 1] = gg + n; img.data[i * 4 + 2] = b + n; img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
function windowsTex(cols, rows, lit = 0.6, warm = "#ffd9a0", glassCol = "#1a2432") {
  const cv = document.createElement("canvas"); cv.width = cols * 16; cv.height = rows * 16; const g = cv.getContext("2d");
  g.fillStyle = glassCol; g.fillRect(0, 0, cv.width, cv.height);
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    if (Math.random() < lit) { g.fillStyle = Math.random() < 0.25 ? "#9fd8ff" : warm; g.globalAlpha = 0.55 + Math.random() * 0.45; g.fillRect(i * 16 + 2, j * 16 + 3, 12, 10); }
  }
  g.globalAlpha = 1; const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function labelTex(text, { w = 512, h = 96, font = "800 54px 'Saira Condensed', 'Arial Narrow', sans-serif", color = "#ffffff", bg = null } = {}) {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h; const g = cv.getContext("2d");
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
  g.font = font; const mw = g.measureText(text).width; if (mw > w * 0.94) { g.font = font.replace(/(\d+)px/, (m, n) => Math.floor(n * (w * 0.94) / mw) + "px"); }
  g.fillStyle = color; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, w / 2, h / 2 + 2);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// a building with real facades: window bands, mullions, a parapet and roof plant
function facadeTex(wm, hm, { floor = 3.6, bay = 2.4, lit = 0.5, wall = "#d5dae2", glass = "#1a2533", warm = "#ffd9a6", band = false } = {}) {
  const cols = Math.max(1, Math.round(wm / bay)), rows = Math.max(1, Math.round(hm / floor));
  const cw = 24, ch = 32, cv = document.createElement("canvas"); cv.width = Math.min(4096, cols * cw); cv.height = Math.min(2048, rows * ch);
  const g = cv.getContext("2d"), sx = cv.width / cols, sy = cv.height / rows;
  g.fillStyle = wall; g.fillRect(0, 0, cv.width, cv.height);
  const em = document.createElement("canvas"); em.width = cv.width; em.height = cv.height; const ge = em.getContext("2d"); ge.fillStyle = "#000"; ge.fillRect(0, 0, em.width, em.height);
  for (let j = 0; j < rows; j++) {
    if (band) { g.fillStyle = glass; g.fillRect(0, j * sy + sy * 0.18, cv.width, sy * 0.64); }
    for (let i = 0; i < cols; i++) {
      const x = i * sx + (band ? 0 : sx * 0.14), y = j * sy + sy * 0.18, ww = band ? sx - 1.5 : sx * 0.72, hh = sy * 0.64;
      g.fillStyle = glass; g.fillRect(x, y, ww, hh);
      if (Math.random() < lit) { const c = Math.random() < 0.3 ? "#bfe3ff" : warm; ge.fillStyle = c; ge.globalAlpha = 0.45 + Math.random() * 0.55; ge.fillRect(x + 1, y + 1, ww - 2, hh - 2); g.fillStyle = c; g.globalAlpha = 0.35; g.fillRect(x + 1, y + 1, ww - 2, hh - 2); g.globalAlpha = 1; }
    }
  }
  ge.globalAlpha = 1;
  const t = new THREE.CanvasTexture(cv), e = new THREE.CanvasTexture(em); t.colorSpace = e.colorSpace = THREE.SRGBColorSpace; t.anisotropy = e.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map: t, emissiveMap: e, emissive: "#ffffff", emissiveIntensity: 0.55, roughness: 0.55, metalness: 0.1 });
}
function building(w, h, d, opts = {}) {
  const g = new THREE.Group();
  const fw = facadeTex(w, h, opts), fd = facadeTex(d, h, opts);
  const roof = new THREE.MeshStandardMaterial({ color: "#3a3f48", roughness: 0.9 });
  const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [fd, fd, roof, roof, fw, fw]); box.position.y = h / 2; box.castShadow = box.receiveShadow = true; g.add(box);
  const par = new THREE.MeshStandardMaterial({ color: opts.trim || "#eef1f5", roughness: 0.6 });
  const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.7, d + 0.6), par); cap.position.y = h + 0.1; cap.castShadow = true; g.add(cap);
  const inner = new THREE.Mesh(new THREE.BoxGeometry(w - 1.2, 0.3, d - 1.2), roof); inner.position.y = h + 0.5; g.add(inner);
  for (let k = 0; k < Math.max(1, Math.floor(w / 18)); k++) { const u = new THREE.Mesh(new THREE.BoxGeometry(3, 1.6, 2.2), new THREE.MeshStandardMaterial({ color: "#9aa1ab", roughness: 0.6, metalness: 0.4 })); u.position.set(-w / 2 + 6 + k * 14, h + 1.2, (k % 2 ? 1 : -1) * d * 0.2); u.castShadow = true; g.add(u); }
  if (opts.sign) {
    const sh = opts.signH || 2, sw = Math.min(w * 0.85, opts.sign.length * 0.62 * sh);
    const s = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), new THREE.MeshBasicMaterial({ map: labelTex(opts.sign, { w: 1024, h: 128, font: "800 96px 'Saira Condensed', sans-serif", color: opts.signColor || "#ffffff", h: Math.round(1024 * sh / sw) }), transparent: true }));
    s.position.set(0, h + 1.9, -d / 2 - 0.4); s.rotation.y = Math.PI; g.add(s);
  }
  return g;
}

export function buildWorld(scene) {
  const W = { anchors: {}, antennaTops: [], loops: [], panels: [], blink: [], screens: [] };
  const mat = {
    grass: new THREE.MeshStandardMaterial({ map: noiseTex([46, 70, 44], 18, 256, 60), roughness: 1 }),
    asphalt: new THREE.MeshStandardMaterial({ map: noiseTex([58, 61, 66], 22, 256, 1, 0.02), roughness: 0.86, metalness: 0 }),
    runoff: new THREE.MeshStandardMaterial({ map: noiseTex([66, 70, 76], 14, 128, 30), roughness: 0.9 }),
    gravel: new THREE.MeshStandardMaterial({ map: noiseTex([150, 132, 104], 34, 128, 60), roughness: 1 }),
    white: new THREE.MeshStandardMaterial({ color: "#d9dee6", roughness: 0.62 }),
    concrete: new THREE.MeshStandardMaterial({ color: "#a9adb4", roughness: 0.85 }),
    dark: new THREE.MeshStandardMaterial({ color: "#1d2129", roughness: 0.7, metalness: 0.2 }),
    steel: new THREE.MeshStandardMaterial({ color: "#8a929c", roughness: 0.45, metalness: 0.8 }),
    barrier: new THREE.MeshStandardMaterial({ color: "#d8dde3", roughness: 0.6 }),
    tecpro: new THREE.MeshStandardMaterial({ color: "#2a62d8", roughness: 0.6 }),
    island: new THREE.MeshStandardMaterial({ color: "#1b222c", roughness: 0.85, metalness: 0.1 }),
    rimGlow: new THREE.MeshBasicMaterial({ color: "#5a6b85", transparent: true, opacity: 0.55 }),
  };
  const add = (g, m, p, parent = scene) => { const o = new THREE.Mesh(g, m); if (p) o.position.set(...p); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o; };

  // ---------- ground: the circuit's island ----------
  const ground = new THREE.Mesh(new THREE.CircleGeometry(300, 96), mat.grass); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(300, 285, 18, 96, 1, true), new THREE.MeshStandardMaterial({ color: "#0e1219", roughness: 1, side: THREE.DoubleSide }));
  skirt.position.y = -9; scene.add(skirt);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(300, 0.6, 8, 180), new THREE.MeshBasicMaterial({ color: "#7d8ba3" })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.4; scene.add(ring);

  // ---------- track ----------
  const curve = new THREE.CatmullRomCurve3(TRACK_PTS.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, "centripetal", 0.5);
  const N = 900, L = curve.getLength();
  const frames = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N, p = curve.getPointAt(u), t = curve.getTangentAt(u), n = new THREE.Vector3(-t.z, 0, t.x);
    frames.push({ p, t, n });
  }
  const strip = (w0, w1, y, m, rep = 1) => {
    const pos = [], uv = [], idx = [];
    frames.forEach((f, i) => {
      const a = f.p.clone().addScaledVector(f.n, w0), b = f.p.clone().addScaledVector(f.n, w1);
      pos.push(a.x, y, a.z, b.x, y, b.z); uv.push(0, (i / N) * L / 10 * rep, 1, (i / N) * L / 10 * rep);
      if (i) { const k = (i - 1) * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    });
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const o = new THREE.Mesh(g, m); o.receiveShadow = true; scene.add(o); return o;
  };
  const asphalt = mat.asphalt.clone(); asphalt.map = mat.asphalt.map.clone(); asphalt.map.repeat.set(2, 1); asphalt.map.needsUpdate = true;
  strip(-TRACK_W / 2, TRACK_W / 2, 0.05, asphalt);
  strip(-TRACK_W / 2 - 9, -TRACK_W / 2 - 0.6, 0.03, mat.runoff); strip(TRACK_W / 2 + 0.6, TRACK_W / 2 + 9, 0.03, mat.runoff);
  const lineMat = new THREE.MeshStandardMaterial({ color: "#f2f4f7", roughness: 0.6 });
  strip(-TRACK_W / 2, -TRACK_W / 2 + 0.25, 0.07, lineMat); strip(TRACK_W / 2 - 0.25, TRACK_W / 2, 0.07, lineMat);
  // kerbs where curvature is high
  const kerbCv = document.createElement("canvas"); kerbCv.width = 4; kerbCv.height = 64; const kg = kerbCv.getContext("2d");
  kg.fillStyle = "#e8e8e8"; kg.fillRect(0, 0, 4, 32); kg.fillStyle = "#d9262e"; kg.fillRect(0, 32, 4, 32);
  const kerbTex = new THREE.CanvasTexture(kerbCv); kerbTex.wrapT = THREE.RepeatWrapping; kerbTex.colorSpace = THREE.SRGBColorSpace; kerbTex.magFilter = THREE.NearestFilter;
  const kerbMat = new THREE.MeshStandardMaterial({ map: kerbTex, roughness: 0.6 });
  const curv = frames.map((f, i) => { const g = frames[(i + 6) % N].t; return f.t.angleTo(g); });
  const runs = []; let st = -1;
  curv.forEach((c, i) => { if (c > 0.05 && st < 0) st = i; if (c <= 0.05 && st >= 0) { runs.push([st, i]); st = -1; } });
  for (const [a, b] of runs) for (const side of [-1, 1]) {
    const pos = [], uv = [], idx = []; let k = 0;
    for (let i = Math.max(0, a - 8); i <= Math.min(N, b + 8); i++, k++) {
      const f = frames[i], w0 = side * (TRACK_W / 2), w1 = side * (TRACK_W / 2 + 1.4);
      const p0 = f.p.clone().addScaledVector(f.n, w0), p1 = f.p.clone().addScaledVector(f.n, w1);
      pos.push(p0.x, 0.09, p0.z, p1.x, 0.12, p1.z); uv.push(0, (i / N) * L / 3, 1, (i / N) * L / 3);
      if (k) { const q = (k - 1) * 2; idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    if (side > 0) { const ii = g.index.array; for (let q = 0; q < ii.length; q += 3) { const t = ii[q + 1]; ii[q + 1] = ii[q + 2]; ii[q + 2] = t; } g.computeVertexNormals(); }
    const o = new THREE.Mesh(g, kerbMat); o.receiveShadow = true; scene.add(o);
  }
  // gravel traps on the outside of the main corners
  for (const [x, z, r, s] of [[183, 22, 26, 1.4], [-196, -16, 24, 1.3], [-118, -100, 22, 1.6]]) {
    const gtr = new THREE.Mesh(new THREE.CircleGeometry(r, 40), mat.gravel); gtr.rotation.x = -Math.PI / 2; gtr.scale.set(1, s, 1); gtr.position.set(x, 0.02, z); gtr.receiveShadow = true; scene.add(gtr);
  }
  // barriers: a continuous low wall outside the run-off, TecPro blocks at the corners
  const barrierG = [];
  for (let i = 0; i < N; i += 3) {
    const f = frames[i]; if (f.p.z > 50 && Math.abs(f.p.x) < 150) continue;   // pit straight has the pit wall instead
    for (const side of [-1, 1]) {
      const c = curv[i] > 0.05; const off = side * (TRACK_W / 2 + (c ? 17 : 11));
      const p = f.p.clone().addScaledVector(f.n, off);
      const g = new THREE.BoxGeometry(0.6, c ? 1.4 : 1.1, (L / N) * 3.1); const m = new THREE.Matrix4().makeRotationY(Math.atan2(f.t.x, f.t.z)); m.setPosition(p.x, c ? 0.7 : 0.55, p.z); g.applyMatrix4(m); barrierG.push(g);
    }
  }
  add(mergeGeometries(barrierG), mat.barrier);
  // start/finish gantry
  const sf = curve.getPointAt(0.255);
  W.curve = curve; W.L = L; W.frames = frames; W.curvature = curv;

  // ---------- pit lane, pit wall, pit building ----------
  const PZ = 77;
  add(new THREE.BoxGeometry(250, 0.1, 12), asphalt, [-15, 0.05, PZ]);
  add(new THREE.BoxGeometry(250, 0.1, 0.25), lineMat, [-15, 0.11, PZ - 6]);
  // pit wall: low concrete wall with team stands (gantries)
  add(new THREE.BoxGeometry(250, 1.3, 0.8), mat.concrete, [-15, 0.65, 68.8]);
  const pitwallGroup = new THREE.Group(); scene.add(pitwallGroup);
  for (let i = 0; i < 10; i++) {
    const x = -125 + i * 22, g = new THREE.Group(); g.position.set(x, 0, 70.6); pitwallGroup.add(g);
    add(new RoundedBoxGeometry(7, 1.2, 1.8, 2, 0.15), mat.dark, [0, 1.3, 0], g);
    add(new THREE.BoxGeometry(7.2, 0.15, 2.6), mat.dark, [0, 3.6, 0.2], g);
    for (const sx of [-3.3, 3.3]) add(new THREE.BoxGeometry(0.15, 2.4, 0.15), mat.steel, [sx, 2.4, 0.9], g);
    const scr = new THREE.MeshStandardMaterial({ color: "#0a1220", emissive: i === 4 ? "#38D2FF" : "#4a6a90", emissiveIntensity: i === 4 ? 0.55 : 0.25 });
    for (let k = -2; k <= 2; k++) { const s = add(new THREE.BoxGeometry(1.1, 0.7, 0.06), scr, [k * 1.3, 2.75, -0.4], g); s.rotation.x = -0.2; }
    for (let k = -2; k <= 2; k++) add(new THREE.CylinderGeometry(0.25, 0.25, 1.1, 10), mat.dark, [k * 1.3, 1.9, 0.6], g);
    if (i === 4) { W.anchors.pitwall = new THREE.Vector3(x, 4.2, 70.6); W.screens.push(scr); }
  }
  // pit building: garages at ground level, hospitality above, race control on top near the line
  const PB = { x0: -125, x1: 95, z0: 84, z1: 104 };
  const pbW = PB.x1 - PB.x0, pbX = (PB.x0 + PB.x1) / 2, pbZ = (PB.z0 + PB.z1) / 2;
  add(new THREE.BoxGeometry(pbW, 7, PB.z1 - PB.z0), mat.white, [pbX, 3.5, pbZ]);
  const glassT = windowsTex(150, 4, 0.5); glassT.wrapS = THREE.RepeatWrapping;
  const glass = new THREE.MeshStandardMaterial({ map: glassT, emissiveMap: glassT, emissive: "#ffffff", emissiveIntensity: 0.32, roughness: 0.3, metalness: 0.3 });
  const upper = add(new THREE.BoxGeometry(pbW, 6, PB.z1 - PB.z0 - 2), [mat.white, mat.white, mat.white, mat.white, mat.white, glass], [pbX, 10, pbZ + 1]);
  const front = new THREE.Mesh(new THREE.PlaneGeometry(pbW, 5.4), facadeTex(pbW, 5.4, { band: true, floor: 2.7, bay: 2.2, lit: 0.45, wall: "#d9dee6", glass: "#142030" })); front.position.set(pbX, 10, PB.z0 - 0.02 + 1); front.rotation.y = Math.PI; scene.add(front);
  add(new THREE.BoxGeometry(pbW + 2, 0.5, PB.z1 - PB.z0 + 4), mat.dark, [pbX, 13.3, pbZ]);
  // garage openings
  const garMat = new THREE.MeshStandardMaterial({ color: "#0d1118", emissive: "#a8c6ff", emissiveIntensity: 0.18, roughness: 0.7 });
  for (let i = 0; i < 10; i++) {
    const x = -114 + i * 22;
    const hi = i === 4;
    const gm = hi ? new THREE.MeshStandardMaterial({ color: "#0d1118", emissive: "#d8ecff", emissiveIntensity: 0.5, roughness: 0.7 }) : garMat;
    const o = new THREE.Mesh(new THREE.PlaneGeometry(18, 4.6), gm); o.position.set(x, 2.4, PB.z0 - 0.12); o.rotation.y = Math.PI; scene.add(o);
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(18.6, 0.5, 0.3), mat.dark); lintel.position.set(x, 4.95, PB.z0 - 0.15); scene.add(lintel);
    if (hi) {
      // the garage we follow: interior visible through the open door, with engineers' screens
      const g = new THREE.Group(); g.position.set(x, 0, PB.z0 - 0.2); scene.add(g);
      for (let k = 0; k < 4; k++) {
        const scr = new THREE.MeshStandardMaterial({ color: "#081018", emissive: "#38D2FF", emissiveIntensity: 0.45 });
        add(new THREE.BoxGeometry(2.6, 1.4, 0.1), scr, [-6 + k * 4, 3.1, 0.6], g).rotation.y = Math.PI;
        add(new RoundedBoxGeometry(3, 0.9, 1.2, 2, 0.1), mat.dark, [-6 + k * 4, 0.9, -0.6], g);
        W.screens.push(scr);
      }
      W.anchors.garage = new THREE.Vector3(x, 5.6, PB.z0 - 1);
    }
  }
  // race control: glazed box on the roof above the line
  const rcGlass = new THREE.MeshStandardMaterial({ color: "#0c1420", emissive: "#ff5266", emissiveIntensity: 0.35, roughness: 0.15, metalness: 0.6 });
  add(new RoundedBoxGeometry(26, 6, 14, 2, 0.4), mat.white, [8, 16.4, 92]);
  add(new THREE.BoxGeometry(25.4, 3.6, 13.4), rcGlass, [8, 16.8, 92]);
  add(new THREE.BoxGeometry(27, 0.5, 15), mat.dark, [8, 19.6, 92]);
  const fiaSign = new THREE.Mesh(new THREE.PlaneGeometry(10, 1.9), new THREE.MeshBasicMaterial({ map: labelTex("RACE CONTROL", { w: 512, h: 96 }), transparent: true }));
  fiaSign.position.set(8, 20.9, 84.9); fiaSign.rotation.y = Math.PI; scene.add(fiaSign);
  W.anchors.rc = new THREE.Vector3(8, 19, 92);
  // timing tower opposite the line
  const tower = add(new THREE.BoxGeometry(3, 18, 1.2), mat.dark, [0, 9, 44]);
  const towerScr = new THREE.MeshStandardMaterial({ color: "#05080d", emissive: "#FFC83D", emissiveIntensity: 0.45 });
  add(new THREE.PlaneGeometry(2.6, 14), towerScr, [0, 10, 44.7]).rotation.y = 0;
  W.screens.push(towerScr);

  // grandstand on the infield side of the straight
  const gs = new THREE.Group(); gs.position.set(-50, 0, 40); scene.add(gs);
  for (let k = 0; k < 9; k++) add(new THREE.BoxGeometry(110, 0.9 * (k + 1), 1.5), k % 2 ? mat.concrete : new THREE.MeshStandardMaterial({ color: "#2a3a55", roughness: 0.8 }), [0, 0.45 * (k + 1), -k * 1.5], gs);
  add(new THREE.BoxGeometry(112, 0.25, 15), new THREE.MeshStandardMaterial({ color: "#8b939e", roughness: 0.5, metalness: 0.5 }), [0, 11.2, -6], gs).rotation.x = 0.08;
  for (const x of [-54, -18, 18, 54]) add(new THREE.CylinderGeometry(0.3, 0.3, 11, 8), mat.steel, [x, 5.5, -13], gs);

  // ---------- paddock: Event Technical Centre and team hospitality ----------
  const etc = new THREE.Group(); etc.position.set(72, 0, 128); scene.add(etc);
  const shell = new THREE.CylinderGeometry(12, 12, 46, 40, 1, false, 0, Math.PI); shell.rotateZ(Math.PI / 2); shell.rotateY(Math.PI / 2);
  const tentMat = new THREE.MeshStandardMaterial({ color: "#f2f4f7", roughness: 0.55, side: THREE.DoubleSide });
  const tm = add(shell, tentMat, [0, 0, 0], etc); tm.scale.set(1, 0.8, 1);
  for (const z of [-23, 23]) { const cap = new THREE.Mesh(new THREE.CircleGeometry(12, 40, 0, Math.PI), new THREE.MeshStandardMaterial({ color: "#dfe3e8", roughness: 0.6, side: THREE.DoubleSide })); cap.scale.set(1, 0.8, 1); cap.position.set(0, 0, z); etc.add(cap); }
  for (let k = -3; k <= 3; k++) { const rib = new THREE.Mesh(new THREE.TorusGeometry(12.05, 0.18, 6, 40, Math.PI), mat.steel); rib.scale.set(1, 0.8, 1); rib.position.z = k * 7; etc.add(rib); }
  const etcLab = new THREE.Mesh(new THREE.PlaneGeometry(14, 2.6), new THREE.MeshBasicMaterial({ map: labelTex("EVENT TECHNICAL CENTRE", { w: 768, h: 128, font: "800 66px 'Saira Condensed', sans-serif", color: "#1b2029" }), transparent: true }));
  etcLab.position.set(0, 5.5, -23.05); etcLab.rotation.y = Math.PI; etc.add(etcLab);
  // satellite / fibre cabinets beside it
  for (let k = 0; k < 5; k++) add(new RoundedBoxGeometry(2.2, 2.4, 1.2, 2, 0.12), mat.dark, [-17 + k * 2.6, 1.2, -16], etc);
  const dish = new THREE.Mesh(new THREE.SphereGeometry(3.2, 32, 12, 0, Math.PI * 2, 0, 0.9), mat.white); dish.rotation.x = -1.1; dish.position.set(16, 5, -14); etc.add(dish);
  add(new THREE.CylinderGeometry(0.3, 0.4, 4, 8), mat.steel, [16, 2, -14], etc);
  W.anchors.etc = new THREE.Vector3(72, 12, 128);
  // motorhomes
  for (let i = 0; i < 6; i++) { const b = building(14, 7 + (i % 3), 9, { band: true, lit: 0.6, floor: 3.4, wall: i % 2 ? "#e4e7ec" : "#232833", glass: i % 2 ? "#1b2633" : "#0e131b", trim: i % 2 ? "#f1f3f6" : "#2c323d" }); b.position.set(-100 + i * 24, 0, 128); scene.add(b); }

  // ---------- telemetry antennas around the lap ----------
  const mastMat = new THREE.MeshStandardMaterial({ color: "#c8ced6", roughness: 0.5, metalness: 0.6 });
  const antPanel = new THREE.MeshStandardMaterial({ color: "#eef1f4", roughness: 0.5 });
  for (const [x, z, h] of [[-128, 44, 22], [148, 70, 22], [186, -30, 20], [40, -60, 18], [-80, -104, 20], [-205, 20, 20]]) {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    add(new THREE.CylinderGeometry(0.28, 0.42, h, 10), mastMat, [0, h / 2, 0], g);
    for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2; const p = add(new THREE.BoxGeometry(0.25, 2.2, 0.7), antPanel, [Math.cos(a) * 0.6, h - 1.2, Math.sin(a) * 0.6], g); p.rotation.y = -a; }
    add(new THREE.CylinderGeometry(0.9, 0.9, 0.12, 16), mastMat, [0, h - 2.6, 0], g);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 8), new THREE.MeshStandardMaterial({ color: "#38D2FF", emissive: "#38D2FF", emissiveIntensity: 0.9 })); tip.position.y = h + 0.3; g.add(tip); W.blink.push(tip);
    add(new RoundedBoxGeometry(1.2, 1.6, 0.8, 2, 0.08), mat.dark, [1.2, 0.8, 0], g);
    W.antennaTops.push(new THREE.Vector3(x, h - 0.5, z));
  }
  W.anchors.antennas = W.antennaTops[0].clone();

  // ---------- timing loops across the track ----------
  const loopMat = new THREE.MeshStandardMaterial({ color: "#3a3010", emissive: "#FFC83D", emissiveIntensity: 0.25 });
  const loopU = [0.255, 0.12, 0.36, 0.48, 0.6, 0.72, 0.84, 0.95];
  for (const u of loopU) {
    const p = curve.getPointAt(u), t = curve.getTangentAt(u);
    const m = loopMat.clone();
    const o = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.03, TRACK_W), m); o.position.set(p.x, 0.08, p.z); o.rotation.y = Math.atan2(t.x, t.z) + Math.PI / 2; scene.add(o);
    W.loops.push({ u, mesh: o, mat: m, pos: p.clone() });
  }
  // finish line chequer
  const chq = document.createElement("canvas"); chq.width = 16; chq.height = 128; const cg = chq.getContext("2d");
  for (let i = 0; i < 2; i++) for (let j = 0; j < 16; j++) { cg.fillStyle = (i + j) % 2 ? "#111" : "#f4f4f4"; cg.fillRect(i * 8, j * 8, 8, 8); }
  const chT = new THREE.CanvasTexture(chq); chT.magFilter = THREE.NearestFilter;
  const fin = new THREE.Mesh(new THREE.PlaneGeometry(1.4, TRACK_W), new THREE.MeshStandardMaterial({ map: chT, roughness: 0.7 }));
  fin.rotation.x = -Math.PI / 2; fin.position.set(sf.x + 2.2, 0.075, sf.z); scene.add(fin);
  W.anchors.loops = new THREE.Vector3(sf.x, 0.5, sf.z);

  // ---------- marshal posts with LED light panels ----------
  for (const [x, z] of [[184, 46], [176, -22], [-2, -58], [-196, -40], [-150, 50]]) {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    g.lookAt(0, 0, 0);
    add(new RoundedBoxGeometry(2.6, 2.6, 2.2, 2, 0.12), mat.white, [0, 1.3, 0], g);
    add(new THREE.BoxGeometry(3, 0.2, 2.6), mat.dark, [0, 2.75, 0], g);
    const pm = new THREE.MeshStandardMaterial({ color: "#111", emissive: "#FFC83D", emissiveIntensity: 0.0 });
    add(new THREE.BoxGeometry(1.6, 1.6, 0.2), pm, [1.9, 3.85, 0.8], g); add(new THREE.CylinderGeometry(0.08, 0.08, 3, 6), mat.steel, [1.9, 1.5, 0.8], g);
    W.panels.push(pm);
  }
  W.anchors.marshals = new THREE.Vector3(184, 5, 46);

  // ---------- broadcast cameras ----------
  for (const [x, z, h] of [[136, 84, 14], [-128, -104, 12], [205, 4, 10]]) {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    for (const a of [0, 2.1, 4.2]) add(new THREE.CylinderGeometry(0.12, 0.12, h, 6), mat.steel, [Math.cos(a) * 1.1, h / 2, Math.sin(a) * 1.1], g);
    add(new THREE.BoxGeometry(3.4, 0.25, 3.4), mat.dark, [0, h, 0], g);
    const cam = new THREE.Group(); cam.position.y = h + 1; g.add(cam);
    add(new RoundedBoxGeometry(0.8, 0.7, 1.6, 2, 0.08), mat.white, [0, 0, 0], cam);
    add(new THREE.CylinderGeometry(0.22, 0.3, 0.9, 16), mat.dark, [0, 0, 1.1], cam).rotation.x = Math.PI / 2;
    cam.lookAt(new THREE.Vector3(60, 0, 20).sub(g.position));
    const tally = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshStandardMaterial({ color: "#f00", emissive: "#ff2030", emissiveIntensity: 1 })); tally.position.set(0, 0.45, 0); cam.add(tally); W.blink.push(tally);
  }
  W.anchors.cams = new THREE.Vector3(136, 17, 84);

  // ---------- elsewhere: islands for places away from the circuit ----------
  const islands = {
    hq: { p: [-250, 34, 470], r: 52, title: "Team factory", sub: "e.g. UK · Italy" },
    mtc: { p: [60, 42, 570], r: 64, title: "Biggin Hill, UK", sub: "F1 Media & Technology Centre · FIA ROC" },
    aws: { p: [350, 96, 500], r: 46, title: "AWS cloud", sub: "Cloud region" },
    fans: { p: [520, 30, 320], r: 50, title: "Broadcasters & fans", sub: "180+ territories" },
  };
  W.islands = islands;
  for (const [id, I] of Object.entries(islands)) {
    const g = new THREE.Group(); g.position.set(...I.p); scene.add(g); I.group = g;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(I.r, I.r * 0.9, 6, 64), mat.island); top.position.y = -3; top.receiveShadow = true; g.add(top);
    const ug = new THREE.SphereGeometry(I.r * 0.9, 64, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); ug.scale(1, 0.32, 1);
    const under = new THREE.Mesh(ug, new THREE.MeshStandardMaterial({ color: "#121722", roughness: 1 })); under.position.y = -6; g.add(under);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(I.r, 0.35, 6, 96), mat.rimGlow); rim.rotation.x = Math.PI / 2; g.add(rim);
  }
  // Biggin Hill: M&TC building with a video wall, and the FIA ROC beside it
  {
    const g = islands.mtc.group;
    const mtc = building(70, 12, 30, { band: true, lit: 0.7, wall: "#e3e7ed", glass: "#18283a", warm: "#cfe3ff", sign: "MEDIA & TECHNOLOGY CENTRE", signH: 2.6, signColor: "#e9eef6" }); mtc.position.set(-8, 0, 8); g.add(mtc);
    const wall = new THREE.MeshStandardMaterial({ color: "#05070b", emissive: "#B98CFF", emissiveIntensity: 0.5 });
    const vw = add(new THREE.BoxGeometry(30, 9, 0.6), wall, [-8, 15, -2], g); W.screens.push(wall);
    const roc = new THREE.MeshStandardMaterial({ color: "#0c1420", emissive: "#ff5266", emissiveIntensity: 0.4, roughness: 0.2 });
    const rocB = building(26, 9, 20, { band: true, lit: 0.8, wall: "#dfe3ea", glass: "#1d1420", warm: "#ffb3bd", sign: "FIA REMOTE OPERATIONS CENTRE", signH: 1.6, signColor: "#ffd0d6" }); rocB.position.set(42, 0, 4); g.add(rocB);
    for (let k = 0; k < 3; k++) { const d = new THREE.Mesh(new THREE.SphereGeometry(2.4, 24, 10, 0, Math.PI * 2, 0, 0.9), mat.white); d.rotation.x = -1; d.position.set(-40 + k * 7, 4, -22); g.add(d); }
    W.anchors.mtc = new THREE.Vector3(islands.mtc.p[0] - 8, islands.mtc.p[1] + 20, islands.mtc.p[2]);
    W.anchors.roc = new THREE.Vector3(islands.mtc.p[0] + 42, islands.mtc.p[1] + 10, islands.mtc.p[2] + 4);
  }
  // Team factory: main hall, glass mission control, wind tunnel
  {
    const g = islands.hq.group;
    const fac = building(60, 14, 34, { lit: 0.6, floor: 4.6, bay: 3.2, wall: "#e6e9ee", sign: "TEAM FACTORY · RACE SUPPORT", signH: 2.4, signColor: "#dff9ec" }); fac.position.set(-4, 0, 8); g.add(fac);
    const mc = new THREE.MeshStandardMaterial({ color: "#061018", emissive: "#3DDC97", emissiveIntensity: 0.5, roughness: 0.15 });
    const mcB = building(22, 9, 14, { band: true, lit: 0.95, floor: 4.5, bay: 2, wall: "#1d2a24", glass: "#08231a", warm: "#7dffc4", trim: "#2a3a33", sign: "MISSION CONTROL", signH: 1.6, signColor: "#9dffd2" }); mcB.position.set(18, 0, -16); g.add(mcB);
    const tun = new THREE.Mesh(new THREE.TorusGeometry(10, 2.6, 16, 48, Math.PI), mat.concrete); tun.rotation.x = Math.PI / 2; tun.position.set(-22, 2.6, -18); g.add(tun);
    W.anchors.hq = new THREE.Vector3(islands.hq.p[0] + 18, islands.hq.p[1] + 12, islands.hq.p[2] - 16);
  }
  // Cloud: rows of racks under a soft cloud
  {
    const g = islands.aws.group;
    const rackG = new RoundedBoxGeometry(2.4, 6, 1.6, 1, 0.1), rackM = new THREE.MeshStandardMaterial({ color: "#151a22", roughness: 0.5, metalness: 0.4 });
    const ledM = new THREE.MeshStandardMaterial({ color: "#000", emissive: "#FF9F43", emissiveIntensity: 0.8 });
    const racks = new THREE.InstancedMesh(rackG, rackM, 90), leds = new THREE.InstancedMesh(new THREE.BoxGeometry(2, 0.12, 0.05), ledM, 90);
    let n = 0; const mtx = new THREE.Matrix4();
    for (let r = 0; r < 6; r++) for (let c = 0; c < 15; c++) { mtx.makeTranslation(-24 + c * 3.4, 3, -16 + r * 6.4); racks.setMatrixAt(n, mtx); mtx.makeTranslation(-24 + c * 3.4, 4.5 - (c % 3) * 1.2, -16 + r * 6.4 - 0.83); leds.setMatrixAt(n, mtx); n++; }
    racks.castShadow = true; g.add(racks, leds);
    const cloudM = new THREE.MeshStandardMaterial({ color: "#cfe0ff", roughness: 1, transparent: true, opacity: 0.38, emissive: "#5a7cc2", emissiveIntensity: 0.35, depthWrite: false });
    const parts = [];
    for (const [x, y, z, r] of [[0, 30, 0, 18], [-18, 26, 6, 13], [18, 26, -4, 14], [-6, 26, -14, 12], [10, 25, 14, 12], [-28, 22, -6, 9], [28, 22, 8, 9]]) { const sgeo = new THREE.SphereGeometry(r, 24, 16); sgeo.translate(x, y, z); parts.push(sgeo); }
    g.add(new THREE.Mesh(mergeGeometries(parts), cloudM));
    W.anchors.aws = new THREE.Vector3(islands.aws.p[0], islands.aws.p[1] + 14, islands.aws.p[2]);
  }
  // Broadcasters and fans: transmitter, uplink dishes, homes with screens
  {
    const g = islands.fans.group;
    add(new THREE.CylinderGeometry(0.6, 2.2, 46, 8), mat.steel, [0, 23, 0], g);
    for (let k = 0; k < 4; k++) add(new THREE.CylinderGeometry(2.4 - k * 0.4, 2.4 - k * 0.4, 0.6, 12), mat.white, [0, 30 + k * 4, 0], g);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.6, 12, 8), new THREE.MeshStandardMaterial({ color: "#f00", emissive: "#ff3040", emissiveIntensity: 1 })); tip.position.y = 47; g.add(tip); W.blink.push(tip);
    for (let k = 0; k < 2; k++) { const d = new THREE.Mesh(new THREE.SphereGeometry(4, 24, 10, 0, Math.PI * 2, 0, 0.9), mat.white); d.rotation.x = -0.9; d.position.set(-20 + k * 10, 5, -20); g.add(d); }
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2, r = 30, hx = Math.cos(a) * r, hz = Math.sin(a) * r;
      const hm = add(new RoundedBoxGeometry(8, 5, 6, 2, 0.3), k % 2 ? mat.white : mat.concrete, [hx, 2.5, hz], g);
      const roof = add(new THREE.ConeGeometry(6, 3, 4), mat.dark, [hx, 6.5, hz], g); roof.rotation.y = Math.PI / 4;
      const tv = new THREE.MeshStandardMaterial({ color: "#000", emissive: "#B98CFF", emissiveIntensity: 0.7 });
      const s = add(new THREE.PlaneGeometry(3, 1.8), tv, [hx * 0.88, 2.6, hz * 0.88], g); s.lookAt(new THREE.Vector3(0, 2.6, 0).add(g.position)); s.rotateY(Math.PI);
      W.screens.push(tv);
    }
    W.anchors.fans = new THREE.Vector3(islands.fans.p[0], islands.fans.p[1] + 26, islands.fans.p[2]);
  }
  return W;
}
