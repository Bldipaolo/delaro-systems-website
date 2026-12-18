// The four folds share a nose and rotate together around the paper's spine.
(() => {
  const canvas = document.querySelector('.flight');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const pause = document.querySelector('.invitation .pause');
  const form = document.querySelector('[data-contact-form]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const still = () => reduced.matches || navigator.connection?.saveData;
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const ease = (t) => t * t * (3 - 2 * t);
  const clamp = (t) => Math.max(0, Math.min(t, 1));
  function path(points, colour, width) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(...points[i]);
    if (width) {
      ctx.lineWidth = width;
      ctx.strokeStyle = colour;
      ctx.stroke();
    } else {
      ctx.fillStyle = colour;
      ctx.fill();
    }
  }

  function fold(tip, a, b, count, stops, shine) {
    const base = ctx.createLinearGradient(...a, ...b);
    stops.forEach(([at, color]) => base.addColorStop(at, color));
    path([a, tip, b], base);
    // Fine incisions run toward the point like the fins on the homepage.
    const middle = mix(a, b, 0.5);
    const light = ctx.createLinearGradient(...middle, ...tip);
    light.addColorStop(0, '#03142480');
    light.addColorStop(clamp(shine - 0.16), '#09546714');
    light.addColorStop(shine, '#a1fff065');
    light.addColorStop(clamp(shine + 0.18), '#0d394805');
    light.addColorStop(1, '#d1fffba6');
    path([a, tip, b], light);
    // Keep each ridge fixed to the paper even as the projected fold changes width.
    for (let i = 1; i < count; i++) {
      const source = mix(a, b, i / count);
      path([source, mix(source, tip, 0.9)], i % 4 ? '#00182252' : '#abfff34d', 0.7);
    }
    path([a, b, tip, a], '#aafff0ac', 1);
    path([mix(a, b, 0.02), tip], '#d6fffa8c', 1.35);
    path([mix(a, b, 0.99), tip], '#08313be0', 1.4);
  }

  function wake(end, bank, progress) {
    const strength = ctx.globalAlpha;
    const ink = ctx.createLinearGradient(0, 0, Math.max(1, end[0]), 0);
    ink.addColorStop(0, '#21948f30');
    ink.addColorStop(0.57, '#42bfbc92');
    ink.addColorStop(1, '#adfff7');
    ctx.save();
    for (let i = 0; i <= 22; i++) {
      const t = i / 22;
      ctx.beginPath();
      ctx.moveTo(-26, 148 + t * 76);
      ctx.bezierCurveTo(98, 102 + t * 64, 238, 343 - t * 61, ...end);
      ctx.strokeStyle = ink;
      ctx.lineWidth = i === 10 ? 1.65 : 0.85;
      ctx.globalAlpha = strength * (i === 10 ? 0.92 : 0.15 + 0.38 * t);
      ctx.stroke();
    }
    ctx.lineWidth = 1;
    ctx.globalAlpha = strength * 0.72;
    ctx.beginPath();
    ctx.moveTo(-18, 274);
    ctx.bezierCurveTo(142, 345, 161, 174 + bank * 38, ...end);
    ctx.setLineDash([4, 7]);
    ctx.lineDashOffset = -progress * 44;
    ctx.stroke();
    ctx.restore();
  }

  function draw(t, bank, send, animate = true) {
    const entry = 1 - Math.pow(1 - clamp(t / 1.45), 4);
    const settle = Math.sin(t * 2.65) * Math.pow(1 - clamp(t / 4.8), 2);
    const launch = clamp(send / 0.86) ** 2;
    // Fade the glide in under the last part of the entrance, with the wings
    // following the nose slightly later. The wake shares the same moving anchor.
    const glide = animate ? ease(clamp(t / 2.1)) * (1 - launch) : 0;
    const phase = t * ((2 * Math.PI) / 5.8);
    const lift = glide * Math.sin(phase);
    const sway = glide * Math.sin(phase - 1.1);
    const pitch = 0.49 + lift * 0.014 + bank * 0.06 + settle * 0.025 + launch * 0.14;
    const tilt = 0.64 + sway * 0.032 + bank * 0.22 - 0.34 * (1 - entry) + settle * 0.07;
    const tip = [
      583 + sway * 4 - 172 * (1 - entry) + bank * 13 + launch * 465,
      40 - lift * 7 + 38 * (1 - entry) - bank * 13 - 7 * settle - launch * 315,
    ];
    function project(x, y, z) {
      const depth = y * Math.cos(tilt) + z * Math.sin(tilt);
      const scale = 1 / (1 - depth / 1500);
      const v = y * Math.sin(tilt) - z * Math.cos(tilt);
      return [
        tip[0] + scale * (x * Math.cos(pitch) + v * Math.sin(pitch)),
        tip[1] + scale * (v * Math.cos(pitch) - x * Math.sin(pitch)),
      ];
    }
    const port = project(-370, -195, 0);
    const left = project(-306, -28, 0);
    const keel = project(-337, 0, -104);
    const right = project(-288, 28, 0);
    const starboard = project(-287, 190, 0);
    ctx.clearRect(0, 0, 660, 330);
    ctx.save();
    ctx.globalAlpha = entry * (1 - ease(clamp((launch - 0.27) / 0.73)));
    const shine = 0.56 + 0.04 * sway - 0.23 * bank + 0.12 * settle - 0.24 * (1 - entry);
    wake(mix(left, right, 0.47), bank, entry + launch + (animate ? t * 0.22 : 0));
    fold(
      tip,
      port,
      left,
      24,
      [
        [0, '#bffdf0'],
        [0.05, '#46d3c5'],
        [0.5, '#137884'],
        [1, '#052030'],
      ],
      shine,
    );
    fold(
      tip,
      left,
      keel,
      25,
      [
        [0, '#143643'],
        [0.66, '#09202e'],
        [1, '#30a898'],
      ],
      shine + 0.09,
    );
    fold(
      tip,
      keel,
      right,
      18,
      [
        [0, '#8ce1dc'],
        [0.14, '#207378'],
        [1, '#041422'],
      ],
      shine - 0.08,
    );
    fold(
      tip,
      right,
      starboard,
      29,
      [
        [0, '#bbfbf3'],
        [0.08, '#46cabb'],
        [0.39, '#145864'],
        [0.8, '#09303e'],
        [1, '#178284'],
      ],
      shine,
    );
    path([right, tip], '#defffb', 1.65);
    ctx.restore();
  }

  let visible = false,
    paused = false,
    frame = 0,
    last = 0,
    elapsed = 0,
    bank = 0,
    target = 0,
    send = null;
  function schedule() {
    if (!frame && visible && !document.hidden) frame = requestAnimationFrame(render);
  }
  function render(now) {
    frame = 0;
    if (!visible || document.hidden) return;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    if (still()) {
      pause.hidden = true;
      elapsed = 5;
      send = null;
      bank = 0;
      draw(5, 0, 0, false);
      return;
    }
    if (pause.hidden) pause.hidden = false;
    if (paused) {
      draw(elapsed, bank, send ?? 0);
      return;
    }
    elapsed += dt;
    bank += (target - bank) * (1 - Math.exp(-dt * 6));
    if (Math.abs(bank - target) < 0.001) bank = target;
    if (send !== null) {
      send += dt;
      if (send > 1) {
        send = null;
        elapsed = 0;
      }
    }
    draw(elapsed, bank, send ?? 0);
    schedule();
  }
  new ResizeObserver(() => {
    // Supersample fine strokes on low-density displays.
    const width = Math.min(1980, Math.round((canvas.clientWidth * Math.max(2, devicePixelRatio)) / 2) * 2);
    if (!width || canvas.width === width) return;
    canvas.width = width;
    canvas.height = width / 2;
    ctx.setTransform(width / 660, 0, 0, width / 660, 0, 0);
    schedule();
  }).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    last = 0;
    schedule();
  }).observe(canvas);
  function restartClock() {
    last = 0;
    schedule();
  }
  pause.addEventListener('click', () => {
    paused = !paused;
    pause.parentElement.classList.toggle('paused', paused);
    pause.setAttribute('aria-label', paused ? 'Resume animation' : 'Pause animation');
    pause.querySelector('path').setAttribute('d', paused ? 'M4 2L13 8 4 14Z' : 'M5 3v10M11 3v10');
    restartClock();
  });
  reduced.addEventListener('change', restartClock);
  navigator.connection?.addEventListener('change', restartClock);
  document.addEventListener('visibilitychange', restartClock);
  form.addEventListener('focusin', (event) => {
    target = { name: -0.46, email: 0.25, company: -0.1, challenge: 0.68 }[event.target.name] ?? 0;
    schedule();
  });
  form.addEventListener('focusout', () => {
    target = 0;
    schedule();
  });
  form.addEventListener('inquiry-delivered', () => {
    if (!visible || paused || still()) return;
    send = 0;
    schedule();
  });
})();
