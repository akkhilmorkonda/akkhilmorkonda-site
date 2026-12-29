import { THREE, loadModel } from './three-lib.js';
import { AC, mkStudio } from './whoop-common.js';
/* ============ EMG PATCH: scroll explode of the case and board CAD ============
   public/models/emg-patch.glb is in metres, Y up, skin side down. Each of the 17 parts is a named node
   carrying its fully exploded offset in userData.explode. The offsets are added to each part's home
   position (quantization leaves transforms on the nodes, so a position is never overwritten). */
const sec = document.getElementById('emgExplode');
// called by the page once the section is near; a rejection (no WebGL, no network) makes near.js show the still render
export async function start() {
  const cv = document.getElementById('emgRig'), S = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(30, 1, 1, 4000);
  const P = mkStudio(cv, S, cam, { shadows: true, bloom: 0, exposure: .85, env: .75 });   // no floor: the last step looks up at the skin side
  S.add(new THREE.HemisphereLight(0xe6ecea, 0x18181a, .3));
  const dl = new THREE.DirectionalLight(0xffffff, .8); dl.position.set(90, 200, 130); dl.castShadow = true;
  dl.shadow.mapSize.set(2048, 2048); Object.assign(dl.shadow.camera, { left: -90, right: 90, top: 90, bottom: -90, near: 10, far: 500 }); dl.shadow.bias = -.0008; dl.shadow.radius = 3; S.add(dl);
  // the case is near black: a side light and a light from below keep its edges off the background
  const sl = new THREE.DirectionalLight(0xffffff, .5); sl.position.set(-180, 40, 40); S.add(sl);
  const ul = new THREE.DirectionalLight(0xdfe8e4, .4); ul.position.set(60, -160, 60); S.add(ul);

  const root = new THREE.Group(); root.scale.setScalar(1000); S.add(root);   // metres to millimetres
  const steps = [...sec.querySelectorAll('.st')], prog = sec.querySelector('.prog'), poster = sec.querySelector('.poster');
  // parts picked out at each step
  const HL = [[], ['lid', 'usb_gate'], ['bluetooth_module'], ['adc_ads1292'], ['pcb', 'battery'], ['snap_sockets', 'skin_patch']];
  const HI = { bluetooth_module: .22, adc_ads1292: .3, lid: .012, usb_gate: .03, skin_patch: .015, battery: .05 };   // highlight strength
  const DARK = new Set(['lid', 'usb_gate', 'tray', 'programming_plug']);
  const TOP = new Set(['lid', 'foam_pads', 'programming_plug', 'light_pipe_charge', 'light_pipe_status']);   // slides up out of frame while the chips are shown
  const parts = [], by = {}, mats = [];
  let ready = false;

  // this module is only imported near the viewport (near.js), so fetch the model straight away
  await loadModel('/models/emg-patch.glb').then(scene => {
    scene.traverse(o => {
      if (!o.userData.explode) return;
      const p = { name: o.name, o, home: o.position.clone(), d: new THREE.Vector3(...o.userData.explode) };
      parts.push(p); by[p.name] = p;
      const own = new Map();   // materials are shared between parts in the file: copy them so a highlight stays on its part
      o.traverse(m => {
        if (!m.isMesh) return;
        if (!own.has(m.material)) {
          const c = m.material.clone();
          if (DARK.has(p.name)) { c.color.setScalar(.016); c.roughness = .55; }   // printed nylon: dark, but it still has to read on a dark page
          own.set(m.material, c); mats.push({ c, name: p.name });
        }
        m.material = own.get(m.material); m.castShadow = m.receiveShadow = !m.material.transparent;
      });
    });
    root.add(scene);
  });
  await P.warm();
  ready = true; cv.classList.add('ready'); if (poster) poster.classList.add('off');

  let vis = true; new IntersectionObserver(e => vis = e[0].isIntersecting).observe(sec);
  const clamp = x => Math.min(1, Math.max(0, x)), sm = x => x * x * (3 - 2 * x), lerp = (a, b, t) => a + (b - a) * t;
  const tgt = new THREE.Vector3(), pos = new THREE.Vector3();
  const lift = (name, ex) => (by[name] ? by[name].d.y * 1000 * ex : 0);
  let sp = 0, shSp = -1, lastT = 0;

  function pose(sp, t) {
    const step = Math.min(5, Math.floor(sp * 6)), ex = sm(clamp((sp - .05) / .26));
    steps.forEach((s, i) => s.classList.toggle('on', i === step));
    const away = sm(clamp((sp - .3) / .08)) * (1 - sm(clamp((sp - .64) / .08))) * .09;   // metres
    parts.forEach(({ name, o, home, d }) => { o.position.copy(home).addScaledVector(d, ex); if (TOP.has(name)) o.position.y += away; });
    const on = new Set(HL[step]);
    mats.forEach(({ c, name }) => { const h = on.has(name); c.emissive.setHex(h ? AC : 0); c.emissiveIntensity = h ? (HI[name] ?? .03) : 0; });
    // camera: one framing per step (target height, distance, elevation, angle), blended between steps
    const u = Math.min(5, Math.max(0, sp * 6 - .5)), i0 = Math.floor(u), i1 = Math.min(5, i0 + 1), f = sm(u - i0);
    const CAM = [
      [6, 175, .5, .6], [lift('lid', ex) * .5, 285, .3, .75], [lift('pcb', ex) + 4, 165, .6, .95],
      [lift('pcb', ex) + 4, 145, .7, 1.1], [lift('pcb', ex) - 2, 225, .3, .6], [lift('snap_sockets', ex) + 17, 215, -.68, 2.75],
    ];
    const [ty, rad, el] = CAM[i0].map((x, j) => lerp(x, CAM[i1][j], f));
    const a = lerp(CAM[i0][3], CAM[i1][3], f) + Math.sin(t / 4200) * .1;   // a small sway, not a spin, so each step keeps its best angle
    tgt.set(0, ty, 0);
    pos.set(Math.sin(a) * Math.cos(el) * rad, Math.sin(el) * rad, Math.cos(a) * Math.cos(el) * rad);
    const k = innerWidth > 900 ? 1 : Math.min(1.8, Math.max(1, 1.35 / cam.aspect));
    cam.position.copy(pos.multiplyScalar(k).add(tgt)); cam.lookAt(tgt);
  }

  function frame(t) {
    requestAnimationFrame(frame); if (!vis) return;
    const r = sec.getBoundingClientRect(), p = clamp(-r.top / (r.height - innerHeight));
    sp += (p - sp) * .12; prog.style.width = (sp * 100) + '%';
    P.adapt(t - lastT); lastT = t; pose(sp, t);
    if (Math.abs(sp - shSp) > .0008) { P.shadow(); shSp = sp; }
    P.render();
  }
  requestAnimationFrame(frame);
  // dev-only: render a scroll position for review (stripped from production builds)
  if (import.meta.env.DEV) window.__emg = { root, by, ready: () => ready, shot(p, t = 0) { sp = p; pose(p, t); P.shadow(); P.render(); return cv; } };
}
