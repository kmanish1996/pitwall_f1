// Learn F1: a 2026-style Formula 1 car that comes apart. Every outside panel, and what sits underneath it: engine, turbo,
// electric motor, battery, radiators, gearbox, brakes, suspension, driver. Not any one team's design.
// Sizes follow the 2026 rules: 3.4 m between the axles, 1.9 m wide, 18-inch wheels.
import * as THREE from "three";
import { loft, sweep, span, plate, strut, tube, rbox, cyl, lathe, merge, put, gear, canvasTex, V, curve } from "./shape.js";
import { xray, clamp, mix, damp, glow, key, floor, flowGeo, flowMat } from "./stage.js";

const FA = 1.7, RA = -1.7, RT = .36, RR = .2286, WF = .28, WR = .375, ZF = .95 - WF / 2, ZR = .95 - WR / 2;

function weave() {
  const t = canvasTex(128, 128, (g, s) => { g.fillStyle = "#808080"; g.fillRect(0, 0, s, s); const q = 16; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const h = (i + j) % 2, l = g.createLinearGradient(i * q, j * q, h ? i * q : i * q + q, h ? j * q + q : j * q); l.addColorStop(0, "#666"); l.addColorStop(.5, "#a2a2a2"); l.addColorStop(1, "#666"); g.fillStyle = l; g.fillRect(i * q + 1, j * q + 1, q - 2, q - 2); } }, false);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(14, 14); return t;
}
function mats(col) {
  const w = weave(), P = (o) => new THREE.MeshPhysicalMaterial(o), S = (o) => new THREE.MeshStandardMaterial(o);
  return {
    paint: P({ color: col, metalness: .25, roughness: .34, clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: 1 }),
    carbon: P({ color: "#16181d", metalness: .3, roughness: .42, clearcoat: .7, clearcoatRoughness: .2, bumpMap: w, bumpScale: .5 }),
    satin: S({ color: "#101318", metalness: .25, roughness: .55 }), white: P({ color: "#eef1f5", metalness: .05, roughness: .35, clearcoat: 1, clearcoatRoughness: .1 }),
    rubber: S({ color: "#131417", roughness: .86 }), alloy: S({ color: "#aeb6c1", metalness: .95, roughness: .3 }), steel: S({ color: "#6d747f", metalness: .95, roughness: .36 }), dark: S({ color: "#2a2e36", metalness: .8, roughness: .42 }),
    ti: S({ color: "#b8926a", metalness: .95, roughness: .28 }), blueti: S({ color: "#6f7fa8", metalness: .95, roughness: .25 }), gold: S({ color: "#c79a3e", metalness: 1, roughness: .3 }),
    hv: S({ color: "#ff7a14", roughness: .45, metalness: .05 }), black: S({ color: "#040506", roughness: .8 }), glass: P({ color: "#0a0f18", metalness: .7, roughness: .06, clearcoat: 1 }), red: P({ color: "#E10600", roughness: .35, clearcoat: 1 }), suit: S({ color: "#d9dde5", roughness: .8 }), belt: S({ color: "#b3140f", roughness: .7 }),
    lamp: S({ color: "#ff2a2a", emissive: "#ff1a10", emissiveIntensity: 2.2 }), cell: S({ color: "#0c3a26", emissive: "#2FD480", emissiveIntensity: .7, roughness: .5 }),
  };
}
// livery, painted on a flat sheet that wraps round each body: x runs nose to tail, y runs round from the bottom
function livery(kind) {
  const W = 2048, H = 1024, tex = canvasTex(W, H, () => {}); tex.wrapT = THREE.RepeatWrapping;
  const ang = (deg) => H - (deg + 90) / 360 * H, both = (g, fn) => { fn(g, 0); g.save(); g.translate(0, ang(90) * 2); g.scale(1, -1); fn(g, 1); g.restore(); };
  tex.userData.paint = (col) => tex.userData.redraw((g) => {
    g.fillStyle = col; g.fillRect(0, 0, W, H); const dark = "#0c0e13", band = (a, b, c) => both(g, (x) => { x.fillStyle = c; x.fillRect(0, ang(b), W, ang(a) - ang(b)); });
    if (kind === "tub") { band(-91, 14, dark); band(14, 17, "#f2f4f7"); }
    if (kind === "nose") { band(-91, 8, dark); g.fillStyle = "#f2f4f7"; g.fillRect(W * .1, ang(97), W * .62, ang(83) - ang(97)); }
    if (kind === "cover") { both(g, (x) => { x.fillStyle = dark; x.beginPath(); x.moveTo(W * .52, ang(-90)); x.lineTo(W * .3, ang(-90)); x.lineTo(W * .74, ang(92)); x.lineTo(W, ang(92)); x.lineTo(W, ang(-90)); x.fill(); x.fillStyle = "#f2f4f7"; x.beginPath(); x.moveTo(W * .3, ang(-90)); x.lineTo(W * .285, ang(-90)); x.lineTo(W * .725, ang(92)); x.lineTo(W * .74, ang(92)); x.fill(); });
      [0, 1].forEach((s) => { g.save(); g.translate(W * .33, ang(s ? 135 : 45)); g.scale(s ? 1 : -1, s ? -1 : -1); if (!s) g.scale(1, -1); g.font = "italic 800 150px 'Saira Condensed','Arial Narrow',sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff"; g.fillText("PIT WALL", 0, 0); g.restore(); }); }
    if (kind === "pod") { both(g, (x) => { x.fillStyle = dark; x.fillRect(0, ang(12), W, ang(-90) - ang(12)); x.beginPath(); x.moveTo(W * .62, ang(12)); x.lineTo(W * .82, ang(92)); x.lineTo(W, ang(92)); x.lineTo(W, ang(12)); x.fill(); x.fillStyle = "#f2f4f7"; x.fillRect(0, ang(16), W * .62, ang(12) - ang(16)); }); }
  });
  return tex;
}

