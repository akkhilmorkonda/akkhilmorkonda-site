// Camera pulse prototype (/lab/pulse): photoplethysmography in the browser. A fingertip over the camera
// dims slightly with every heartbeat; the mean red level of each frame is resampled to 30 Hz, band-passed
// to 0.7 to 3.5 Hz (42 to 210 bpm), and the beat period is read from its autocorrelation and peaks.
// Frames never leave the page: nothing is recorded or sent. "Sample signal" feeds the same pipeline a
// synthetic trace (captioned illustrative) for screens with no camera.
const FS = 30, WIN = 10, SETTLE = 1500;   // sample rate (Hz), history kept (s), filter settling time skipped (ms)
const TWO = Math.PI * 2;

// RBJ biquad, Butterworth Q, direct form II transposed
function biquad(type, fc) {
  const w = TWO * fc / FS, c = Math.cos(w), al = Math.sin(w) / (2 * Math.SQRT1_2), a0 = 1 + al;
  const b = type === 'hp' ? [(1 + c) / 2, -(1 + c), (1 + c) / 2] : [(1 - c) / 2, 1 - c, (1 - c) / 2];
  const b0 = b[0] / a0, b1 = b[1] / a0, b2 = b[2] / a0, a1 = -2 * c / a0, a2 = (1 - al) / a0;
  let z1 = 0, z2 = 0;
  return x => { const y = b0 * x + z1; z1 = b1 * x - a1 * y + z2; z2 = b2 * x - a2 * y; return y; };
}
const median = a => { const s = [...a].sort((p, q) => p - q), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

/** Streaming PPG pipeline. push(tMs, level) per frame; read() returns the trace, beats and heart rate. */
export function createPipeline() {
  let ts = [], ys = [], hp, lp, x0, t0, tNext, pT = null, pV = 0;
  const reset = () => { ts = []; ys = []; pT = null; };
  function push(t, v) {
    if (pT == null || t - pT > 500 || t < pT) { reset(); pT = t; pV = v; x0 = v; t0 = t; tNext = t; hp = biquad('hp', 0.7); lp = biquad('lp', 3.5); return; }
    while (tNext <= t) {   // linear resample onto the 30 Hz grid; more blood absorbs more light, so the sign flips
      const x = pV + (v - pV) * ((tNext - pT) / (t - pT)) - x0;
      ys.push(-lp(hp(x))); ts.push(tNext); tNext += 1000 / FS;
    }
    pT = t; pV = v;
    const drop = ts.length - FS * WIN; if (drop > 0) { ts.splice(0, drop); ys.splice(0, drop); }
  }
  function read() {
    const out = { ts, ys, peaks: [], bpm: null, ibi: null, quality: 0, locked: false, settled: false, amp: 0 };
    let a = ts.findIndex(t => t - t0 >= SETTLE); if (a < 0) return out;
    a = Math.max(a, ts.length - FS * 8);
    const n = ts.length - a; if (n < FS * 3) return out;
    out.settled = true;
    let mean = 0; for (let i = a; i < ts.length; i++) mean += ys[i]; mean /= n;
    let v0 = 0; for (let i = a; i < ts.length; i++) v0 += (ys[i] - mean) ** 2;
    out.amp = Math.sqrt(v0 / n);
    if (!v0) return out;
    // beat period from the autocorrelation: the shortest lag close to the best one, so a double period is not picked
    const lo = Math.round(FS * 0.285), hi = Math.min(Math.round(FS * 1.45), n - FS), ac = [];
    let best = 0;
    for (let L = lo; L <= hi; L++) { let s = 0; for (let i = a; i < ts.length - L; i++) s += (ys[i] - mean) * (ys[i + L] - mean); ac[L] = s / v0 * n / (n - L); if (ac[L] > best) best = ac[L]; }
    let lag = 0;
    for (let L = lo + 1; L < hi; L++) if (ac[L] >= 0.85 * best && ac[L] >= ac[L - 1] && ac[L] >= ac[L + 1]) { lag = L; break; }
    if (!lag) return out;
    out.quality = Math.max(0, Math.min(1, ac[lag]));
    // beats: local maxima above a fraction of the signal's size, at least 0.65 of a period apart
    const minGap = lag / FS * 1000 * 0.65, thr = mean + 0.3 * out.amp, pk = [];
    for (let i = a + 1; i < ts.length - 1; i++) {
      if (!(ys[i] > thr && ys[i] > ys[i - 1] && ys[i] >= ys[i + 1])) continue;
      const d = (ys[i - 1] - ys[i + 1]) / (2 * (ys[i - 1] - 2 * ys[i] + ys[i + 1]) || 1);   // parabolic peak, finer than one frame
      const p = { t: ts[i] + d * 1000 / FS, y: ys[i] }, q = pk[pk.length - 1];
      if (q && p.t - q.t < minGap) { if (p.y > q.y) pk[pk.length - 1] = p; } else pk.push(p);
    }
    out.peaks = pk;
    const ibis = pk.slice(1).map((p, i) => p.t - pk[i].t);
    if (ibis.length < 3) return out;
    const med = median(ibis), ok = ibis.filter(x => Math.abs(x - med) < 0.15 * med).length / ibis.length;
    out.ibi = med; out.bpm = 60000 / med;
    out.locked = ibis.length >= 4 && ok >= 0.75 && out.quality >= 0.45 && Math.abs(med - lag / FS * 1000) < 0.2 * med;
    return out;
  }
  return { push, read, reset };
}

const root = document.getElementById('pulse');
if (root) {
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = s => root.querySelector(s);
  const css = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  const FG = css('--fg'), MU = css('--mu'), LN = css('--ln'), AC = css('--ac');
  const cv = $('#pTrace'), cx = cv.getContext('2d'), video = $('#pVideo');
  const elBpm = $('[data-bpm]'), elIbi = $('[data-ibi]'), elQ = $('[data-q]'), elSt = $('[data-status]'), elHint = $('[data-hint]'), elCap = $('[data-cap]'), elBeat = $('[data-beat]');
  const bCam = $('[data-cam]'), bSim = $('[data-sim]');
  const pipe = createPipeline();
  const grab = document.createElement('canvas'); grab.width = grab.height = 32;
  const gx = grab.getContext('2d', { willReadFrequently: true });

  let mode = 'idle', stream = null, covered = false, hits = 0, misses = 0, useGreen = false, simT = 0, simPhase = 0, lastBeat = 0, vis = true, state = '';
  new IntersectionObserver(e => vis = e[0].isIntersecting).observe(cv);

  const STATES = {
    idle: ['Ready', 'Start the camera, then cover the lens with a fingertip.'],
    asking: ['Waiting for camera', 'Allow camera access when your browser asks.'],
    open: ['Cover the camera', 'Rest a fingertip over the lens so the picture turns red. A bright light behind the finger helps.'],
    measuring: ['Measuring', 'Hold still. The first reading takes about five seconds.'],
    locked: ['Locked', 'Keep the finger still to hold the reading.'],
    blocked: ['Camera unavailable', 'This browser did not give the page a camera. Try the sample signal, or open the page on your phone.'],
  };
  function setState(s, extra) {
    const key = s + (extra || ''); if (key === state) return; state = key;
    elSt.dataset.s = s; elSt.querySelector('b').textContent = STATES[s][0] + (extra ? ` at ${extra}` : '');
    if (STATES[s][1]) elHint.textContent = STATES[s][1];
  }

  // ---- camera ----
  async function startCam() {
    stop(); setState('asking');
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 320 }, height: { ideal: 240 }, frameRate: { ideal: 30 } } });
    } catch { stream = null; setState('blocked'); return; }
    video.srcObject = stream; await video.play().catch(() => {});
    const track = stream.getVideoTracks()[0];
    let torch = false;   // the phone's flash, where the browser lets a page switch it on (Chrome on Android)
    try { if (track.getCapabilities?.().torch) { await track.applyConstraints({ advanced: [{ torch: true }] }); torch = true; } } catch {}
    STATES.open[1] = torch ? 'Flash is on. Rest a fingertip lightly over the lens and the flash.' : 'Rest a fingertip over the lens so the picture turns red. A bright light behind the finger helps.';
    mode = 'cam'; covered = false; hits = misses = 0; state = ''; setState('open');
    root.classList.add('live'); bCam.textContent = 'Stop camera'; bCam.classList.add('on');
    elCap.textContent = 'Live from your camera. Processed on this device; nothing is recorded or sent.';
    const onFrame = (now) => {
      if (mode !== 'cam') return;
      frame(now ?? performance.now());
      video.requestVideoFrameCallback ? video.requestVideoFrameCallback(n => onFrame(n)) : requestAnimationFrame(n => onFrame(n));
    };
    onFrame();
  }
  function frame(now) {
    if (video.readyState < 2) return;
    gx.drawImage(video, 0, 0, 32, 32);
    const d = gx.getImageData(0, 0, 32, 32).data; let r = 0, g = 0, b = 0;
    for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
    const px = d.length / 4; r /= px; g /= px; b /= px;
    // a fingertip over the lens: the frame is red all over
    const finger = r > 35 && r / (r + g + b + 1) > 0.5;
    if (finger) { hits++; misses = 0; } else { misses++; if (misses > 12) hits = 0; }
    if (!covered && hits >= 8) { covered = true; useGreen = r > 245; pipe.reset(); }   // a saturated red channel carries no pulse; green still does
    if (covered && misses > 12) { covered = false; pipe.reset(); setState('open'); show(null); }
    if (covered) pipe.push(now, useGreen ? g : r);
  }

  // ---- sample signal: a synthetic fingertip trace through the same pipeline ----
  function startSim() {
    stop(); mode = 'sim'; simT = performance.now(); simPhase = 0; pipe.reset(); state = '';
    setState('measuring'); bSim.textContent = 'Stop sample'; bSim.classList.add('on');
    elCap.textContent = 'Sample signal, illustrative. Not a measurement.';
  }
  function simStep(now) {
    const dt = Math.min(100, now - simT); simT = now;
    const hr = 66 + 4 * Math.sin(now / 4100);   // beats per minute, drifting a little as a real pulse does
    simPhase = (simPhase + dt / 60000 * hr) % 1;
    const p = simPhase, beat = Math.exp(-(((p - .18) / .09) ** 2)) + .45 * Math.exp(-(((p - .48) / .12) ** 2));
    pipe.push(now, 172 - 1.9 * beat + 2.5 * Math.sin(now / 2300) + .25 * (Math.random() - .5));
  }

  function stop() {
    if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; video.srcObject = null; }
    mode = 'idle'; covered = false; pipe.reset(); root.classList.remove('live');
    bCam.textContent = 'Start camera'; bSim.textContent = 'Use a sample signal'; bCam.classList.remove('on'); bSim.classList.remove('on');
    elCap.textContent = 'No signal yet.';
    state = ''; setState('idle'); show(null);
  }
  bCam.addEventListener('click', () => mode === 'cam' ? stop() : startCam());
  bSim.addEventListener('click', () => mode === 'sim' ? stop() : startSim());
  document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'cam') stop(); });   // never hold the camera in the background
  addEventListener('pagehide', stop);
  if (!navigator.mediaDevices?.getUserMedia) { bCam.disabled = true; setState('blocked'); }

  let shown = 0;
  function show(res) {
    if (!res || !res.bpm) { elBpm.textContent = '--'; elIbi.textContent = '--'; elQ.textContent = '--'; return; }
    elBpm.textContent = res.locked ? String(Math.round(res.bpm)) : '--';
    elIbi.textContent = res.locked ? `${Math.round(res.ibi)} ms` : '--';
    elQ.textContent = `${Math.round(res.quality * 100)}%`;
  }

  // ---- trace ----
  const P = { l: 12, r: 12, t: 16, b: 26 }, SPAN = 8000;
  function draw(res, now) {
    const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
    if (cv.width !== Math.round(r.width * d) || cv.height !== Math.round(r.height * d)) { cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); }
    cx.setTransform(d, 0, 0, d, 0, 0);
    const w = r.width, h = r.height, W = w - P.l - P.r, H = h - P.t - P.b, mid = P.t + H / 2;
    cx.clearRect(0, 0, w, h);
    cx.font = '12px JetBrains Mono, monospace'; cx.fillStyle = MU; cx.strokeStyle = LN; cx.lineWidth = 1;
    for (let s = 0; s <= 8; s += W < 420 ? 4 : 2) { const X = P.l + W * (1 - s / 8); cx.beginPath(); cx.moveTo(X, P.t); cx.lineTo(X, P.t + H); cx.stroke(); cx.textAlign = s === 0 ? 'right' : s === 8 ? 'left' : 'center'; cx.fillText(s === 0 ? 'now' : `${s} s ago`, X, h - 8); }
    cx.beginPath(); cx.moveTo(P.l, mid); cx.lineTo(P.l + W, mid); cx.stroke();
    if (!res || !res.settled) { cx.textAlign = 'center'; cx.fillText(mode === 'idle' ? 'No signal' : covered || mode === 'sim' ? 'Settling' : 'Waiting for a fingertip', P.l + W / 2, mid - 10); return; }
    let peak = 0; for (let i = 0; i < res.ts.length; i++) if (now - res.ts[i] <= SPAN && Math.abs(res.ys[i]) > peak) peak = Math.abs(res.ys[i]);
    const fx = t => P.l + W * (1 - (now - t) / SPAN), k = (H / 2 - 14) / (peak || 1), fy = y => Math.max(P.t, Math.min(P.t + H, mid - y * k));
    cx.strokeStyle = AC; res.peaks.forEach(p => { const X = fx(p.t); if (X < P.l) return; cx.beginPath(); cx.moveTo(X, P.t); cx.lineTo(X, P.t + 10); cx.stroke(); });
    cx.strokeStyle = FG; cx.lineWidth = 1.6; cx.beginPath(); let pen = false;
    for (let i = 0; i < res.ts.length; i++) { const X = fx(res.ts[i]); if (X < P.l) continue; pen ? cx.lineTo(X, fy(res.ys[i])) : cx.moveTo(X, fy(res.ys[i])); pen = true; }
    cx.stroke(); cx.lineWidth = 1;
  }

  function loop(now) {
    requestAnimationFrame(loop);
    if (mode === 'sim') simStep(now);
    const active = mode === 'sim' || (mode === 'cam' && covered);
    const res = active ? pipe.read() : null;
    if (active) {
      if (res.locked) setState('locked', `${Math.round(res.bpm)} bpm`); else setState('measuring');
      if (now - shown > 400) { shown = now; show(res); }
      const lp = res.peaks[res.peaks.length - 1];
      if (lp && lp.t > lastBeat && res.locked) { lastBeat = lp.t; if (!RM) { elBeat.classList.remove('on'); void elBeat.offsetWidth; elBeat.classList.add('on'); } }
    }
    if (vis) draw(res, mode === 'cam' && res?.ts.length ? res.ts[res.ts.length - 1] : now);
  }
  setState('idle');
  requestAnimationFrame(loop);
}
