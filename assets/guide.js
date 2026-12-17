/* The public guides use native links until their interactive controls are ready. */
(() => {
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
      if (select) select.selectedIndex = active;
      if (explorer) root.dispatchEvent(new Event('capabilitychange'));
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
