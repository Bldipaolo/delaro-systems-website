/* The public guides use native links until their interactive controls are ready. */
(() => {
  function initSelector(root) {
    const list = root.querySelector('.choices');
    const links = [...list.querySelectorAll('a')];
    const panels = [...root.querySelectorAll('.panels article')];
    list.setAttribute('role', 'tablist');
    list.setAttribute('aria-orientation', 'vertical');
    const picker = document.createElement('label');
    picker.className = 'picker';
    picker.textContent = 'Choose a capability';
    const select = document.createElement('select');
    links.forEach((link, i) => select.add(new Option(link.textContent.trim(), i)));
    picker.append(select);
    list.before(picker);
    select.addEventListener('change', () => show(select.selectedIndex, true));
    function show(active, write = false) {
      links.forEach((link, i) => {
        const selected = active === i;
        link.setAttribute('aria-selected', String(selected));
        link.tabIndex = selected ? 0 : -1;
        panels[i].hidden = !selected;
      });
      select.selectedIndex = active;
      root.dispatchEvent(new Event('capabilitychange'));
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
        const keys = ['ArrowUp', 'ArrowDown'];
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
})();
