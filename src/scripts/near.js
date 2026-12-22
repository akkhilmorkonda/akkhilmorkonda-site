// Runs `start` (usually a dynamic import) once `el` is within about a screen of the viewport,
// so 3D code and models never slow down the first load. If it fails (no WebGL, or the network dropped),
// the element gets .nogl and case.css shows its text without the 3D view.
export function near(el, start, margin = '800px 0px') {
  if (!el) return;
  new IntersectionObserver((es, o) => {
    if (!es.some(e => e.isIntersecting)) return;
    o.disconnect();
    Promise.resolve().then(start).catch(err => { console.warn('3D view unavailable:', err); el.classList.add('nogl'); const n = el.querySelector('.loading'); if (n) n.textContent = 'The 3D view could not start in this browser.'; });
  }, { rootMargin: margin }).observe(el);
}
