/* Agatha Lopez, one-page site.
   [data-in]  gets .in the first time it is 12% on screen.      [data-speed]  parallax layers (desktop).
   .player + [data-play]  clip picker (poster until pressed, then an inline <video>).
   a[data-lb="group"]  opens in the lightbox, arrows / keys / swipes stay inside the group; data-ig adds a link to the post.
   [role=tablist]  modelling albums, all kept laid out and pre-fetched.      .nav  solid past the hero, marks the current section, steps aside over Contact. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, wide = matchMedia('(min-width: 1001px)');

  /* contact details are assembled here so scrapers reading the HTML don't get them */
  $$('[data-mail]').forEach(a => { const [u, d] = a.dataset.mail.split('|'); a.href = 'mailto:' + u + '@' + d; a.textContent = u + '@' + d; a.removeAttribute('target'); });
  $$('[data-tel]').forEach(a => { a.href = 'tel:+1' + a.dataset.tel.replace(/\D/g, ''); a.textContent = a.dataset.tel.replace(/-/g, ' '); a.removeAttribute('target'); });

  /* hero: the crimson light rides the colour edge across the photo */
  (() => { const p = $('#hp'), h = p.parentElement, W = p.offsetWidth, H = p.offsetHeight, half = 13;
    h.style.setProperty('--sx', p.offsetLeft + 'px'); h.style.setProperty('--s0', (-.175 * W - half) + 'px');
    h.style.setProperty('--s1', (1.175 * W - half) + 'px'); h.style.setProperty('--sk', (-Math.atan(.35 * W / H) * 180 / Math.PI).toFixed(2) + 'deg'); })();

  const ins = $$('[data-in]');
  if (still || !('IntersectionObserver' in window)) ins.forEach(e => e.classList.add('in'));
  else { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 }); ins.forEach(e => io.observe(e)); }

  /* ---- Menu ---- */
  const nav = $('.nav'), btn = $('.menu-btn'), sheet = $('#menu');
  const menu = open => { root.classList.toggle('menu-open', open); btn.setAttribute('aria-expanded', open); btn.textContent = open ? 'Close' : 'Menu'; sheet.inert = !open; };
  menu(false);
  btn.addEventListener('click', () => menu(!root.classList.contains('menu-open')));
  $$('a', sheet).forEach(a => a.addEventListener('click', () => menu(false)));
  wide.addEventListener('change', () => menu(false));
  const links = $$('.nav .links a'), secs = $$('a', sheet).map(a => $(a.getAttribute('href'))).sort((a, b) => a.compareDocumentPosition(b) & 4 ? -1 : 1), contact = $('#contact'), hero = $('.hero');

  /* ---- Reel ---- */
  const player = $('.player'), clips = $$('[data-play]'), frame = $('.player-frame');
  const load = (b, auto) => {
    clips.forEach(x => { x.classList.toggle('on', auto && x === b); x.setAttribute('aria-pressed', auto && x === b); });
    if (auto) { frame.innerHTML = `<video src="${b.dataset.play}" poster="${b.dataset.poster}" controls autoplay playsinline preload="auto"></video>`; return; }
    frame.innerHTML = `<button class="player-start" aria-label="Play ${b.dataset.title}"><img src="${b.dataset.poster}" width="1280" height="720" alt="" loading="lazy"><span class="player-btn"><i></i>Play</span></button>`;
    $('button', frame).addEventListener('click', () => load(b, true));
  };
  clips.forEach(b => b.addEventListener('click', () => { load(b, true); const r = player.getBoundingClientRect();
    if (r.top < 0 || r.bottom > innerHeight) player.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' }); }));
  load(clips[0], false);

  /* ---- Albums ---- */
  const tabs = $$('[role=tab]');
  const pick = t => { tabs.forEach(x => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; const al = $('#' + x.getAttribute('aria-controls')); al.classList.toggle('on', on); al.inert = !on; }); };
  /* fetch every album's photos while the visitor is still two or three screens away, so tabs switch at once */
  const warm = () => $$('.album img').forEach(i => { i.loading = 'eager'; i.decode && i.decode().catch(() => {}); });
  if ('IntersectionObserver' in window) { const wo = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { wo.disconnect(); warm(); } }, { rootMargin: '2400px 0px' }); wo.observe($('#modelling')); } else warm();
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => pick(t));
    t.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const n = tabs[(i + d + tabs.length) % tabs.length]; pick(n); n.focus(); });
  });

  /* ---- Lightbox ---- */
  const box = document.createElement('div'); box.className = 'lb'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Photo');
  box.innerHTML = '<button class="lb-x" aria-label="Close">&times;</button><button class="lb-p" aria-label="Previous">&#8249;</button><img alt=""><button class="lb-n" aria-label="Next">&#8250;</button><a class="lb-ig" rel="noopener" target="_blank">View on Instagram ↗</a>';
  document.body.append(box);
  const big = $('img', box), ig = $('.lb-ig', box); let set = [], i = 0, from = null;
  const show = n => { i = (n + set.length) % set.length; const a = set[i]; big.src = a.href; big.alt = $('img', a).alt; ig.hidden = !a.dataset.ig; if (a.dataset.ig) ig.href = a.dataset.ig; };
  const close = () => { box.hidden = true; root.style.overflow = ''; big.removeAttribute('src'); from && from.focus({ preventScroll: true }); };
  $$('a[data-lb]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); from = a; set = $$(`a[data-lb="${a.dataset.lb}"]`); show(set.indexOf(a)); box.hidden = false; root.style.overflow = 'hidden'; $('.lb-x', box).focus(); }));
  box.addEventListener('click', e => { if (e.target === box || e.target.classList.contains('lb-x')) close(); });
  $('.lb-p', box).addEventListener('click', () => show(i - 1)); $('.lb-n', box).addEventListener('click', () => show(i + 1));
  addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('menu-open')) { menu(false); btn.focus(); }
    if (box.hidden) return;
    if (e.key === 'Escape') close(); else if (e.key === 'ArrowLeft') show(i - 1); else if (e.key === 'ArrowRight') show(i + 1);
    else if (e.key === 'Tab') { const f = $$('button, a', box).filter(x => !x.hidden), k = f.indexOf(document.activeElement); e.preventDefault(); f[(k + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); } });
  let x0 = null;
  box.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
  box.addEventListener('touchend', e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 40) show(i + (dx < 0 ? 1 : -1)); });

  /* ---- Scroll: bar state, parallax, and the evening sky behind Portraits ---- */
  const drift = $$('[data-speed]'), sec = $('#portraits'), sky = $('.sky'), dusk = $('.dusk');
  const ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  let ticking = false;
  const run = () => { ticking = false; const vh = innerHeight, mid = vh / 2;
    nav.classList.toggle('solid', hero.getBoundingClientRect().bottom < 90);
    const atContact = contact.getBoundingClientRect().top < 80; nav.classList.toggle('away', atContact); root.classList.toggle('at-end', atContact);
    let cur = ''; secs.forEach(s => { if (s.getBoundingClientRect().top < mid) cur = '#' + s.id; }); if (cur === '#reel') cur = '#work';   // sections without a bar link underline nothing
    links.forEach(a => a.getAttribute('href') === cur ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    if (!still) drift.forEach(el => { if (!wide.matches) { el.style.transform = ''; return; }
      const r = el.parentElement.getBoundingClientRect(); if (r.bottom < -200 || r.top > vh + 200) return;
      el.style.transform = `translate3d(0, ${(-(r.top + r.height / 2 - mid) * +el.dataset.speed).toFixed(1)}px, 0)`; });
    /* stacked (tablets, phones): sunset first, the city lights fade in over the gap between the two sets */
    const r = sec.getBoundingClientRect(); if (r.bottom < -vh || r.top > 2 * vh) return;
    sky.style.setProperty('--p', Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - vh))).toFixed(3));
    const d = dusk.getBoundingClientRect(); sky.style.setProperty('--dark', wide.matches ? 1 : (1 - ease(-vh * .45, vh * .45, d.top + d.height / 2 - mid)).toFixed(3)); };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(run); } }, { passive: true });
  addEventListener('resize', run); addEventListener('load', run); run();
})();
