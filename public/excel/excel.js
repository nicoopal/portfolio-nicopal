/* Portfolio · versión planilla (versión principal del sitio). Usa los mismos datos (projects.js) y demos (demos.js) que el sitio principal. */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const strip = (s) => String(s).replace(/<[^>]*>/g, '');
  const B = (pair, tag = 'span', cls = '') => `<${tag}${cls ? ` class="${cls}"` : ''} data-es="${esc(pair[0])}" data-en="${esc(pair[1])}">${pair[0]}</${tag}>`;
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isEn = () => document.documentElement.lang === 'en';
  const P = window.PROJECTS, CH = window.CHAPTERS;

  /* ───── Proyectos: cada capítulo es una hoja, cada proyecto una tarjeta ───── */
  let n = 0;
  const refOf = {};
  CH.forEach((c) => c.rows.flat().forEach((id) => { if (!P[id].noTile) refOf[id] = String(++n).padStart(2, '0'); }));
  const fxAttrs = (p) => {
    const es = `=PROYECTO("${strip(p.name[0])}"; "${strip(p.kind[0])}")`, en = `=PROJECT("${strip(p.name[1])}", "${strip(p.kind[1])}")`;
    return `data-cell data-fx="${esc(es)}" data-fx-en="${esc(en)}"`;
  };

  function card(id) {
    const p = P[id];
    const links = `${p.link ? `<a href="${p.link}" target="_blank" rel="noopener">${B(['Código abierto ↗', 'Open source ↗'])}</a>` : ''}${p.live ? `<a href="${p.live}" target="_blank" rel="noopener">${B(['Verlo en vivo ↗', 'See it live ↗'])}</a>` : ''}`;
    const bar = `<div class="x-card-bar">${refOf[id] ? `<span class="x-cellref">${refOf[id]}</span>` : ''}${B(p.kind)}${links ? `<span class="x-links">${links}</span>` : ''}</div>`;
    if (p.also) {
      return `<article class="x-card rise" id="p-${id}" ${fxAttrs(p)}>${bar}<div class="x-card-body half"><div class="x-copy">${B(p.name, 'h3')}<div class="x-also">${p.also.map((a) => `<div>${B(a[0], 'h4')}${B(a[1], 'p')}</div>`).join('')}</div></div></div></article>`;
    }
    const cls = ['x-card-body', p.half ? 'half' : '', p.flip ? 'flip' : ''].join(' ');
    const note = window.DEMO_NOTES[id];
    return `<article class="x-card rise" id="p-${id}" ${fxAttrs(p)}>${bar}
      <div class="${cls}">
        <div class="x-copy">${B(p.name, 'h3')}${B(p.tagline, 'p', 'x-tagline')}${p.how ? B(p.how, 'p', 'x-how') : ''}
          <ol class="x-points">${p.points.map((x) => B(x, 'li')).join('')}</ol>
          <ul class="x-chips">${p.stack.map((s) => `<li>${s}</li>`).join('')}</ul>
          <div class="x-facts">${p.facts.map((f) => `<div>${Array.isArray(f[0]) ? B(f[0], 'b') : `<b>${f[0]}</b>`}${B(f[1])}</div>`).join('')}</div>
        </div>
        <figure class="x-demo">
          <div class="x-obj ${p.skin}"><div class="x-obj-bar">${B([`demo · ${strip(p.short[0])}`, `demo · ${strip(p.short[1])}`])}<i></i></div><div class="stage" data-demo="${id}"></div></div>
          <figcaption class="x-note">${note ? B(note) : B(['Datos inventados.', 'Made-up data.'])}</figcaption>
        </figure>
      </div>
    </article>`;
  }
  $('#chapters').innerHTML = CH.map((c, i) => `<section class="x-sheet" id="${c.id}" data-tab="${c.id}"><div class="x-wrap">
      <header class="x-head rise"><div>${B([`Hoja ${i + 2} · ${c.eyebrow[0]}`, `Sheet ${i + 2} · ${c.eyebrow[1]}`], 'p', 'x-eyebrow')}${B(c.title, 'h2')}</div>${B(c.intro, 'p')}</header>
      <div class="x-stack">${c.rows.map((r) => (r.length > 1 ? `<div class="x-pair">${r.map(card).join('')}</div>` : card(r[0]))).join('')}</div>
    </div></section>`).join('');

  /* ───── Índice: una celda por proyecto ───── */
  const tape = $('#tape');
  tape.innerHTML = CH.flatMap((c) => c.rows.flat()).filter((id) => !P[id].noTile).map((id) => {
    const p = P[id];
    const kind = [p.kind[0].split(' · ')[0], p.kind[1].split(' · ')[0]];
    return `<a class="x-tile ${p.skin}" href="#p-${id}" ${fxAttrs(p)}><small>${B(kind)}<span>${refOf[id]}</span></small>${B(p.short, 'strong')}<u></u></a>`;
  }).join('');

  (function autoTape() { /* desfila sola en loop; se pausa al pasar el mouse y se puede arrastrar */
    if (RM) return;
    const orig = [...tape.children];
    orig.forEach((t) => { const c = t.cloneNode(true); c.setAttribute('aria-hidden', 'true'); c.tabIndex = -1; c.removeAttribute('id'); tape.appendChild(c); });
    tape.classList.add('auto');
    const loopW = () => tape.children[orig.length].offsetLeft - tape.children[0].offsetLeft;
    const SPEED = 0.03;
    let pos = 0, paused = false, dragging = false, last = performance.now(), sx = 0, sp = 0, moved = 0, resumeAt = 0;
    const wrap = () => { const w = loopW(); if (w > 0) pos = ((pos % w) + w) % w; tape.scrollLeft = pos; };
    (function frame(now) {
      const dt = Math.min(now - last, 400); last = now;
      if (!paused && !dragging && now > resumeAt) { pos += dt * SPEED; wrap(); }
      requestAnimationFrame(frame);
    })(performance.now());
    tape.addEventListener('mouseenter', () => { paused = true; });
    tape.addEventListener('mouseleave', () => { paused = false; });
    tape.addEventListener('focusin', () => { paused = true; });
    tape.addEventListener('focusout', () => { paused = false; });
    tape.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') return; dragging = true; moved = 0; sx = e.clientX; sp = pos; });
    addEventListener('pointermove', (e) => { if (!dragging) return; const d = e.clientX - sx; moved = Math.max(moved, Math.abs(d)); if (moved > 4) tape.classList.add('drag'); pos = sp - d; wrap(); });
    const endDrag = () => { if (!dragging) return; dragging = false; setTimeout(() => tape.classList.remove('drag'), 0); };
    addEventListener('pointerup', endDrag);
    addEventListener('pointercancel', endDrag);
    addEventListener('blur', () => { endDrag(); paused = false; });
    tape.addEventListener('click', (e) => { if (moved > 4) { e.preventDefault(); moved = 0; } }, true);
    tape.addEventListener('dragstart', (e) => e.preventDefault());
    tape.addEventListener('wheel', (e) => { const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : 0; if (d) { e.preventDefault(); pos += d; wrap(); } }, { passive: false });
    tape.addEventListener('scroll', () => { if (Math.abs(tape.scrollLeft - pos) > 2) { pos = tape.scrollLeft; resumeAt = performance.now() + 1500; wrap(); } }, { passive: true });
  })();

  /* ───── Pestañas de hojas ───── */
  const TABS = [['top', ['Inicio', 'Home']], ...CH.map((c) => [c.id, c.eyebrow]), ['metodo', ['Cómo trabajo', 'How I work']], ['contacto', ['Contacto', 'Contact']]];
  const tabsEl = $('#tabs');
  tabsEl.innerHTML = TABS.map(([id, l]) => `<a class="x-tab" href="#${id}" data-for="${id}">${B(l)}</a>`).join('');
  function setTab(id) {
    $$('.x-tab', tabsEl).forEach((a) => {
      const on = a.dataset.for === id;
      a.classList.toggle('on', on);
      if (on) {
        a.setAttribute('aria-current', 'true');
        const l = a.offsetLeft, r = l + a.offsetWidth;
        if (l < tabsEl.scrollLeft || r > tabsEl.scrollLeft + tabsEl.clientWidth) tabsEl.scrollTo({ left: l - 48, behavior: RM ? 'auto' : 'smooth' });
      } else a.removeAttribute('aria-current');
    });
  }
  const tabIO = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) setTab(e.target.dataset.tab); }), { rootMargin: '-40% 0px -55% 0px' });
  $$('[data-tab]').forEach((s) => tabIO.observe(s));
  setTab('top');
  addEventListener('scroll', () => { if (innerHeight + scrollY >= document.documentElement.scrollHeight - 8) setTab('contacto'); }, { passive: true });

  /* ───── Idioma ───── */
  /* El HTML viene en inglés con el español en data-es; lo que arma B() trae los dos. */
  $$('[data-es]').forEach((e) => { if (!e.hasAttribute('data-en')) e.setAttribute('data-en', e.innerHTML); });
  function setLang(l, save) {
    document.documentElement.lang = l;
    $$('[data-en]').forEach((e) => { const v = e.getAttribute(l === 'en' ? 'data-en' : 'data-es'); if (v !== null && e.innerHTML !== v) e.innerHTML = v; });
    $('#lang').textContent = l === 'en' ? 'ES' : 'EN';
    $('#lang').setAttribute('aria-label', l === 'en' ? 'Cambiar a español' : 'Switch to English');
    $('#nameBox').setAttribute('aria-label', l === 'en' ? 'Selected cell' : 'Celda seleccionada');
    if (save) { try { localStorage.setItem('lang', l); } catch (e) { /* sin storage */ } }
    document.dispatchEvent(new Event('langchange'));
  }
  let saved = null; try { saved = localStorage.getItem('lang'); } catch (e) { /* sin storage */ }
  /* Arranca en inglés salvo que el visitante haya elegido español. */
  const initial = saved === 'es' ? 'es' : 'en';
  setLang(initial, false);
  $('#lang').addEventListener('click', () => setLang(isEn() ? 'es' : 'en', true));

  /* ───── Demos: se crean y arrancan al entrar en pantalla ───── */
  const inst = new Map();
  const demoIO = new IntersectionObserver((es) => es.forEach((e) => {
    const el = e.target, id = el.dataset.demo;
    if (e.isIntersecting && !inst.has(el)) {
      let api = null;
      try { api = window.DEMOS[id] ? window.DEMOS[id](el) || {} : {}; } catch (err) { console.error('demo ' + id, err); api = {}; }
      inst.set(el, api);
    }
    const api = inst.get(el); if (!api) return;
    try { if (e.isIntersecting) { api.start && api.start(); } else { api.stop && api.stop(); } } catch (err) { console.error('demo ' + id, err); }
  }), { rootMargin: '120px 0px' });
  $$('.stage[data-demo]').forEach((s) => demoIO.observe(s));

  const revIO = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); revIO.unobserve(e.target); } }), { threshold: 0.06, rootMargin: '0px 0px -6% 0px' });
  $$('.rise').forEach((e) => revIO.observe(e));

  /* ───── La frase escrita a mano, en lápiz rojo ───── */
  const hw = $('#heroWrite');
  if (hw && window.makeWriter) {
    const w = window.makeWriter(hw, () => (isEn() ? '20 projects. 16 private. All explained.' : '20 proyectos. 16 privados. Todos explicados.'), { color: '#c93a22', cursor: '#16181d', cursorEdge: '#ffffff', max: 72, pad: 6, speed: 620, lw: 0.05 });
    const go = () => setTimeout(() => w.start(), 900);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(go); else go();
  }

  /* ───── La hoja: columnas, filas, selección y barra de fórmula ───── */
  const main = $('#main'), gut = $('#gutter'), colsEl = $('#cols'), sel = $('#sel'), nameBox = $('#nameBox'), formula = $('#formula'), top = $('.x-top');
  const COL = 120, ROW = 40;
  const colName = (i) => { let s = ''; i += 1; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
  const gridOn = () => getComputedStyle(gut.parentElement).display !== 'none';
  let rowsN = 0, colsN = 0;
  function build() {
    const c = Math.ceil(innerWidth / COL) + 1;
    if (c !== colsN) { colsN = c; colsEl.innerHTML = '<span class="sp"></span>' + Array.from({ length: c }, (_, i) => `<span>${colName(i)}</span>`).join(''); }
    const r = Math.ceil(main.offsetHeight / ROW) + 1;
    if (r !== rowsN) {
      if (r > rowsN) gut.insertAdjacentHTML('beforeend', Array.from({ length: r - rowsN }, (_, i) => `<div>${rowsN + i + 1}</div>`).join(''));
      else while (gut.children.length > r) gut.lastChild.remove();
      rowsN = r;
    }
    document.documentElement.style.setProperty('--x-top', top.offsetHeight + 'px');
  }
  let lit = [];
  const unlight = () => { lit.forEach((e) => e.classList.remove('on')); lit = []; };

  let fxTimer = 0;
  function setFx(t) {
    clearInterval(fxTimer);
    if (RM) { formula.textContent = t; return; }
    let i = 0; const step = Math.max(1, Math.ceil(t.length / 28));
    formula.textContent = '';
    fxTimer = setInterval(() => { i = Math.min(t.length, i + step); formula.textContent = t.slice(0, i); if (i >= t.length) clearInterval(fxTimer); }, 16);
  }
  const fxOf = (el) => (isEn() ? el.dataset.fxEn || el.dataset.fx : el.dataset.fx) || '';

  let cur = null;
  function select(el, typeFx = true) {
    cur = el;
    if (typeFx) setFx(fxOf(el));
    if (!gridOn()) { nameBox.textContent = 'A1'; return; }
    place(el);
    follow();
  }
  /* El elemento puede seguir moviéndose (animación de entrada, demos que cambian de alto):
     el recuadro lo sigue cuadro a cuadro durante un rato y después de cada transición. */
  let followUntil = 0, following = false;
  function follow() {
    followUntil = performance.now() + 1800;
    if (following) return;
    following = true;
    requestAnimationFrame(function tick(now) {
      if (cur && gridOn()) place(cur);
      if (now < followUntil) requestAnimationFrame(tick); else following = false;
    });
  }
  addEventListener('scroll', () => { if (cur && gridOn()) place(cur); }, { passive: true });
  main.addEventListener('transitionend', (e) => { if (cur && e.target !== sel && (e.target === cur || e.target.contains(cur))) follow(); });
  let lastBox = '';
  function place(el) {
    const r = el.getBoundingClientRect(), m = main.getBoundingClientRect();
    const c0 = Math.max(0, Math.floor((r.left - m.left) / COL)), c1 = Math.max(c0, Math.ceil((r.right - m.left) / COL) - 1);
    const r0 = Math.max(0, Math.floor((r.top - m.top) / ROW)), r1 = Math.max(r0, Math.ceil((r.bottom - m.top) / ROW) - 1);
    const P4 = 5; /* el recuadro abraza el elemento; el rango de celdas va en el cuadro de nombre */
    Object.assign(sel.style, { left: r.left - m.left - P4 + 'px', top: r.top - m.top - P4 + 'px', width: r.width + 2 * P4 + 'px', height: r.height + 2 * P4 + 'px' });
    sel.classList.add('on');
    const key = `${c0},${r0},${c1},${r1}`;
    if (key === lastBox) return;
    lastBox = key;
    nameBox.textContent = c0 === c1 && r0 === r1 ? `${colName(c0)}${r0 + 1}` : `${colName(c0)}${r0 + 1}:${colName(c1)}${r1 + 1}`;
    unlight();
    for (let i = c0; i <= c1; i++) { const s = colsEl.children[i + 1]; if (s) { s.classList.add('on'); lit.push(s); } }
    for (let i = r0; i <= r1; i++) { const d = gut.children[i]; if (d) { d.classList.add('on'); lit.push(d); } }
  }
  main.addEventListener('pointerover', (e) => {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    const el = e.target.closest('[data-cell]');
    if (el && el !== cur) select(el);
  });
  main.addEventListener('focusin', (e) => { const el = e.target.closest('[data-cell]'); if (el && el !== cur) select(el); });
  document.addEventListener('langchange', () => { if (cur) setFx(fxOf(cur)); });

  let raf = 0;
  const refresh = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { build(); lastBox = ''; if (cur) select(cur, false); }); };
  if ('ResizeObserver' in window) new ResizeObserver(refresh).observe(main);
  addEventListener('resize', refresh);
  build();

  const h1 = $('.x-hero h1');
  setFx(fxOf(h1));
  const first = () => { if (!cur) select(h1, false); };
  h1.addEventListener('transitionend', (e) => { if (e.target === h1 && e.propertyName === 'transform') first(); });
  setTimeout(first, 2600);
  requestAnimationFrame(() => $$('.x-hero .rise').forEach((e) => e.classList.add('in')));
})();
