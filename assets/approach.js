// Each knot is a real link. Draw the filaments through the links' centers so
// the reading position, artwork and native fragment navigation agree.
(() => {
  const guide = document.querySelector('.guide');
  const rail = guide.querySelector('.rail');
  const flow = rail.querySelector('.flow');
  const toggle = flow.querySelector('.motion-toggle');
  const canvas = flow.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const links = [...rail.querySelectorAll('a')];
  const sections = links.map((link) => document.querySelector(link.hash));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (value) => Math.max(0, Math.min(1, value));
  // Ease only the tips to keep the glass inside the drawing area, even
  // when the pointer opens a fold on a narrow screen.
  const rollOff = (n) => {
    const excess = Math.abs(n) - 0.66;
    return excess <= 0 ? n : Math.sign(n) * (0.66 + excess / (1 + excess * 3.8));
  };
  const tau = Math.PI * 2;
  let width, height, pitch, first, travel, pin, anchors, end;
  let scheduled = false,
    active = -1,
    over = -1,
    focus = 0,
    emphasis = 0,
    elapsed = 0,
    paused = false,
    lastLift = -1,
    previous = 0;
  const strands = [];

  function measure() {
    const box = canvas.getBoundingClientRect();
    width = box.width;
    height = box.height;
    const scale = Math.min(2, devicePixelRatio || 1);
    if (ctx) {
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
    }
    const dock = rail.offsetHeight;
    travel = flow.offsetHeight - dock;
    const top = parseFloat(getComputedStyle(rail).top);
    pin = guide.getBoundingClientRect().top + scrollY - top;
    anchors = sections.map((section) => section.getBoundingClientRect().top + scrollY - top - dock);
    end = anchors.at(-1) + sections.at(-1).offsetHeight;
    const center = (link) => {
      const box = link.getBoundingClientRect();
      return box.left + box.width / 2;
    };
    first = center(links[0]);
    pitch = center(links[1]) - first;
    strands.length = 0;
    // Precompute the profile of each span. A different twist at each knot
    // gives the ribbon a continuous front edge and a receding back edge.
    for (let x = 0; x < width + 4; x += width < 650 ? 1.75 : 3.25) {
      const u = (x - first) / pitch;
      const arc = Math.sin(Math.PI * u);
      strands.push({
        x,
        u,
        arc,
        bend: Math.sin(tau * u + 0.7) * 0.16 + Math.cos(Math.PI * u * 0.74 - 0.85) * 0.29,
        twist: Math.PI * (u * 0.93 + 0.16 * Math.sin(tau * u)),
        taper: 0.72 + 0.22 * Math.cos(Math.PI * u + 0.8),
      });
    }
    schedule();
  }

  function trace(progress, fold, phase, highlight, pass, spread) {
    const head = first + progress * pitch;
    const y = height / 2;
    const span = (height - fold * travel) * 0.45;
    const count = width < 620 ? 23 : 43;
    ctx.clearRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'source-over';
    const wash = ctx.createRadialGradient(
      head,
      y,
      0,
      head,
      y,
      Math.min(pitch * 0.78, (height - fold * travel) * 0.48),
    );
    wash.addColorStop(0, 'rgba(63,221,200,.17)');
    wash.addColorStop(1, 'rgba(56,195,200,0)');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'lighter';
    const field = ctx.createLinearGradient(0, 0, width, 0);
    for (let x = 0; x <= 64; x++) {
      const u = ((width * x) / 64 - first) / pitch;
      const range = Math.abs(u - highlight);
      const shine = Math.exp(-range * range * 18);
      const tracked = clamp((progress - u) * 5 + 0.25);
      const sweep = spread * Math.exp(-((u - pass) ** 2) * 8);
      const lit = clamp(0.34 + tracked * 0.31 + shine * 0.5 + 0.44 * sweep + 0.14 * Math.sin(4 * u + phase));
      field.addColorStop(
        x / 64,
        'rgb(' +
          Math.round(23 + 110 * lit) +
          ' ' +
          Math.round(90 + 162 * lit) +
          ' ' +
          Math.round(100 + 128 * lit) +
          ')',
      );
    }
    ctx.strokeStyle = field;
    const drift = phase + progress * 1.38;
    // Form a flattened helix around the centerline. Collapse it into a slim
    // reading trace as the heading passes under the site navigation.
    for (const point of strands) {
      const { arc, u, bend, twist, taper } = point;
      const ripple = emphasis * Math.exp(-((u - focus) ** 2) * 2);
      const swing = drift + 0.36 * Math.sin(u * 2.6 + drift) + ripple * 0.74;
      const radius = arc;
      point.center = radius * (0.17 + 0.35 * Math.cos(twist * 0.62 - drift) + bend) * (0.87 - 0.64 * fold);
      point.fan = radius * taper * (0.8 + 0.14 * ripple) * Math.cos(twist * 0.7 + swing);
      point.depth = radius * (0.34 - 0.17 * fold) * Math.sin(twist * 1.2 + swing);
    }
    for (let i = 0; i < count; i++) {
      const v = (i / (count - 1)) * 2 - 1;
      const bank = Math.sin(v * Math.PI * 0.88 + drift * 0.65);
      const sheen = (Math.cos(v * 5.4 + phase * 1.7) + 1) / 2;
      ctx.lineWidth = i === 0 || i === count - 1 ? 1.4 : 0.86;
      ctx.globalAlpha = (0.22 + 0.32 * sheen + 0.18 * v * v) * (1 - 0.62 * fold);
      ctx.beginPath();
      for (const p of strands) {
        ctx.lineTo(p.x, y + span * rollOff(p.center + p.fan * v + p.depth * bank));
      }
      ctx.stroke();
    }
    if (fold > 0) {
      ctx.globalAlpha = 0.42 * fold;
      ctx.fillStyle = '#75e5d8';
      ctx.fillRect(first, y - 0.5, head - first, 1);
      ctx.globalAlpha = fold;
      ctx.beginPath();
      ctx.arc(head, y, 3.1, 0, tau);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  function paint(now) {
    scheduled = false;
    if (!width || document.hidden) return;
    const scroll = scrollY;
    const delta = Math.min(48, now - previous);
    previous = now;
    const fold = travel > 0 ? clamp((scroll - pin) / travel) : 1;
    // Linear contraction keeps the baseline of the labels attached to the
    // first stage and avoids repositioning the articles on scroll.
    const lift = fold * travel;
    if (lift !== lastLift) {
      lastLift = lift;
      rail.style.setProperty('--lift', lift + 'px');
    }
    const still = reduced.matches;
    const expanded = !still && fold < 1;
    const hideToggle = !expanded;
    if (toggle.hidden !== hideToggle) toggle.hidden = hideToggle;
    let progress = 0;
    for (let i = 1; i < anchors.length; i++) {
      progress += clamp((scroll - anchors[i - 1]) / (anchors[i] - anchors[i - 1]));
    }
    const next = Math.round(progress);
    if (active !== next) {
      active = next;
      links.forEach((link, i) => {
        if (i === active) link.setAttribute('aria-current', 'step');
        else link.removeAttribute('aria-current');
      });
    }
    if (!ctx || scroll > end) return;
    // Only the expanded artwork owns a clock. Pinning the ribbon returns
    // control to scroll position, independent of time spent on the page.
    const playing = expanded && !paused && pin - scroll < innerHeight;
    if (playing) elapsed += delta;
    const intro = clamp(elapsed / 4100);
    const target = over >= 0 && !still ? 1 : 0;
    const ease = 1 - Math.exp(-delta / 94);
    if (target) focus += (over - focus) * ease;
    emphasis += (target - emphasis) * ease;
    const position = still ? active : progress;
    // Let the filaments flex between fixed link centers. Two slow waves
    // keep the folds moving after the initial light sweep has passed.
    const seconds = elapsed / 1000;
    const idle = 0.88 * Math.sin(seconds * 0.54) + 0.36 * Math.sin(seconds * 0.93);
    const phase = still
      ? 0
      : 1.5 +
        (idle - 1.5 * (1 - intro) ** 3) * (1 - fold) +
        clamp(scroll / Math.max(pin, 1)) * 0.86 +
        fold * 1.4;
    const highlight = position + emphasis * (focus - position);
    trace(position, fold, phase, highlight, 5.4 * intro - 1.2, 1 - fold);
    if (playing || Math.abs(target - emphasis) > 0.002 || (target && Math.abs(focus - over) > 0.002))
      schedule();
  }
  function schedule() {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(paint);
    }
  }
  links.forEach((link, index) => {
    const enter = () => {
      if (emphasis < 0.002) focus = index;
      over = index;
      schedule();
    };
    const leave = () => {
      over = -1;
      schedule();
    };
    link.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'mouse') enter();
    });
    link.addEventListener('pointerleave', leave);
    link.addEventListener('focus', enter);
    link.addEventListener('blur', leave);
  });
  // Reveal each question and each thought once. Only stagger lines that
  // enter together (a stage jump or a fast scroll), never queue the page.
  if ('IntersectionObserver' in window && !reduced.matches) {
    const parts = guide.querySelectorAll('.steps h2, .account p');
    // Start slightly inside the viewport, even on a slow trackpad scroll.
    const inset = Math.min(120, Math.round(innerHeight * 0.13));
    const reader = new IntersectionObserver(
      (entries) => {
        let index = 0;
        for (const { target, isIntersecting } of entries) {
          if (!isIntersecting) continue;
          reader.unobserve(target);
          target.classList.remove('waiting');
          if (reduced.matches) continue;
          target.style.setProperty('--wait', Math.min(index++, 4) * 70 + 'ms');
          target.classList.add('arriving');
        }
      },
      { rootMargin: '0px 0px -' + inset + 'px 0px' },
    );
    parts.forEach((part) => {
      reader.observe(part);
      part.classList.add('waiting');
    });
    reduced.addEventListener(
      'change',
      () => {
        reader.disconnect();
        parts.forEach((part) => part.classList.remove('waiting', 'arriving'));
      },
      { once: true },
    );
  }

  if (!ctx) return;
  toggle.addEventListener('click', () => {
    paused = !paused;
    toggle.classList.toggle('paused', paused);
    toggle.setAttribute('aria-label', paused ? 'Play ribbon animation' : 'Pause ribbon animation');
    schedule();
  });
  rail.classList.add('ready');
  measure();
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', measure);
  addEventListener('pageshow', measure);
  reduced.addEventListener('change', measure);
  document.addEventListener('visibilitychange', schedule);
  const sizes = new ResizeObserver(measure);
  for (const el of [guide, document.querySelector('.split-title'), ...sections]) sizes.observe(el);
})();
