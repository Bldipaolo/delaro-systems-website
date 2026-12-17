// Small, self-contained motion studies for the six examples in the capability guide.
// Coordinates are in a 320 × 200 drawing plane, independent of screen density.
(() => {
  const root = document.querySelector('.explorer');
  if (!root || !('IntersectionObserver' in window) || !('ResizeObserver' in window)) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const tau = 2 * Math.PI;
  const ice = '#c8fff6';
  const mint = '#68efdb';
  const steel = '#509596';
  const dark = '#0c202c';
  const clamp = (n) => Math.max(0, Math.min(1, n));
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = (x) => (1 - Math.cos(Math.PI * clamp(x))) / 2;
  let c;

  function gradient(x, y, w, h, ...stops) {
    const g = c.createLinearGradient(x, y, x + w, y + h);
    stops.forEach((color, i) => g.addColorStop(i / (stops.length - 1), color));
    return g;
  }
  function group(x, y, draw, opacity = 1) {
    c.save();
    c.translate(x, y);
    c.globalAlpha *= clamp(opacity);
    draw();
    c.restore();
  }
  function finish(stroke, fill, width = 1.2) {
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.lineWidth = width;
      c.strokeStyle = stroke;
      c.stroke();
    }
  }
  function line(stroke, width, ...xy) {
    c.beginPath();
    c.moveTo(xy[0], xy[1]);
    for (let i = 2; i < xy.length; i += 2) c.lineTo(xy[i], xy[i + 1]);
    finish(stroke, null, width);
  }
  function rect(x, y, w, h, r, stroke, fill, width) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    finish(stroke, fill, width);
  }
  function glass(w, h, lit = false) {
    const rim = gradient(0, 0, w, h, steel, lit ? ice : '#8dddce', '#2e6971', lit ? mint : steel);
    const surface = gradient(0, 0, w, h, lit ? '#327673e8' : '#1a454eee', '#0c2632ee', '#133a45ef');
    rect(0, 0, w, h, 6, rim, surface, 1.35);
  }
  function spot(x, y, r = 3) {
    const pool = c.createRadialGradient(x, y, 0, x, y, r * 4.5);
    pool.addColorStop(0, '#59ffdc6b');
    pool.addColorStop(1, '#59ffdc00');
    c.fillStyle = pool;
    c.fillRect(x - r * 4.5, y - r * 4.5, r * 9, r * 9);
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    finish(null, ice);
  }

  // Process redesign. A single request passes between desks. On inspection
  // the middle desk moves into line, shortening the route between owners.
  function process(t, open) {
    const cycle = (t / 6 + 0.17) % 1;
    const stations = [
      [48, 118],
      [160, 62 + 53 * open],
      [272, 118],
    ];
    const step = cycle < 0.5 ? 0 : 1;
    const f = ease((((cycle * 2) % 1) - 0.09) / 0.8);
    const [x0, y0] = stations[step],
      [x1, y1] = stations[step + 1];
    const x = mix(x0, x1, f);
    const y = mix(y0, y1, f) - 4 * f * (1 - f) * (36 - 20 * open);
    for (let i = 0; i < 2; i++) {
      const [ax, ay] = stations[i],
        [bx, by] = stations[i + 1];
      for (let j = -5; j <= 5; j++) {
        const lift = 36 - 20 * open + j * 1.8;
        c.beginPath();
        c.moveTo(ax, ay);
        c.quadraticCurveTo(ax + 56, (ay + by) / 2 - lift * 2, bx, by);
        finish(!j ? mint : '#4bd4c649', null, !j ? 1.45 : 0.85);
      }
    }
    for (const [sx, sy] of stations) {
      const near = clamp(1 - Math.abs(x - sx) / 74);
      for (let i = 7; i >= 0; i--)
        group(
          sx,
          sy + i * 3.3,
          () => {
            c.transform(0.82, 0.39, -0.82, 0.39, 0, 0);
            c.translate(-27, -27);
            if (i) rect(0, 0, 54, 54, 6, '#47928e', dark, 1);
            else {
              glass(54, 54, near > 0.4);
              rect(9, 9, 36, 36, 3, steel);
            }
          },
          1 - i * 0.084,
        );
    }
    group(
      x,
      y - 10,
      () => {
        c.transform(0.82, 0.39, -0.82, 0.39, 0, 0);
        rect(-18, -21, 36, 42, 3, ice, '#58ccbb');
        for (let k = 0; k < 3; k++) line('#186968', 2, -10, k * 7 - 9, k === 2 ? 1 : 10, k * 7 - 9);
      },
      ease(cycle * 18) * ease((1 - cycle) * 18),
    );
    group(x, y - 32, () => spot(0, 0, 2.4), ease(cycle * 18) * ease((1 - cycle) * 18));
  }

  // Integration. Paired streams carry field changes in opposite directions.
  // The matching record in each store illuminates as a change is exchanged.
  function integration(t, open) {
    const spread = 10 * open;
    const left = 69 - spread,
      right = 251 + spread;
    for (const dir of [-1, 1]) {
      const f = (t / 3.8 + (dir > 0 ? 0.09 : 0.6)) % 1;
      const at = (u, k) =>
        100 +
        dir *
          (22 +
            Math.sin(Math.PI * u) * (12 + open * 18 + k * 2.4) +
            4 * Math.sin(t * 1.6 + u * tau) * Math.sin(u * Math.PI));
      for (let k = -4; k <= 4; k++) {
        c.beginPath();
        for (let j = 0; j <= 48; j++) c.lineTo(mix(left, right, j / 48), at(j / 48, k));
        finish(k ? '#50d6cb54' : mint, null, k ? 0.9 : 1.65);
      }
      const u = dir > 0 ? f : 1 - f;
      spot(mix(left, right, u), at(u, 0), 3.4);
    }
    for (const x of [left, right])
      group(x, 0, () => {
        const fill = gradient(-46, 0, 92, 0, '#0e2c36', '#21555a', '#133040', '#0b1e2b');
        const rim = gradient(-46, 0, 92, 0, steel, mint, steel);
        for (let k = 3; k >= 0; k--) {
          const y = 53 + k * 23 + (k - 1.5) * open * 5;
          c.beginPath();
          c.ellipse(0, y, 46, 16, 0, Math.PI, tau);
          c.lineTo(46, y + 21);
          c.ellipse(0, y + 21, 46, 16, 0, 0, Math.PI);
          c.closePath();
          finish(rim, fill);
          for (let i = 1; i <= 4; i++) {
            c.beginPath();
            c.ellipse(0, y + 4 * i, 46, 16, 0, 0, Math.PI);
            finish('#80ddc84d', null, 0.8);
          }
          c.beginPath();
          c.ellipse(0, y, 46, 16, 0, 0, tau);
          finish(rim, k ? dark : '#1e4b53');
          if (!k) {
            c.beginPath();
            c.ellipse(0, y, 34, 10, 0, 0, tau);
            finish(steel);
          }
          const light = 0.5 + 0.5 * Math.cos((t / 3.8) * tau - k * 1.55);
          line(light > 0.52 ? mint : steel, 2.2, -27, y + 23, -17, y + 25);
          group(0, 0, () => spot(15, y + 25, 2.7), light);
        }
      });
  }

  // Automation. Each order passes three checkpoints in sequence. Draw the
  // moving sheet between the rear and front edges of the inspection gates.
  function automation(t, open) {
    const pathY = (x) => 168 - 0.28 * x;
    const phase = (t / 5 + 0.28) % 1;
    const x = 41 + 238 * phase;
    const checks = [160 - 74 - 13 * open, 160, 160 + 74 + 13 * open];
    for (let k = -5; k <= 5; k++) {
      line(Math.abs(k) === 5 ? steel : '#35667277', 1, 20, pathY(20) + k * 4, 300, pathY(300) + k * 4);
    }
    for (const gx of checks) {
      const y = pathY(gx);
      for (let d = -5; d <= 5; d += 2.5)
        line(d === 5 ? mint : steel, 1, gx - 24 + d, y - 17, gx - 24 + d, y - 79, gx + 24 + d, y - 45);
    }
    group(
      x,
      pathY(x) - 7,
      () => {
        c.transform(1, -0.28, 0.65, 0.46, 0, 0);
        rect(-22, -29, 44, 58, 4, ice, '#57c6b6');
        for (let j = 0; j < 4; j++) line('#155962', 2, -13, -15 + j * 8, j === 3 ? 0 : 13, -15 + j * 8);
      },
      ease(phase * 8) * ease((1 - phase) * 8),
    );
    for (const gx of checks) {
      const y = pathY(gx);
      const check = clamp(1 - Math.abs(gx - x) / 55);
      for (let d = -5; d <= 5; d += 2.5)
        line(d === 5 ? mint : steel, 1.2, gx + 24 + d, y - 45, gx + 24 + d, y + 17);
      group(
        gx,
        y,
        () => {
          c.transform(1, 0.708, 0, 1, 0, 0);
          rect(-24, -62, 48, 62, 2, mint, gradient(0, -62, 0, 62, '#85fff969', '#6befdf11'));
          line(ice, 2, -22, -62 + 60 * clamp((x - gx + 55) / 110), 22, -62 + 60 * clamp((x - gx + 55) / 110));
        },
        check,
      );
      if (x > gx)
        group(
          gx,
          y - 84,
          () => line(mint, 2.6, -6, 0, -2, 4, 6, -5),
          ease((x - gx) / 12) * ease((1 - phase) * 8),
        );
    }
  }

  // AI support. Source material feeds a draft, which stays with a reviewer.
  // Opening the fan separates the references from the proposed wording.
  function judgment(t, open) {
    const phase = (t / 7 + 0.16) % 1;
    for (let i = 0; i < 3; i++) {
      const y = 100 + (i - 1) * (54 + 12 * open);
      const end = 79 + i * 18;
      const u = clamp(phase * 4 - i);
      const glow = Math.sin(u * Math.PI);
      for (let k = -3; k <= 3; k++) {
        c.beginPath();
        c.moveTo(88, y);
        c.bezierCurveTo(142, y + 4 * k, 145, end - 3 * k, 201, end);
        finish(!k ? mint : '#44e5cc49', null, 1);
      }
      if (glow > 0) {
        const bez = (a, b, d, e) =>
          (1 - u) ** 3 * a + 3 * (1 - u) ** 2 * u * b + 3 * (1 - u) * u * u * d + u ** 3 * e;
        spot(bez(88, 142, 145, 201), bez(y, y, end, end), 3 * glow + 0.1);
      }
      group(23, y - 20, () => {
        c.rotate((i - 1) * open * 0.09);
        glass(76, 40, glow > 0.15);
        line(glow > 0.15 ? ice : steel, 2.4, 12, 13, 55, 13);
        line(steel, 1.8, 12, 21, 64, 21);
        line(steel, 1.8, 12, 28, 41, 28);
      });
    }
    group(190 + open * 6, 31, () => {
      c.transform(1, -0.085, 0, 1, 0, 10);
      for (let i = 3; i > 0; i--) rect(-i * 3, i * 3, 100, 127, 6, steel, dark);
      glass(100, 127, true);
      line(mint, 3, 15, 18, 47, 18);
      for (let i = 0; i < 3; i++) {
        const length = [70, 62, 48][i];
        const y = 41 + 18 * i;
        line(steel, 1.4, 15, y, 15 + length, y);
        group(
          0,
          0,
          () => line(ice, 2.4, 15, y, 15 + length, y),
          ease(phase * 4 - i - 0.6) * ease((1 - phase) * 9),
        );
      }
      line(steel, 1, 15, 95, 85, 95);
      // Review remains open. No send or approval is implied.
      c.beginPath();
      c.arc(21, 110, 5, 0, tau);
      finish(mint);
      line(mint, 1.6, 35, 110, 71, 110);
    });
  }

  // Applications. A queue selection updates the record in the adjacent pane.
  function tools(t, open) {
    const cycle = t / 2.5;
    const selected = (Math.floor(cycle) + ease(((cycle % 1) - 0.7) / 0.3)) % 4;
    const spread = open * 16;
    const reveal = ease((cycle % 1) / 0.7);
    group(50, 57, () => {
      c.transform(1, -0.16, 0.09, 1, 0, 0);
      for (let i = 3; i > 0; i--)
        group(i * (4 + open * 3), i * (4 + open * 3), () => glass(210, 115), 1 - i * 0.15);
      glass(210, 115);
      for (let i = 0; i < 3; i++) rect(12 + i * 8, 9, 3, 3, 1.5, null, mint);
      line(steel, 1, 0, 21, 210, 21);
      group(-10 - spread, 19 - spread * 0.5, () => {
        glass(96, 101);
        for (let i = 0; i < 4; i++) {
          const y = 16 + i * 23;
          const distance = Math.abs(i - selected);
          const focus = clamp(1 - Math.min(distance, 4 - distance));
          group(0, y, () => rect(6, -9, 84, 19, 3, mint, '#286461'), focus);
          line(mint, 2, 14, y, 20, y);
          line('#7dd1c3', 1.8, 29, y, 77 - i * 5, y);
        }
      });
      group(98 + spread, 28 - spread, () => {
        glass(119, 82, true);
        line(mint, 2.7, 12, 15, 66, 15);
        for (let i = 0; i < 3; i++) {
          const y = 29 + i * 9;
          const end = 75 + 21 * Math.sin(i + (selected * Math.PI) / 2);
          line(steel, 1.8, 12, y, end, y);
          // Trace the selected record into the detail view, one field at a time.
          const read = clamp((cycle % 1) * 4.6 - i);
          group(
            0,
            0,
            () => line(ice, 1.8, 12, y, mix(12, end, read), y),
            1 - ease(((cycle % 1) - 0.68) / 0.32),
          );
        }
        rect(70, 60, 37, 11, 2, mint, '#2d6a68');
        spot(14, 65, 1.5 + 1.4 * reveal * (1 - ease(((cycle % 1) - 0.7) / 0.3)));
      });
    });
  }

  // Reporting. An inspection line pairs the trend with the source bars.
  // Heights are schematic. There are no results, values or client data here.
  function reporting(t, open, cursor) {
    const samples = [44, 66, 53, 90, 76, 63, 102, 129, 106, 138];
    const at = (i) => 160 + (i - 4.5) * (25 + open * 3);
    const idle = (1 - Math.cos(t * 0.85 + 0.9)) * 4.5;
    const scan = mix(idle, clamp((cursor.x - 34) / 252) * 9, cursor.weight);
    for (let i = 0; i < 5; i++) line('#47778166', 1, 21, 169 - i * 34, 299, 169 - i * 34);
    c.setLineDash([4, 5]);
    line('#84c3c2', 1, 21, 101, 299, 101);
    c.setLineDash([]);
    const points = [];
    samples.forEach((v, i) => {
      const selected = clamp(1 - Math.abs(scan - i));
      const x = at(i);
      const top = 169 - v;
      points.push(x, top);
      const bar = gradient(x, top, 0, v, '#2a827b', '#10303d');
      rect(x - 7, top + 9, 14, v - 9, 2, '#3e8786', bar);
      group(x, top, () => rect(-7, 9, 14, v - 9, 2, mint, '#50dbbc88'), selected);
    });
    line(mint, 2, ...points);
    const i = Math.min(8, Math.floor(scan));
    const y = 169 - mix(samples[i], samples[i + 1], scan - i);
    line(ice, 1.2, at(scan), 16, at(scan), 178);
    spot(at(scan), y, 4);
  }

  const drawings = { process, integration, automation, judgment, tools, reporting };
  const canvases = [...root.querySelectorAll('.study')];
  const contexts = canvases.map((canvas) => canvas.getContext('2d'));
  if (!contexts.every(Boolean)) return;
  const toggle = document.createElement('button');
  toggle.className = 'study-control';
  toggle.type = 'button';
  toggle.setAttribute('aria-label', 'Pause capability animation');
  const cursor = { x: 160, weight: 0 };
  let hoveringChart = false,
    touched = false;
  let active = -1,
    frame = 0,
    previous = 0,
    elapsed = 0,
    open = 0;
  let paused = false,
    visible = false,
    pointed = false;

  function schedule() {
    if (!frame && visible && !document.hidden) frame = requestAnimationFrame(draw);
  }
  function draw(now) {
    frame = 0;
    if (!visible || document.hidden || active < 0) return;
    const dt = Math.min(0.05, (now - previous) / 1000);
    previous = now;
    const moving = !reduced.matches && !paused;
    if (moving) elapsed += dt;
    if (moving) {
      const ease = 1 - Math.exp(-dt * 8);
      open += (Number(pointed) - open) * ease;
      cursor.weight += (Number(hoveringChart) - cursor.weight) * ease;
    }
    if (reduced.matches) open = cursor.weight = 0;
    paint();
    if (moving) schedule();
  }
  function paint() {
    const canvas = canvases[active];
    c = contexts[active];
    c.setTransform(canvas.width / 320, 0, 0, canvas.height / 200, 0, 0);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.clearRect(0, 0, 320, 200);
    drawings[canvas.closest('article').id](elapsed, open, cursor);
  }
  function resize() {
    if (active < 0) return;
    const canvas = canvases[active];
    const w = Math.round(canvas.clientWidth * Math.min(devicePixelRatio || 1, 3));
    if (w && w !== canvas.width) {
      canvas.width = w;
      canvas.height = Math.round((w * 200) / 320);
    }
    // Paint even when reduced motion or a rapid tab switch precedes the
    // visibility callback. Only the visible study runs a frame loop.
    paint();
  }
  function inspect() {
    const tab = root.querySelector('[aria-selected="true"]');
    const canvas = canvases[active];
    pointed =
      tab.matches(':focus-visible') ||
      (fine.matches && (tab.matches(':hover') || canvas.matches(':hover'))) ||
      touched;
    schedule();
  }
  const view = new IntersectionObserver((entries) => {
    for (const entry of entries) if (entry.target === canvases[active]) visible = entry.isIntersecting;
    schedule();
  });
  const sizes = new ResizeObserver(resize);
  function select() {
    const index = canvases.findIndex((canvas) => !canvas.closest('article').hidden);
    if (index < 0 || active === index) return;
    view.disconnect();
    sizes.disconnect();
    active = index;
    elapsed = open = previous = cursor.weight = 0;
    touched = hoveringChart = false;
    visible = false;
    const canvas = canvases[active];
    canvas.after(toggle);
    view.observe(canvas);
    sizes.observe(canvas);
    inspect();
    resize();
  }
  toggle.addEventListener('click', () => {
    paused = !paused;
    toggle.toggleAttribute('data-paused', paused);
    toggle.setAttribute('aria-label', paused ? 'Play capability animation' : 'Pause capability animation');
    schedule();
  });
  for (const el of root.querySelectorAll('.choices a, .study')) {
    for (const event of ['pointerenter', 'pointerleave', 'focus', 'blur'])
      el.addEventListener(event, inspect);
  }
  for (const canvas of canvases) {
    canvas.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'mouse') return;
      touched = true;
      inspect();
    });
    for (const event of ['pointerleave', 'pointerup', 'pointercancel']) {
      canvas.addEventListener(event, () => {
        touched = false;
        inspect();
      });
    }
  }
  const chart = root.querySelector('#reporting .study');
  function scrub(event) {
    const bounds = chart.getBoundingClientRect();
    cursor.x = ((event.clientX - bounds.left) * 320) / bounds.width;
    hoveringChart = true;
  }
  chart.addEventListener('pointermove', scrub);
  chart.addEventListener('pointerdown', scrub);
  chart.addEventListener('pointerleave', () => {
    hoveringChart = false;
  });
  chart.addEventListener('pointercancel', () => {
    hoveringChart = false;
  });
  root.classList.add('kinetic');
  root.addEventListener('capabilitychange', select);
  document.addEventListener('visibilitychange', schedule);
  reduced.addEventListener('change', schedule);
  select();
})();
