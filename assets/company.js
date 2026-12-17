// An original procedural print. Each ridge unfolds from the same horizontal
// plane, then returns to it as the visitor scrolls into the company story.
(() => {
  const canvas = document.querySelector('.imprint');
  const context = canvas.getContext('2d');
  if (!context) return;
  const hero = canvas.closest('.conviction');
  const toggle = hero.querySelector('.pause');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const still = () => reduced.matches || navigator.connection?.saveData;
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
  const tau = Math.PI * 2;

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
      const z = Math.sqrt(Math.max(0, 1 - radius * radius));
      points.push({ x: 0.955 * x - 0.296 * y, y: 0.296 * x + 0.955 * y, z, start });
      start = false;
    }
    if (points.length < 4) continue;
    // Fine breaks give neighboring ridges distinct endpoints.
    const cut =
      i % 4 === 1 || i % 7 === 2 ? Math.floor(points.length * (0.5 + 0.34 * Math.sin(i * 31.1))) : -10;
    ridges.push({ points, cut, seed: i * 1.76, level: i / 54 - 0.42 });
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
    const breathe = Math.sin(t * 0.86);
    const tilt = 4 * Math.sin(t * 0.65);
    context.clearRect(0, 0, width, height);
    context.save();
    context.translate(width / 2, height / 2);
    context.scale(scale, scale);
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.globalCompositeOperation = 'lighter';

    // A moving band of reflected light crosses the relief, with no scanning
    // line, bitmap, pointer data or device input.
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
    for (const { points, cut, seed, level } of ridges) {
      const enter = still() ? 1 : 1 - (1 - clamp((t - 0.38 * (level + 0.42)) / 2.25)) ** 4;
      const fold = enter * (1 - scroll);
      const wave = Math.sin(t * 1.3 + seed);
      context.beginPath();
      for (let j = 0; j < points.length; j++) {
        const p = points[j];
        const u = j / (points.length - 1);
        const spread = (((u - 0.5) * width) / scale) * 1.08;
        const strand = level * 55 + Math.sin(u * tau + t + level * 3) * 18;
        const x = spread * (1 - fold) + (p.x + p.z * tilt + wave * 0.55) * fold;
        const y = strand * (1 - fold) + (p.y + p.z * breathe * 5) * fold;
        if (p.start || (j >= cut && j < cut + 5)) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
      const strength = 0.6 + 0.16 * Math.sin(seed * 2.2 + t) + 0.22 * Math.cos(level * 11 - t);
      context.globalAlpha = (0.09 + 0.77 * fold) * strength;
      context.lineWidth = 1.1 + fold * (1.18 + 0.44 * Math.sin(seed));
      context.stroke();
      context.globalAlpha *= 0.13;
      context.lineWidth *= 2.85;
      context.stroke();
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
