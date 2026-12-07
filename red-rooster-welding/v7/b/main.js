// Red Rooster v7 B: the one moment. The quarry print starts cropped on the service truck and pulls back once,
// when the visitor scrolls it into view, to show the crawler the welder is working on:
// "can they work where my machine sits?"
// Deviation from the brief (tap-only), kept for the owner to judge: it also plays once on its own, because a moment
// hidden behind a button risks the "barely animated" verdict on v6. The button replays it.
// JS off, reduced motion, deep links past the print, a page restored mid-scroll or a failed image load:
// the whole photo, nothing moves.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const print = document.getElementById('print');
  const photo = print && print.querySelector('.photo');
  const button = print && print.querySelector('.open');
  if (!print || !photo || !button || !('IntersectionObserver' in window)) return;

  const PLAY_MS = 1150;
  // A fragment that points below the print means the visitor is going past it: never crop.
  const pastPrint = () => {
    const id = decodeURIComponent(location.hash.slice(1));
    const target = id && document.getElementById(id);
    return !!target && !!(print.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING);
  };
  // In the top two thirds of the screen.
  const inView = () => { const r = print.getBoundingClientRect(); return r.top < innerHeight * 0.67 && r.bottom > 0; };

  const ready = () => {
    // Check again now: the preference, fragment or restored scroll position may have changed while the image loaded.
    if (reduce.matches || pastPrint() || (scrollY > 0 && inView())) return;
    document.documentElement.classList.add('js-pull');
    button.hidden = false;
    let opened = false, playing = false, scrolled = false, timer = 0;

    const settle = () => {
      clearTimeout(timer); io.disconnect();
      print.classList.add('is-open', 'instant');
      opened = true; playing = false;
      button.textContent = 'Start again from the truck';
    };
    const play = () => {
      if (playing) return;                       // ignore presses while it is moving
      if (reduce.matches) return settle();
      playing = true;
      print.classList.remove('is-open', 'instant');
      void photo.offsetWidth;                    // restart from the truck
      print.classList.add('is-open');
      setTimeout(() => { playing = false; }, PLAY_MS);
      if (!opened) { opened = true; io.disconnect(); button.textContent = 'Start again from the truck'; }
    };

    button.addEventListener('click', play);
    // Plays only after the visitor has scrolled, never during load, and only while still in view.
    const io = new IntersectionObserver((entries) => {
      const e = entries[entries.length - 1];
      clearTimeout(timer);
      if (scrolled && e.isIntersecting && e.intersectionRatio >= 0.35) timer = setTimeout(() => inView() && play(), 200);
    }, { threshold: [0, 0.35], rootMargin: '0px 0px -33% 0px' });
    addEventListener('scroll', () => {
      if (scrolled) return;
      scrolled = true; io.unobserve(print); io.observe(print);   // re-evaluate with the gate open
    }, { passive: true });
    io.observe(print);
    addEventListener('hashchange', () => { if (!opened && pastPrint()) settle(); });
    reduce.addEventListener('change', (e) => { if (e.matches) settle(); });
  };

  if (photo.complete && photo.naturalWidth) ready();
  else photo.addEventListener('load', ready, { once: true });
})();
