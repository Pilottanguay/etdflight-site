// ETD Flight — www.etdflight.com: products menu, checklist ticks, contact form (mailto), old #fr links.
(() => {
  const fr = document.documentElement.lang === 'fr';

  // Old links to etdflight.com/#fr still land on the French home page.
  if (!fr && location.hash === '#fr' && /\/(index\.html)?$/.test(location.pathname)) location.replace('/fr/');

  // Products dropdown
  const btn = document.getElementById('products-btn');
  const menu = document.getElementById('products-menu');
  if (btn && menu) {
    const items = () => [...menu.querySelectorAll('a')];
    const open = (focusFirst) => { menu.classList.add('open'); btn.setAttribute('aria-expanded', 'true'); if (focusFirst) items()[0].focus(); };
    const close = (refocus) => { menu.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); if (refocus) btn.focus(); };
    btn.addEventListener('click', () => (menu.classList.contains('open') ? close() : open()));
    btn.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown') { e.preventDefault(); open(true); } });
    menu.addEventListener('keydown', (e) => {
      const list = items(); const i = list.indexOf(document.activeElement);
      if (e.key === 'Escape') { e.preventDefault(); close(true); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); list[(i + 1) % list.length].focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); list[(i - 1 + list.length) % list.length].focus(); }
    });
    document.addEventListener('click', (e) => { if (!menu.contains(e.target) && !btn.contains(e.target)) close(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('open')) close(true); });
    menu.addEventListener('focusout', (e) => { if (!menu.contains(e.relatedTarget) && e.relatedTarget !== btn) close(); });
  }

  // Each question gets ticked off as it comes into view.
  const qs = document.querySelectorAll('.q');
  if (qs.length) {
    const label = fr ? '✓ Répondu' : '✓ Answered';
    const tick = (el) => { el.classList.add('seen'); const st = el.querySelector('.st'); if (st) st.textContent = label; };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { tick(e.target); io.unobserve(e.target); } }), { threshold: 0.45 });
      qs.forEach((q) => io.observe(q));
    } else qs.forEach(tick);
  }

  // Contact form: no server. Builds an email in the visitor's own mail app.
  const form = document.getElementById('contact-form');
  if (form) {
    const ADDR = {
      general: ['support@etdflight.com', 'ETD Flight'],
      'flight-day': ['support+flightday@etdflight.com', 'ETD Flight Day'],
      'legal-till': ['support+legaltill@etdflight.com', 'Legal Till'],
      'clean-concept': ['support+cleanconcept@etdflight.com', 'Clean Concept'],
      'preferred-routes': ['support+preferredroutes@etdflight.com', 'Preferred Routes'],
    };
    const topic = form.elements.topic;
    const pre = new URLSearchParams(location.search).get('product');
    if (pre && ADDR[pre]) topic.value = pre;
    const addrEl = document.getElementById('contact-addr');
    const showAddr = () => { if (addrEl) addrEl.textContent = (ADDR[topic.value] || ADDR.general)[0]; };
    topic.addEventListener('change', showAddr); showAddr();

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      const f = form.elements; const [to, app] = ADDR[f.topic.value] || ADDR.general;
      const reason = f.reason.options[f.reason.selectedIndex].text;
      const subject = `[${app}] ${reason} — ${f.name.value.trim()}`;
      const L = fr
        ? { n: 'Nom', e: 'Courriel', r: 'Rôle', o: 'Exploitant / entreprise', p: 'Produit', m: 'Message' }
        : { n: 'Name', e: 'Email', r: 'Role', o: 'Operator / company', p: 'Product', m: 'Message' };
      const lines = [
        `${L.n}: ${f.name.value.trim()}`,
        `${L.e}: ${f.email.value.trim()}`,
        f.role.value ? `${L.r}: ${f.role.options[f.role.selectedIndex].text}` : '',
        f.org.value.trim() ? `${L.o}: ${f.org.value.trim()}` : '',
        `${L.p}: ${f.topic.options[f.topic.selectedIndex].text}`,
        '', `${L.m}:`, f.message.value.trim(), '', '— etdflight.com',
      ].filter((l, i, a) => l !== '' || (i > 0 && a[i - 1] !== ''));
      const a = document.createElement('a');
      a.href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\n'))}`;
      a.id = 'contact-mailto'; a.hidden = true; document.body.append(a); a.click(); a.remove();
      const msg = document.getElementById('contact-status');
      if (msg) msg.textContent = fr
        ? `Votre application de courriel devrait s'ouvrir avec le message prêt. Rien n'est envoyé avant que vous appuyiez sur Envoyer. Sinon, écrivez directement à ${to}.`
        : `Your email app should open with the message ready. Nothing is sent until you press Send there. If nothing opens, write to ${to}.`;
    });
  }


  // Carousel: each card turns in 3D according to its distance from the centre.
  const car = document.querySelector('.carousel');
  if (car) {
    const slides = [...car.children];
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const paint = () => {
      if (still) return;
      const c = car.getBoundingClientRect(); const mid = c.left + c.width / 2;
      slides.forEach((s) => { const r = s.getBoundingClientRect(); const d = Math.max(-1.6, Math.min(1.6, (r.left + r.width / 2 - mid) / r.width));
        s.style.transform = `rotateY(${-d * 28}deg) scale(${1 - Math.min(Math.abs(d), 1) * 0.14})`; s.style.opacity = String(1 - Math.min(Math.abs(d), 1.4) * 0.35); });
    };
    let raf = 0; car.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(paint); }, { passive: true });
    window.addEventListener('resize', paint); paint();
    const step = (dir) => { const w = slides[0].getBoundingClientRect().width + 22; car.scrollBy({ left: dir * w, behavior: still ? 'auto' : 'smooth' }); };
    document.querySelectorAll('.cbtn').forEach((b) => b.addEventListener('click', () => step(Number(b.dataset.dir))));
    car.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') { e.preventDefault(); step(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); } });
    // start on the second card so both sides show
    requestAnimationFrame(() => { car.scrollLeft = slides[1].offsetLeft - (car.clientWidth - slides[1].offsetWidth) / 2; paint(); });
  }


  // Home ring of cards: the front card is in the middle; a side card comes forward when clicked.
  const stageEl = document.querySelector('.stage');
  if (stageEl) {
    const cards = [...stageEl.querySelectorAll('.scard')]; const n = cards.length;
    const dots = [...document.querySelectorAll('.sdot')];
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let cur = 0, timer = 0;
    const show = (k) => {
      cur = (k + n) % n;
      cards.forEach((c, i) => { let d = (i - cur + n) % n; if (d > n / 2) d -= n;
        c.dataset.pos = String(d); const front = d === 0;
        c.setAttribute('aria-hidden', front ? 'false' : 'true');
        const a = c.querySelector('a'); if (front) a.removeAttribute('tabindex'); else a.setAttribute('tabindex', '-1'); });
      dots.forEach((b, i) => { if (i === cur) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    };
    const user = (k) => { clearInterval(timer); timer = 0; show(k); };
    cards.forEach((c, i) => c.addEventListener('click', (e) => { if (c.dataset.pos !== '0') { e.preventDefault(); user(i); } }));
    dots.forEach((b, i) => b.addEventListener('click', () => user(i)));
    document.querySelector('.sprev')?.addEventListener('click', () => user(cur - 1));
    document.querySelector('.snext')?.addEventListener('click', () => user(cur + 1));
    stageEl.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') { e.preventDefault(); user(cur + 1); cards[cur].querySelector('a').focus(); } if (e.key === 'ArrowLeft') { e.preventDefault(); user(cur - 1); cards[cur].querySelector('a').focus(); } });
    // swipe
    let x0 = null, dragged = false;
    stageEl.addEventListener('pointerdown', (e) => { x0 = e.clientX; dragged = false; });
    stageEl.addEventListener('pointerup', (e) => { if (x0 === null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 40) { dragged = true; user(cur + (dx < 0 ? 1 : -1)); } });
    stageEl.addEventListener('pointercancel', () => { x0 = null; });
    // iPad / iPhone: touch events as a fallback when the browser cancels the pointer to scroll
    let tx = null, ty = null;
    stageEl.addEventListener('touchstart', (e) => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
    stageEl.addEventListener('touchend', (e) => { if (tx === null) return; const t = e.changedTouches[0]; const dx = t.clientX - tx, dy = t.clientY - ty; tx = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) && !dragged) { dragged = true; user(cur + (dx < 0 ? 1 : -1)); setTimeout(() => { dragged = false; }, 400); } }, { passive: true });
    stageEl.addEventListener('click', (e) => { if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false; } }, true);
    // gentle rotation until the visitor touches it
    if (!still) {
      timer = setInterval(() => show(cur + 1), 6500);
      stageEl.addEventListener('mouseenter', () => { clearInterval(timer); timer = 0; });
      stageEl.addEventListener('focusin', () => { clearInterval(timer); timer = 0; });
    }
    show(0);
  }


  // Product pages: question slider (buttons, dots, keys; swipe is native scrolling).
  document.querySelectorAll('.qs-sec').forEach((sec) => {
    const sl = sec.querySelector('.qslider'); const slides = [...sl.children]; const dots = [...sec.querySelectorAll('.qdots .sdot')];
    const idx = () => Math.round(sl.scrollLeft / (slides[0].offsetWidth + 24));
    const go = (k) => { k = Math.max(0, Math.min(slides.length - 1, k)); sl.scrollTo({ left: slides[k].offsetLeft - slides[0].offsetLeft, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
    const mark = () => { const k = idx(); dots.forEach((d, i) => { if (i === k) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
      sec.querySelector('.qprev').disabled = k === 0; sec.querySelector('.qnext').disabled = k === slides.length - 1; };
    sec.querySelector('.qprev').addEventListener('click', () => go(idx() - 1));
    sec.querySelector('.qnext').addEventListener('click', () => go(idx() + 1));
    dots.forEach((d, i) => d.addEventListener('click', () => go(i)));
    sl.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') { e.preventDefault(); go(idx() + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(idx() - 1); } });
    let r = 0; sl.addEventListener('scroll', () => { cancelAnimationFrame(r); r = requestAnimationFrame(mark); }, { passive: true }); mark();
  });

  const yr = document.getElementById('yr'); if (yr) yr.textContent = new Date().getFullYear();
})();