export function buildCar(color = "#E10600", { detail = 1 } = {}) {
  const M = mats(color), root = new THREE.Group(), parts = {}, liv = {};
  const part = (id, off, at) => { const g = new THREE.Group(); g.name = id; g.userData = { id, off: V(...off), at: V(...at) }; root.add(g); parts[id] = g; return g; };
  const add = (p, geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; if (x !== undefined) m.position.set(x, y, z); p.add(m); return m; };
  const skin = (k) => { liv[k] = livery(k); const m = M.paint.clone(); m.color.set("#fff"); m.map = liv[k]; return m; };

  // ---- nose
  const nose = part("nose", [.62, .16, 0], [2, .34, 0]);
  add(nose, loft([{ x: 2.63, w: .05, b: .175, t: .235, nb: 3 }, { x: 2.47, w: .09, b: .158, t: .3 }, { x: 2.22, w: .13, b: .146, t: .385 }, { x: 1.95, w: .165, b: .138, t: .455 }, { x: 1.7, w: .192, b: .129, t: .52 }, { x: 1.5, w: .211, b: .118, t: .562 }], { capStart: true, capEnd: true }), skin("nose"));
  for (const s of [-1, 1]) { const c = add(nose, new THREE.CapsuleGeometry(.018, .05, 4, 8), M.satin, 2.05, .33, .125 * s); c.rotation.z = Math.PI / 2; }

  // ---- survival cell with the cockpit cut out of it
  const tub = part("tub", [.12, 0, 0], [.6, .4, 0]);
  add(tub, loft([{ x: 1.49, w: .212, b: .117, t: .564 }, { x: 1.3, w: .235, b: .104, t: .595 }, { x: 1.08, w: .265, b: .088, t: .622 }, { x: .86, w: .3, b: .072, t: .635 }, { x: .56, w: .35, b: .062, t: .618 }, { x: .25, w: .375, b: .06, t: .605 }, { x: -.05, w: .37, b: .06, t: .61 }, { x: -.22, w: .35, b: .06, t: .6 }], { capStart: true, capEnd: true }), skin("tub"));
  add(tub, loft([{ x: .97, w: .02, b: .6, t: .63, nt: 2, nb: 2 }, { x: .86, w: .2, b: .59, t: .643, nt: 2, nb: 2 }, { x: .55, w: .248, b: .58, t: .629, nt: 2, nb: 2 }, { x: .2, w: .248, b: .57, t: .62, nt: 2, nb: 2 }, { x: .08, w: .03, b: .58, t: .616, nt: 2, nb: 2 }], { seg: 40, res: 5 }), M.black);
  add(tub, tube([[.98, .632, 0], [.86, .645, .2], [.55, .632, .25], [.22, .622, .25], [.08, .62, 0], [.22, .622, -.25], [.55, .632, -.25], [.86, .645, -.2]], .015, 80, 8, true), M.satin);
  for (const s of [-1, 1]) { const mh = add(tub, new THREE.CapsuleGeometry(.03, .1, 6, 12), M.paint, .72, .71, .45 * s); mh.rotation.x = Math.PI / 2; mh.scale.set(1.2, 1, .75); const g = add(tub, new THREE.PlaneGeometry(.13, .05), M.glass, .683, .71, .45 * s); g.rotation.y = -Math.PI / 2; tub.add(strut([.73, .6, .3 * s], [.72, .7, .42 * s], .009, 2.5, M.satin)); }

  // ---- halo
  const halo = part("halo", [.12, .72, 0], [.5, .8, 0]);
  add(halo, tube([[.02, .6, -.325], [.08, .73, -.325], [.33, .795, -.3], [.6, .81, -.2], [.79, .81, 0], [.6, .81, .2], [.33, .795, .3], [.08, .73, .325], [.02, .6, .325]], .024, 110, 14), M.satin);
  add(halo, tube([[1.04, .61, 0], [.95, .74, 0], [.86, .8, 0], [.77, .812, 0]], .023, 24, 12), M.satin);

  // ---- driver, reclined, in his seat
  const drv = part("driver", [.12, .42, 0], [.36, .66, 0]);
  { const hg = new THREE.SphereGeometry(.125, 36, 26); hg.scale(1.12, 1, .94); add(drv, hg, M.white, .36, .69, 0); const vg = new THREE.SphereGeometry(.1275, 32, 12, -.95, 1.9, 1.15, .5); vg.scale(1.12, 1, .94); vg.rotateY(Math.PI / 2); add(drv, vg, M.glass, .36, .69, 0);
    const st = new THREE.TorusGeometry(.119, .013, 8, 40, Math.PI * 1.2); st.rotateY(Math.PI / 2); st.rotateX(-.3); add(drv, st, M.red, .35, .71, 0);
    const lim = (a, b, r, m) => { const A = V(...a), B = V(...b), c = add(drv, new THREE.CapsuleGeometry(r, Math.max(.01, A.distanceTo(B) - r), 6, 12), m || M.suit); c.position.copy(A).add(B).multiplyScalar(.5); c.quaternion.setFromUnitVectors(V(0, 1, 0), B.sub(A).normalize()); return c; };
    lim([.26, .54, 0], [.5, .24, 0], .15); lim([.42, .46, .17], [.66, .4, .22], .055); lim([.42, .46, -.17], [.66, .4, -.22], .055); lim([.66, .4, .22], [.84, .5, .13], .045); lim([.66, .4, -.22], [.84, .5, -.13], .045);
    for (const s of [-1, 1]) { lim([.52, .2, .08 * s], [1.0, .38, .1 * s], .072); lim([1.0, .38, .1 * s], [1.36, .28, .08 * s], .052); lim([.29, .6, .075 * s], [.52, .33, .05 * s], .02, M.belt).scale.set(1, 1, 1); }
    const wh = add(drv, rbox(.03, .13, .25, .02), M.satin, .86, .53, 0); wh.rotation.z = .5; const sc = add(drv, new THREE.PlaneGeometry(.09, .05), new THREE.MeshBasicMaterial({ color: "#63ffb0" }), .843, .545, 0); sc.rotation.set(0, -Math.PI / 2, 0); }

  // ---- sidepods and the radiators inside them
  for (const s of [-1, 1]) {
    const k = s > 0 ? "R" : "L", pod = part("pod" + k, [0, .05, .82 * s], [.1, .4, .62 * s]), rad = part("rad" + k, [.02, .02, .36 * s], [.12, .36, .5 * s]);
    add(pod, loft([{ x: .66, w: .19, b: .22, t: .56, cz: .52 * s, nt: 3, nb: 2.6, pinch: .35 }, { x: .48, w: .215, b: .17, t: .6, cz: .515 * s, nt: 3, nb: 2.4, pinch: .4 }, { x: .1, w: .235, b: .12, t: .585, cz: .5 * s, nt: 2.8, nb: 2.2, pinch: .45 }, { x: -.32, w: .225, b: .12, t: .53, cz: .46 * s, nt: 2.6, nb: 2.2, pinch: .45 }, { x: -.72, w: .18, b: .13, t: .46, cz: .38 * s, nt: 2.4, nb: 2.2, pinch: .35 }, { x: -1.12, w: .12, b: .15, t: .385, cz: .28 * s, nt: 2.4, nb: 2.2, pinch: .2 }, { x: -1.47, w: .065, b: .18, t: .32, cz: .2 * s, nt: 2.2, nb: 2.2 }], { capEnd: true }), skin(s > 0 ? "pod" : "pod"));
    add(pod, loft([{ x: .674, w: .165, b: .34, t: .54, cz: .53 * s, nt: 4, nb: 4 }, { x: .6, w: .16, b: .345, t: .535, cz: .53 * s, nt: 4, nb: 4 }], { seg: 40, res: 1, capStart: true }), M.black);
    const fin = canvasTex(256, 128, (g, w, h) => { g.fillStyle = "#777"; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 4) { g.fillStyle = x % 8 ? "#3c3f46" : "#d6dae2"; g.fillRect(x, 0, 2, h); } for (let y = 0; y < h; y += 16) { g.fillStyle = "#8f959f"; g.fillRect(0, y, w, 4); } });
    const rm = new THREE.MeshStandardMaterial({ map: fin, metalness: .8, roughness: .45 }), r = add(rad, new THREE.BoxGeometry(.52, .07, .32), rm, .12, .36, .46 * s); r.rotation.set(-.55 * s, 0, -.32);
    for (const x of [-.27, .27]) { const e = new THREE.Mesh(cyl(.042, .042, .33, 18), M.alloy); e.rotation.x = Math.PI / 2; e.position.set(x, 0, 0); r.add(e); }
    add(rad, tube([[-.12, .4, .44 * s], [-.28, .42, .34 * s], [-.42, .36, .24 * s]], .026, 24, 12), M.dark); add(rad, tube([[.34, .27, .5 * s], [.1, .19, .4 * s], [-.36, .2, .24 * s]], .022, 24, 12), M.dark);
  }

  // ---- engine cover, airbox and fin
  const cov = part("cover", [-.25, .98, 0], [-.6, .7, 0]);
  add(cov, loft([{ x: .3, w: .16, b: .56, t: .62, nt: 2.2, nb: 2 }, { x: .1, w: .2, b: .53, t: .92, nt: 2.4, nb: 2 }, { x: -.12, w: .235, b: .49, t: .935, nt: 2.4, nb: 2 }, { x: -.45, w: .255, b: .44, t: .83, nt: 2.3, nb: 2 }, { x: -.82, w: .245, b: .39, t: .71, nt: 2.2, nb: 2 }, { x: -1.22, w: .2, b: .35, t: .59, nt: 2.2, nb: 2 }, { x: -1.6, w: .14, b: .33, t: .49, nt: 2.2, nb: 2 }, { x: -1.95, w: .09, b: .32, t: .43, nt: 2.2, nb: 2 }, { x: -2.12, w: .055, b: .33, t: .4, nt: 2.2, nb: 2 }], { capEnd: true }), skin("cover"));
  { const i = add(cov, new THREE.CircleGeometry(.086, 32), M.black, .157, .85, 0); i.scale.set(1, .85, 1); i.rotation.y = Math.PI / 2; const o = add(cov, new THREE.TorusGeometry(.088, .012, 8, 32), M.satin, .15, .85, 0); o.rotation.y = Math.PI / 2; o.scale.set(1, .85, 1); add(cov, plate([[-.3, .88], [-1.55, .58], [-1.6, .5], [-.3, .8]], .008, .002), M.satin); add(cov, rbox(.12, .045, .07, .015), M.red, .02, .957, 0); }

  // ---- floor, plank, boards, diffuser
  const flo = part("floor", [0, -.62, 0], [-.6, .06, .6]);
  { const sh = new THREE.Shape(), h = [[1.28, .26], [1.12, .52], [.92, .7], [.62, .76], [-1.05, .76], [-1.3, .7], [-1.42, .55], [-2.02, .52]]; sh.moveTo(h[0][0], -h[0][1]); h.forEach(([x, z]) => sh.lineTo(x, z)); [...h].reverse().forEach(([x, z]) => sh.lineTo(x, -z)); const g = new THREE.ExtrudeGeometry(sh, { depth: .018, bevelEnabled: true, bevelThickness: .004, bevelSize: .006, bevelSegments: 2 }); g.rotateX(Math.PI / 2); g.translate(0, .05, 0); add(flo, g, M.carbon); add(flo, rbox(2, .014, .3, .006), M.gold, -.2, .024, 0);
    for (const s of [-1, 1]) { add(flo, tube([[.85, .07, .735 * s], [.2, .075, .755 * s], [-.6, .08, .757 * s], [-1.05, .08, .755 * s]], .014, 30, 6), M.carbon);
      for (const [x0, z0, x1, z1, hh] of [[1.18, .62, .82, .55, .27], [1.05, .7, .72, .64, .2]]) { const L = Math.hypot(x0 - x1, z0 - z1), m = add(flo, plate([[0, .05], [L, .05], [L - .04, hh], [.05, hh * .92]], .008, .002), M.carbon, x0, 0, z0 * s); m.rotation.y = Math.PI - Math.atan2((z1 - z0) * s, x1 - x0) + Math.PI; m.rotation.y = -Math.atan2((z1 - z0) * s, x1 - x0) + Math.PI; }
      add(flo, plate([[-1.42, .05], [-2.06, .05], [-2.06, .34], [-1.85, .3], [-1.42, .1]], .008, .002), M.carbon, 0, 0, .52 * s); }
    const r = new THREE.PlaneGeometry(.66, 1.02, 16, 2); r.rotateX(-Math.PI / 2); r.translate(-1.73, 0, 0); const p = r.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, .055 + .27 * Math.pow(Math.max(0, (-1.4 - p.getX(i)) / .66), 1.6)); r.computeVertexNormals(); const rm = M.carbon.clone(); rm.side = THREE.DoubleSide; add(flo, r, rm);
    for (const z of [-.3, 0, .3]) add(flo, plate([[-1.55, .06], [-2.03, .1], [-2.03, .31], [-1.55, .075]], .006, .0015), M.carbon, 0, 0, z); }

  // ---- battery: sits in the bottom of the car behind the driver
  const bat = part("battery", [.02, .32, 0], [-.42, .24, 0]);
  { add(bat, rbox(.34, .17, .4, .02), M.dark, -.4, .205, 0); add(bat, rbox(.35, .02, .41, .008), M.steel, -.4, .285, 0); for (let i = 0; i < 5; i++) for (let j = 0; j < 6; j++) add(bat, rbox(.044, .016, .046, .006), M.cell, -.52 + i * .06, .3, -.155 + j * .062); add(bat, rbox(.005, .08, .1, .002), M.hv, -.228, .21, .08); for (const z of [-.13, .13]) add(bat, cyl(.02, .02, .03, 16), M.hv, -.545, .305, z); }

  // ---- engine: 1.6-litre V6 at 90 degrees, one turbo, titanium exhausts, and the MGU-K down its side
  const eng = part("engine", [-.3, .16, 0], [-.88, .42, 0]);
  { add(eng, rbox(.5, .16, .26, .02), M.dark, -.88, .2, 0); add(eng, rbox(.52, .05, .32, .015), M.steel, -.88, .125, 0); add(eng, rbox(.03, .3, .42, .02), M.steel, -.615, .27, 0); add(eng, rbox(.03, .26, .36, .02), M.steel, -1.145, .25, 0);
    for (const s of [-1, 1]) { const b = new THREE.Group(); b.position.set(-.88, .25, 0); b.rotation.x = s * .78; eng.add(b); const A = (g, m, x, y, z) => { const q = add(b, g, m, x, y, z); return q; }; A(rbox(.47, .17, .15, .02), M.alloy, 0, .1, 0); A(rbox(.48, .07, .19, .025), M.red, 0, .215, 0); for (let i = 0; i < 9; i++) A(new THREE.BoxGeometry(.008, .012, .15), M.dark, -.2 + i * .05, .252, 0); for (const x of [-.21, -.07, .07, .21]) for (const z of [-.083, .083]) A(cyl(.009, .009, .02, 6), M.gold, x, .252, z); for (let i = 0; i < 3; i++) A(cyl(.018, .018, .03, 12), M.black, -.15 + i * .15, .262, 0);
      for (let i = 0; i < 3; i++) add(eng, tube([[-.73 - i * .15, .34, .2 * s], [-.75 - i * .15, .33, .29 * s], [-.86 - i * .13, .26, .315 * s], [-1.02 - i * .05, .25, .29 * s], [-1.16, .33 + i * .012, .2 * s], [-1.23, .42, .1 * s]], .021, 44, 12), i === 1 ? M.blueti : M.ti); }
    add(eng, loft([{ x: -.64, w: .06, b: .46, t: .56, nt: 3, nb: 3 }, { x: -.7, w: .095, b: .44, t: .6, nt: 3, nb: 3 }, { x: -1.02, w: .095, b: .44, t: .59, nt: 3, nb: 3 }, { x: -1.1, w: .055, b: .46, t: .56, nt: 3, nb: 3 }], { capStart: true, capEnd: true, seg: 40 }), M.carbon);
    // turbo: turbine and compressor on one shaft
    const vol = (x, r, m) => { const g = add(eng, new THREE.TorusGeometry(r, r * .44, 14, 40), m, x, .47, 0); g.rotation.y = Math.PI / 2; const h = add(eng, cyl(r * .72, r * .5, .09, 32), m, x - .03, .47, 0); h.rotation.z = Math.PI / 2; return g; }; vol(-1.25, .075, M.ti); vol(-1.12, .082, M.alloy); const mo = add(eng, cyl(.045, .045, .2, 24), M.steel, -1.18, .47, 0); mo.rotation.z = Math.PI / 2;
    add(eng, tube([[-1.3, .47, 0], [-1.6, .5, 0], [-2.0, .47, 0], [-2.2, .47, 0]], .045, 40, 18), M.ti); add(eng, tube([[-1.1, .54, .03], [-.95, .66, .05], [-.62, .76, .02], [-.1, .84, 0], [.08, .85, 0]], .05, 40, 16), M.carbon); add(eng, tube([[-1.12, .4, .08], [-1.0, .36, .3], [-.6, .34, .42], [-.2, .38, .44]], .03, 40, 14), M.dark);
    // MGU-K and its orange high-voltage cables
    const k = add(eng, cyl(.07, .07, .24, 36), M.alloy, -.82, .185, -.235); k.rotation.z = Math.PI / 2; for (const x of [-.72, -.92]) { const q = add(eng, cyl(.077, .077, .02, 36), M.gold, x, .185, -.235); q.rotation.z = Math.PI / 2; } for (let i = 0; i < 9; i++) { const q = add(eng, new THREE.TorusGeometry(.071, .004, 6, 36), M.dark, -.75 - i * .018, .185, -.235); q.rotation.y = Math.PI / 2; } add(eng, tube([[-.74, .25, -.25], [-.66, .31, -.24], [-.58, .31, -.17], [-.55, .31, -.13]], .012, 24, 10), M.hv); add(eng, tube([[-.8, .255, -.25], [-.69, .34, -.2], [-.6, .33, -.05], [-.55, .31, .13]], .012, 30, 10), M.hv); }

  // ---- gearbox: a carbon case round eight pairs of gears
  const gb = part("gearbox", [-.78, .02, 0], [-1.5, .32, 0]), gears = [];
  const gbCase = new THREE.Group(); gb.add(gbCase);
  add(gbCase, loft([{ x: -1.17, w: .17, b: .12, t: .42, nt: 4, nb: 4 }, { x: -1.35, w: .15, b: .13, t: .42, nt: 4, nb: 4 }, { x: -1.6, w: .125, b: .15, t: .42, nt: 3.5, nb: 3.5 }, { x: -1.82, w: .115, b: .18, t: .42, nt: 3, nb: 3 }, { x: -1.95, w: .1, b: .24, t: .42, nt: 3, nb: 3 }], { capStart: true, capEnd: true }), M.carbon);
  { const G = [[.032, .068], [.037, .063], [.041, .059], [.045, .055], [.048, .052], [.051, .049], [.0535, .0465], [.056, .044]]; const s1 = new THREE.Group(), s2 = new THREE.Group(); s1.position.set(0, .335, 0); s2.position.set(0, .235, 0); gb.add(s1, s2); G.forEach(([a, b], i) => { const x = -1.26 - i * .043; add(s1, gear(a, Math.round(a * 420), .026), i % 2 ? M.steel : M.alloy, x, 0, 0); add(s2, gear(b, Math.round(b * 420), .026), i % 2 ? M.gold : M.steel, x, 0, 0); }); for (const s of [s1, s2]) { const r = add(s, cyl(.013, .013, .5, 16), M.alloy, -1.42, 0, 0); r.rotation.z = Math.PI / 2; } gears.push([s1, 1], [s2, -1]);
    const cr = new THREE.Group(); cr.position.set(-1.7, .26, 0); gb.add(cr); const cw = add(cr, gear(.085, 34, .022), M.gold); cw.rotation.y = Math.PI / 2; const dh = add(cr, cyl(.055, .055, .12, 28), M.steel); dh.rotation.x = Math.PI / 2; gears.push([cr, 0]); }
  add(gb, loft([{ x: -1.93, w: .095, b: .27, t: .42 }, { x: -2.2, w: .075, b: .29, t: .41 }, { x: -2.42, w: .055, b: .3, t: .4 }], { capEnd: true }), M.satin); add(gb, rbox(.02, .055, .08, .006), M.lamp, -2.43, .35, 0);

  // ---- front wing (three elements, the two behind move)
  const fw = part("frontWing", [1.12, 0, 0], [2.4, .15, 0]), flapF = [], flapR = [], outer = (z) => clamp((Math.abs(z) - .25) / .65);
  add(fw, sweep(span(-.9, .9, 60), (z) => ({ x: 2.62 - .05 * outer(z), y: .11 - .03 * outer(z) ** 1.5, c: .3 - .04 * outer(z), a: .05 + .12 * outer(z) }), { thick: .1, camber: .07 }), M.paint);
  for (const [x, y, ch, a0] of [[2.36, .165, .18, .32], [2.22, .235, .14, .55]]) { const p = new THREE.Group(); p.position.set(x, y, 0); p.userData.a0 = a0; fw.add(p); add(p, sweep(span(-.88, .88, 56), (z) => ({ x: 0, y: .04 * outer(z) ** 2, c: ch * (1 - .15 * outer(z)), a: 0 }), { thick: .09, camber: .08 }), M.carbon); flapF.push(p); }
  for (const s of [-1, 1]) { const e = add(fw, plate([[2.64, .035], [2.1, .035], [2.06, .1], [2.1, .27], [2.2, .3], [2.36, .28], [2.56, .16], [2.64, .09]], .01, .003), M.paint, 0, 0, .915 * s); e.rotation.y = -.05 * s; add(fw, rbox(.42, .01, .07, .004), M.carbon, 2.42, .035, .88 * s); fw.add(strut([2.5, .12, .09 * s], [2.45, .2, .08 * s], .012, 4, M.carbon)); }

  // ---- rear wing
  const rw = part("rearWing", [-1.28, .34, 0], [-2.2, .85, 0]), zs = span(-.48, .48, 40);
  add(rw, sweep(zs, (z) => ({ x: -1.97, y: .775, c: .29, a: .16 + .05 * (1 - Math.abs(z) / .48) }), { thick: .11, camber: .08 }), M.carbon);
  for (const [x, y, ch, a0] of [[-2.21, .845, .18, .42], [-2.34, .905, .13, .7]]) { const p = new THREE.Group(); p.position.set(x, y, 0); p.userData.a0 = a0; rw.add(p); add(p, sweep(zs, () => ({ x: 0, y: 0, c: ch, a: 0 }), { thick: .1, camber: .09 }), M.paint); flapR.push(p); }
  for (const s of [-1, 1]) { add(rw, plate([[-1.93, .64], [-1.96, .97], [-2.46, .97], [-2.49, .74], [-2.32, .62]], .012, .003), M.satin, 0, 0, .49 * s); add(rw, rbox(.5, .03, .016, .006), M.red, -2.21, .985, .49 * s); add(rw, rbox(.012, .16, .016, .004), M.lamp, -2.505, .86, .49 * s); }
  add(rw, plate([[-1.98, .42], [-2.22, .42], [-2.16, .82], [-2.02, .84]], .016, .003), M.carbon);

  // ---- wheels, brakes, suspension
  const prof = (w) => { const r0 = RR + .012, h = w / 2, p = [[r0, -h * .8]]; for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; p.push([r0 + (RT - r0 - .03) * Math.sin(a) + .002, -h]); } for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; p.push([RT - .03 + .03 * Math.sin(a), -h + .03 - .03 * Math.cos(a)]); } for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; p.push([RT - .03 * (1 - Math.cos(a)), h - .03 + .03 * Math.sin(a)]); } for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; p.push([RT - .03 - (RT - r0 - .03) * Math.sin(a), h]); } p.push([r0, h * .8]); return p; };
  const spins = [], discs = [], bandM = new THREE.MeshStandardMaterial({ color: "#FFC93C", roughness: .6 });
  const wheel = (id, x, s, w, front) => {
    const z = (front ? ZF : ZR) * s, g = part(id, [front ? .5 : -.42, 0, .62 * s], [x, RT, z]), ax = new THREE.Group(); ax.position.set(x, RT, z); g.add(ax); const sp = new THREE.Group(); ax.add(sp); const T = (geo, m) => { const q = add(sp, geo, m); return q; };
    const tg = lathe(prof(w), 88); tg.rotateX(Math.PI / 2); T(tg, M.rubber); for (const q of [1, -1]) { const b = T(new THREE.RingGeometry(.292, .31, 80), bandM); b.position.z = q * (w / 2 + .002); b.rotation.y = q > 0 ? 0 : Math.PI; }
    const rg = lathe([[RR, -w * .42], [RR + .01, -w * .38], [RR + .01, w * .38], [RR, w * .42], [RR - .012, w * .4], [RR - .012, -w * .4]], 60); rg.rotateX(Math.PI / 2); T(rg, M.dark); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, q = T(rbox(.2, .022, .03, .008), M.dark); q.position.set(Math.cos(a) * .125, Math.sin(a) * .125, s * w * .36); q.rotation.z = a; } const lip = T(new THREE.TorusGeometry(RR - .004, .006, 8, 72), M.red); lip.position.z = s * w * .41; const nut = T(cyl(.036, .044, .05, 6), M.gold); nut.rotation.x = Math.PI / 2; nut.position.z = s * w * .38;
    // brake: carbon disc full of cooling holes, and its caliper
    const br = part("brake" + id.slice(5), [front ? .5 : -.42, 0, .3 * s], [x, RT, z - s * w * .3]), bx = new THREE.Group(); bx.position.set(x, RT, z - s * w * .12); br.add(bx); const dm = new THREE.MeshStandardMaterial({ color: "#33363d", roughness: .55, metalness: .4, emissive: "#ff4a08", emissiveIntensity: 0 }); const dg = new THREE.Shape(); dg.absarc(0, 0, .165, 0, Math.PI * 2); const hh = new THREE.Path(); hh.absarc(0, 0, .085, 0, Math.PI * 2, true); dg.holes.push(hh); 
    const ds = new THREE.Group(); bx.add(ds); add(ds, new THREE.ExtrudeGeometry(dg, { depth: .032, bevelEnabled: false, curveSegments: detail ? 60 : 24 }), dm).position.z = -.016; if (detail) { const n = 4 * 42, im = new THREE.InstancedMesh(new THREE.CircleGeometry(.0044, 8), M.black, n * 2), o = new THREE.Object3D(); im.userData.keep = 1; for (let r = 0; r < 4; r++) for (let i = 0; i < 42; i++) for (const q of [0, 1]) { const a = (i + r * .28) / 42 * Math.PI * 2, w = .1 + r * .017; o.position.set(Math.cos(a) * w, Math.sin(a) * w, q ? .0165 : -.0165); o.rotation.y = q ? 0 : Math.PI; o.updateMatrix(); im.setMatrixAt((r * 42 + i) * 2 + q, o.matrix); } ds.add(im); } const bell = add(ds, cyl(.086, .086, .05, 32), M.alloy); bell.rotation.x = Math.PI / 2; discs.push(dm);
    const cal = add(bx, new THREE.TorusGeometry(.142, .038, 10, 20, 1.15), M.gold); cal.rotation.z = front ? 2.55 : -.55; cal.scale.z = 1.35; const up = add(bx, rbox(.09, .32, .05, .02), M.alloy, 0, 0, -s * .06); up.scale.x = .9; const drum = add(bx, cyl(front ? .19 : .18, .2, .02, 40), M.carbon, 0, 0, -s * .1); drum.rotation.x = Math.PI / 2;
    spins.push(sp, ds); return g;
  };
  wheel("wheelFR", FA, 1, WF, true); wheel("wheelFL", FA, -1, WF, true); wheel("wheelRR", RA, 1, WR); wheel("wheelRL", RA, -1, WR);
  const sus = part("susp", [0, 0, 0], [1.6, .4, .4]); for (const s of [-1, 1]) { const S = (p) => [p[0], p[1], p[2] * s], T = (a, b, r, f, m) => { const q = strut(S(a), S(b), r, f, m || M.carbon); sus.add(q); }; T([1.96, .5, .16], [1.71, .485, .66], .014, 2.8); T([1.48, .49, .2], [1.69, .485, .66], .014, 2.8); T([2, .24, .15], [1.72, .17, .7], .015, 2.8); T([1.42, .22, .18], [1.69, .17, .7], .015, 2.8); T([1.68, .19, .66], [1.58, .53, .17], .012, 2.2); T([1.86, .31, .14], [1.8, .28, .69], .01, 2.2); T([-1.42, .5, .1], [-1.69, .52, .6], .014, 2.8); T([-1.95, .48, .1], [-1.71, .52, .6], .014, 2.8); T([-1.38, .19, .14], [-1.69, .15, .63], .015, 2.8); T([-1.98, .2, .1], [-1.71, .15, .63], .015, 2.8); T([-1.72, .48, .6], [-1.6, .2, .12], .012, 2.2); T([-1.7, .3, .08], [-1.7, .36, .62], .022, 1, M.alloy); }

  const X = {}; for (const k in parts) X[k] = xray(parts[k]); const XC = xray(gbCase);
  // x-ray cloned the materials: find the ones that must change colour or glow
  const paints = [], glowDiscs = [], cells = []; root.traverse((o) => { if (!o.isMesh || Array.isArray(o.material)) return; const m = o.material; if (m.isMeshPhysicalMaterial && !m.map && m.color.getHexString() === new THREE.Color(color).getHexString()) paints.push(m); if (m.emissive && m.emissive.getHexString() === "ff4a08") glowDiscs.push(m); if (m.emissive && m.emissive.getHexString() === "2fd480") cells.push(m); });
  const paint = (c) => { paints.forEach((m) => m.color.set(c)); Object.values(liv).forEach((t) => t.userData.paint(c)); }; paint(color);
  const aero = (t) => { flapF.forEach((p) => { p.rotation.z = -p.userData.a0 * (1 - .65 * t); }); flapR.forEach((p) => { p.rotation.z = -p.userData.a0 * (1 - .72 * t); }); }; aero(0);
  return { root, parts, X, XC, spins, gears, glowDiscs, cells, paint, aero, band: bandM, M, parts_: parts };
}

