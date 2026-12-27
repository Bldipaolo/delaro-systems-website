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
  const stage = story.querySelector('.stage');
  const canvas = stage.querySelector('canvas');
  const smooth = (t) => t * t * (3 - 2 * t);
  let draw, layout, total, viewport;
  let previous = 0,
    seconds = 0,
    frame = 0,
    active = -1;
  let mouseX = 0,
    mouseY = 0,
    x = 0,
    y = 0;
  let lastY,
    textY,
    ribbonY,
    dirty = true;

  const refresh = () => {
    if (!frame) frame = requestAnimationFrame(render);
  };
  function resize() {
    viewport = innerHeight;
    const storyHeight = story.offsetHeight;
    if (total !== storyHeight) lastY = undefined;
    total = storyHeight;
    const top = header.offsetHeight;
    const controlTop = controls.offsetTop || viewport;
    const portrait = innerWidth <= 760 && viewport > innerWidth;
    layout = chapters.map((chapter) => {
      const copy = chapter.querySelector('.copy');
      const height = chapter.offsetHeight;
      const start = chapter.offsetTop;
      const copyTop = copy.offsetTop - start;
      // In portrait the glass occupies the lower third. Let the heading
      // clear it first, keeping every line fully visible when settled.
      const bottom = portrait
        ? Math.min(controlTop, Math.max(viewport * 0.68, copyTop + copy.offsetHeight + 48))
        : controlTop;
      const parts = [...copy.children].map((el) => {
        const edge = copyTop + el.offsetTop;
        return { el, above: edge - top, below: bottom - edge - el.offsetHeight };
      });
      return { copy, parts, height, start };
    });
    draw?.resize();
    dirty = true;
    refresh();
  }

  function updateChapters(scroll, animate) {
    for (const { copy, parts, height, start } of layout) {
      if (!animate || height > viewport + 2) {
        copy.style.transform = copy.style.opacity = '';
        for (const { el } of parts) el.style.opacity = el.style.pointerEvents = '';
        continue;
      }
      // The browser handles page movement. Only the artwork and the copy
      // ease into place, with the last chapter yielding to the native footer.
      const distance = textY - start;
      const fade = smooth(clamp((Math.abs(distance) / height - 0.16) / 0.63));
      if (fade === 1 && copy.style.opacity === '0') continue;
      const travel = distance * 0.62;
      copy.style.opacity = 1 - fade;
      copy.style.transform = 'translate3d(0,' + (scroll - start - travel) + 'px,0)';
      for (const { el, above, below } of parts) {
        const room = travel > 0 ? above : below;
        const alpha =
          room <= 0 ? 1 : smooth(clamp((room - Math.abs(travel)) / Math.min(room, height * 0.125)));
        el.style.opacity = alpha;
        el.style.pointerEvents = alpha * (1 - fade) < 0.05 ? 'none' : '';
      }
    }
    const at = progress(textY);
    const idx = Math.round(at);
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
    const exit = smooth(clamp((scroll + viewport - total) / (viewport * 0.14)));
    controls.style.visibility = exit === 1 ? 'hidden' : '';
    controls.style.opacity = 1 - exit;
    header.classList.toggle('past', scroll > total - viewport + 24);
  }

  function progress(scroll) {
    let i = layout.length - 1;
    while (i > 0 && scroll < layout[i].start) i--;
    return i + clamp((scroll - layout[i].start) / layout[i].height, layout.length - 1 - i);
  }

  function render(now) {
    frame = 0;
    if (document.hidden) return;
    const scroll = Math.max(0, scrollY);
    const dt = Math.min(now - previous, 50);
    previous = now;
    const lastText = textY;
    const animate = !reduceMotion.matches;
    // Two short, time-based filters absorb discrete wheel ticks. Accelerate
    // on long swipes and settle exactly at rest, including on high-Hz screens.
    if (!animate || lastY == null || scroll >= total || lastY >= total) {
      textY = ribbonY = scroll;
    } else {
      const speed = 1 + clamp(Math.abs(scroll - ribbonY) / viewport, 1.5);
      textY += (scroll - textY) * (1 - Math.exp((-dt * speed) / 39));
      ribbonY += (textY - ribbonY) * (1 - Math.exp((-dt * speed) / 58));
      if (Math.abs(textY - scroll) < 0.05) textY = scroll;
      if (textY === scroll && Math.abs(ribbonY - scroll) < 0.05) ribbonY = scroll;
    }
    if (dirty || scroll !== lastY || lastText !== textY) {
      dirty = false;
      updateChapters(scroll, animate);
      lastY = scroll;
    }
    if (!draw || !animate || scroll >= total) {
      if (textY !== scroll) refresh();
      return;
    }
    // Let the camera travel through chapter boundaries without stopping
    // and starting again at every heading.
    const journey = progress(ribbonY) / (chapters.length - 1);
    seconds += dt * 0.00038;
    x += (mouseX - x) * (1 - Math.exp(-dt / 230));
    y += (mouseY - y) * (1 - Math.exp(-dt / 230));
    draw(journey, seconds, x, y);
    if (!stage.classList.contains('live')) stage.classList.add('live');
    refresh();
  }
  function loadArt() {
    stage.classList.remove('live');
    if (reduceMotion.matches || navigator.connection?.saveData) return;
    import('/assets/horizon.js')
      .then(({ makeHorizon }) => {
        draw = makeHorizon(canvas);
        refresh();
      })
      .catch(() => {
        draw = null;
      });
  }
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    draw = null;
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
    resize();
    if (!draw) loadArt();
    else stage.classList.toggle('live', !reduceMotion.matches);
  });
  const sizes = new ResizeObserver(resize);
  sizes.observe(story);
  sizes.observe(canvas);
  for (const chapter of chapters) sizes.observe(chapter.querySelector('.copy'));
  addEventListener('resize', resize);
  addEventListener('scroll', refresh, { passive: true });
  document.addEventListener('visibilitychange', refresh);

  document.addEventListener('focusin', (e) => {
    const chapter = e.target.closest('.chapter');
    if (chapter && e.target.matches(':focus-visible')) {
      chapter.scrollIntoView({ block: 'start', behavior: 'instant' });
      lastY = undefined;
      refresh();
    }
  });
  resize();
  loadArt();
}
if (story) chapterMotion();

