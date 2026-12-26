// Test station prototype (/lab/station): the homepage runs as a test sequence, one step per section.
// A step shows Running while its section is the one on screen and turns Pass once the visitor has spent
// NEED ms there; a section flicked past stays Queued. The report at the end lists each entry's real
// measurement (portfolio.yaml `stat`) and only passes the steps that actually ran. "Run sequence" tours
// the page by itself. Markup: components/Home.astro with `station`; styles: styles/station.css.
const root = document.getElementById('station');
if (root) {
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const html = document.documentElement;
  html.classList.add('st-on');
  const $$ = (s, el = root) => [...el.querySelectorAll(s)];
  const LABEL = { queued: 'Queued', running: 'Running', pass: 'Pass' };
  const NEED = 800, BOOT = 900;

  const ids = ['boot', 'about', 'education', 'experience', 'projects', 'research', 'report'];
  const steps = ids.map((id, i) => ({ id, i, el: id === 'boot' ? root.querySelector('.h-hero') : document.getElementById(id), state: 'queued', dwell: 0 }));

  // this page is the homepage's twin: keep its nav links on this page
  document.querySelectorAll('.nv nav a').forEach(a => { if (a.hash && document.getElementById(a.hash.slice(1))) a.setAttribute('href', a.hash); });

  const bar = root.querySelector('.st-bar'), panel = root.querySelector('.st-panel');
  const small = matchMedia('(max-width:1000px)');
  let panelSeen = true;
  const showBar = () => bar.classList.toggle('show', small.matches || !panelSeen);
  new IntersectionObserver(es => { panelSeen = es[0].isIntersecting; showBar(); }).observe(panel);
  small.addEventListener('change', showBar);
  showBar();

  const date = root.querySelector('[data-date]');
  if (date) date.textContent = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  // the step on screen: the last section whose top has crossed the middle of the viewport
  const current = () => { let c = 0; const y = innerHeight * 0.5; for (const s of steps) if (s.el.getBoundingClientRect().top <= y) c = s.i; return c; };
  const fmt = ms => { const s = Math.floor(ms / 1000); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };

  let cur = -1, runtime = null, tour = 0;   // tour: token of the running "Run sequence"; a newer run, or a stop, ends the old loop
  function paint() {
    const passed = steps.filter(s => s.state === 'pass').length;
    steps.forEach(s => {
      $$(`[data-stt="${s.id}"]`).forEach(el => { el.dataset.s = s.state; el.textContent = LABEL[s.state]; el.parentElement.closest('a, .st-k')?.toggleAttribute('data-passed-step', s.state === 'pass'); });
      $$(`a[data-step="${s.id}"]`).forEach(a => { a.dataset.s = s.state; s.i === cur ? a.setAttribute('aria-current', 'step') : a.removeAttribute('aria-current'); });
      $$(`tr[data-row="${s.id}"]`).forEach(tr => {
        const chip = tr.querySelector('.stt'), q = tr.hasAttribute('data-queued'), done = s.state === 'pass';
        tr.toggleAttribute('data-done', done && !q);
        if (q) return;
        chip.dataset.s = done ? 'pass' : 'queued'; chip.textContent = done ? 'Pass' : 'Not run';
      });
    });
    $$('[data-passed]').forEach(el => el.textContent = String(passed));
    const v = root.querySelector('[data-verdict]'), left = steps.length - passed;
    if (v && v.dataset.left !== String(left)) {   // only rewrite on change, so the live region speaks once
      v.dataset.left = String(left);
      v.dataset.v = left ? 'wait' : 'pass';
      v.querySelector('b').textContent = left ? 'Incomplete' : 'Pass';
      v.querySelector('span').textContent = left ? `${left} of ${steps.length} steps not run. Scroll the page, or run the sequence, to finish the test.` : 'Every step ran.';
    }
    if (v) v.querySelector('button').textContent = tour ? 'Stop' : left ? 'Run sequence' : 'Run again';
  }

  const t0 = performance.now();
  let last = t0, clockS = -1;
  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min(250, now - last); last = now;   // a background tab does not count as time on a step
    if (document.hidden) return;
    const c = current();
    let dirty = false;
    if (c !== cur) {
      const prev = steps[cur];
      if (prev && prev.state === 'running') prev.state = 'queued';   // left before it finished: not run
      cur = c; dirty = true;
    }
    const s = steps[cur];
    if (s.state !== 'pass') {
      s.dwell += dt;
      const st = s.dwell >= (s.id === 'boot' ? BOOT : NEED) ? 'pass' : 'running';
      if (st !== s.state) { s.state = st; dirty = true; if (s.id === 'report' && st === 'pass') runtime = now - t0; }
    }
    const sec = Math.floor((now - t0) / 1000);
    if (sec !== clockS) {
      clockS = sec;
      $$('[data-clock]').forEach(el => el.textContent = 'T+ ' + fmt(now - t0));
      const rt = root.querySelector('[data-runtime]'); if (rt) rt.textContent = fmt(runtime ?? now - t0);
    }
    if (dirty) paint();
  }
  paint();
  requestAnimationFrame(tick);

  // ---- Run sequence: tour the page top to bottom, holding on each step until it passes ----
  const runBtns = $$('[data-run]');
  const setRun = on => runBtns.forEach(b => { b.setAttribute('aria-pressed', String(on)); if (b.closest('[data-verdict]')) return; b.dataset.label ??= b.textContent; b.textContent = on ? 'Stop' : b.dataset.label; });
  const stop = () => { if (!tour) return; tour = 0; setRun(false); paint(); };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const glide = (to, ms, tk) => new Promise(res => {
    const from = scrollY, a = performance.now();
    if (RM || ms <= 0) { scrollTo({ top: to, behavior: 'instant' }); return res(); }
    const f = now => {
      if (tour !== tk) return res();
      const k = Math.min(1, (now - a) / ms), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      scrollTo({ top: from + (to - from) * e, behavior: 'instant' });
      k < 1 ? requestAnimationFrame(f) : res();
    };
    requestAnimationFrame(f);
  });
  async function run() {
    const tk = tour = performance.now();
    setRun(true);
    steps.forEach(s => { s.state = 'queued'; s.dwell = 0; }); cur = -1; runtime = null;
    for (const s of steps) {
      if (tour !== tk) return;
      const top = s.id === 'boot' ? 0 : s.el.getBoundingClientRect().top + scrollY - 88;
      await glide(top, 900, tk);
      // a section taller than the screen is read through at a steady pace
      const extra = s.el.getBoundingClientRect().height - innerHeight * 0.8;
      if (extra > 0 && s.id !== 'boot') await glide(top + extra, Math.min(6000, extra * 3.2), tk);
      for (let i = 0; i < 40 && tour === tk && s.state !== 'pass'; i++) await wait(100);
      await wait(RM ? 500 : 350);
    }
    if (tour === tk) { tour = 0; setRun(false); paint(); }
  }
  runBtns.forEach(b => b.addEventListener('click', () => tour ? stop() : run()));
  $$('a[data-step]').forEach(a => a.addEventListener('click', stop));
  // any scroll of the visitor's own ends the tour
  ['wheel', 'touchstart'].forEach(ev => addEventListener(ev, stop, { passive: true }));
  addEventListener('keydown', e => { if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ', 'Escape'].includes(e.key) && !e.target.closest?.('[data-run]')) stop(); });
}
