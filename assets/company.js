(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const still = () => reduced.matches || navigator.connection?.saveData;

  // Reveal in reading order, leaving native links, disclosures and scroll
  // positions intact. Nothing relies on a script to become readable.
  if (!still() && 'IntersectionObserver' in window) {
    const entrances = new IntersectionObserver(
      (entries) => {
        let previous,
          delay = 0;
        for (const { target, isIntersecting, boundingClientRect } of entries) {
          if (!isIntersecting) continue;
          entrances.unobserve(target);
          target.classList.remove('upcoming');
          if (still() || boundingClientRect.top < 0 || target.matches(':focus-within')) continue;
          const section = target.closest('section, footer');
          delay = previous === section ? Math.min(delay + 75, 300) : 0;
          previous = section;
          target.style.setProperty('--delay', delay + 'ms');
          target.classList.add('entering');
        }
      },
      { rootMargin: '0px 0px -' + Math.min(90, Math.round(innerHeight * 0.09)) + 'px 0px' },
    );
    document
      .querySelectorAll(
        '.reason h2, .reason p, .reason .inline, .question h2, .question p, .principles article, .faq h2, .faq details, .finish',
      )
      .forEach((el) => {
        entrances.observe(el);
        el.classList.add('upcoming');
      });
    reduced.addEventListener(
      'change',
      () => {
        entrances.disconnect();
        document
          .querySelectorAll('.upcoming,.entering')
          .forEach((el) => el.classList.remove('upcoming', 'entering'));
      },
      { once: true },
    );
  }

  const canvas = document.querySelector('.imprint');
  const context = canvas.getContext('2d');
  if (!context) return;
  const hero = canvas.closest('.conviction');
  const toggle = hero.querySelector('.pause');
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));

  // Bend concentric arches into a loop with a return toward the heel.
  // Crop in the finger's local coordinates before tilting the whole print.
  const ridges = [];
  for (let i = 0; i < 55; i++) {
    const r = 4.2 + 6.75 * i;
    const points = [];
    const crown = Math.PI * r;
    let start = true;
    for (let d = -240; d <= crown + 240; d += 2.7) {
      const a = Math.PI * clamp(d / crown);
      const tail = Math.max(0, -d, d - crown);
      let x = -r * Math.cos(a) - 0.0039 * tail * tail;
      let y = -38 + tail - r * 0.94 * Math.sin(a);
      x += 7 * Math.sin(y / 36 + x / 67) + 0.07 * y;
      y += 6 * Math.sin(x / 49 - y / 62) + 0.08 * x;
      const radius = Math.hypot(x / (150 + 0.04 * y), y / 188);
      if (radius > 1.01) {
        start = true;
        continue;
      }
      points.push({ x: 0.955 * x - 0.296 * y, y: 0.296 * x + 0.955 * y, start });
      start = false;
    }
    if (points.length < 4) continue;
    // Fine breaks give neighboring ridges distinct endpoints.
    const cut =
      i % 4 === 1 || i % 7 === 2 ? Math.floor(points.length * (0.5 + 0.34 * Math.sin(i * 31.1))) : -10;
    // Cache the path once. A growing dash travels outwards in both
    // directions along each ridge without pulling it across its neighbors.
    let path, length;
    const saveSegment = () => {
      if (length > 0) ridges.push({ path, length, seed: i * 1.76, level: i / 54 });
    };
    points.forEach(({ x, y, start }, j) => {
      if (j >= cut && j < cut + 4) return;
      if (start || j === cut + 4) {
        saveSegment();
        length = 0;
        path = new Path2D();
        path.moveTo(x, y);
      } else {
        length += Math.hypot(x - points[j - 1].x, y - points[j - 1].y);
        path.lineTo(x, y);
      }
    });
    saveSegment();
  }

  let scroll = 0,
    width,
    height,
    scale,
    visible = false,
    paused = false,
    frame = 0,
    last = 0,
    time = 0;
  function schedule() {
    if (!frame && visible && !document.hidden) frame = requestAnimationFrame(render);
  }
  function render(now) {
    frame = 0;
    if (!visible || document.hidden || !width) return;
    const moving = !still() && !paused;
    if (moving && last) time += Math.min(48, now - last) / 1000;
    last = now;
    const t = still() ? 3.4 : time;
    if (still()) scroll = 0;
    else if (!paused) scroll = smooth((scrollY / hero.offsetHeight - 0.04) / 0.92);
    const settle = smooth(t / 2.35);
    const size = scale * (0.96 + settle * 0.04 - scroll * 0.045);
    context.clearRect(0, 0, width, height);
    context.save();
    context.translate(width / 2, height / 2);
    context.scale(size, size);
    context.translate(0, 2.6 * Math.sin(t * 0.86) - 20 * scroll);
    context.rotate(0.012 * Math.sin(t * 0.65) - 0.036 * (1 - settle));
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.globalCompositeOperation = 'lighter';

    // One continuous reflection carries the entrance into the idle motion.
    const light = 125 * Math.sin(t * 0.73 - 1.3);
    const rim = context.createLinearGradient(light - 220, -140, light + 220, 140);
    for (const [pos, color] of [
      [0, '#267380'],
      [0.28, '#44c7bd'],
      [0.44, '#95fff0'],
      [0.54, '#b9fff3'],
      [0.78, '#3aafa7'],
      [1, '#205a6b'],
    ]) {
      rim.addColorStop(pos, color);
    }
    context.strokeStyle = rim;
    for (const { path, length, seed, level } of ridges) {
      const delay = 0.9 * level + 0.07 * Math.sin(seed);
      const ink = smooth((t + 0.26 - delay) / 1.62);
      const extent = ink * (1 - scroll * scroll);
      const opacity =
        (1 - scroll) * (0.52 + 0.14 * Math.sin(seed * 2.2 + t) + 0.19 * Math.cos(level * 11 - 4.62 - t));
      context.lineWidth = 2.28 + 0.44 * Math.sin(seed);
      // A faint underlying impression makes the first frame legible.
      if (extent < 1) {
        context.setLineDash([]);
        context.globalAlpha = opacity * (1 - extent) * 0.16;
        context.stroke(path);
        if (!extent) continue;
        const start = length * (0.46 + 0.09 * Math.sin(seed)) * (1 - extent);
        context.setLineDash([length * extent, length + 1]);
        context.lineDashOffset = -start;
      } else {
        context.setLineDash([]);
      }
      context.globalAlpha = opacity * smooth(extent * 6);
      context.stroke(path);
      context.globalAlpha *= 0.13;
      context.lineWidth *= 2.85;
      context.stroke(path);
    }
    context.restore();
    // At the story anchor the last pixels are behind the fixed navigation.
    // Stop there and let the next native scroll wake the drawing.
    if (moving && scroll < 1) schedule();
  }
  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    scale = Math.min(width / 540, height / 460);
    schedule();
  }
  function settings() {
    if (reduced.matches) time = Math.max(2.7, time);
    toggle.hidden = still();
    schedule();
  }
  toggle.addEventListener('click', () => {
    paused = !paused;
    last = 0;
    hero.classList.toggle('paused', paused);
    toggle.setAttribute('aria-label', paused ? 'Resume animation' : 'Pause animation');
    schedule();
  });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    last = 0;
    schedule();
  }).observe(canvas);
  new ResizeObserver(resize).observe(canvas);
  addEventListener(
    'scroll',
    () => {
      if (!paused && !still() && scrollY < hero.offsetHeight) schedule();
    },
    { passive: true },
  );
  document.addEventListener('visibilitychange', schedule);
  reduced.addEventListener('change', settings);
  settings();
  resize();
})();
