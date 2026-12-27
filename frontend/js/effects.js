// Visual effects only. The shop works without this file.
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (still) document.querySelectorAll('video').forEach(v => { v.removeAttribute('autoplay'); v.pause(); });

  // masked reveal + stagger when a block scrolls into view
  if (!still && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('fx');
    const io = new IntersectionObserver(list => list.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { threshold: 0 });
    document.querySelectorAll('.reveal').forEach((el, i) => { el.style.setProperty('--i', i % 6); io.observe(el); });
  }

  // parallax on the hero video
  const hero = document.querySelector('.hero .carousel');
  if (hero && !still) addEventListener('scroll', () => {
    if (scrollY < innerHeight) hero.style.transform = `translate3d(0, ${scrollY * .3}px, 0)`;
  }, { passive: true });

  // live clock on the dial
  const dial = document.getElementById('dial');
  if (dial) {
    const tick = () => {
      const d = new Date(), s = d.getSeconds(), m = d.getMinutes() + s / 60, h = d.getHours() % 12 + m / 60;
      [['.h', h * 30], ['.m', m * 6], ['.s', s * 6]].forEach(([c, deg]) => dial.querySelector(c).style.rotate = deg + 'deg');
    };
    tick(); setInterval(tick, 1000);
  }
})();
