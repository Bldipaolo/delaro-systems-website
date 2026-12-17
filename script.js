const header = document.querySelector('header');
const menu = document.querySelector('#menu');
const toggle = document.querySelector('.toggle');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const contactForm = document.querySelector('[data-contact-form]');
const story = document.querySelector('.story');
const clamp = (v, max = 1) => Math.max(0, Math.min(max, v));

function setMenu(open) {
  menu.classList.toggle('open', open);
  toggle.setAttribute('aria-expanded', String(open));
}
toggle.addEventListener('click', () => {
  const open = !menu.classList.contains('open');
  setMenu(open);
  if (open) menu.querySelector('a').focus({ preventScroll: true });
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && menu.classList.contains('open')) {
    setMenu(false);
    toggle.focus();
  }
});
for (const event of ['click', 'focusin'])
  document.addEventListener(event, (e) => {
    if (!header.contains(e.target) || (event === 'click' && e.target.closest('a'))) setMenu(false);
  });
matchMedia('(max-width:850px)').addEventListener('change', () => setMenu(false));

function chapterMotion() {
  const chapters = [...story.querySelectorAll('.chapter')];
  const links = [...story.querySelectorAll('.tracker a')];
  const next = story.querySelector('.scroll');
  const controls = story.querySelector('.controls');
  const pause = story.querySelector('.pause');
  const stage = story.querySelector('.stage');
  const canvas = stage.querySelector('canvas');
  let draw,
    previous = 0,
    seconds = 0,
    step = 0,
    lastY = -1,
    frame = 0,
    active = -1;
  let mouseX = 0,
    mouseY = 0,
    x = 0,
    y = 0;
  let height,
    total,
    paused = false;
  const refresh = () => {
    if (!frame) frame = requestAnimationFrame(render);
  };
  function resize() {
    height = chapters[0].getBoundingClientRect().height;
    total = story.offsetHeight;
    lastY = -1;
    refresh();
  }
  function render(now) {
    frame = 0;
    if (document.hidden) return;
    if (lastY !== scrollY) {
      lastY = scrollY;
      const at = clamp(lastY / height, chapters.length - 1);
      const idx = Math.round(at);
      const rest = at - Math.floor(at);
      step = Math.floor(at) + rest * rest * (3 - 2 * rest);
      header.classList.toggle('past', scrollY > total - innerHeight + 24);
      chapters.forEach((chapter, i) => {
        const delta = lastY / height - i;
        const copy = chapter.firstElementChild;
        const fade = clamp((Math.abs(delta) - 0.12) / 0.57);
        const animated = !reduceMotion.matches && height <= innerHeight + 2 && !paused;
        copy.style.opacity = animated ? 1 - fade * fade : '';
        copy.style.transform = animated ? 'translateY(' + delta * height * 0.27 + 'px)' : '';
      });
      if (idx !== active) {
        active = idx;
        links.forEach((link, i) => {
          if (idx === i) link.setAttribute('aria-current', 'step');
          else link.removeAttribute('aria-current');
        });
        next.href = links[idx + 1]?.hash || '#connect';
        next.setAttribute(
          'aria-label',
          links[idx + 1] ? 'Scroll to ' + links[idx + 1].ariaLabel : 'Scroll to contact',
        );
      }
      links[idx].style.setProperty('--fill', 0.2 + 0.8 * clamp(at - idx + 0.5));
      const exit = clamp((scrollY + innerHeight - total) / (innerHeight * 0.14));
      controls.style.visibility = exit === 1 ? 'hidden' : '';
      controls.style.opacity = 1 - exit;
    }
    if (!draw || reduceMotion.matches || paused || scrollY >= total) return;
    const dt = Math.min(now - previous, 50);
    previous = now;
    seconds += dt * 0.00038;
    x += (mouseX - x) * (1 - Math.exp(-dt / 230));
    y += (mouseY - y) * (1 - Math.exp(-dt / 230));
    draw(step, seconds, x, y);
    stage.classList.add('live');
    refresh();
  }
  function loadArt() {
    stage.classList.remove('live');
    pause.hidden = true;
    if (reduceMotion.matches || navigator.connection?.saveData) return;
    import('/assets/horizon.js')
      .then(({ makeHorizon }) => {
        draw = makeHorizon(canvas);
        pause.hidden = !draw;
        refresh();
      })
      .catch(() => {
        draw = null;
      });
  }
  pause.addEventListener('click', () => {
    paused = !paused;
    pause.setAttribute('aria-label', paused ? 'Resume animation' : 'Pause animation');
    pause.querySelector('path').setAttribute('d', paused ? 'M4 2L13 8 4 14Z' : 'M5 3v10M11 3v10');
    story.classList.toggle('paused', paused);
    resize();
  });
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    draw = null;
    pause.hidden = true;
    stage.classList.remove('live');
  });
  canvas.addEventListener('webglcontextrestored', loadArt);
  addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'mouse') {
        mouseX = e.clientX / innerWidth - 0.5;
        mouseY = 0.5 - e.clientY / innerHeight;
      }
    },
    { passive: true },
  );
  reduceMotion.addEventListener('change', () => {
    if (paused) pause.click();
    resize();
    if (!draw) loadArt();
    else stage.classList.toggle('live', !reduceMotion.matches);
  });
  new ResizeObserver(resize).observe(story);
  addEventListener('resize', resize);
  addEventListener('scroll', refresh, { passive: true });
  document.addEventListener('visibilitychange', refresh);

  document.addEventListener('focusin', (e) => {
    const chapter = e.target.closest('.chapter');
    if (chapter && e.target.matches(':focus-visible'))
      chapter.scrollIntoView({ block: 'start', behavior: 'instant' });
  });
  resize();
  loadArt();
}
if (story) chapterMotion();