// ================================================================== the set: car alone in the studio
const P = { front: ["frontWing"], all: null };
export function carSet({ small, color }) {
  const root = new THREE.Group(), car = buildCar(color || "#E10600", { detail: small ? 0 : 1 }), rig = new THREE.Group(); rig.add(car.root); root.add(rig); key(root, { pos: [3, 9, 4], k: 2.1, area: 4.6, small }); const rim = new THREE.DirectionalLight("#8fb4ff", 1.1); rim.position.set(-7, 4, -6); root.add(rim); const fl = floor(root, 22);
  // things that appear for one stop only
  const fx = new THREE.Group(); root.add(fx);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 14, 60, 1, true, 1.25, 2.5), new THREE.MeshStandardMaterial({ color: "#2a303c", roughness: .8, side: THREE.DoubleSide, transparent: true, opacity: 0 })); roof.rotation.z = Math.PI / 2; for (const a of [2.0, 2.75]) { const l = new THREE.Mesh(new THREE.BoxGeometry(14, .05, .12), new THREE.MeshBasicMaterial({ color: "#ffe9c4", transparent: true })); l.position.set(0, Math.sin(a) * 4.14, Math.cos(a) * 4.14); l.rotation.x = -a; roof.userData.l = (roof.userData.l || []).concat(l); fx.add(l); } roof.visible = false; fx.add(roof);
  // air: from ahead of the car, up and over it; "alt" is the flatter path with the wings open
  const nA = small ? 46 : 84, air = [], alt = [], top = (x) => x > 2.2 ? .3 : x > 1 ? mix(.66, .34, (x - 1) / 1.2) : x > .2 ? .85 : x > -.4 ? 1.0 : x > -1.8 ? mix(.62, 1, (x + 1.8) / 1.4) : x > -2.6 ? 1.06 : .9;
  for (let i = 0; i < nA; i++) { const z = ((i * .618) % 1 - .5) * 2.1, y0 = .08 + Math.pow((i * .381) % 1, 1.5) * 1.35, a = [], b = []; for (let j = 0; j <= 26; j++) { const x = 4.2 - j * .37, q = clamp(1 - Math.abs(z) / 1.0), T = top(x) * (Math.abs(z) < .5 ? 1 : .55), over = Math.max(0, T + .05 + y0 * .32 - y0) * clamp(q * 2.2), wake = x < -2.3 ? (-2.3 - x) : 0, zz = z * (1 + (x < 2.4 && x > -2 ? .16 * q : 0)) + wake * .05 * Math.sin(i + x * 3); a.push(V(x, y0 + over + wake * (.34 * q + .02) + (wake ? Math.sin(x * 5 + i) * .05 * q : 0), zz)); b.push(V(x, y0 + over * (x < -1.6 ? .82 : 1) + wake * .06 * q, zz)); } air.push(a); alt.push(b); }
  const airM = flowMat("#8cc4ff", { dash: 3, speed: 1.5, width: .5, base: .14 }), airMesh = new THREE.Mesh(flowGeo(air, .006, 70, alt), airM); airMesh.visible = false; airMesh.frustumCulled = false; fx.add(airMesh);
  // energy: wheels to motor to battery, and back again
  const eP = [[[-1.7, .36, .62], [-1.7, .33, .2], [-1.5, .26, 0], [-1.15, .22, -.16], [-.95, .185, -.235]], [[-1.7, .36, -.62], [-1.7, .33, -.2], [-1.5, .26, -.06], [-1.15, .22, -.18], [-.95, .185, -.235]], [[-.74, .25, -.25], [-.66, .32, -.24], [-.58, .32, -.17], [-.42, .3, -.05]], [[-.8, .255, -.25], [-.69, .35, -.2], [-.6, .34, -.05], [-.42, .31, .08]]].map((c) => c.map((p) => V(...p))), enM = flowMat("#2FD480", { dash: 2.4, speed: 1.3, width: .6, base: .25 }), en = new THREE.Mesh(flowGeo(eP, .02, 50), enM); en.visible = false; en.renderOrder = 4; enM.depthTest = false; fx.add(en);
  // sensors
  const sP = [[2.5, .2, .8], [2.5, .2, -.8], [2.3, .3, 0], [1.7, .36, .97], [1.7, .36, -.97], [1.7, .6, .7], [1.6, .55, .2], [1.6, .55, -.2], [1.1, .64, 0], [.7, .72, .45], [.36, .83, 0], [.12, .86, 0], [.6, .55, .55], [.6, .55, -.55], [0, .6, .6], [0, .6, -.6], [-.4, .24, 0], [-.7, .72, .1], [-.88, .5, .2], [-.88, .5, -.2], [-1.2, .5, 0], [-1.5, .4, 0], [-1.7, .36, 1], [-1.7, .36, -1], [-1.7, .6, .6], [-1.7, .6, -.6], [-1.9, .47, 0], [-2.2, .9, .3], [-2.2, .9, -.3], [-2.4, .35, 0], [.2, .06, .7], [.2, .06, -.7], [-.8, .07, .7], [-.8, .07, -.7], [-1.9, .2, .3], [-1.9, .2, -.3]].map((p, i) => { const g = glow(i % 5 === 0 ? "#ffcf4a" : "#5fd0ff", .2, 0); g.position.set(...p); g.material.depthTest = false; fx.add(g); return g; });
  // last year's bigger car, as an outline to compare with
  const oldG = new THREE.Group(); oldG.visible = false; fx.add(oldG); const oM = new THREE.MeshBasicMaterial({ color: "#ffcf4a", transparent: true, opacity: .9 }), bar = (a, b, m = oM) => { const A = V(...a), B = V(...b), g = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, A.distanceTo(B), 6), m); g.position.copy(A).add(B).multiplyScalar(.5); g.quaternion.setFromUnitVectors(V(0, 1, 0), B.sub(A).normalize()); oldG.add(g); };
  { const L = 2.85, W = 1; [[[L, .03, -W], [L, .03, W]], [[-L, .03, -W], [-L, .03, W]], [[L, .03, W], [-L, .03, W]], [[L, .03, -W], [-L, .03, -W]]].forEach((p) => bar(...p)); const n = new THREE.MeshBasicMaterial({ color: "#eef3ff" }); bar([1.7, .012, 1.25], [-1.7, .012, 1.25], n); bar([1.7, .012, 1.15], [1.7, .012, 1.35], n); bar([-1.7, .012, 1.15], [-1.7, .012, 1.35], n); bar([3.05, .012, .95], [3.05, .012, -.95], n); bar([2.95, .012, .95], [3.15, .012, .95], n); bar([2.95, .012, -.95], [3.15, .012, -.95], n); }
  // for overtake mode: a rival ahead, and the one-second line
  let rival = null; const mkRival = () => { if (rival) return; const q = buildCar("#1f6bff", { detail: 0 }); rival = q; q.root.position.set(8.4, 0, 0); q.root.visible = false; root.add(q.root); };
  const boost = new THREE.Mesh(flowGeo([-.55, -.35, -.15, .15, .35, .55].map((z) => [V(-2.3, .35 + Math.abs(z) * .3, z * .8), V(-3.6, .4 + Math.abs(z) * .3, z), V(-5.4, .45, z * 1.2)]), .016, 30), flowMat("#c77dff", { dash: 1.6, speed: 2.4, width: .7, base: .2 })); boost.visible = false; fx.add(boost);
  const weight = new THREE.Group(); weight.visible = false; fx.add(weight); { const ring = new THREE.Mesh(new THREE.TorusGeometry(.62, .02, 10, 60), new THREE.MeshBasicMaterial({ color: "#ffcf4a" })); ring.rotation.x = Math.PI / 2; const blk = new THREE.Mesh(rbox(1.5, .9, 1.1, .06), new THREE.MeshStandardMaterial({ map: canvasTex(512, 320, (g, w, h) => { g.fillStyle = "#e9b21f"; g.fillRect(0, 0, w, h); g.strokeStyle = "#1a1405"; g.lineWidth = 10; g.strokeRect(22, 22, w - 44, h - 44); g.fillStyle = "#1a1405"; g.font = "italic 800 190px 'Saira Condensed',sans-serif"; g.textAlign = "center"; g.fillText("12 t", w / 2, 226); }), metalness: .3, roughness: .45 })); blk.castShadow = true; blk.position.y = .5; weight.add(blk); weight.position.set(.42, .87, 0); void ring; }

  const F = { e: 0, aero: 0, heat: 0, flow: 0, en: 0, sen: 0, old: 0, flip: 0, spin: 0, over: 0, wgt: 0, yaw: 0, case: 0, pitch: 0, diff: 0 }, G = {}, D = {}, H = {}; Object.keys(car.parts).forEach((k) => { G[k] = 0; H[k] = 0; D[k] = 0; }); let S = {}, lift = 0;
  const grp = { wheels: ["wheelFR", "wheelFL", "wheelRR", "wheelRL"], brakes: ["brakeFR", "brakeFL", "brakeRR", "brakeRL"], pods: ["podL", "podR"], rads: ["radL", "radR"], skin: ["nose", "tub", "cover", "podL", "podR", "frontWing", "rearWing", "floor", "halo"], pu: ["engine", "battery"], all: Object.keys(car.parts) }, exp = (l) => (l || []).flatMap((k) => grp[k] || [k]);
  const set = { root, zoom: 1.16, mirror: fl, back: "radial-gradient(120% 90% at 62% 46%, #1b2334 0%, #0b0e15 52%, #05070b 100%)", env: .85, exposure: 1.05, car, paint: car.paint, targets: [car.root],
    enter(id, s) { S = s; if (s.over) mkRival(); }, tap(id) { if (id && set.onTap) set.onTap(id); },
    update(dt, t, k) {
      const f = (n, v, r = 3.4) => { F[n] = damp(F[n], v ?? 0, r, dt); return F[n]; }, e = f("e", typeof S.e === "function" ? S.e(k) : S.e, S.scrub ? 9 : 3), foc = exp(S.focus), gho = exp(S.ghost), hide = exp(S.dim), gone = exp(S.gone);
      for (const n in car.parts) { const p = car.parts[n], o = p.userData.off, lone = S.lift && S.lift[n] || 0; p.position.set(o.x * e, o.y * e + lone * (1 - e), o.z * e); G[n] = damp(G[n], gho.includes(n) && !foc.includes(n) ? S.ghostK || 1 : 0, 4, dt); D[n] = damp(D[n], foc.length && !foc.includes(n) && !gho.includes(n) || hide.includes(n) ? 1 : 0, 5, dt); car.X[n].set(G[n]); H[n] = damp(H[n], gone.includes(n) ? 1 : 0, 5, dt); if (H[n] > .01) car.X[n].set(Math.max(G[n], H[n])); car.X[n].fade(H[n]); car.X[n].dim(D[n]); }
      car.XC.set(Math.max(G.gearbox, f("case", S.open ? 1 : 0, 4)));
      const spd = f("spin", S.spin ?? 0, 2.2), cyc = S.cycle ? (Math.sin(t * 1.5) + 1) / 2 : 0; if (S.diff) { const o = f("diff", 1); car.spins.forEach((s, i) => { s.rotation.z -= dt * 5 * (1 + ([.18, .18, -.18, -.18, .18, .18, -.18, -.18][i]) * (1 - (set.lock || 0))) * o; }); } else car.spins.forEach((s) => { s.rotation.z -= spd * dt; }); car.gears.forEach(([g, d]) => { if (d) g.rotation.x += d * dt * (S.open ? 5 : spd); else g.rotation.z -= dt * (S.open ? 2.4 : spd); });
      car.aero(f("aero", typeof S.aero === "function" ? S.aero(k, t) : S.aero === "auto" ? (Math.sin(t * .9) > 0 ? 1 : 0) : S.aero, 4)); const h = f("heat", S.heat === "pulse" ? .45 + .55 * Math.pow((Math.sin(t * 1.2) + 1) / 2, 1.4) : S.heat, 2.5); car.glowDiscs.forEach((m) => { m.emissiveIntensity = h * 1.5; m.emissive.setRGB(1, .1 + h * .2, .015 + h * .03); });
      const fw = f("flow", S.flow, 3); airMesh.visible = fw > .01; airM.uniforms.uA.value = fw * .75; airM.uniforms.uT.value = t; airM.uniforms.uMix.value = F.aero;
      const ek = f("en", S.energy ? 1 : 0, 5), har = S.energy === "auto" ? Math.sin(t * .8) > 0 : S.energy === "harvest"; en.visible = ek > .01; enM.uniforms.uA.value = ek; enM.uniforms.uT.value += dt * (har ? 1 : -1.4); enM.uniforms.uC.value.lerp(new THREE.Color(har ? "#2FD480" : "#ffb23c"), 1 - Math.exp(-6 * dt)); set.har = har; car.cells.forEach((m) => { m.emissiveIntensity = S.energy ? 1.2 + Math.sin(t * 6) * .4 : .7; });
      const sk = f("sen", S.sensors ? 1 : 0, 4); sP.forEach((g, i) => { g.visible = sk > .01; g.material.opacity = sk * (.35 + .65 * Math.pow((Math.sin(t * 3 + i * 1.7) + 1) / 2, 3)); });
      const fp = f("flip", S.flip ? 1 : 0, 2); rig.rotation.x = fp * Math.PI; rig.position.y = fp * 4.09 + .64 * e * (1 - fp); lift = rig.position.y; roof.visible = fp > .02; roof.material.opacity = fp; roof.userData.l.forEach((l) => { l.visible = roof.visible; l.material.opacity = fp; }); fl.material.opacity = 1 - fp; car.root.rotation.z = f("pitch", S.brake ? -.022 : 0, 5); rig.rotation.y = f("yaw", S.yaw || 0, 2.5);
      oldG.visible = f("old", S.old ? 1 : 0, 4) > .02; oldG.children.forEach((m) => { m.material.opacity = F.old; m.material.transparent = true; });
      const ov = f("over", S.over ? 1 : 0, 2.4); if (rival) { rival.root.visible = ov > .02; rival.root.position.x = 14 - ov * 6.6 + Math.sin(t * .7) * .5 * ov; rival.spins.forEach((s) => { s.rotation.z -= dt * 26; }); } boost.visible = ov > .05; boost.material.uniforms.uA.value = ov * .9; boost.material.uniforms.uT.value = t;
      const wg = f("wgt", S.weight ? 1 : 0, 3); weight.visible = wg > .02; weight.position.y = .87 + (1 - wg) * 2.4; void cyc;
    } };
  const pick = (n) => ({ at: () => car.parts[n].userData.at.clone().add(car.parts[n].position).add(V(0, lift, 0)) });
  set.stops = {
    // the opening: assembled, then pulled apart by the scroll
    hero: { cam: [5.6, 1.25, 4.9], at: [.15, .42, 0], fov: 27, zoom: 1.34, wide: 1.75, sway: -.5, spin: 1.2 }, open: { cam: [5.6, 3.6, 7.2], at: [0, .95, 0], fov: 33, zoom: 1.24, wide: 1.8, sway: -.9, scrub: 1, e: (k) => clamp((k - .08) / .62) },
    // episode one
    intro: { cam: [5.2, 1.0, 4.4], at: [0, .42, 0], fov: 28, wide: 1.7, spin: 14, flow: .5 },
    fw: { zoom: 1.4, cam: [5.6, 1.65, 2.4], at: [2.2, 0.55, 0], fov: 26, e: .55, focus: ["frontWing"], flow: 0, aero: "auto", labels: [Object.assign({ t: "Moving flaps" }, { at: () => pick("frontWing").at().add(V(-.15, .12, .5)) })] },
    nose: { cam: [4.6, 2.08, 3.4], at: [1.7, 0.76, 0], fov: 27, e: .6, focus: ["nose"], labels: [{ t: "Built to crumple", ...pick("nose") }] },
    halo: { cam: [2.6, 2.22, 3], at: [.55, 1.07, 0], fov: 27, e: .5, focus: ["halo", "tub", "driver"], labels: [{ t: "Halo", at: () => pick("halo").at().add(V(.2, .05, .1)) }, { t: "Survival cell", at: () => pick("tub").at().add(V(.4, 0, .3)) }] },
    pods: { cam: [3.9, 2.75, 3.9], at: [.05, .86, .62], fov: 28, e: .8, focus: ["pods", "rads"], labels: [{ t: "Radiator", at: () => pick("radR").at().add(V(0, .1, 0)) }] },
    pu: { cam: [-2.6, 2.6, 4.1], at: [-.75, 0.94, 0], fov: 26, e: .85, focus: ["engine", "battery"], labels: [{ t: "V6 turbo", at: () => pick("engine").at().add(V(.05, .1, .2)) }, { t: "Battery", at: () => pick("battery").at().add(V(0, .08, .1)) }] },
    floor: { cam: [-4.6, 2.3, 4.2], at: [-.8, .25, 0], fov: 27, e: .4, focus: ["floor"], under: 1, labels: [{ t: "Diffuser", at: () => pick("floor").at().add(V(-1.3, .15, -.1)) }] },
    rw: { cam: [-5.2, 1.96, 3.4], at: [-2.2, 1.06, 0], fov: 27, e: .4, focus: ["rearWing"], aero: "auto", labels: [{ t: "Flap", at: () => pick("rearWing").at().add(V(-.1, .12, .2)) }] },
    tyres: { cam: [3.8, 1.58, 3.8], at: [1.3, 0.88, .8], fov: 26, e: .75, focus: ["wheels", "brakes"], spin: 5, labels: [{ t: "Yellow stripe: medium", at: () => pick("wheelFR").at().add(V(0, .3, .2)) }] },
    // at the limit
    grip: { cam: [4.4, 1.6, 6.2], at: [0, 3.0, 0], fov: 36, flip: 1, spin: 22, flow: 0, under: 1, wide: 1.6, labels: [{ t: "Air pushes it up here", at: [0, 3.5, .5] }] }, brake: { cam: [5.4, .9, 3.1], at: [.9, .42, 0], fov: 27, brake: 1, heat: 1, spin: 6, labels: [{ t: "Glowing brake disc", at: [1.7, .42, .95] }] }, sensors: { cam: [4.8, 2.6, 5], at: [0, .4, 0], fov: 28, ghost: ["all"], ghostK: .8, sensors: 1, wide: 1.8 }, red: { cam: [3.6, .8, 2.6], at: [1.7, .36, .8], fov: 20, ghost: ["wheels"], heat: "pulse", focus: ["brakes"], spin: 7 }, fuel: { cam: [-3, 1.9, 4.2], at: [-.7, .4, 0], fov: 27, ghost: ["skin", "wheels", "rads", "susp", "driver", "gearbox"], ghostK: .75, energy: "auto" }, tunnel: { cam: [1.6, 1.5, 7.2], at: [-.2, .55, 0], fov: 32, flow: 1, spin: 16, wide: 2 },
    // the tech episode: x-ray car
    t_pu: { cam: [-2.4, 1.5, 3.4], at: [-.75, .38, 0], fov: 25, ghost: ["skin", "wheels", "brakes", "rads", "susp", "driver", "gearbox"], ghostK: .85, lift: { engine: .12 }, labels: [{ t: "V6 turbo<i>400 kW</i>", at: [-.9, .72, .12] }, { t: "MGU-K<i>350 kW</i>", at: [-.82, .3, -.3], k: "e" }, { t: "Battery", at: [-.4, .32, .2] }] },
    t_ers: { cam: [-3.6, 2.6, -3.4], at: [-.95, .3, 0], fov: 25, ghost: ["skin", "wheels", "rads", "susp", "driver", "brakes"], ghostK: .85, energy: "auto", open: 1, spin: 10, labels: [{ t: "Battery", at: [-.4, .34, 0] }, { t: "MGU-K", at: [-.82, .3, -.32], k: "e" }] },
    t_aero: { cam: [2.2, 1.5, 6.8], at: [-.2, .5, 0], fov: 31, flow: 1, spin: 18, wide: 1.9, aeroUI: 1, aero: (k) => set.aeroMode || 0, labels: [{ t: "Front flaps", at: [2.5, .42, .5] }, { t: "Rear flap", at: [-2.45, 1.06, .2] }] }, t_ot: { cam: [-6.4, 2.4, 5.6], at: [3, .4, 0], fov: 33, over: 1, spin: 26, wide: 2, labels: [{ t: "Within one second", at: [4.2, 1.1, 0] }] },
    t_diff: { cam: [-4.3, 2.4, 1.6], at: [-1.6, .3, 0], fov: 25, ghost: ["brakes", "susp", "engine", "floor"], gone: ["nose", "tub", "cover", "pods", "frontWing", "rearWing", "halo", "battery", "rads", "driver"], ghostK: .9, open: 1, diff: 1, labels: [{ t: "Outside: faster", at: [-1.7, .8, .8] }, { t: "Inside: slower", at: [-1.7, .8, -.8] }] },
    t_brakes: { cam: [3.4, .72, 2.5], at: [1.68, .36, .78], fov: 17, ghost: ["wheels"], heat: "pulse", focus: ["brakes"], spin: 9, labels: [{ t: "Caliper", at: [1.56, .46, .86] }] }, t_gearbox: { cam: [-2.6, 1.0, 1.9], at: [-1.45, .29, 0], fov: 19, ghost: ["engine", "wheels"], gone: ["skin", "brakes", "susp", "battery", "rads", "driver"], ghostK: .9, open: 1, labels: [{ t: "Eight pairs of gears", at: [-1.42, .42, 0] }] },
    t_halo: { cam: [3.3, 1.9, 3.4], at: [.45, .95, 0], fov: 27, weight: 1, focus: ["halo"], labels: [{ t: "About 12 tonnes", at: [.42, 1.95, 0] }] }, t_size: { cam: [2.6, 6.4, 4.6], at: [0, .1, .1], fov: 29, old: 1, wide: 2, labels: [{ t: "3.4 m between the axles", at: [0, .02, 1.42] }, { t: "1.9 m wide", at: [3.1, .02, 0] }, { t: "768 kg", at: [-.4, 1.05, 0] }] },
  };
  const pin = (n, x = 0, y = .12, z = 0) => () => pick(n).at().add(V(x, y, z));
  set.pins = { open: { fw: pin("frontWing", .1, .1, .45), nose: pin("nose", .1), halo: pin("halo", .1, .16), pods: pin("podR", .2, .2), pu: pin("engine", 0, .25), floor: pin("floor", -1.2, .1, .5), rw: pin("rearWing", 0, .3), tyres: pin("wheelFR", 0, .38, .1) }, sensors: { t_pu: [-.9, .62, .1], t_ers: [-.4, .34, .1], t_aero: [-2.4, 1.08, 0], t_brakes: [1.7, .42, .85], t_diff: [-1.72, .34, 0], t_gearbox: [-1.4, .46, 0], t_halo: [.45, 1.02, 0] } };
  return set;
}
