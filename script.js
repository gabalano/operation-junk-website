(() => {
  const gallery = document.querySelector('[data-job-gallery]');
  if (!gallery) return;
  const slides = [...gallery.querySelectorAll('[data-job-slide]')];
  const current = gallery.querySelector('[data-job-current]');
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let active = 0;
  let timer;
  const show = (index) => {
    active = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      const isActive = i === active;
      slide.classList.toggle('is-active', isActive);
      slide.setAttribute('aria-hidden', String(!isActive));
    });
    if (current) current.textContent = String(active + 1).padStart(2, '0');
  };
  const stop = () => { if (timer) window.clearInterval(timer); timer = undefined; };
  const start = () => { if (!reduceMotion && !timer) timer = window.setInterval(() => show(active + 1), 7000); };
  gallery.querySelector('[data-job-prev]')?.addEventListener('click', () => { show(active - 1); stop(); start(); });
  gallery.querySelector('[data-job-next]')?.addEventListener('click', () => { show(active + 1); stop(); start(); });
  gallery.addEventListener('pointerenter', stop);
  gallery.addEventListener('pointerleave', start);
  gallery.addEventListener('focusin', stop);
  gallery.addEventListener('focusout', () => requestAnimationFrame(() => { if (!gallery.contains(document.activeElement)) start(); }));
  start();
})();
