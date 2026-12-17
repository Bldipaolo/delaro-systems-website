/* The public guides use native links until their interactive controls are ready. */
(() => {
  const rail = document.querySelector('.rail');
  if (rail) {
    const stages = [...document.querySelectorAll('.steps article')];
    let pending = false,
      current;
    function update() {
      pending = false;
      const readingLine = Math.max(innerHeight * 0.36, 185);
      const active = stages.filter((el) => el.getBoundingClientRect().top <= readingLine).pop() || stages[0];
      if (active === current) return;
      current = active;
      for (const link of document.querySelectorAll('.rail a,.river a')) {
        if (link.hash === '#' + active.id) link.setAttribute('aria-current', 'step');
        else link.removeAttribute('aria-current');
      }
    }
    function schedule() {
      if (!pending) {
        pending = true;
        requestAnimationFrame(update);
      }
    }
    update();
    addEventListener('scroll', schedule, { passive: true });
    addEventListener('resize', schedule);
  }

  // Six small studies of the same surface, cut into separate glass sections.
  function renderShape(container) {
    const index = Number(container.dataset.shape);
    const ns = 'http://www.w3.org/2000/svg';
    function add(parent, name, attrs) {
      const node = document.createElementNS(ns, name);
      for (const [key, val] of Object.entries(attrs)) node.setAttribute(key, val);
      parent.append(node);
      return node;
    }
    const svg = add(container, 'svg', { viewBox: '0 0 220 160' });
    const gradient = add(svg, 'linearGradient', {
      id: 'rim' + index,
      x1: '0%',
      x2: '100%',
      y1: '0%',
      y2: '45%',
    });
    ['#326d7b', '#95f6de', '#3ca695', '#b5fffc'].forEach((color, i) =>
      add(gradient, 'stop', { offset: i / 3, 'stop-color': color }),
    );
    const count = 19;
    for (let i = 0; i <= count; i++) {
      const row = add(svg, 'g', { style: '--i:' + i });
      const f = i / count;
      const t = f - 0.5;
      const path = [];
      for (let j = 0; j <= 128; j++) {
        const u = (j / 128) * 2 * Math.PI;
        const angle = [t * 1.15, 0, t * 2.05, 0, 0, 0][index];
        const exponent = [0.29, 0.19, 0.42, 1, 0.25, 0.42][index];
        const curve = (n) => Math.sign(n) * Math.pow(Math.abs(n), exponent);
        const span = [1, 1, 0.92, Math.sqrt(1 - 3.94 * t * t), 1, 0.76 + 0.32 * f][index];
        const x = curve(Math.sin(u)) * 54 * span;
        const y = curve(Math.cos(u)) * 48 * span;
        const dx = Math.cos(angle) * x - Math.sin(angle) * y;
        const dy = Math.sin(angle) * x + Math.cos(angle) * y;
        const rise = [
          0,
          Math.floor(i / 7) * 10 - 10,
          0,
          0,
          Math.floor(i / 5) * 7 - 10,
          10 * Math.sin(4 * f + dx / 26),
        ][index];
        const offset = index === 4 ? Math.floor(i / 5) * 10 - 15 : 0;
        const height = [64, 48, 69, 110, 45, 62][index];
        const X = 110 + (dx - dy) * 0.81 + offset;
        const Y = 80 + (dx + dy) * 0.38 - height * t - rise;
        path.push((j ? 'L' : 'M') + X.toFixed(1) + ' ' + Y.toFixed(1));
      }
      add(row, 'path', {
        d: path.join('') + 'Z',
        fill: '#10333e',
        'fill-opacity': 0.68,
        stroke: 'url(#rim' + index + ')',
        'stroke-width': i === count ? 1.55 : 1.05,
      });
    }
  }

  function initSelector(root) {
    const list = root.querySelector('.choices');
    const links = [...list.querySelectorAll('a')];
    const panels = [...root.querySelectorAll('.panels article')];
    const explorer = root.classList.contains('explorer');
    let select;
    list.setAttribute('role', 'tablist');
    if (explorer) {
      list.setAttribute('aria-orientation', 'vertical');
      const picker = document.createElement('label');
      picker.className = 'picker';
      picker.textContent = 'Choose a capability';
      select = document.createElement('select');
      links.forEach((link, i) => select.add(new Option(link.textContent.trim(), i)));
      picker.append(select);
      list.before(picker);
      select.addEventListener('change', () => show(select.selectedIndex, true));
    }
    function show(active, write = false) {
      links.forEach((link, i) => {
        const selected = active === i;
        link.setAttribute('aria-selected', String(selected));
        link.tabIndex = selected ? 0 : -1;
        panels[i].hidden = !selected;
      });
      const art = panels[active].querySelector('.sculpt:empty');
      if (art) renderShape(art);
      if (select) select.selectedIndex = active;
      const hash = links[active].hash;
      if (write && hash !== location.hash) history.pushState(null, '', hash);
    }
    links.forEach((link, i) => {
      link.id = 'select-' + link.hash.slice(1);
      link.setAttribute('role', 'tab');
      link.setAttribute('aria-controls', panels[i].id);
      panels[i].setAttribute('role', 'tabpanel');
      panels[i].setAttribute('aria-labelledby', link.id);
      panels[i].tabIndex = 0;
      link.addEventListener('click', (e) => {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        show(i, true);
      });
      link.addEventListener('keydown', (e) => {
        const keys = explorer ? ['ArrowUp', 'ArrowDown'] : ['ArrowLeft', 'ArrowRight'];
        const idx = {
          Home: 0,
          End: links.length - 1,
          [keys[0]]: (i + links.length - 1) % links.length,
          [keys[1]]: (i + 1) % links.length,
          ' ': i,
        }[e.key];
        if (!Number.isInteger(idx)) return;
        e.preventDefault();
        links[idx].focus();
        show(idx, true);
        panels[idx].getAnimations({ subtree: true }).forEach((animation) => animation.finish());
      });
    });
    function fromUrl() {
      const matched = links.findIndex((a) => a.hash === location.hash);
      show(Math.max(0, matched));
    }
    fromUrl();
    addEventListener('hashchange', fromUrl);
    if (links.some((a) => a.hash === location.hash)) {
      addEventListener(
        'load',
        () =>
          requestAnimationFrame(() => {
            root.scrollIntoView({ behavior: 'instant', block: 'start' });
          }),
        { once: true },
      );
    }
  }
  document.querySelectorAll('[data-selector]').forEach(initSelector);

  // These exercises never submit data to a server. The original dispatch handler
  // in script.js still owns the pallet, stock and zone calculations.
  const usd = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  });
  function matchInvoice(fields) {
    const units = fields.units.valueAsNumber;
    const price = fields.price.valueAsNumber;
    const differences = [];
    if (units !== 48) differences.push('Receiving must confirm ' + units + ' billed against 48 received.');
    if (price !== 25)
      differences.push(
        'Purchasing must review ' +
          usd.format(price) +
          ' billed against ' +
          usd.format(25) +
          ' agreed per unit.',
      );
    if (differences.length) return ['On hold. ' + differences.join(' '), true];
    return [
      'Ready for review. All 48 units match at $25 each. Finance can review the ' +
        usd.format(units * price) +
        ' invoice for payment.',
      false,
    ];
  }
  function routeRequest(fields) {
    const missing = fields.record.value === 'Missing';
    const unclear = fields.topic.value === 'Unclear';
    if (missing || unclear) {
      const ask =
        missing && unclear
          ? 'the customer reference and request type'
          : missing
            ? 'the customer reference'
            : 'the request type';
      return ['Coordinator review. Confirm ' + ask + ' before assignment.', true];
    }
    return [
      fields.topic.value === 'New order'
        ? 'Ready for sales. A coordinator can assign the new order with its customer reference attached.'
        : 'Ready for support. A coordinator can assign the service issue with its customer reference attached.',
      false,
    ];
  }
  for (const form of document.querySelectorAll('.trial form')) {
    const sample = form.querySelector('.swap');
    const output = form.querySelector('output');
    const resetLabel = () => {
      sample.dataset.reset = 'no';
      sample.textContent = 'Try an exception';
    };
    form.addEventListener('input', () => {
      resetLabel();
      if (form.id !== 'dispatch') {
        output.value = 'Check the revised inputs.';
        output.classList.remove('hold');
      }
    });
    sample.addEventListener('click', () => {
      const reset = sample.dataset.reset === 'yes';
      form.reset();
      if (!reset) {
        if (form.id === 'dispatch') form.elements.quantity.value = 165;
        if (form.id === 'billing') form.elements.units.value = 52;
        if (form.id === 'intake') form.elements.record.value = 'Missing';
      }
      sample.dataset.reset = reset ? 'no' : 'yes';
      sample.textContent = reset ? 'Try an exception' : 'Reset sample';
      form.requestSubmit();
    });
    if (form.id === 'dispatch') continue;
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const [text, held] = (form.id === 'billing' ? matchInvoice : routeRequest)(form.elements);
      output.value = text;
      output.classList.toggle('hold', held);
      if (!matchMedia('(prefers-reduced-motion:reduce)').matches)
        output.animate(
          [
            { opacity: 0.35, transform: 'translateY(5px)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 230, easing: 'ease-out' },
        );
    });
  }
})();
