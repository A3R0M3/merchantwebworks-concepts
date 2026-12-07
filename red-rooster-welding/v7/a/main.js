(() => {
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  const trial = new URLSearchParams(location.search);
  const media = gsap.matchMedia();

  media.add({
    motion: '(prefers-reduced-motion: no-preference)',
    desktop: '(min-width: 760px)',
    tall: '(min-height: 530px)'
  }, ({conditions}) => {
    if (!conditions.motion) return;
    const {desktop, tall} = conditions;
    const pin = desktop && tall;
    const stage = document.querySelector('#stage');
    const plate = stage.querySelector('.plate');
    const mount = stage.querySelector('.mount');
    const overlay = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    overlay.setAttribute('viewBox', '0 0 315 560');
    overlay.setAttribute('aria-hidden', 'true');
    // Trace the center of the visible bead on the 315 × 560 reference print.
    const seam = 'M39 219 C32 240 34 273 46 291 C64 319 102 337 142 336 C181 337 217 319 235 291 C249 269 253 238 244 216';
    overlay.innerHTML = `<defs>
      <filter id="feather" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.2"/></filter>
      <mask id="unlit" maskUnits="userSpaceOnUse" x="0" y="0" width="315" height="560">
        <rect width="315" height="560" fill="white"/>
        <path class="exposed" d="${seam}" fill="none" stroke="black" stroke-width="46"/>
      </mask></defs>
      <path d="${seam}" fill="none" stroke="#322e31" opacity=".96" stroke-width="30"
        stroke-linecap="round" filter="url(#feather)" mask="url(#unlit)"/>
      <g class="tip"><ellipse rx="11" ry="3.5" fill="#ffbb67" opacity=".84"/>
        <ellipse rx="8" ry="1.5" fill="#fff4cf"/></g>`;
    plate.append(overlay);
    const path = overlay.querySelector('.exposed');
    const tip = overlay.querySelector('.tip');
    const length = path.getTotalLength();
    path.setAttribute('stroke-dasharray', length + ' ' + length);
    const header = document.querySelector('header');
    if (pin) stage.dataset.pinned = '';
    const register = stage.querySelector('.register');
    let glint, requested = false, disposed = false, visible = false, progress = 0;
    function updateMargin() {
      if (!visible || progress >= .72) {
        glint?.hide();
        return;
      }
      if (!requested && trial.get('ogl') !== '0' && register.clientWidth) {
        requested = true;
        import('./glint.js').then(({createGlint}) => {
          if (disposed) return;
          glint = createGlint(register);
          updateMargin();
        }).catch(() => {}); // A plain brass rule is the HTML fallback.
      }
      glint?.draw(progress / .72);
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      updateMargin();
    });
    observer.observe(register);
    let zoom;
    function frame(value) {
      progress = value;
      const retreat = Math.max(0, Math.min(1, (value - .72) / .16));
      const ease = retreat * retreat * (3 - 2 * retreat);
      plate.style.transform = 'scale(' + (1 + (zoom - 1) * (1 - ease)) + ')';
      const distance = Math.min(1, value / .72) * length;
      path.setAttribute('stroke-dashoffset', length - distance);
      const head = path.getPointAtLength(distance);
      const ahead = path.getPointAtLength(Math.min(length, distance + 1));
      const angle = Math.atan2(ahead.y - head.y, ahead.x - head.x) * 180 / Math.PI;
      tip.setAttribute('transform', `translate(${head.x} ${head.y}) rotate(${angle + 90})`);
      tip.style.opacity = Math.min(1, (length - distance) / 8);
      overlay.style.opacity = distance < length ? 1 : 0;
      updateMargin();
    }
    function calibrate() {
      if (pin) stage.style.setProperty('--header-height', header.offsetHeight + 'px');
      zoom = Math.min(pin ? 3.3 : 1.42, mount.clientWidth / (plate.offsetWidth * .76));
    }
    calibrate();
    frame(0);
    ScrollTrigger.create({
      id:'front-pass', trigger:stage, pin, start:pin ? () => 'top ' + header.offsetHeight + 'px' : 'top 80%',
      end:pin ? () => '+=' + innerHeight * 1.65 : 'top 25%',
      onRefresh:self => { calibrate(); frame(self.progress); },
      onUpdate:self => frame(self.progress)
    });
    const pair = document.querySelector('.pair');
    if (desktop) {
      pair.classList.add('moving');
      const tl = gsap.timeline({defaults:{ease:'none'},scrollTrigger:{
        trigger:'#settings',start:'top 80%',end:'top 30%',scrub:true
      }});
      tl.fromTo('.shop img',{clipPath:'inset(0 0% 0 0)'},{clipPath:'inset(0 25% 0 0)'},0)
        .fromTo('.field img',{clipPath:'inset(0 0 0 33.333%)'},{clipPath:'inset(0 0 0 0%)'},0);
    }
    return () => {
      disposed = true;
      observer.disconnect();
      glint?.destroy();
      overlay.remove();
      delete stage.dataset.pinned;
      stage.style.removeProperty('--header-height');
      plate.style.removeProperty('transform');
      pair.classList.remove('moving');
    };
  });

  media.add('(min-width: 760px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
    if (navigator.maxTouchPoints || trial.get('lenis') === '0') return;
    let disposed = false, instance, tick;
    // Cancel pending wheel travel before keyboard, history or fragment navigation.
    const cancel = () => instance?.scrollTo(scrollY, {immediate:true, force:true});
    const onLink = e => { if (e.target.closest('a')) cancel(); };
    import('./vendor/lenis.min.js').then(() => {
      if (disposed) return;
      instance = new Lenis({duration:.18,lerp:undefined,easing:t => 1 - (1 - t) ** 3,
        smoothWheel:true,syncTouch:false,autoRaf:false,anchors:false});
      instance.on('scroll',ScrollTrigger.update);
      tick = seconds => instance.raf(seconds * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
      window.addEventListener('keydown',cancel,true);
      window.addEventListener('popstate',cancel);
      document.addEventListener('click',onLink,true);
    }).catch(() => {});
    return () => {
      disposed = true;
      if (tick) gsap.ticker.remove(tick);
      instance?.destroy();
      window.removeEventListener('keydown',cancel,true);
      window.removeEventListener('popstate',cancel);
      document.removeEventListener('click',onLink,true);
    };
  });
  document.fonts.ready.then(() => ScrollTrigger.refresh());
})();