const picture = document.querySelector('picture img');
function updatePage() {
  header.classList.toggle('scrolled', scrollY > 16);
  if (picture && !reduceMotion.matches)
    picture.style.transform = 'translateY(' + clamp(scrollY / innerHeight) * 6 + '%) scale(1.15)';
}
updatePage();
addEventListener('scroll', updatePage, { passive: true });
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries)
        if (isIntersecting) {
          if (!reduceMotion.matches)
            target.animate(
              [
                { opacity: 0.2, transform: 'translateY(24px)' },
                { opacity: 1, transform: 'none' },
              ],
              { duration: 750, easing: 'cubic-bezier(.23,1,.32,1)' },
            );
          observer.unobserve(target);
        }
    },
    { threshold: 0.08 },
  );
  document.querySelectorAll('.reveal').forEach((item) => observer.observe(item));
}
const demo = document.querySelector('#dispatch');
if (demo) {
  const result = demo.querySelector('output');
  demo.addEventListener('input', () => {
    result.className = '';
    result.value = 'Check the revised order.';
  });
  demo.addEventListener('submit', (e) => {
    e.preventDefault();
    const cartons = demo.elements.quantity.valueAsNumber;
    const zone = demo.elements.zone.value;
    const pallets = Math.ceil(cartons / 24);
    result.classList.toggle('hold', cartons > 120 || zone === 'Unknown');
    result.value =
      cartons > 120
        ? 'On hold. Stock is short by ' +
          (cartons - 120) +
          ' carton' +
          (cartons === 121 ? '' : 's') +
          '. Ask inventory control to review the order.'
        : zone === 'Unknown'
          ? 'On hold. Confirm the delivery zone before assigning a dock.'
          : 'Ready for review. Plan ' +
            pallets +
            ' pallet' +
            (pallets === 1 ? '' : 's') +
            ' at dock ' +
            (zone === 'Local' ? 'A' : 'B') +
            '. A planner must confirm the booking.';
    if (!reduceMotion.matches)
      result.animate(
        [
          { opacity: 0.25, transform: 'translateY(6px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 240, easing: 'ease-out' },
      );
  });
}
if (contactForm) {
  const startedAt = contactForm.querySelector('[data-started-at]');
  const status = contactForm.querySelector('[data-form-status]');
  const submit = contactForm.querySelector('button[type="submit"]');
  const submitLabel = contactForm.querySelector('[data-submit-label]');

  const markStarted = () => {
    if (startedAt) startedAt.value = String(Date.now());
  };

  const clearErrors = () => {
    contactForm
      .querySelectorAll('[aria-invalid="true"]')
      .forEach((field) => field.removeAttribute('aria-invalid'));
    contactForm.querySelectorAll('.field-error').forEach((error) => {
      error.textContent = '';
    });
    status.textContent = '';
    status.className = 'form-status';
  };

  const showErrors = (fields = {}) => {
    Object.entries(fields).forEach(([name, message]) => {
      const field = contactForm.elements.namedItem(name);
      const error = document.getElementById(`${name}-error`);
      field?.setAttribute('aria-invalid', 'true');
      if (error) error.textContent = message;
    });
    const firstInvalid = contactForm.querySelector('[aria-invalid="true"]');
    firstInvalid?.focus();
  };

  markStarted();

  contactForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearErrors();

    const fields = {};
    for (const name of ['name', 'email', 'company', 'challenge']) {
      const field = contactForm.elements.namedItem(name);
      if (!field.checkValidity())
        fields[name] = field.validity.typeMismatch ? 'Enter a valid work email.' : 'Complete this field.';
    }
    if (contactForm.elements.namedItem('challenge').value.trim().length < 30)
      fields.challenge = 'Describe the operational challenge in at least 30 characters.';

    if (Object.keys(fields).length) {
      showErrors(fields);
      status.textContent = 'Review the highlighted fields.';
      status.classList.add('is-error');
      return;
    }

    submit.disabled = true;
    contactForm.setAttribute('aria-busy', 'true');
    submitLabel.textContent = 'Sending…';
    status.textContent = 'Sending your inquiry…';

    const payload = Object.fromEntries(new FormData(contactForm).entries());

    try {
      const response = await fetch(contactForm.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await response
        .json()
        .catch(() => ({ ok: false, message: 'The service returned an unexpected response.' }));
      if (!response.ok || !result.ok) {
        showErrors(result.fields);
        throw new Error(result.message || 'Your inquiry could not be delivered.');
      }
      contactForm.reset();
      markStarted();
      status.textContent = result.message;
      status.classList.add('is-success');
    } catch (error) {
      status.textContent = error.message || 'Your inquiry could not be delivered. Please try again.';
      status.classList.add('is-error');
    } finally {
      submit.disabled = false;
      contactForm.removeAttribute('aria-busy');
      submitLabel.textContent = 'Send inquiry';
    }
  });
}
