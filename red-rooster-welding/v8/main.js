(() => {
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

  function initWeldPass() {
    const { gsap, ScrollTrigger } = window;
    const frame = document.querySelector('[data-weld-frame]');
    if (!gsap || !ScrollTrigger || !frame) return;

    const plane = frame.querySelector('.weld-plane');
    const overlay = plane.querySelector('.weld-overlay');
    const bead = overlay.querySelector('#weld-bead');
    const trails = Array.from(overlay.querySelectorAll('[data-heat-trail]'), path => ({
      path,
      span: Number(path.dataset.heatTrail),
    }));
    const tip = overlay.querySelector('.weld-tip');

    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const length = bead.getTotalLength();

      function clearHeat() {
        plane.style.removeProperty('transform');
        overlay.style.removeProperty('opacity');
        tip.removeAttribute('transform');
        for (const { path } of trails) {
          path.removeAttribute('stroke-dasharray');
          path.removeAttribute('stroke-dashoffset');
        }
      }

      function paint(progress) {
        if (progress <= 0 || progress >= 1) {
          clearHeat();
          return;
        }

        // Every band ends at the tip. The longer bands leave cooler colors behind.
        const distance = progress * length;
        for (const { path, span } of trails) {
          const visibleLength = Math.min(span * length, distance * Math.min(1, span / .28));
          const start = distance - visibleLength;
          path.setAttribute('stroke-dasharray', `${visibleLength} ${length}`);
          path.setAttribute('stroke-dashoffset', -start);
        }

        const point = bead.getPointAtLength(distance);
        const a = bead.getPointAtLength(Math.max(0, distance - 1));
        const b = bead.getPointAtLength(Math.min(length, distance + 1));
        const angle = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
        tip.setAttribute('transform', `translate(${point.x} ${point.y}) rotate(${angle + 90})`);
        overlay.style.opacity = Math.min(1, progress / .025, (1 - progress) / .045);

        // Move the photograph and the SVG as a single plane so the tip stays on the seam.
        const drift = Math.min(progress / .12, (1 - progress) ** 1.25);
        plane.style.transform = `translate(${1.35 * drift}%, ${-.85 * drift}%) scale(${1 + .075 * drift})`;
      }

      const trigger = ScrollTrigger.create({
        trigger: frame,
        start: '38% 94%',
        end: '62% 15%',
        onRefresh: self => paint(self.progress),
        onUpdate: self => paint(self.progress),
      });
      paint(trigger.progress);
      return clearHeat;
    });
  }

  function initPhotoReveal() {
    const photo = document.querySelector('[data-photo-reveal]');
    if (!photo || reduceMotion.matches || document.hidden || !('IntersectionObserver' in window)) return;
    const frame = photo.querySelector('[data-photo-frame]');
    const image = photo.querySelector('[data-photo-media]');
    if (frame.getBoundingClientRect().top < document.documentElement.clientHeight) return;

    let timer;
    function finish() {
      observer.disconnect();
      clearTimeout(timer);
      delete photo.dataset.photoState;
      image.removeEventListener('animationend', finish);
      reduceMotion.removeEventListener('change', finish);
      document.removeEventListener('visibilitychange', onVisibility);
    }

    function onVisibility() {
      if (document.hidden) finish();
    }

    const observer = new IntersectionObserver(([entry]) => {
      clearTimeout(timer);
      if (!entry.isIntersecting) return;
      observer.disconnect();

      // A deep jump or an image still decoding shows the resting photo.
      const viewportHeight = document.documentElement.clientHeight;
      if (entry.boundingClientRect.top < viewportHeight * 0.8 ||
          !image.complete || !image.naturalWidth) {
        finish();
        return;
      }

      photo.dataset.photoState = 'playing';
      image.addEventListener('animationend', finish, { once: true });
      timer = setTimeout(finish, 650);
    }, { rootMargin: '0px 0px 16px 0px' });

    reduceMotion.addEventListener('change', finish);
    document.addEventListener('visibilitychange', onVisibility);
    timer = setTimeout(finish, 800);
    observer.observe(frame);
  }

  function initSectionNav() {
    const root = document.documentElement;
    const header = document.querySelector('.site-header');
    const links = Array.from(header.querySelectorAll('.site-nav a'), link => ({
      link,
      section: document.getElementById(link.hash.slice(1)),
    })).reverse();
    let current;
    let anchorOffset;
    let frame = 0;

    function update() {
      frame = 0;
      const offset = Math.ceil(header.getBoundingClientRect().bottom) + 12;
      if (offset !== anchorOffset) {
        root.style.setProperty('--anchor-offset', offset + 'px');
        anchorOffset = offset;
      }

      const viewport = root.clientHeight;
      const maxScroll = root.scrollHeight - viewport;
      const atBottom = window.scrollY > 0 && maxScroll - window.scrollY <= 2;
      const anchored = links.find(({ link }) => link.hash === location.hash);

      // Short sections near the end can share a clamped anchor position.
      const clampedAnchor = atBottom && anchored &&
        anchored.section.getBoundingClientRect().top >= offset - 2;
      const next = atBottom ? (clampedAnchor ? anchored : links[0]) : links.find(({ section }) => {
          const top = section.getBoundingClientRect().top;
          const threshold = top + window.scrollY > maxScroll + offset
            ? Math.max(offset, viewport * .45) : offset;
          return top <= threshold + 2;
        });

      if (next === current) return;
      current?.link.removeAttribute('aria-current');
      next?.link.setAttribute('aria-current', 'location');
      current = next;
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }

    root.classList.add('has-section-nav');
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    window.addEventListener('hashchange', schedule);
    window.addEventListener('pageshow', schedule);
    if ('ResizeObserver' in window) {
      const observer = new ResizeObserver(schedule);
      observer.observe(header);
      observer.observe(document.querySelector('main'));
    }
    update();
  }

  function initStickyCallBar() {
    const bar = document.querySelector('[data-call-bar]');
    const hero = document.querySelector('[data-call-hero]');
    const contact = document.querySelector('[data-call-contact]');
    if (!bar || !hero || !contact) return;

    const phone = matchMedia('(max-width: 599px)');
    const contactLead = 96;
    const galleryClearance = 90;
    const headings = Array.from(document.querySelectorAll('main h2, main h3'));
    const galleryFigures = Array.from(document.querySelectorAll('[data-call-gallery] figure'));
    const headerCall = document.querySelector('.header-call');
    let frame = 0;

    function contentInBarArea(viewportHeight) {
      const barHeight = parseFloat(getComputedStyle(document.body).paddingBottom);
      const barTop = viewportHeight - barHeight;
      const galleryTop = viewportHeight - Math.max(barHeight, galleryClearance);
      return headings.some(heading => {
        const { top, bottom } = heading.getBoundingClientRect();
        return bottom > barTop - 4 && top < viewportHeight + 4;
      }) || galleryFigures.some(figure => {
        const { top, bottom } = figure.getBoundingClientRect();
        return bottom > galleryTop && top < viewportHeight;
      });
    }

    function update() {
      frame = 0;
      const viewportHeight = document.documentElement.clientHeight;
      const hidden = !phone.matches || hero.getBoundingClientRect().bottom > 0 ||
        contact.getBoundingClientRect().top <= viewportHeight + contactLead ||
        contentInBarArea(viewportHeight);
      if (bar.hidden === hidden) return;
      if (hidden && bar.contains(document.activeElement)) headerCall?.focus({ preventScroll: true });
      bar.hidden = hidden;
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(schedule, { rootMargin: `0px 0px ${contactLead}px 0px` });
      observer.observe(hero);
      observer.observe(contact);
    }
    phone.addEventListener('change', schedule);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    window.addEventListener('pageshow', schedule);
    document.fonts?.ready.then(schedule);
    update();
  }

  initSectionNav();
  initStickyCallBar();
  initWeldPass();
  initPhotoReveal();
})();