function updatePage() {
  header.classList.toggle('scrolled', scrollY > 16);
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
if (contactForm) {
  const startedAt = contactForm.querySelector('[data-started-at]');
  const status = contactForm.querySelector('[data-form-status]');
  const submit = contactForm.querySelector('button[type="submit"]');
  const submitLabel = contactForm.querySelector('[data-submit-label]');

  const message = contactForm.elements.namedItem('challenge');
  const help = document.getElementById('challenge-help');
  const privacy = new URLSearchParams(location.search).get('topic') === 'privacy';
  if (privacy) {
    // Do not ask people exercising privacy rights to accept business terms or
    // send an employer's details. Disabled controls are excluded from FormData.
    contactForm.querySelectorAll('[data-business]').forEach((group) => {
      group.hidden = true;
      group.querySelectorAll('input').forEach((field) => { field.disabled = true; });
    });
    document.title = 'Privacy request — Delaro Systems';
    document.querySelector('.invitation h1').textContent = 'Your privacy.';
    document.querySelector('.invitation p').textContent =
      'Ask about your information, request a correction or deletion, or tell us to stop following up.';
    document.getElementById('contact-title').textContent = 'Privacy request';
    document.getElementById('collection-notice').firstChild.textContent =
      'We use your email and message to review and respond to your request. Read our ';
    contactForm.querySelector('label[for="email"]').textContent = 'Email';
    contactForm.querySelector('label[for="challenge"]').textContent = 'How can we help?';
    document.getElementById('message-safety').textContent =
      'Please leave out passwords, identity documents and other sensitive details.';
    message.placeholder = 'For example, please delete my previous inquiry.';
    message.minLength = 1;
    submitLabel.textContent = 'Send request';
  }
  const buttonText = submitLabel.textContent;
  function updateCount() {
    const length = message.value.trim().length;
    const left = message.minLength - length;
    if (!length) help.textContent = privacy ? '3,000 characters maximum' : message.minLength + ' characters minimum';
    else if (left > 0) help.textContent = left + (left === 1 ? ' more character' : ' more characters');
    else help.textContent = message.value.length + ' / ' + message.maxLength;
  }
  message.addEventListener('input', updateCount);
  updateCount();

  contactForm.addEventListener('input', ({ target }) => {
    if (!target.hasAttribute('aria-invalid')) return;
    target.removeAttribute('aria-invalid');
    document.getElementById(target.name + '-error').textContent = '';
    if (!contactForm.querySelector('[aria-invalid]')) status.textContent = '';
  });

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
    if (submit.disabled) return;
    clearErrors();

    const fields = {};
    for (const name of privacy ? ['email', 'challenge'] : ['name', 'email', 'company', 'challenge']) {
      const field = contactForm.elements.namedItem(name);
      if (!field.checkValidity())
        fields[name] = field.validity.typeMismatch ? 'Enter a valid email address.' : 'Complete this field.';
    }
    if (message.value.trim().length < message.minLength)
      fields.challenge = privacy ? 'Enter your request.' : 'Describe the operational challenge in at least 30 characters.';
    if (!privacy && !contactForm.elements.namedItem('termsVersion').checked)
      fields.termsVersion = 'Agree to the Terms of Service before sending an inquiry.';

    if (Object.keys(fields).length) {
      showErrors(fields);
      status.textContent = 'Review the highlighted fields.';
      status.classList.add('is-error');
      return;
    }

    submit.disabled = true;
    contactForm.setAttribute('aria-busy', 'true');
    submitLabel.textContent = 'Sending…';
    status.textContent = 'Sending…';

    const payload = Object.fromEntries(new FormData(contactForm).entries());
    if (privacy) payload.topic = 'privacy';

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
      updateCount();
      if (response.status === 201) contactForm.dispatchEvent(new Event('inquiry-delivered'));
      markStarted();
      status.textContent = result.message;
      status.classList.add('is-success');
    } catch (error) {
      status.textContent = error.message || 'Your inquiry could not be delivered. Please try again.';
      status.classList.add('is-error');
    } finally {
      submit.disabled = false;
      contactForm.removeAttribute('aria-busy');
      submitLabel.textContent = buttonText;
    }
  });
}
