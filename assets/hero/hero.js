// Home hero: the four apps orbit the jet as glass cards.
// Scrolling the page, the app buttons, the cards and the arrow keys (while the hero has focus) pick the app.
// The 3D scene (scene.js) is loaded only once the hero is on screen and WebGL 2 is available;
// until then, and without WebGL, the still image stays in place.

const sec = document.querySelector('.hero3d');
if (sec) init(sec);

function init(sec) {
  const V = '?v=' + (sec.dataset.v || '');
  const root = document.documentElement;
  const pin = sec.querySelector('.h3-pin');
  const tabs = [...sec.querySelectorAll('[role=tab]')];
  const panels = [...sec.querySelectorAll('[role=tabpanel]')];
  const cards = [...sec.querySelectorAll('.h3-card')];
  const back = sec.querySelector('.h3-back');
  const front = sec.querySelector('.h3-front');
  const n = tabs.length;
  const reducedQ = matchMedia('(prefers-reduced-motion: reduce)');
  const params = new URLSearchParams(location.search);
  const poster = params.has('poster');

  // Shared with the 3D scene, which reads it every frame.
  const state = {
    active: 0, progress: 0, sub: 0.5,
    w: 1, h: 1, cx: 0.5, cy: 0.5, wide: true,
    px: 0, py: 0, visible: true,
    reduced: reducedQ.matches || poster, poster,
    lite: matchMedia('(max-width: 760px), (pointer: coarse)').matches,
    at: poster && params.has('at') ? parseFloat(params.get('at')) : null,
    changed: 1,
    // the opening waits behind the logo until the scene runs smoothly
    hold: !(reducedQ.matches || poster), onWarm: null,
  };

  sec.classList.add('h3-on');
  if (poster) root.classList.add('h3-poster-mode');

  // ---------- selection ----------
  let rot = 0, rotTarget = 0, lockUntil = 0;
  const scrollMode = () => !state.reduced;
  const setMode = () => sec.classList.toggle('h3-scroll', scrollMode());

  function select(i, how) {
    i = ((i % n) + n) % n;
    const same = i === state.active;
    if (!same || how === 'init') {
      // turn the ring the short way round
      let d = (i - (((Math.round(rotTarget) % n) + n) % n));
      if (d > n / 2) d -= n;
      if (d < -n / 2) d += n;
      rotTarget = Math.round(rotTarget) + d;
      if (state.reduced) rot = rotTarget;
      state.active = i;
      state.changed++;
      tabs.forEach((t, k) => { const on = k === i; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; });
      panels.forEach((p, k) => { p.hidden = k !== i; });
      cards.forEach((c, k) => c.classList.toggle('is-front', k === i));
      if (copy) layout();
      if (i !== 0 && how !== 'init') cardsIn();
      kick();
    }
    if (how === 'user' && scrollMode()) scrollToIndex(i);
  }

  function span() { return Math.max(1, sec.offsetHeight - pin.offsetHeight); }
  function scrollToIndex(i) {
    const top = sec.getBoundingClientRect().top + scrollY;
    const y = top + span() * (i + 0.5) / n;
    if (Math.abs(y - scrollY) < 4) return;
    lockUntil = performance.now() + 1400;
    scrollTo({ top: y, behavior: 'smooth' });
  }

  function onScroll() {
    if (!scrollMode()) return;
    const r = sec.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, -r.top / span()));
    state.progress = p;
    const i = Math.min(n - 1, Math.floor(p * n));
    state.sub = Math.min(1, Math.max(0, p * n - i));
    if (performance.now() > lockUntil && i !== state.active) select(i, 'scroll');
    state.changed++;
    kick();
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('scrollend', () => { lockUntil = 0; onScroll(); });

  tabs.forEach((t, k) => t.addEventListener('click', () => select(k, 'user')));
  cards.forEach((c, k) => c.addEventListener('click', (e) => {
    // first click brings the card to the front, a second click opens the app's page
    if (k !== state.active) { e.preventDefault(); select(k, 'user'); }
  }));

  sec.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' && e.key !== 'Home' && e.key !== 'End') return;
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    const i = e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : state.active + (e.key === 'ArrowRight' ? 1 : -1);
    select(i, 'user');
    if (document.activeElement && document.activeElement.getAttribute('role') === 'tab') tabs[state.active].focus();
  });
  // clicking the scene gives the hero the focus, so the arrow keys work right away
  pin.addEventListener('pointerdown', (e) => { if (!e.target.closest('a,button')) sec.focus({ preventScroll: true }); });

  // ---------- swipe: a sideways drag turns the cards under the finger ----------
  let drag = null, swiped = false;
  pin.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' || e.target.closest('.h3-nav')) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, rot0: rotTarget, on: false, lastX: e.clientX, lastT: e.timeStamp, v: 0 };
    swiped = false;
  });
  pin.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { drag = null; return; }
      if (Math.abs(dx) < 10) return;
      drag.on = true; swiped = true;
      try { pin.setPointerCapture(e.pointerId); } catch {}
    }
    const dt = Math.max(1, e.timeStamp - drag.lastT);
    drag.v = 0.7 * drag.v + 0.3 * ((e.clientX - drag.lastX) / dt);
    drag.lastX = e.clientX; drag.lastT = e.timeStamp;
    if (hintT0) stopHint();
    try { localStorage.setItem('etd-h3-swiped', '1'); } catch {}
    rotTarget = drag.rot0 - dx / (rx * 1.1);
    rot = rotTarget;
    placeCards();
  });
  function endDrag(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null;
    if (!d.on) return;
    // let a flick carry on a little, then settle on the nearest card
    let steps = rotTarget - d.rot0;
    steps += Math.max(-0.45, Math.min(0.45, -d.v * 120 / (rx * 1.1)));
    // a short flick still moves one card
    if (Math.abs(steps) >= 0.18 && Math.abs(steps) < 0.5) steps = Math.sign(steps);
    rotTarget = d.rot0;
    select(Math.round(d.rot0 + steps), 'user');
    if (state.active === (((Math.round(d.rot0) % n) + n) % n)) { rotTarget = Math.round(d.rot0); }
    kick();
  }
  pin.addEventListener('pointerup', endDrag);
  pin.addEventListener('pointercancel', endDrag);
  // a swipe that ends on a card does not also open it
  pin.addEventListener('click', (e) => { if (swiped) { e.preventDefault(); e.stopPropagation(); swiped = false; } }, true);
  pin.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    state.px = (e.clientX / state.w) * 2 - 1;
    state.py = (e.clientY / state.h) * 2 - 1;
  }, { passive: true });

  // ---------- layout of the orbit ----------
  let rx = 300, ry = 60, lift = 0;
  // The scene is framed in the part of the hero nothing covers: under the site header,
  // above the app buttons (computer) or above the text (phone).
  const header = document.querySelector('.top');
  const copy = sec.querySelector('.h3-copy');
  const nav = sec.querySelector('.h3-nav');
  function layout() {
    const w = pin.clientWidth, h = pin.clientHeight;
    state.w = w; state.h = h;
    state.wide = w >= 900;
    const pinTop = pin.getBoundingClientRect().top;
    const top = Math.max(0, (header ? header.getBoundingClientRect().bottom : 69) - pinTop) + 14;
    if (state.wide) {
      const bottom = nav.offsetParent ? nav.getBoundingClientRect().top - pinTop - 24 : h * 0.96;
      state.cx = w * 0.655;
      state.cy = (top + bottom) / 2 - h * 0.04;
      state.hFrac = Math.max(0.3, (bottom - top) / h);
      state.wFrac = 0.52;
      rx = Math.min(w * 0.25, 440); ry = h * 0.08; lift = (bottom - state.cy) * 0.72;
    } else {
      const bottom = copy.offsetParent ? copy.getBoundingClientRect().top - pinTop - 64 : h * 0.9;
      state.cx = w * 0.5;
      state.cy = (top + bottom) / 2 - 14;
      state.hFrac = Math.max(0.2, (bottom - top - 28) / h);
      state.wFrac = 0.94;
      rx = w * 0.37; ry = h * 0.025; lift = (bottom - state.cy) * 0.86;
    }
    // the route map is a backdrop: it keeps the full-hero framing and may run under the header and the text
    state.cyFull = state.wide ? h * 0.47 : h * 0.29;
    state.hFracFull = state.wide ? 0.8 : 0.5;
    state.changed++;
    placeCards();
  }
  const ro = new ResizeObserver(() => layout());
  ro.observe(pin); ro.observe(copy);

  function placeCards() {
    const r = rot + hintOffset(performance.now());
    for (let k = 0; k < n; k++) {
      const c = cards[k];
      const a = ((k - r) / n) * Math.PI * 2;
      const depth = Math.cos(a);
      const t = (depth + 1) / 2;
      const x = state.cx + Math.sin(a) * rx;
      const y = state.cy + lift * t - ry * (1 - t) * 2 + ry;
      const s = 0.52 + 0.4 * t * t;
      c.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,-50%) scale(${s.toFixed(3)})`;
      c.style.opacity = (0.28 + 0.72 * Math.pow(t, 1.6)).toFixed(3);
      c.style.zIndex = String(Math.round(t * 100));
      // cards behind the jet go under the canvas, so the jet hides them
      const layer = depth > -0.2 ? front : back;
      if (c.parentNode !== layer) layer.appendChild(c);
    }
  }

  // ---------- frame loop for the cards ----------
  let raf = 0, last = 0;
  function kick() { if (!raf && state.visible) { last = performance.now(); raf = requestAnimationFrame(tick); } }
  function tick(now) {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const d = rotTarget - rot;
    rot = Math.abs(d) < 0.0005 ? rotTarget : rot + d * (1 - Math.exp(-dt * 4.2));
    placeCards();
    if (rot !== rotTarget || hintT0) kick();
  }

  // ---------- the cards come in once the opening shot has pulled back from the tail ----------
  const cardsIn = () => { if (!sec.classList.contains('h3-cards-in')) { sec.classList.add('h3-cards-in'); setTimeout(showHint, 1400); } };

  // ---------- touch screens: show the swipe once, with the cards following the hand ----------
  // phones and tablets (an iPad with a trackpad reports a mouse pointer, but still has touch points)
  const touch = navigator.maxTouchPoints > 0 || matchMedia('(any-pointer: coarse)').matches;
  let hintT0 = 0;
  function showHint() {
    if (!touch || state.reduced || poster || drag) return;
    try { if (localStorage.getItem('etd-h3-swiped')) return; } catch {}
    const f = cards[state.active].getBoundingClientRect(), p = pin.getBoundingClientRect();
    sec.style.setProperty('--hx', (f.left + f.width / 2 - p.left).toFixed(0) + 'px');
    sec.style.setProperty('--hy', (f.top + f.height * 0.35 - p.top).toFixed(0) + 'px');
    sec.classList.add('h3-swiping');
    hintT0 = performance.now();
    kick();
    setTimeout(stopHint, 5200);
  }
  function stopHint() { hintT0 = 0; sec.classList.remove('h3-swiping'); kick(); }
  // the cards lean with the hand (same timing as the CSS animation: two 2.4 s strokes)
  function hintOffset(now) {
    if (!hintT0) return 0;
    const u = (now - hintT0) / 2400;
    if (u >= 2) return 0;
    const f = u % 1;
    const k = f < 0.12 ? 0 : f < 0.55 ? (f - 0.12) / 0.43 : f < 0.7 ? 1 : 1 - (f - 0.7) / 0.3;
    return 0.3 * (k * k * (3 - 2 * k));
  }

  // ---------- 3D ----------
  let started = false, gone = false;
  const shownAt = performance.now();
  function go() {
    if (gone) return;
    // keep the logo up for a moment, so it reads as an opening rather than a flash
    const wait = Math.max(0, 1500 - (performance.now() - shownAt));
    if (wait > 0) { setTimeout(go, wait); return; }
    gone = true;
    state.hold = false; state.onWarm = null;
    sec.classList.add('h3-go');
    if (state.active === 0 && !state.reduced) setTimeout(cardsIn, 6600); else cardsIn();
  }
  function hasWebGL2() {
    try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; }
  }
  function start3D() {
    if (started) return;
    if (!hasWebGL2()) { sec.classList.add('h3-no3d'); cardsIn(); return; }
    started = true;
    import('./scene.js' + V)
      .then((m) => m.start({ canvas: sec.querySelector('.h3-gl'), sky: sec.querySelector('.h3-sky'), state, version: V }))
      .then(() => {
        sec.classList.add('h3-ready');
        if (!state.hold) go();
        else {
          state.onWarm = go;
          setTimeout(go, 4500);
        }
      })
      .catch((err) => { sec.classList.add('h3-no3d'); cardsIn(); console.error(err); });
  }
  new IntersectionObserver((entries) => {
    for (const e of entries) {
      state.visible = e.isIntersecting;
      if (e.isIntersecting) { start3D(); kick(); }
    }
  }, { rootMargin: '0px' }).observe(sec);
  document.addEventListener('visibilitychange', () => { state.hidden = document.hidden; });

  reducedQ.addEventListener('change', () => { state.reduced = reducedQ.matches || poster; setMode(); rot = rotTarget; state.changed++; layout(); });

  setMode();
  if (state.reduced) cardsIn();
  layout();
  select(poster ? Math.max(0, Math.min(n - 1, (parseInt(params.get('scene'), 10) || 1) - 1)) : 0, 'init');
  onScroll();
}
