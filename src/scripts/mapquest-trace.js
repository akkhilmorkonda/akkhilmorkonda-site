// MAPQuest: one blood pressure reading, replayed. Cuff pressure (mmHg) and distal blood volume (um)
// over about 80 s, digitized from the team's poster figure. The cuff inflates past occlusion, then
// deflates under closed-loop control; where flow returns (about 51 s) the device reads mean arterial
// pressure. Phases follow the poster's annotations.
const root = document.getElementById('mapq');
if (root) {
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  const FG = css('--fg'), MU = css('--mu'), LN = css('--ln'), AC = css('--ac'), RED = '#ff5a5a', BLUE = '#7d93ff';
  const T0 = 0, DT = 0.3;
  const P = [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,2,3,4,6,9,12,16,21,26,33,41,49,57,63,78,83,91,101,109,116,120,123,122,124,128,134,140,145,147,148,148,149,150,151,151,150,149,148,148,146,145,145,144,144,144,143,143,143,143,142,142,142,142,141,141,141,141,141,140,140,140,139,139,138,138,137,137,136,136,135,135,135,134,133,133,132,132,131,131,130,130,129,129,128,128,128,127,127,126,126,126,126,125,125,124,124,124,124,123,123,122,122,122,120,120,119,119,118,117,117,116,116,115,115,115,114,114,114,113,112,111,110,109,108,108,108,107,107,107,106,105,105,104,104,103,103,103,102,102,101,100,100,100,100,99,99,98,98,97,97,97,97,96,96,95,95,94,94,93,93,93,92,92,92,91,91,91,91,91,91,90,90,90,90,90,90,89,88,87,86,85,84,84,84,83,83,83,82,82,82,82,81,80,80,79,79,78,78,77,77,76,76,75,74,74,74,73,73,73,72,70,70,70,70,70,69,69,68,67,66,66,65,64,64,63,63,62,61,60,58,56,54,53,51,50,48,47,46,44,43,42,40,40,39,38,37,36,36,36];
  const V = [75.1,74.9,74.9,74.8,74.7,74.6,74.4,74.3,74.2,74.2,74.2,74.3,74.4,74.6,74.6,74.7,74.7,74.5,73.9,73.2,72.3,71.7,70.8,70.5,70.6,70.7,70.9,70.8,70.6,70.3,70.0,69.1,67.5,65.0,61.3,56.6,50.9,44.3,38.8,33.1,27.6,21.2,15.5,10.7,6.4,3.7,2.2,1.6,1.2,1.1,1.2,1.7,2.6,3.7,4.7,5.7,6.1,6.4,6.5,6.6,6.7,6.7,6.5,6.3,6.1,6.0,5.9,6.0,6.0,6.2,6.2,6.2,6.0,6.0,5.8,5.5,5.3,4.8,4.5,4.1,3.7,3.4,3.3,3.0,2.8,2.5,2.3,2.2,1.9,1.9,1.7,1.6,1.3,1.2,0.9,0.7,0.4,0.2,-0.1,-0.4,-0.6,-1.0,-1.2,-1.5,-1.7,-2.1,-2.1,-2.6,-2.8,-3.2,-3.5,-3.8,-4.2,-4.4,-4.9,-5.1,-5.5,-5.7,-6.1,-6.4,-6.6,-7.0,-7.2,-7.5,-7.8,-8.2,-8.4,-8.7,-8.9,-9.2,-9.5,-9.9,-10.2,-10.6,-11.1,-11.4,-11.8,-12.3,-12.9,-13.4,-13.8,-14.3,-14.6,-14.6,-14.6,-14.4,-14.6,-15.0,-15.3,-15.7,-15.7,-15.6,-15.6,-15.7,-15.7,-15.9,-16.1,-16.1,-16.4,-16.4,-16.6,-16.8,-16.8,-16.8,-16.9,-16.9,-16.9,-17.1,-17.1,-17.1,-17.1,-17.1,-17.3,-17.3,-17.4,-17.4,-17.4,-17.4,-17.4,-17.3,-17.2,-16.9,-16.8,-16.7,-16.4,-16.2,-15.9,-15.7,-15.5,-15.2,-15.1,-14.7,-14.4,-14.0,-13.8,-13.5,-13.1,-12.8,-12.5,-12.3,-12.2,-12.0,-11.9,-11.5,-10.6,-9.7,-8.6,-7.8,-6.7,-5.6,-4.4,-3.2,-1.9,-0.7,0.6,1.9,3.0,4.1,5.3,6.6,7.6,8.8,10.1,11.1,12.2,13.5,14.8,16.1,17.4,18.7,19.9,20.9,21.8,22.6,23.2,24.0,24.7,25.7,26.5,27.2,28.1,29.6,31.1,32.6,34.5,36.5,38.3,39.9,41.2,42.2,42.8,43.4,44.0,44.8,45.9,47.5,48.9,50.5,52.2,54.1,55.8,57.5,58.9,60.3,61.5,62.7,63.5,64.4,64.9,65.3,65.4,65.2,64.9,64.5,64.2,64.0];
  const N = P.length, TMAX = (N - 1) * DT, TMAP = 51.2;
  const at = (arr, t) => { const f = Math.max(0, Math.min(N - 1, t / DT)), i = Math.floor(f), k = f - i; return arr[i] + ((arr[Math.min(N - 1, i + 1)]) - arr[i]) * k; };
  const PHASES = [[0, 10, 'Blood flows freely'], [10, 16, 'Cuff inflates'], [16, 44, 'Occlusion stops flow'], [44, 62, 'Deflating, flow returns'], [62, 99, 'Blood flows freely']];
  const phase = t => PHASES.find(p => t >= p[0] && t < p[1])[2];
  const c = root.querySelector('#mqC'), x = c.getContext('2d'), a = root.querySelector('#mqA'), ax = a.getContext('2d');
  const slider = root.querySelector('#mqT'), play = root.querySelector('#mqPlay'), vd = root.querySelector('#mqVd');
  const out = { t: root.querySelector('#mqTv'), p: root.querySelector('#mqP'), v: root.querySelector('#mqV'), ph: root.querySelector('#mqPh') };
  let t = RM ? TMAX : 0, playing = !RM, last = 0, vis = false;
  const size = (cv, ctx) => { const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio); if (cv.width !== Math.round(r.width * d) || cv.height !== Math.round(r.height * d)) { cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); } ctx.setTransform(d, 0, 0, d, 0, 0); return r; };

  function chart() {
    const r = size(c, x), w = r.width, h = r.height, narrow = w < 560, Pd = { l: narrow ? 34 : 48, r: narrow ? 34 : 48, t: 24, b: 30 }, W = w - Pd.l - Pd.r, H = h - Pd.t - Pd.b;
    const fx = s => Pd.l + s / TMAX * W, fp = p => Pd.t + (1 - p / 160) * H, fv = v => Pd.t + (1 - (v + 20) / 100) * H;
    x.clearRect(0, 0, w, h); x.font = '12px JetBrains Mono, monospace'; x.lineWidth = 1;
    // occlusion and return-to-flow bands
    x.fillStyle = 'rgba(125,147,255,.07)'; x.fillRect(fx(16), Pd.t, fx(44) - fx(16), H);
    x.fillStyle = 'rgba(22,236,154,.06)'; x.fillRect(fx(44), Pd.t, fx(62) - fx(44), H);
    x.strokeStyle = LN; x.strokeRect(Pd.l + .5, Pd.t + .5, W, H);
    x.fillStyle = BLUE; [0, 40, 80, 120, 160].forEach(p => x.fillText(String(p), 4, fp(p) + 4));
    x.fillStyle = RED; [-20, 20, 60].forEach(v => x.fillText(String(v), w - Pd.r + 6, fv(v) + 4));
    x.fillStyle = MU; (narrow ? [0, 40, 80] : [0, 20, 40, 60, 80]).forEach(s => x.fillText(s + ' s', Math.min(fx(s) - (s ? 10 : 0), w - Pd.r - 34), h - 9));
    x.fillStyle = BLUE; x.fillText(narrow ? 'cuff, mmHg' : 'cuff pressure, mmHg', Pd.l + 8, Pd.t - 8); x.fillStyle = RED; const lab = narrow ? 'volume, µm' : 'blood volume, µm'; x.fillText(lab, w - Pd.r - x.measureText(lab).width - 4, Pd.t - 8);
    const line = (arr, f, col) => { x.strokeStyle = col; x.lineWidth = 2; x.beginPath(); for (let i = 0; i < N; i++) { const s = i * DT; if (s > t) break; const X = fx(s), Y = f(arr[i]); i ? x.lineTo(X, Y) : x.moveTo(X, Y); } x.lineTo(fx(t), f(at(arr, t))); x.stroke(); x.lineWidth = 1; };
    line(V, fv, RED); line(P, fp, BLUE);
    if (t >= TMAP) {
      const X = fx(TMAP), Y = fp(at(P, TMAP)); x.setLineDash([4, 4]); x.strokeStyle = MU; x.beginPath(); x.moveTo(Pd.l, Y); x.lineTo(X, Y); x.moveTo(X, Y); x.lineTo(X, Pd.t + H); x.stroke(); x.setLineDash([]);
      x.fillStyle = AC; x.beginPath(); x.arc(X, Y, 5, 0, 7); x.fill(); x.fillStyle = FG; x.fillText('MAP read here', X + 9, Y - 9);
    }
    if (t < TMAX) { x.strokeStyle = FG; x.globalAlpha = .35; x.beginPath(); x.moveTo(fx(t), Pd.t); x.lineTo(fx(t), Pd.t + H); x.stroke(); x.globalAlpha = 1; }
  }
  // artery under the cuff: bladder swells with pressure, the vessel opens with blood volume
  function artery() {
    const r = size(a, ax), w = r.width, h = r.height, p = at(P, t), v = at(V, t), cy = h / 2;
    ax.clearRect(0, 0, w, h);
    const open = Math.max(.08, Math.min(1, (v + 20) / 95)), bl = 6 + p / 160 * (h * .22);
    ax.fillStyle = '#3a2d29'; ax.fillRect(8, cy - h * .36, w - 16, h * .72);                         // tissue
    ax.fillStyle = '#7a2633'; const vh = h * .18 * open; ax.beginPath(); ax.moveTo(8, cy - h * .18); ax.bezierCurveTo(w * .35, cy - h * .18, w * .4, cy - vh, w / 2, cy - vh); ax.bezierCurveTo(w * .6, cy - vh, w * .65, cy - h * .18, w - 8, cy - h * .18);
    ax.lineTo(w - 8, cy + h * .18); ax.bezierCurveTo(w * .65, cy + h * .18, w * .6, cy + vh, w / 2, cy + vh); ax.bezierCurveTo(w * .4, cy + vh, w * .35, cy + h * .18, 8, cy + h * .18); ax.closePath(); ax.fill();
    ax.fillStyle = BLUE; ax.globalAlpha = .85; [-1, 1].forEach(s => { ax.beginPath(); ax.ellipse(w / 2, cy + s * (h * .36 + bl / 2 - 4), w * .28, bl / 2 + 2, 0, 0, 7); ax.fill(); }); ax.globalAlpha = 1;
    if (open > .3) { ax.fillStyle = FG; ax.globalAlpha = Math.min(1, (open - .3) * 2); ax.beginPath(); const ay = cy, ax0 = w * .3; ax.moveTo(ax0, ay - 3); ax.lineTo(w * .62, ay - 3); ax.lineTo(w * .62, ay - 8); ax.lineTo(w * .72, ay); ax.lineTo(w * .62, ay + 8); ax.lineTo(w * .62, ay + 3); ax.lineTo(ax0, ay + 3); ax.closePath(); ax.fill(); ax.globalAlpha = 1; }
  }
  function render() {
    chart(); artery();
    out.t.textContent = t.toFixed(1) + ' s'; out.p.textContent = Math.round(at(P, t)) + ' mmHg'; out.v.textContent = at(V, t).toFixed(0) + ' µm'; out.ph.textContent = phase(t);
    slider.value = String(Math.round(t / TMAX * 1000));
    const done = t >= TMAP; vd.classList.toggle('wait', !done); vd.innerHTML = done ? `<b>MAP ${Math.round(at(P, TMAP))} mmHg</b>` : '<b>Measuring</b>';
    play.textContent = playing ? 'Pause' : (t >= TMAX ? 'Replay' : 'Play');
  }
  function frame(n) {
    requestAnimationFrame(frame); const dt = last ? (n - last) / 1000 : 0; last = n;
    if (!vis) return;
    if (playing) { t = Math.min(TMAX, t + dt * 8); if (t >= TMAX) playing = false; render(); }   // 8x real time
  }
  slider.addEventListener('input', () => { playing = false; t = slider.value / 1000 * TMAX; render(); });
  play.addEventListener('click', () => { if (t >= TMAX) t = 0; playing = !playing; render(); });
  new IntersectionObserver(e => { vis = e[0].isIntersecting; }, { threshold: .2 }).observe(root);
  addEventListener('resize', render);
  render(); requestAnimationFrame(frame);
  if (import.meta.env.DEV) window.__mq = { at(s) { playing = false; t = s; render(); return c; } };
}
