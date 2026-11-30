(() => {
  const gallery = document.querySelector('.hero-gallery');
  if (!gallery) return;
  const layers = [...gallery.querySelectorAll('.hero-slide')];
  const controls = document.querySelector('.hero-controls');
  const toggle = document.querySelector('.hero-toggle');
  const nav = document.querySelector('#nav');
  const isHome = Boolean(controls && toggle);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const slides = new Map();
  const carouselKeys = ['architecture', 'microscopy', 'printing'];
  let images = [], active = null, timer, hoverTimer, cleanupTimer, paused = false;
  let preview = null;
  const preload = layer => new Promise(resolve => {
    const key = layer.dataset.image;
    const src = 'assets/hero-' + key + '.png';
    const image = new Image();
    image.onload = () => {
      layer.style.backgroundImage = 'url("' + src + '")';
      slides.set(key, layer);
      resolve(key);
    };
    image.onerror = () => resolve(null);
    image.src = src;
  });

  function show(key) {
    const next = slides.get(key);
    if (!next || key === active) return;
    clearTimeout(cleanupTimer);
    const previous = slides.get(active);
    layers.forEach(layer => {
      if (layer !== next && layer !== previous) {
        layer.classList.remove('is-visible');
        layer.style.zIndex = '0';
      }
    });
    if (previous) previous.style.zIndex = '1';
    next.style.zIndex = '2';
    next.classList.add('is-visible');
    active = key;
    cleanupTimer = setTimeout(() => {
      layers.forEach(layer => {
        if (layer !== next) {
          layer.classList.remove('is-visible');
          layer.style.zIndex = '0';
        }
      });
    }, motion.matches ? 0 : 1200);
  }

  function schedule() {
    clearInterval(timer);
    const stopped = !isHome || paused || preview || motion.matches || document.hidden;
    if (!isHome) return;
    controls.hidden = images.length < 2 || motion.matches;
    toggle.textContent = paused ? 'Play' : 'Pause';
    toggle.setAttribute('aria-label', paused ? 'Play image carousel' : 'Pause image carousel');
    toggle.setAttribute('aria-pressed', String(paused));
    if (!stopped && images.length > 1) {
      timer = setInterval(() => {
        show(images[(images.indexOf(active) + 1) % images.length]);
      }, 8500);
    }
  }

  function selectPreview(link) {
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(() => {
      if (!nav.classList.contains('open')) return;
      preview = slides.has(link.dataset.preview) ? link.dataset.preview : (link.dataset.fallback || link.dataset.preview);
      schedule();
      show(preview);
    }, motion.matches ? 0 : 140);
  }

  nav.querySelectorAll('[data-preview]').forEach(link => {
    link.addEventListener('pointerenter', () => selectPreview(link));
    link.addEventListener('focus', () => {
      if (link.matches(':focus-visible')) selectPreview(link);
    });
  });
  new MutationObserver(() => {
    if (!nav.classList.contains('open')) {
      clearTimeout(hoverTimer);
      preview = null;
      schedule();
    }
  }).observe(nav, {attributes: true, attributeFilter: ['class']});

  if (toggle) toggle.addEventListener('click', () => { paused = !paused; schedule(); });
  motion.addEventListener('change', schedule);
  document.addEventListener('visibilitychange', schedule);

  Promise.all(layers.map(preload)).then(results => {
    images = carouselKeys.filter(key => results.includes(key));
    if (!images.length) return;
    const current = nav.querySelector('[aria-current=page]');
    const initial = !isHome && current ? (slides.has(current.dataset.preview) ? current.dataset.preview : current.dataset.fallback) : images[0];
    show(preview && slides.has(preview) ? preview : (initial || images[0]));
    schedule();
  });
})();
