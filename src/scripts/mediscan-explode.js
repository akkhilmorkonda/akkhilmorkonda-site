import { THREE, loadModel } from './three-lib.js';
import { RM, AC, mkStudio, PBR } from './whoop-common.js';
/* ============ MEDISCAN NAAT MODULE: scroll explode of the team's PCB CAD ============
   Boards are the Altium STEP exports converted by tools/cad-to-glb.py (one mesh per part group,
   millimetres, Y up, top copper at y = 0). Chip, black PMMA and heating plate are simplified
   blocks sized from the NAAT slides; the vertical stack is a simplification (boards are cabled). */
const sec = document.getElementById('msExplode');
if (sec) {
  const cv = document.getElementById('msRig'), S = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(30, 1, 1, 4000);
  const P = mkStudio(cv, S, cam, { shadows: true, bloom: .5, exposure: 1.05, env: .7 });   // no floor: the optical step looks up from underneath
  S.add(new THREE.HemisphereLight(0xdfe8e4, 0x0b0b0c, .25));
  const dl = new THREE.DirectionalLight(0xffffff, .95); dl.position.set(120, 220, 140); dl.castShadow = true;
  dl.shadow.mapSize.set(2048, 2048); Object.assign(dl.shadow.camera, { left: -120, right: 120, top: 120, bottom: -120, near: 10, far: 600 }); dl.shadow.bias = -.0008; dl.shadow.radius = 3; S.add(dl);
  const rl = new THREE.DirectionalLight(0x9fe8c8, .35); rl.position.set(-160, -60, -120); S.add(rl);
  const lin = (r, g = r, b = r) => new THREE.Color().setRGB(r, g, b);   // linear values, like the PBR recipes
  const M = (c, m = .2, r = .55, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, metalness: m, roughness: r }, o));

  // part group -> material. Blue is the real excitation colour of the LEDs; green is the accent.
  const MAT = {
    board: () => M(lin(.003, .034, .016), 0, .5), passive: () => M(lin(.11, .095, .08), .1, .5), boost: () => PBR.plastic(),
    inductor: () => M(lin(.05), .3, .5), mosfet: () => PBR.plastic(), conn: () => M(lin(.2, .19, .16), 0, .6),
    esp32: () => PBR.silverAnod(), usbc: () => PBR.satin(), uart: () => PBR.plastic(),
    button: () => M(lin(.03), .1, .5), display: () => M(lin(.18, .165, .13), 0, .6), power: () => M(lin(.035), .1, .45),
    led: () => M(lin(.5), 0, .3, { emissive: 0x2a55ff, emissiveIntensity: 0 }), pd: () => M(lin(.012, .01, .02), .2, .18),
  };
  const root = new THREE.Group(); S.add(root);
  const naat = new THREE.Group(), hyb = new THREE.Group(); root.add(naat, hyb);
  const parts = { naat: {}, hyb: {} }, glow = new Map();
  // one NAAT channel = one blue LED + one photodiode, 4 along the board (positions from the CAD)
  const CH = [30, 10, -10, -30], CHX = 2.2;

  // simplified stack below the sensing board
  const blk = (w, h, d, mat) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.castShadow = m.receiveShadow = true; return m; };
  const black = blk(24, 2, 78, M(lin(.012), 0, .5));
  const chipMat = new THREE.MeshPhysicalMaterial({ color: lin(.32, .38, .4), metalness: 0, roughness: .06, clearcoat: 1, clearcoatRoughness: .05, transparent: true, opacity: .4, depthWrite: false });
  const chip = new THREE.Group(); chip.add(blk(20, 3, 74, chipMat));
  const wellMat = M(lin(.004, .12, .06), 0, .3, { emissive: AC, emissiveIntensity: 0, transparent: true, opacity: .8 });
  CH.forEach(z => { const w = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 1.6, 32), wellMat); w.position.set(CHX, .8, z); chip.add(w); });
  const heater = new THREE.Group(); heater.add(blk(22, 1.6, 76, M(lin(.32), 1, .45)));
  const trace = new THREE.Mesh(new THREE.BoxGeometry(14, .2, 64), M(lin(.3, .12, .035), 1, .4)); trace.position.y = .9; heater.add(trace);
  root.add(black, chip, heater);
  glow.set(heater.children[0].material, 'heater');

  // blue halo per LED: ACES turns the bright dies white, so the colour comes from a sprite (as on the WHOOP testbed)
  const hc = document.createElement('canvas'); hc.width = hc.height = 64; { const x = hc.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.12, 'rgba(255,255,255,.4)'); g.addColorStop(.4, 'rgba(255,255,255,.08)'); g.addColorStop(.7, 'rgba(255,255,255,.015)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }
  const haloMat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(hc), color: 0x2a55ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const halos = CH.map(z => { const s = new THREE.Sprite(haloMat); s.scale.setScalar(13); s.userData.z = z; root.add(s); return s; });

  // light path for the last step: blue excitation cone down, green emission cone back up
  const cone = (col, op) => new THREE.Mesh(new THREE.ConeGeometry(3.2, 1, 32, 1, true), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  const exc = cone(0x3d6bff, 0), emi = cone(AC, 0); root.add(exc, emi);

  // assembled vs exploded offsets (y, mm)
  const Y0 = { hyb: 14, naat: 0, black: -5, chip: -8.5, heater: -11 }, Y1 = { hyb: 62, naat: 0, black: -22, chip: -36, heater: -52 };
  const LIFT = { top: 7, bottom: -7 };
  const steps = [...sec.querySelectorAll('.st')], prog = sec.querySelector('.prog'), note = sec.querySelector('.loading');
  const HL = [[], ['hyb:esp32', 'hyb:usbc', 'hyb:uart', 'hyb:button', 'hyb:display', 'hyb:power'], ['naat:boost', 'naat:inductor', 'naat:mosfet', 'naat:conn'], ['naat:led', 'naat:pd'], ['chip'], ['heater']];
  let ready = false;

  const load = (url, grp, bag) => loadModel(url).then(scene => {
    scene.traverse(m => {
      if (!m.isMesh) return;
      const name = (m.name || m.parent?.name || 'passive').replace(/_\d+$/, '');
      m.material = (MAT[name] || MAT.passive)(); m.castShadow = m.receiveShadow = true;
      if (!m.geometry.attributes.normal) m.geometry.computeVertexNormals();
      bag[name] = m; m.userData.y0 = m.position.y;
      if (name !== 'board' && name !== 'led') glow.set(m.material, (grp === naat ? 'naat:' : 'hyb:') + name);
    });
    grp.add(scene);
  });

  // this module is only imported near the viewport (near.js), so fetch the CAD straight away
  Promise.all([load('/models/mediscan-naat.glb', naat, parts.naat), load('/models/mediscan-hybrid.glb', hyb, parts.hyb)])
    .then(() => P.warm())
    .then(() => { ready = true; cv.classList.add('ready'); if (note) note.hidden = true; })
    .catch(() => { if (note) note.textContent = 'Could not load the CAD model.'; });

  let vis = true; new IntersectionObserver(e => vis = e[0].isIntersecting).observe(sec);
  const clamp = x => Math.min(1, Math.max(0, x)), ease = x => x < .5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2, sm = x => x * x * (3 - 2 * x), lerp = (a, b, t) => a + (b - a) * t;
  const tgt = new THREE.Vector3(), pos = new THREE.Vector3(), v = new THREE.Vector3();
  let sp = 0, shSp = -1, lastT = 0;

  function pose(sp, t) {
    const step = Math.min(5, Math.floor(sp * 6)), ex = ease(clamp(sp / .5)), zm = sm(clamp((sp - .84) / .14));
    steps.forEach((s, i) => s.classList.toggle('on', i === step));
    const Y = k => lerp(Y0[k], Y1[k], ex);
    hyb.position.y = Y('hyb'); naat.position.y = Y('naat'); black.position.y = Y('black'); chip.position.y = Y('chip'); heater.position.y = Y('heater');
    // components lift off their boards as the stack comes apart; LEDs and photodiodes drop toward the chip
    for (const bag of [parts.naat, parts.hyb]) for (const [n, m] of Object.entries(bag)) {
      if (n === 'board') continue;
      m.position.y = m.userData.y0 + ((n === 'led' || n === 'pd') ? LIFT.bottom : LIFT.top) * ex * (bag === parts.hyb ? .8 : 1);
    }
    const on = new Set(HL[step]);
    glow.forEach((key, mat) => { mat.emissive.setHex(on.has(key) ? AC : 0); mat.emissiveIntensity = on.has(key) ? .03 : 0; });
    chipMat.opacity = step === 4 ? .6 : .4;
    // LEDs switch on for the optical step and stay on into the close-up
    const led = step >= 3 ? 1.6 + (RM ? 0 : .2 * Math.sin(t / 180)) : 0;
    if (parts.naat.led) parts.naat.led.material.emissiveIntensity = led;
    haloMat.opacity = led * .35;
    halos.forEach(s => s.position.set(CHX, naat.position.y + LIFT.bottom * ex - 1.2, s.userData.z + 2));   // LED dies sit 2 mm along z from each channel centre
    wellMat.emissiveIntensity = zm * 1.2 + (step >= 4 ? .15 : 0);
    // excitation and emission cones for channel 1 in the close-up
    const ly = naat.position.y + LIFT.bottom * ex - 1.2, wy = chip.position.y + 1.6, h = Math.max(.1, ly - wy);
    exc.scale.set(1, h, 1); exc.position.set(CHX - .6, wy + h / 2, CH[0] + 1.8);
    emi.scale.set(.7, h, .7); emi.position.set(CHX + .6, wy + h / 2, CH[0] - 2); emi.rotation.x = 0;
    exc.material.opacity = zm * .16; emi.material.opacity = zm * .12;
    // camera: one framing per step (target height, distance, elevation), blended between steps.
    // The optical step looks up at the underside of the sensing board; the end closes on channel 1.
    const mid = (hyb.position.y + 8 + heater.position.y) / 2;
    const CAM = [
      [mid, 230, .55], [hyb.position.y, 150, .6], [naat.position.y + 4, 120, .55],
      [naat.position.y - 6, 105, -.45], [chip.position.y, 130, .4], [heater.position.y + 8, 140, .35],
    ];
    const u = Math.min(5, Math.max(0, sp * 6 - .5)), i0 = Math.floor(u), i1 = Math.min(5, i0 + 1), f = sm(u - i0);
    const [ty, rad, el] = CAM[i0].map((x, j) => lerp(x, CAM[i1][j], f));
    const a = (RM ? 0 : t / 16000) + .8 + sp * 1.2;
    pos.set(Math.sin(a) * Math.cos(el) * rad, ty + Math.sin(el) * rad, Math.cos(a) * Math.cos(el) * rad);
    tgt.set(0, ty, 0);
    const cp = v.set(CHX + 62, (ly + wy) / 2 + 16, CH[0] + 52), ct = new THREE.Vector3(CHX, (ly + wy) / 2, CH[0]);
    pos.lerp(cp, zm); tgt.lerp(ct, zm);
    const k = innerWidth > 900 ? 1 : Math.min(1.8, Math.max(1, 1.35 / cam.aspect));
    cam.position.copy(pos.sub(tgt).multiplyScalar(k).add(tgt)); cam.lookAt(tgt);
  }

  function frame(t) {
    requestAnimationFrame(frame); if (!vis) return;
    const r = sec.getBoundingClientRect(), p = clamp(-r.top / (r.height - innerHeight));
    sp += (p - sp) * (RM ? 1 : .12); prog.style.width = (sp * 100) + '%';
    if (!ready) return;
    P.adapt(t - lastT); lastT = t; pose(sp, t);
    if (Math.abs(sp - shSp) > .0008) { P.shadow(); shSp = sp; }
    P.render();
  }
  requestAnimationFrame(frame);
  // dev-only: render a scroll position for review (stripped from production builds)
  if (import.meta.env.DEV) window.__ms = { ready: () => ready, shot(p, t = 0) { sp = p; pose(p, t); P.shadow(); P.render(); return cv; } };
}
