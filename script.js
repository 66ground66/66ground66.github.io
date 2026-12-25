(() => {
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  /* Theme */
  const themeButton = $('.theme');
  const labelTheme = () => themeButton.setAttribute('aria-label',
    root.dataset.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
  labelTheme();
  themeButton.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('mc-theme', root.dataset.theme); } catch {}
    labelTheme();
  });

  /* Views: home, the two case studies and the CV share this page */
  const views = $$('[data-view]');
  const siteTitle = document.title;
  const scrolls = {};
  let current = null, clicked = false;
  history.scrollRestoration = 'manual';

  function target() {
    const el = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    const view = el && el.closest('[data-view]');
    return view ? { view, el } : { view: views[0], el: views[0] };
  }

  function markNav() {
    const view = current.dataset.view;
    $$('.top nav a').forEach(a => {
      const on = a.dataset.for === view;
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    document.title = current.dataset.title ? current.dataset.title + ' · ' + siteTitle.split(' · ')[0] : siteTitle;
  }

  function place(view, el, restore) {
    if (restore && el === view) scrollTo({ top: scrolls[view.dataset.view] || 0, behavior: 'instant' });
    else if (el === view) scrollTo({ top: 0, behavior: 'instant' });
    else el.scrollIntoView({ behavior: 'instant' });
  }

  const cardImage = name => $(`.project[href="#${name}"] img`);
  const heroImage = name => $(`#${name} .zoom img`);

  function go() {
    const { view, el } = target();
    const restore = !clicked;
    clicked = false;
    if (view === current) return;
    const from = current, a = from && from.dataset.view, b = view.dataset.view;
    const swap = () => {
      views.forEach(v => v.classList.toggle('on', v === view));
      current = view;
      markNav();
      place(view, el, restore);
      if (from) $('h1', view).focus({ preventScroll: true });
    };
    if (!from || !document.startViewTransition || calm.matches) return swap();
    const before = a === 'home' ? cardImage(b) : b === 'home' ? heroImage(a) : null;
    const after = a === 'home' ? heroImage(b) : b === 'home' ? cardImage(a) : null;
    if (before && after) before.style.viewTransitionName = 'shot';
    const t = document.startViewTransition(() => {
      swap();
      if (before && after) {
        before.style.viewTransitionName = '';
        after.style.viewTransitionName = 'shot';
      }
    });
    t.finished.finally(() => { if (after) after.style.viewTransitionName = ''; });
  }

  document.addEventListener('click', e => {
    const link = e.target.closest('a[href^="#"]');
    if (!link || e.metaKey || e.ctrlKey || e.shiftKey) return;
    clicked = link.hash !== location.hash;
    if (current) scrolls[current.dataset.view] = scrollY;
  });
  addEventListener('hashchange', go);
  go();

  /* Before / after */
  $$('.toggle').forEach(group => {
    const buttons = $$('button', group), shot = group.previousElementSibling;
    buttons.forEach((b, i) => b.addEventListener('click', () => {
      shot.classList.toggle('before', i === 0);
      buttons.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    }));
  });

  /* Copy email */
  $('.copy').addEventListener('click', async e => {
    const b = e.currentTarget;
    try { await navigator.clipboard.writeText('mattchaley@gmail.com'); b.textContent = 'Copied'; }
    catch { b.textContent = 'Copy failed'; }
    setTimeout(() => { b.textContent = 'Copy address'; }, 2000);
  });

  /* Full-screen viewer */
  const box = $('dialog'), stage = $('.stage'), big = $('.stage img'), thumbs = $('.thumbs');
  let group = [], index = 0, scale = 1, drag = null, opener = null;

  function fit() { scale = 1; big.classList.remove('in'); big.style.width = ''; }

  function zoom(next, x, y) {
    next = Math.min(4, Math.max(1, next));
    if (next === 1) return fit();
    const r = big.getBoundingClientRect(), s = stage.getBoundingClientRect();
    x ??= s.left + s.width / 2;
    y ??= s.top + s.height / 2;
    const rx = (x - r.left) / r.width, ry = (y - r.top) / r.height;
    big.style.width = r.width * next / scale + 'px';
    big.classList.add('in');
    scale = next;
    stage.scrollLeft = big.offsetLeft - stage.offsetLeft + rx * big.offsetWidth - (x - s.left);
    stage.scrollTop = big.offsetTop - stage.offsetTop + ry * big.offsetHeight - (y - s.top);
  }

  function show(i) {
    index = (i + group.length) % group.length;
    const img = $('img', group[index]);
    fit();
    big.src = img.src;
    big.alt = img.alt;
    if (!calm.matches) big.animate({ opacity: [0, 1] }, { duration: 260, easing: 'ease-out' });
    $('.vname').textContent = group[index].dataset.name;
    $('.vcount').textContent = `${index + 1} / ${group.length}`;
    [...thumbs.children].forEach((b, k) => b.setAttribute('aria-pressed', String(k === index)));
  }

  $$('.zoom').forEach(b => b.addEventListener('click', () => {
    opener = b;
    group = $$('.zoom', b.closest('[data-view]'));
    thumbs.replaceChildren(...group.map((g, k) => {
      const t = document.createElement('button'), im = new Image();
      t.type = 'button';
      t.setAttribute('aria-label', 'Show ' + g.dataset.name);
      im.src = $('img', g).src;
      im.alt = '';
      t.append(im);
      t.addEventListener('click', () => show(k));
      return t;
    }));
    box.showModal();
    document.body.style.overflow = 'hidden';
    show(group.indexOf(b));
  }));
  box.addEventListener('close', () => {
    document.body.style.overflow = '';
    opener.focus({ preventScroll: true });
  });
  $('.vclose').addEventListener('click', () => box.close());
  $('.vprev').addEventListener('click', () => show(index - 1));
  $('.vnext').addEventListener('click', () => show(index + 1));
  box.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'ArrowRight') show(index + 1);
    else if (e.key === 'ArrowLeft') show(index - 1);
    else if (e.key === '+' || e.key === '=') zoom(scale + .5);
    else if (e.key === '-') zoom(scale - .5);
    else if (e.key === '0') fit();
    else return;
    e.preventDefault();
  });
  stage.addEventListener('dragstart', e => e.preventDefault());
  stage.addEventListener('pointerdown', e => {
    if (e.button || !e.isPrimary) return;
    drag = { x: e.clientX, y: e.clientY, left: stage.scrollLeft, top: stage.scrollTop, onImage: e.target === big };
    if (e.pointerType === 'mouse') stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove', e => {
    if (!drag || scale === 1 || e.pointerType !== 'mouse') return;
    stage.scrollLeft = drag.left - (e.clientX - drag.x);
    stage.scrollTop = drag.top - (e.clientY - drag.y);
  });
  stage.addEventListener('pointercancel', () => { drag = null; });
  stage.addEventListener('pointerup', e => {
    if (!drag || !e.isPrimary) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y, d = drag;
    drag = null;
    if (scale === 1 && Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) show(index + (dx < 0 ? 1 : -1));
    else if (Math.hypot(dx, dy) < 7) {
      if (!d.onImage) box.close();
      else if (scale === 1) zoom(2, d.x, d.y);
      else fit();
    }
  });
  addEventListener('resize', () => { if (box.open) fit(); });
})();
