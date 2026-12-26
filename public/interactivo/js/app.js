import { M, clamp, lerp, damp, angDelta } from './mate.js';
import { Motor } from './motor.js';
import { Malla, F } from './mate.js';
import { pintarFijas, lienzosVivos, pintarViva, VIVA, manoPuntos, DATOS } from './pintura.js';
import { construir, Mapa, CUARTOS, cuartoDe, SUELO, PINTA, REFLEJOS, ARCO, TOTAL_MONEDAS, SALA } from './casa.js';
import { Personita, Gato, ROPA } from './personita.js';
import { INFO } from './textos.js';
import { Sonido } from './sonido.js';
import { Bolsillo, Pescador, PESCA, dibujar } from './bolsillo.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches, TACTIL = matchMedia('(pointer: coarse)').matches;
const P = window.PROJECTS, en = () => document.documentElement.lang === 'en', tx = (p) => (Array.isArray(p) ? p[en() ? 1 : 0] : p);
const body = document.body, cv = $('#lienzo');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/* ───── Idioma: misma preferencia que el portfolio clásico ───── */
let guardado = null; try { guardado = localStorage.getItem('lang'); } catch (e) { /* sin storage */ }
function idioma(l, guardar) {
  document.documentElement.lang = l; $$('[data-en]').forEach((e) => { const v = e.getAttribute(l === 'en' ? 'data-en' : 'data-es'); if (v !== null && e.innerHTML !== v) e.innerHTML = v; });
  const b = $('#bIdi'); b.textContent = l === 'en' ? 'ES' : 'EN'; b.setAttribute('aria-label', l === 'en' ? 'Cambiar a español' : 'Switch to English');
  const nom = (s, e, i) => { const n = $(s); n.title = l === 'en' ? i : e; n.setAttribute('aria-label', n.title); };
  nom('#bSon', 'Sonido', 'Sound'); nom('#bHora', 'Cambiar la hora del día', 'Change the time of day'); nom('#bCerrar', 'Cerrar', 'Close'); nom('#bLista', 'Lista de proyectos', 'Project list'); nom('[data-v=iso]', 'Vista isométrica', 'Isometric view'); nom('[data-v=alto]', 'Vista desde arriba', 'Top view'); nom('[data-v=fpv]', 'Primera persona', 'First person');
  cv.setAttribute('aria-label', l === 'en' ? 'A 3D house. Walk with the arrow keys or WASD, press E to open what is in front of you. Every project is also in the project list.' : 'Una casa en 3D. Caminá con las flechas o WASD y apretá E para abrir lo que tenés adelante. Todos los proyectos están también en la lista.');
  $('#como').innerHTML = TACTIL ? tx(['Tocá el piso para caminar y los objetos para abrirlos.', 'Tap the floor to walk and the objects to open them.']) : tx(['Caminás con <kbd>WASD</kbd>, las flechas o haciendo clic en el piso. Con <kbd>espacio</kbd> saltás.', 'Walk with <kbd>WASD</kbd>, the arrow keys, or by clicking the floor. <kbd>Space</kbd> jumps.']);
  document.title = l === 'en' ? 'Nicolás Palermo · The house' : 'Nicolás Palermo · La casa';
  if (guardar) { try { localStorage.setItem('lang', l); } catch (e) { /* sin storage */ } }
  document.dispatchEvent(new Event('langchange'));
}
idioma(guardado === 'es' ? 'es' : 'en');

/* ───── Estado ───── */
const estado = { vista: 'iso', hora: 0, juego: false, abierto: null, vistos: new Set(), zoom: 1, tiempo: 0 };
try { JSON.parse(localStorage.getItem('casa-vistos') || '[]').forEach((i) => P[i] && estado.vistos.add(i)); } catch (e) { /* sin storage */ }
const HORAS = [
  { n: ['Mediodía', 'Midday'], sol: [-0.52, 0.86, 0.42], amb: [0.64, 0.68, 0.80], solC: [0.58, 0.50, 0.36], bg: [0.66, 0.85, 0.82], bg2: [0.33, 0.62, 0.80], lamp: 0.12, noche: 0, aire: '#1c1a26' },
  { n: ['Atardecer', 'Sunset'], sol: [-0.72, 0.52, 0.46], amb: [0.60, 0.50, 0.68], solC: [0.72, 0.42, 0.18], bg: [0.97, 0.68, 0.55], bg2: [0.55, 0.42, 0.72], lamp: 0.75, noche: 0.25, aire: '#1c1a26' },
  { n: ['Noche', 'Night'], sol: [0.42, 0.80, 0.45], amb: [0.24, 0.27, 0.48], solC: [0.14, 0.18, 0.32], bg: [0.10, 0.11, 0.24], bg2: [0.05, 0.05, 0.15], lamp: 1.6, noche: 1, aire: '#fffdf8' }
];
const amb = JSON.parse(JSON.stringify(HORAS[0]));
let motor, casa, mapa, yo, gato, marcas = [], son = new Sonido();
const pinta = new Uint8Array(PINTA.w * PINTA.h); let pintado = 0, todo = 0, festejo = false;

const cam = { ojo: [40, 40, 50], mira: [0, 0, 0], fov: 0.4, yaw: 0.70, fy: Math.PI, fp: 0, k: 1, dx: 0 };
let desde = null, tr = 1;

/* ───── Cámara ───── */
const asp = () => motor.css[0] / motor.css[1];
function camara(modo) {
  const a = asp();
  if (modo === 'portada') { const w = RM ? 0 : Math.sin(estado.tiempo * 0.12) * 0.10, y = 0.70 + w, p = 0.66, d = a > 1 ? 100 / Math.min(1, a / 1.55) : 118 / Math.max(0.62, a); const t = a > 1 ? [-6.6 - clamp((a - 1.6) * 7, 0, 3), 0, 2.6 + clamp((a - 1.6) * 5, 0, 2)] : [1.5, 0, 9.5]; return { mira: t, ojo: [t[0] + Math.sin(y) * Math.cos(p) * d, Math.sin(p) * d, t[2] + Math.cos(y) * Math.cos(p) * d], fov: 0.36 }; }
  const ancho = Math.max(1, 0.74 / a);
  if (modo === 'fpv') { const e = [yo.x + Math.sin(cam.fy) * 0.08, yo.y + 1.22 + (yo.h || 0) - 0.1 * (yo.sit || 0) + Math.abs(Math.cos(yo.f)) * 0.03 * yo.amt, yo.z + Math.cos(cam.fy) * 0.08]; return { ojo: e, mira: [e[0] + Math.sin(cam.fy) * Math.cos(cam.fp) * 4, e[1] + Math.sin(cam.fp) * 4, e[2] + Math.cos(cam.fy) * Math.cos(cam.fp) * 4], fov: a > 1 ? 1.12 : 1.3 }; }
  const top = modo === 'alto', p = top ? 1.5 : 0.655, y = top ? 0 : 0.70, d = (top ? 40 : 27) * ancho * estado.zoom; const t = [cam.sx, 0.55, cam.sz];
  /* con la hoja abierta, el objeto queda en la mitad libre */
  if (cam.dx > 0.001) { const w = 2 * Math.tan(0.2) * d * a * 0.23 * cam.dx; t[0] += Math.cos(y) * w; t[2] -= Math.sin(y) * w; }
  return { mira: t, ojo: [t[0] + Math.sin(y) * Math.cos(p) * d, t[1] + Math.sin(p) * d, t[2] + Math.cos(y) * Math.cos(p) * d], fov: 0.4 };
}
const modoCam = () => (estado.juego ? estado.vista : 'portada');
function transicion() { desde = { ojo: [...cam.ojo], mira: [...cam.mira], fov: cam.fov }; tr = RM ? 1 : 0; }

/* ───── Muros: se bajan los que tapan ───── */
const ARRIBA = { 1: ['iBH', 'iOH'], 2: ['nT', 'wT'], 3: ['nB', 'iTB'], 4: ['nK', 'iBK'], 5: ['iTO', 'wO'], 6: ['iKD', 'iHD'], 7: ['cN', 'cW'], 8: ['zN', 'zW'], 0: [] };
function muros(dt, c) {
  const v = modoCam(), out = c === 0;
  for (const n in casa.muros) {
    const w = casa.muros[n]; let h;
    if (v === 'fpv') h = w.h; else if (v === 'alto') h = 1.0;
    else if (v === 'portada') h = ['nT', 'nB', 'nK', 'wT', 'wO', 'cN', 'cW'].includes(n) ? w.h : ['iBH', 'iOH', 'iTB', 'iBK', 'iTO', 'iKD', 'iHD'].includes(n) ? 1.05 : 0.3;
    else { h = 0.3; if (ARRIBA[c].includes(n)) h = w.h; else if (['nT', 'nB', 'nK', 'wT', 'wO'].includes(n)) { h = w.h; if (out && yo.z < -8) h = 0.3; if (out && yo.x < -12 && yo.x > -17 && yo.z > -9) h = 0.3; } else if (n === 'cN' || n === 'cW') { h = w.h; if (out && yo.x < -14 && yo.z < 5 && yo.z > -2) h = 0.3; if (out && yo.x < -20) h = 0.3; } }
    w.corte = w.listo ? damp(w.corte, h, 7, dt) : h; w.listo = 1; if (Math.abs(w.corte - h) < 0.004) w.corte = h;
    if (w.decos) for (const d of w.decos) { const lleno = w.corte > w.h - 0.02; d.clip = lleno ? 99 : w.corte; }
  }
}

/* ───── Entrada ───── */
const teclas = new Set(), MOV = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
let ruta = null, meta = null, sigue = null, joy = [0, 0], hover = null;
const libre = (e) => !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && !e.target.isContentEditable;
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { if (estado.abierto) cerrar(); return; }
  if (motor && libre(e) && konami(e)) { e.preventDefault(); return; }
  if (!libre(e) || e.ctrlKey || e.metaKey || e.altKey || estado.abierto) return;
  if (!estado.juego) { if (MOV[e.code] && motor) entrar(); else return; }
  if (MOV[e.code]) { teclas.add(e.code); ruta = meta = null; if (e.target.tagName !== 'BUTTON') e.preventDefault(); else cv.focus({ preventScroll: true }); }
  else if (e.repeat) return;
  else if (e.code === 'KeyE' || ((e.key === 'Enter' || e.key === ' ') && !/^(BUTTON|A)$/.test(e.target.tagName))) { e.preventDefault(); if (e.key === ' ') saltar(); else if (cercano) usar(cercano); }
  else if (e.code === 'KeyV') vista({ iso: 'alto', alto: 'fpv', fpv: 'iso' }[estado.vista]);
  else if (e.code === 'KeyN') hora(); else if (e.code === 'KeyI') { if (!$('#bBolso').hidden) abrir('bolsillo'); } else if (e.code === 'KeyP') lista();
});
addEventListener('keyup', (e) => teclas.delete(e.code)); addEventListener('blur', () => { teclas.clear(); sigue = null; });

function rayo(cx, cy) { const x = (cx / motor.css[0]) * 2 - 1, y = 1 - (cy / motor.css[1]) * 2, a = M.pt(IVP, [x, y, -1]), b = M.pt(IVP, [x, y, 1]), d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d); return [a, d.map((v) => v / l)]; }
function apunta(cx, cy) {
  const [o, d] = rayo(cx, cy); let mejor = null, mt = 1e9;
  for (const p of casa.puntos) { const b = p.caja, lo = [b[0], 0, b[1]], hi = [b[2], b[4], b[3]]; let t0 = 0, t1 = 1e9; for (let i = 0; i < 3; i++) { const q = 1 / d[i]; let u = (lo[i] - o[i]) * q, v = (hi[i] - o[i]) * q; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); } if (t0 <= t1 && t0 < mt && (estado.vista !== 'fpv' || t0 < 9)) { mt = t0; mejor = p; } }
  const g = [gato.x - o[0], piso(gato.x, gato.z) + 0.2 - o[1], gato.z - o[2]], gt = g[0] * d[0] + g[1] * d[1] + g[2] * d[2], gd = Math.hypot(g[0] - d[0] * gt, g[1] - d[1] * gt, g[2] - d[2] * gt), esGato = gt > 0 && gd < 0.3 * (gato.esc || 1) && gt < mt + 0.3;
  const q = [yo.x - o[0], yo.y + 0.7 - o[1], yo.z - o[2]], qt = q[0] * d[0] + q[1] * d[1] + q[2] * d[2], esYo = estado.vista !== 'fpv' && qt > 0 && Math.hypot(q[0] - d[0] * qt, q[1] - d[1] * qt, q[2] - d[2] * qt) < 0.42 && qt < mt + 0.5;
  let suelo = null; if (d[1] < -0.02) { const t = -o[1] / d[1]; if (estado.vista !== 'fpv' || t < 14) suelo = [o[0] + d[0] * t, o[2] + d[2] * t]; } return { p: mejor, piso: suelo, gato: esGato, yo: esYo };
}
const dedos = new Map(); let baj = null, pin = 0;
cv.addEventListener('pointerdown', (e) => { if (!estado.juego || estado.abierto) { if (estado.abierto) cerrar(); return; } cv.focus({ preventScroll: true }); cv.setPointerCapture(e.pointerId); dedos.set(e.pointerId, [e.clientX, e.clientY]); if (dedos.size === 2) { const [a, b] = [...dedos.values()]; pin = Math.hypot(a[0] - b[0], a[1] - b[1]); baj = null; sigue = null; return; } baj = { x: e.clientX, y: e.clientY, t: performance.now(), m: 0 }; });
cv.addEventListener('pointermove', (e) => {
  const v = dedos.get(e.pointerId);
  if (dedos.size === 2 && v) { dedos.set(e.pointerId, [e.clientX, e.clientY]); const [a, b] = [...dedos.values()], n = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pin) estado.zoom = clamp((estado.zoom * pin) / n, 0.55, 1.9); pin = n; return; }
  if (baj && v) { const dx = e.clientX - v[0], dy = e.clientY - v[1]; baj.m += Math.hypot(dx, dy); dedos.set(e.pointerId, [e.clientX, e.clientY]); if (estado.vista === 'fpv') { if (baj.m > 5) { cam.fy -= dx * 0.0052; cam.fp = clamp(cam.fp - dy * 0.0042, -1.1, 0.9); } } else if (baj.m > 12 || performance.now() - baj.t > 220) sigue = [e.clientX, e.clientY]; }
  else if (motor && estado.juego && e.pointerType === 'mouse') { hover = apunta(e.clientX, e.clientY).p; }
});
const suelta = (e) => { dedos.delete(e.pointerId); const b = baj; baj = null; if (sigue) { sigue = null; return; } if (!b || b.m > 12 || !estado.juego) return; const a = apunta(e.clientX, e.clientY); if (a.yo) saltar(); else if (a.gato) { mimar(); } else if (a.p) irA(a.p); else if (a.piso) { ruta = mapa.ruta(yo.x, yo.z, a.piso[0], a.piso[1]); meta = null; if (ruta) { pulso = { x: ruta[ruta.length - 1][0], z: ruta[ruta.length - 1][1], t: 0 }; } } };
cv.addEventListener('pointerup', suelta); cv.addEventListener('pointercancel', (e) => { dedos.delete(e.pointerId); baj = sigue = null; }); cv.addEventListener('pointerleave', () => { hover = null; });
cv.addEventListener('wheel', (e) => { e.preventDefault(); if (estado.juego) estado.zoom = clamp(estado.zoom * Math.exp(e.deltaY * 0.0011), 0.55, 1.9); }, { passive: false });
{ const j = $('#joy'), n = $('i', j); const mv = (e) => { const r = j.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / 46, y = (e.clientY - r.top - r.height / 2) / 46; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } joy = [x, -y]; n.style.transform = `translate(${x * 40}px,${y * 40}px)`; }; j.addEventListener('pointerdown', (e) => { j.setPointerCapture(e.pointerId); ruta = meta = null; mv(e); }); j.addEventListener('pointermove', (e) => { if (j.hasPointerCapture(e.pointerId)) mv(e); }); const f = () => { joy = [0, 0]; n.style.transform = ''; }; j.addEventListener('pointerup', f); j.addEventListener('pointercancel', f); }
let pulso = null;

/* ───── Puntos de interés ───── */
let cercano = null;
const nombre = (p) => (p.id === 'secreto' && puertaA.abierta ? tx(['Bajar por la escalera', 'Go down the stairs']) : P[p.id] ? tx(P[p.id].short) : tx(p.t || INFO[p.id].t)), PROY = () => casa.puntos.filter((p) => P[p.id] && p.id !== 'also');
function irA(p) { if (Math.hypot(p.st[0] - yo.x, p.st[1] - yo.z) < 0.7 || p === cercano) { usar(p); return; } ruta = mapa.ruta(yo.x, yo.z, p.st[0], p.st[1]); meta = p; if (!ruta) usar(p); }
function mimar() { if (Math.hypot(gato.x - yo.x, gato.z - yo.z) > 2.2) { ruta = mapa.ruta(yo.x, yo.z, gato.x, gato.z); meta = null; } gato.mimo = 3.2; son.ronroneo();
  mimos = estado.tiempo - mimoT < 6 ? mimos + 1 : 1; mimoT = estado.tiempo; if (mimos >= 5) { mimos = 0; gato.gigante = 20; festejar(gato.x, 0.6, gato.z); aviso(tx(['Demasiados mimos: ¡gato gigante!', 'Too much petting: giant cat!']), 3200); } else aviso(tx(['El gato ronronea', 'The cat purrs']), 1800); }
let mimos = 0, mimoT = -99;
/* ───── Monedas, pesca y arcade ───── */
const bol = new Bolsillo(TOTAL_MONEDAS); let pesca = null, cartaT = 0;
const reach = 0.62;
function monedas(t) { casa.monedas.forEach((m, i) => { if (m.oculto) return; m.m = M.chain(M.t(m.x, m.y + Math.sin(t * 2 + i) * 0.04, m.z), M.ry(t * 2.4 + i)); if (estado.juego && Math.hypot(m.x - yo.x, m.z - yo.z) < 0.48 && Math.abs(m.y - (yo.y + (yo.h || 0) + 0.65)) < reach) { m.oculto = true; moneda(m.id, m.x, m.y, m.z); } }); }
function moneda(id, x, y, z) {
  if (!bol.moneda(id)) return false; const n = bol.m.length, T = TOTAL_MONEDAS; son.moneda(); if (x !== undefined) festejar(x, y, z, 14); bolso(true);
  if (n === T) { yo.oro = true; yo.vestir(ROPA.length - 1); yo.tipo = 3; yo.salto = 1; festejar(yo.x, 1.2, yo.z); son.fiesta(); aviso(tx([`¡${T}/${T}! Juntaste todas las monedas: te ganaste el traje dorado`, `${T}/${T}! You found every coin: the golden outfit is yours`]), 6500); }
  else if (n === 1) aviso(tx([`¡Moneda 1/${T}! Hay ${T - 1} más. Algunas piden un buen salto y otras hay que ganárselas`, `Coin 1/${T}! There are ${T - 1} more. Some need a good jump, others have to be earned`]), 6000); else aviso(tx([`¡Moneda ${n}/${T}!`, `Coin ${n}/${T}!`]), 2400); return true;
}
function carta(id, tit, sub, pie) { const c = $('#carta'); c.innerHTML = `<canvas width="240" height="240" aria-hidden="true"></canvas><div><b>${esc(tit)}</b><p>${esc(sub)}</p>${pie ? `<small>${esc(pie)}</small>` : ''}</div>`; dibujar($('canvas', c), id); c.classList.add('ve'); clearTimeout(cartaT); cartaT = setTimeout(() => c.classList.remove('ve'), 5200); }
function sacar() {
  festejar(yo.x + Math.sin(yo.dir) * 1.6, 0.1, yo.z + Math.cos(yo.dir) * 1.6, 10);
  if (!bol.m.includes('estanque') && bol.lances >= 3 && (Math.random() < 0.4 || bol.lances >= 6)) { carta('moneda', tx(['¡Una moneda!', 'A coin!']), tx(['Estaba en el fondo del estanque.', 'It was at the bottom of the pond.'])); moneda('estanque'); return; }
  const q = bol.sortear(), { nuevo, primera, faltan } = bol.pescar(q); son.abre(); bolso(true); const C = PESCA.length;
  carta(q.id, tx(q.n), tx(q.d), primera ? tx([`Tu primera pesca. En este estanque hay ${faltan} cosas más por descubrir.`, `Your first catch. There are ${faltan} more things to discover in this pond.`]) : nuevo ? (faltan ? tx([`¡Nuevo! Te ${faltan === 1 ? 'falta 1' : `faltan ${faltan}`}.`, `New! ${faltan} to go.`]) : tx([`¡Completaste las ${C}!`, `You found all ${C}!`])) : tx([`Ya tenés ${bol.p[q.id]}.`, `You have ${bol.p[q.id]} now.`]));
  if (nuevo && !faltan) { festejar(yo.x, 1.2, yo.z); son.fiesta(); }
}
function bolso(late) { const b = $('#bBolso'), n = bol.m.length, p = bol.tipos; b.hidden = !n && !p; $('i', b).textContent = `${n}/${TOTAL_MONEDAS}`; $('em', b).textContent = `${p}/${PESCA.length}`; b.setAttribute('aria-label', tx([`Tu bolsillo: ${n} de ${TOTAL_MONEDAS} monedas y ${p} de ${PESCA.length} pescas`, `Your pocket: ${n} of ${TOTAL_MONEDAS} coins and ${p} of ${PESCA.length} catches`])); if (late) { b.classList.remove('late'); void b.offsetWidth; b.classList.add('late'); } }
function fichaBolsillo() {
  const n = bol.m.length, p = bol.tipos, C = PESCA.length; let top = 0; try { top = +localStorage.getItem('casa-arcade-mejor') || 0; } catch (e) { /* sin storage */ }
  return `<h2 id="hojaT">${tx(['Tu bolsillo', 'Your pocket'])}</h2><h3>${tx(['Monedas', 'Coins'])} · ${n}/${TOTAL_MONEDAS}</h3><div class="b-mon">${Array.from({ length: TOTAL_MONEDAS }, (_, i) => (i < n ? '<canvas width="96" height="96" data-dib="moneda"></canvas>' : '<span></span>')).join('')}</div><p class="c-nota">${n === TOTAL_MONEDAS ? tx(['Las tenés todas. El traje dorado está en el espejo del cuarto de los chicos.', "You have them all. The golden outfit is in the mirror in the kids' room."]) : tx(['Hay una por cuarto, y algunas en lugares menos obvios.', 'There is one per room, and some in less obvious places.'])}</p>
    <h3>${tx(['Pesca', 'Catches'])} · ${p}/${C}</h3><ul class="b-pes">${PESCA.map((q) => (bol.p[q.id] ? `<li><canvas width="160" height="160" data-dib="${q.id}"></canvas><b>${tx(q.n)}</b><p>${tx(q.d)}</p>${bol.p[q.id] > 1 ? `<i>×${bol.p[q.id]}</i>` : ''}</li>` : `<li class="no"><span aria-hidden="true">?</span><b>${tx(['Sin descubrir', 'Undiscovered'])}</b></li>`)).join('')}</ul><p class="c-nota">${p === C ? tx(['No queda nada en el estanque. Salvo el pato.', 'Nothing left in the pond. Except the duck.']) : tx([`Te ${C - p === 1 ? 'falta 1 cosa' : `faltan ${C - p} cosas`} por pescar.`, `${C - p} still to catch.`])}</p>${top ? `<h3>${tx(['Arcade', 'Arcade'])}</h3><p>${tx(['Tu mejor puntaje en «Cierre de mes»', 'Your best score in “Month-end”'])}: <b>${top}</b></p>` : ''}`;
}
async function jugar() {
  if (estado.arcade) return; estado.arcade = 1; teclas.clear(); $('#accion').hidden = true; let A; try { A = await import('./arcade.js'); } catch (e) { estado.arcade = 0; aviso(tx(['No se pudo encender la máquina', 'The machine would not start'])); return; }
  let mejor = 0; try { mejor = +localStorage.getItem('casa-arcade-mejor') || 0; } catch (e) { /* sin storage */ } let gano = false;
  estado.arcade = new A.Arcade({ ingles: en(), sonido: son.on, movimientoReducido: RM, alMejor: (p) => { if (p > mejor) { mejor = p; try { localStorage.setItem('casa-arcade-mejor', p); } catch (e) { /* sin storage */ } } }, alPuntaje: () => { gano = true; }, alCerrar: () => { estado.arcade = 0; cv.focus({ preventScroll: true }); if (gano) moneda('arcade', yo.x, 1.4, yo.z); } });
  window.__casa.arcade = estado.arcade;
}
/* ───── El pasadizo y la sala de máquinas ───── */
const CAPAS = [['la casa terminada', 'the finished house'], ['solo líneas', 'lines only'], ['hacia dónde mira cada cara', 'which way each face points'], ['distancia a la cámara', 'distance to the camera'], ['solo luz y sombra', 'light and shadow only'], ['sin estilos', 'no styles'], ['qué píxel es de qué cuarto', 'which pixel belongs to which room'], ['un color por objeto', 'one colour per object']];
let mapaCasa, mapaSala, listaCasa, listaSala, velo = 0, veloA = 0, palT = 0; const puertaA = { k: 0, abierta: false };
function tirarLibro() { if (!puertaA.abierta) { puertaA.abierta = true; son.puerta(); const p = casa.puntos.find((q) => q.id === 'secreto'); p.el.textContent = nombre(p); p.w = 0; aviso(tx(['Algo se movió detrás de los libros…', 'Something moved behind the books…']), 3000); return; } if (puertaA.k > 0.85) cambiarPiso(true); }
function cambiarPiso(baja) {
  if (veloA) return; veloA = 1; teclas.clear(); ruta = meta = null; if (baja) son.puerta();
  setTimeout(() => { estado.sala = baja; mapa = baja ? mapaSala : mapaCasa; yo.x = baja ? 36.2 : 2.85; yo.z = baja ? 2.3 : -6.6; yo.y = 0; yo.vx = yo.vz = 0; yo.dir = baja ? -2.4 : 0.4; yo.obj = null; cam.fy = yo.dir; cam.fp = 0; cam.sx = yo.x; cam.sz = yo.z; tr = 1; gato.x = yo.x + (baja ? -0.6 : 0.5); gato.z = yo.z + 0.5; gato.est = 'sienta'; gato.ruta = null; motor.SVP = null; capaBoton(); veloA = 0; if (baja && !estado.vioSala) { estado.vioSala = 1; aviso(tx(['Encontraste la sala de máquinas. La palanca muestra cómo se arma el dibujo', 'You found the engine room. The lever shows how the drawing is put together']), 5200); } }, RM ? 60 : 420);
}
function siguienteCapa() { estado.modo = ((estado.modo || 0) + 1) % CAPAS.length; palT = 1; son.pop(); aviso(tx(['Pantalla: ', 'Screen: ']) + tx(CAPAS[estado.modo]), 2200); }
function capaBoton() { const b = $('#bCapa'); b.hidden = !estado.modo || !!estado.sala; if (!b.hidden) b.textContent = tx(['Viendo: ', 'Viewing: ']) + tx(CAPAS[estado.modo]) + '  ✕'; }
/* la casa vista desde arriba, para la pantalla grande */
function pantalla(t) { const y = 0.7 + Math.sin(t * 0.15) * 0.5, p = 0.68, d = 72, T = [-3, 0, 1.5], ojo = [T[0] + Math.sin(y) * Math.cos(p) * d, Math.sin(p) * d, T[2] + Math.cos(y) * Math.cos(p) * d], fov = 0.36, as = 4.5 / 1.84, V = M.look(ojo, T, [0, 1, 0]), th = Math.tan(fov / 2), nn = 30, ff = 120; return { items: listaCasa, amb: amb.amb, solC: amb.solC, bg: amb.bg, bg2: amb.bg2, modo: estado.modo || 0, prof: [54, 92], fpv: false, cam: ojo, fov, VP: M.mul(M.persp(fov, as, nn, ff), V), eje: { f: [-V[2], -V[6], -V[10]], r: [V[0], V[4], V[8]].map((x) => x * th * as), u: [V[1], V[5], V[9]].map((x) => x * th), n: nn, l: ff }, trazo: 0.7 }; }
/* ───── Sorpresas ───── */
let combo = 0, pide = false, quieto = 0;
function saltar() {
  if (!estado.juego || estado.abierto || yo.sent) return; if (yo.salto > 0) { pide = yo.salto < 0.3; return; }
  combo = combo < 3 && estado.tiempo - (yo.fin || -9) < 0.38 ? combo + 1 : 1; yo.tipo = combo; yo.salto = 1; quieto = 0; son.salto(combo); if (combo === 3 && !estado.triple) { estado.triple = 1; aviso(tx(['¡Triple salto!', 'Triple jump!']), 1600); }
}
/* arriba arriba abajo abajo izquierda derecha izquierda derecha B A Enter */
const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'KeyB', 'KeyA', 'Enter']; let kon = 0;
function konami(e) {
  if (e.repeat) return false; const c = e.code === 'NumpadEnter' ? 'Enter' : e.code; if (c === KONAMI[kon]) kon++; else kon = c === KONAMI[0] ? (kon === 2 ? 2 : 1) : 0; if (kon < KONAMI.length) return false; kon = 0;
  if (estado.abierto) cerrar(); if (!estado.juego) entrar(); teclas.clear(); estado.fiesta = 26; festejar(yo.x, 1.2, yo.z); son.fiesta(); combo = 2; yo.fin = estado.tiempo; if (!yo.sent && !yo.salto) saltar(); aviso(tx(['¡Los cuartos se intercambiaron los estilos!', 'The rooms have swapped styles!']), 3600); return true;
}
const pap = []; /* papelitos */
function festejar(x, y, z, n = 99) { casa.papelitos.forEach((it, i) => { if (i >= n) return; const a = Math.random() * 6.283, v = 0.8 + Math.random() * 2.2; pap[i] = { it, x, y, z, vx: Math.cos(a) * v, vy: 3.2 + Math.random() * 2.6, vz: Math.sin(a) * v, a, g: 4 + Math.random() * 7, t: 0 }; }); }
function volar(dt) { for (const p of pap) { if (!p || p.it.oculto && p.t > 0) continue; p.t += dt; p.vy = Math.max(-1.3, p.vy - 7.5 * dt); p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vx *= 1 - 0.9 * dt; p.vz *= 1 - 0.9 * dt; p.it.oculto = p.t > 3.4 || p.y < -0.1; p.it.m = M.chain(M.t(p.x, p.y, p.z), M.ry(p.a), M.rx(p.t * p.g)); } }
const tono = (h) => [0, 1, 2].map((i) => 0.5 + 0.5 * Math.cos(6.283 * (h + i / 3)));
function levantar() { const p = yo.sent; if (!p) return; pesca.soltar(); yo.sent = null; yo.x = p.st[0]; yo.z = p.st[1]; yo.vx = yo.vz = 0; }
function sentar(p) { yo.sent = p; yo.sentT = 0; yo.vx = yo.vz = 0; if (p.pesca) { pesca.empezar(); return; } son.pop(); if (!estado.sento) { estado.sento = 1; aviso(tx(['Caminá para levantarte', 'Walk to stand up'])); } }
function usar(p) {
  ruta = null; meta = null; teclas.clear();
  if (p.id === 'arcade') { jugar(); return; }
  if (p.id === 'asiento') { if (yo.sent !== p) sentar(p); else if (p.pesca) pesca.accion(); else if (p.haz === 'canal') { estado.canal = (estado.canal || 0) + 1; son.pop(); } else levantar(); return; }
  if (yo.sent) levantar(); yo.obj = Math.atan2((p.caja[0] + p.caja[2]) / 2 - yo.x, (p.caja[1] + p.caja[3]) / 2 - yo.z);
  if (p.id === 'espejo') { yo.vestir(yo.ropa + 1); yo.salto = 1; son.pop(); aviso(tx(['Cambio de ropa', 'New outfit']) + ` ${yo.ropa + 1}/${yo.trajes}`); return; }
  if (p.id === 'secreto') { tirarLibro(); return; } if (p.id === 'subir') { cambiarPiso(false); return; } if (p.id === 'capas') { siguienteCapa(); return; }
  if (p.id === 'burmi') { tocar = 1; son.campana(); }
  abrir(p.id);
}
let tocar = 0;
function viajar(p) { yo.sent = null; pesca.soltar(); if (!!estado.sala !== (p.room === 8)) { estado.sala = p.room === 8; mapa = estado.sala ? mapaSala : mapaCasa; motor.SVP = null; capaBoton(); } estado.juego = true; body.dataset.estado = 'juego'; yo.x = p.st[0]; yo.z = p.st[1]; cam.sx = yo.x; cam.sz = yo.z; cam.fy = Math.atan2(p.pos[0] - yo.x, p.pos[2] - yo.z); cam.fp = 0; yo.dir = cam.fy; transicion(); usar(p); }

/* ───── Hoja lateral ───── */
const hoja = $('#hoja'), hojaC = $('#hojaC'), demos = new Map(); let demo = null, vuelta = null;
const link = (u, t, pri) => `<a class="c-btn${pri ? ' pri' : ''}" href="${u}"${/^mailto|^\//.test(u) ? '' : ' target="_blank" rel="noopener"'}>${t}</a>`;
function fichaP(id) {
  const p = P[id]; if (p.also) return `<p class="c-tipo">${tx(p.kind)}</p><h2 id="hojaT">${tx(p.name)}</h2>${p.also.map((a) => `<h3>${tx(a[0])}</h3><p class="c-txt" style="margin-top:0">${tx(a[1])}</p>`).join('')}`;
  const n = window.DEMO_NOTES[id];
  return `<p class="c-tipo">${tx(p.kind)}</p><h2 id="hojaT">${tx(p.name)}</h2><p class="c-lead">${tx(p.tagline)}</p>
    ${p.link || p.live ? `<div class="c-links">${p.live ? link(p.live, tx(['Verlo en vivo', 'See it live']) + ' ↗', 1) : ''}${p.link ? link(p.link, tx(['Código y descarga', 'Code and download']) + ' ↗', !p.live) : ''}</div>` : ''}
    <div class="c-obj ${p.skin}" id="objeto"></div><p class="c-nota">${n ? tx(n) : tx(['Datos inventados para la demo.', 'Made-up data for the demo.'])}</p>
    ${p.how ? `<p class="c-txt">${tx(p.how)}</p>` : ''}<ul class="c-puntos">${p.points.map((q) => `<li>${tx(q)}</li>`).join('')}</ul>
    <div class="c-datos">${p.facts.map((f) => `<div><b>${tx(f[0])}</b><span>${tx(f[1])}</span></div>`).join('')}</div><ul class="c-chips">${p.stack.map((s) => `<li>${s}</li>`).join('')}</ul>`;
}
function fichaLista() {
  return `<h2 id="hojaT">${tx(['Todo lo que hay en la casa', 'Everything in the house'])}</h2><p class="c-lead">${tx(['Elegí algo y te llevo hasta ahí.', 'Pick something and I will take you there.'])}</p><div class="c-lista">${[1, 2, 3, 4, 5, 6, 7, 0].map((c) => { const ps = casa.puntos.filter((p) => p.room === c && !p.accion); return ps.length ? `<section><h3>${tx(CUARTOS[c].n)}</h3><ul>${ps.map((p) => `<li><button type="button" data-ir="${p.id}"><b>${esc(nombre(p))}</b><span>${P[p.id] ? tx(P[p.id].kind) : ''}</span>${estado.vistos.has(p.id) ? `<em>${tx(['visto', 'seen'])}</em>` : ''}</button></li>`).join('')}</ul></section>` : ''; }).join('')}</div>`;
}
function llenar(id) {
  if (demo) { try { demo.api.stop && demo.api.stop(); } catch (e) { /* demo */ } demo.el.remove(); demo = null; }
  const p = casa.puntos.find((q) => q.id === id); $('#hojaR').textContent = p ? tx(CUARTOS[p.room].n) : tx(['Índice', 'Index']);
  hojaC.innerHTML = id === 'lista' ? fichaLista() : id === 'bolsillo' ? fichaBolsillo() : P[id] ? fichaP(id) : INFO[id].h(tx, link);
  if (id === 'bolsillo') { $('#hojaR').textContent = tx(['Lo que juntaste', 'What you have found']); $$('[data-dib]', hojaC).forEach((c) => dibujar(c, c.dataset.dib)); }
  if (p) { const v = casa.puntos.filter((q) => q.room === p.room && !q.accion); if (v.length > 1) { const s = v[(v.indexOf(p) + 1) % v.length]; hojaC.insertAdjacentHTML('beforeend', `<div class="c-pie"><button type="button" class="c-btn" data-cerrar>${tx(['Seguir caminando', 'Keep walking'])}</button><button type="button" class="c-btn" data-ir="${s.id}">${esc(nombre(s))} →</button></div>`); } }
  const ob = $('#objeto', hojaC); if (ob && window.DEMOS[id]) {
    let d = demos.get(id); if (!d) { const el = document.createElement('div'); el.className = 'stage'; el.dataset.demo = id; ob.appendChild(el); let api = {}; try { api = window.DEMOS[id](el) || {}; } catch (e) { console.error('demo ' + id, e); } d = { el, api }; demos.set(id, d); } else ob.appendChild(d.el);
    demo = d; requestAnimationFrame(() => { if (demo === d) { try { d.api.start && d.api.start(); } catch (e) { console.error('demo ' + id, e); } } });
  } else if (ob) ob.remove();
}
function abrir(id) {
  $('#carta').classList.remove('ve');
  if (!estado.abierto) vuelta = document.activeElement; estado.abierto = id; llenar(id); hoja.hidden = false; hojaC.scrollTop = 0; hoja.focus({ preventScroll: true }); son.abre(); $('#accion').hidden = true;
  if (P[id] && !estado.vistos.has(id)) { estado.vistos.add(id); try { localStorage.setItem('casa-vistos', JSON.stringify([...estado.vistos])); } catch (e) { /* sin storage */ } contar(); }
  if (id !== 'lista' && id !== 'bolsillo') history.replaceState(null, '', '#' + id);
}
function cerrar() { if (!estado.abierto) return; estado.abierto = null; hoja.hidden = true; if (demo) { try { demo.api.stop && demo.api.stop(); } catch (e) { /* demo */ } } history.replaceState(null, '', location.pathname + location.search); (vuelta && vuelta.isConnected && !vuelta.hidden && vuelta !== body ? vuelta : cv).focus({ preventScroll: true }); if (estado.vistos.size && PROY().every((p) => estado.vistos.has(p.id)) && !estado.fin) { estado.fin = 1; aviso(tx([`Viste los ${PROY().length} proyectos. Hay un buzón en la entrada, por si querés escribirme.`, `You have seen all ${PROY().length} projects. There is a mailbox out front if you want to write to me.`]), 7000); yo.salto = 1; } }
const lista = () => (estado.abierto === 'lista' ? cerrar() : abrir('lista'));
function contar() { $('#cuenta').textContent = `${PROY().filter((p) => estado.vistos.has(p.id)).length}/${PROY().length}`; }
hoja.addEventListener('click', (e) => { const b = e.target.closest('[data-ir]'); if (b) { const p = casa.puntos.find((q) => q.id === b.dataset.ir); if (p) viajar(p); } else if (e.target.closest('[data-cerrar]')) cerrar(); });
let avT = 0; function aviso(t, ms = 2600) { const e = $('#toast'); e.textContent = t; e.classList.add('ve'); clearTimeout(avT); avT = setTimeout(() => e.classList.remove('ve'), ms); }

/* ───── Controles ───── */
function vista(v) { if (estado.vista === v) return; estado.vista = v; body.dataset.vista = v; $$('#vistas button').forEach((b) => { b.classList.toggle('on', b.dataset.v === v); b.setAttribute('aria-pressed', b.dataset.v === v); }); if (v === 'fpv') { cam.fy = yo.dir; cam.fp = -0.04; if (estado.juego) aviso(TACTIL ? tx(['Arrastrá para mirar', 'Drag to look around']) : tx(['Arrastrá con el mouse para mirar; las flechas a los costados giran', 'Drag with the mouse to look; left and right arrows turn'])); } transicion(); }
function hora() { estado.hora = (estado.hora + 1) % 3; body.style.setProperty('--aire', HORAS[estado.hora].aire); aviso(tx(HORAS[estado.hora].n), 1400); }
$$('#vistas button').forEach((b) => b.addEventListener('click', () => { if (motor) { if (!estado.juego) entrar(); vista(b.dataset.v); } }));
$('#bHora').addEventListener('click', hora); $('#bCapa').addEventListener('click', () => { estado.modo = 0; capaBoton(); cv.focus({ preventScroll: true }); }); $('#bBolso').addEventListener('click', () => (estado.abierto === 'bolsillo' ? cerrar() : abrir('bolsillo'))); $('#bLista').addEventListener('click', () => casa && lista()); $('#bCerrar').addEventListener('click', cerrar); $('#accion').addEventListener('click', () => cercano && usar(cercano));
$('#bSon').addEventListener('click', () => { const s = son.alternar(); $('#bSon').setAttribute('aria-pressed', s); });
$('#bIdi').addEventListener('click', () => { idioma(en() ? 'es' : 'en', true); if (!motor) return; motor.repintar(pintarFijas()); rotulos(); bolso(); capaBoton(); nomCuarto = -1; if (estado.abierto) llenar(estado.abierto); });
$('#bEntrar').addEventListener('click', () => entrar());
function entrar() { if (estado.juego) return; estado.juego = true; body.dataset.estado = 'juego'; cam.sx = yo.x; cam.sz = yo.z; transicion(); cv.focus({ preventScroll: true }); ruta = mapa.ruta(yo.x, yo.z, 0.5, 11.9); }

/* ───── Rótulos ───── */
const caps = $('#rotulos'); function rotulos() { caps.innerHTML = ''; for (const p of casa.puntos) { const e = document.createElement('div'); e.className = 'c-rot'; e.textContent = nombre(p); caps.appendChild(e); p.el = e; p.w = 0; } }

/* ───── Lazo ───── */
let VP = M.id(), IVP = M.id(), nomCuarto = -1, ult = 0, lentos = 0, cuadros = 0, turno = 0, brocha = 0;
const lp = new Float32Array(112), lc = new Float32Array(112), rooms = new Float32Array(32); CUARTOS.slice(1).forEach((c, i) => rooms.set(c.r, i * 4));
const piso = (x, z) => { const h = cuartoDe(x, z); if (h) return 0; const d = Math.max(-12.35 - x, x - 12.35, -8.35 - z, z - 8.35), e = Math.max(-20.3 - x, x + 14.7, 4.7 - z, z - 11.3), m = Math.min(d, e); return m <= 0 ? -0.015 : lerp(-0.015, SUELO, clamp(m / 0.25, 0, 1)); };

function mover(dt) {
  let mx = 0, mz = 0, giro = 0; const fp = estado.vista === 'fpv';
  if (estado.juego && !estado.abierto) for (const k of teclas) { const m = MOV[k]; if (fp && /^Arrow(Left|Right)/.test(k)) giro -= m[0]; else { mx += m[0]; mz += m[1]; } }
  mx += joy[0]; mz += joy[1]; cam.fy += giro * dt * 2.3;
  let vx = 0, vz = 0, v = 0; const L = Math.hypot(mx, mz);
  if (yo.sent) { if (L > 0.08 || (sigue && !fp) || ruta) levantar(); else { const s = yo.sent; yo.sentT += dt; yo.x = damp(yo.x, s.x, 9, dt); yo.z = damp(yo.z, s.z, 9, dt); yo.y = damp(yo.y, s.rodillas ? -0.2 : s.pesca ? piso(s.x, s.z) + 0.05 : s.y - 0.37, 9, dt); yo.dir += angDelta(yo.dir, s.dir) * Math.min(1, dt * 9); if (fp && yo.sentT < 0.9) { cam.fy += angDelta(cam.fy, s.dir) * Math.min(1, dt * 6); cam.fp = damp(cam.fp, -0.05, 6, dt); } return 0; } }
  if (L > 0.08) { const y = fp ? cam.fy + Math.PI : estado.vista === 'alto' ? 0 : 0.70, k = 1 / Math.max(1, L); const fx = -Math.sin(y), fz = -Math.cos(y); vx = (fx * mz - fz * mx) * k; vz = (fz * mz + fx * mx) * k; v = 1; }
  else if (sigue && !fp) { const a = apunta(...sigue).piso; if (a) { const dx = a[0] - yo.x, dz = a[1] - yo.z, l = Math.hypot(dx, dz); if (l > 0.25) { vx = dx / l; vz = dz / l; v = clamp(l / 1.2, 0.45, 1); } ruta = meta = null; } }
  else if (ruta && ruta.length) { const p = ruta[0], dx = p[0] - yo.x, dz = p[1] - yo.z, l = Math.hypot(dx, dz); if (l < 0.13) { ruta.shift(); if (!ruta.length) { ruta = null; if (meta) { const m = meta; meta = null; usar(m); } } } else { vx = dx / l; vz = dz / l; v = 1; } }
  const vel = 3.5 * v; yo.vx = damp(yo.vx || 0, vx * vel, 11, dt); yo.vz = damp(yo.vz || 0, vz * vel, 11, dt); const ax = yo.x, az = yo.z; const [nx, nz] = mapa.choca(yo.x + yo.vx * dt, yo.z + yo.vz * dt); yo.x = nx; yo.z = nz;
  const real = Math.hypot(nx - ax, nz - az) / Math.max(dt, 0.001); if (ruta && v && real < 0.25) { yo.trab = (yo.trab || 0) + dt; if (yo.trab > 0.5) { const f = ruta[ruta.length - 1]; ruta = mapa.ruta(yo.x, yo.z, f[0], f[1]); yo.trab = 0; if (ruta && ruta.length > 1 && Math.hypot(ruta[0][0] - yo.x, ruta[0][1] - yo.z) < 0.2) ruta.shift(); } } else yo.trab = 0;
  if (v) { yo.obj = null; const d = Math.atan2(vx, vz); yo.dir += angDelta(yo.dir, d) * Math.min(1, dt * 11); if (fp && ruta) cam.fy += angDelta(cam.fy, d) * Math.min(1, dt * 3.2); } else if (yo.obj != null) { yo.dir += angDelta(yo.dir, yo.obj) * Math.min(1, dt * 8); if (fp) cam.fy += angDelta(cam.fy, yo.obj) * Math.min(1, dt * 4); } if (fp && !v) yo.dir = cam.fy;
  yo.y = damp(yo.y, piso(yo.x, yo.z), 16, dt); return real;
}
/* Cámara espejada respecto de la superficie más cercana que refleja (espejo o estanque) */
function reflejo(nn, ff) {
  const o = cam.ojo, f = [cam.mira[0] - o[0], cam.mira[1] - o[1], cam.mira[2] - o[2]], c = cuartoDe(yo.x, yo.z);
  for (let i = 0; i < REFLEJOS.length; i++) {
    const { p, n, room, lejos } = REFLEJOS[i], d = [p[0] - o[0], p[1] - o[1], p[2] - o[2]], h = -(d[0] * n[0] + d[1] * n[1] + d[2] * n[2]), D = Math.hypot(d[0], d[2]);
    if (room !== c || h < 0.03 || D > lejos || (D > 2.6 && d[0] * f[0] + d[2] * f[2] < 0)) continue;
    const e = (v, k) => v.map((x, j) => x - 2 * k * n[j]), ojo = e(o, h), fd = f[0] * n[0] + f[1] * n[1] + f[2] * n[2], dir = e(f, fd), V = M.look(ojo, [ojo[0] + dir[0], ojo[1] + dir[1], ojo[2] + dir[2]], e([0, 1, 0], n[1])), th = Math.tan(cam.fov / 2);
    return { tipo: i + 1, cam: ojo, VP: M.mul(M.persp(cam.fov, asp(), nn, ff), V), eje: { f: [-V[2], -V[6], -V[10]], r: [V[0], V[4], V[8]].map((x) => x * th * asp()), u: [V[1], V[5], V[9]].map((x) => x * th), n: nn, l: ff }, plano: [n[0], n[1], n[2], 0.004 - (n[0] * p[0] + n[1] * p[1] + n[2] * p[2])] };
  }
  return null;
}
/* la pelota: se patea caminando, rebota en muros y muebles, y se va a otros cuartos */
const pel = [{ x: 8.2, z: -1.35 }, { x: ARCO.x + 3.6, z: ARCO.z + 0.1 }].map((p) => ({ ...p, x0: p.x, z0: p.z, y: 0.2, vx: 0, vz: 0, r: M.id(), gol: 0 })); let goles = 0;
function patear(dt, v) {
  pel.forEach((b, i) => {
    const dx = b.x - yo.x, dz = b.z - yo.z, d = Math.hypot(dx, dz); if (d < 0.4 && !yo.sent && !b.gol && (yo.h || 0) < 0.35) { const k = Math.max(1.2, v * 1.7); if (b.vx * dx + b.vz * dz < k * d) { b.vx = (dx / (d || 1)) * k; b.vz = (dz / (d || 1)) * k; if (v > 1) son.pop(); } }
    const vel = Math.hypot(b.vx, b.vz); if (vel > 0.02) { const X = b.x + b.vx * dt, Z = b.z + b.vz * dt, [nx, nz] = mapa.choca(X, Z), px = nx - X, pz = nz - Z, l = Math.hypot(px, pz); if (l > 1e-4) { const a = px / l, c = pz / l, q = b.vx * a + b.vz * c, re = b.gol ? 1.1 : 1.7; if (q < 0) { b.vx -= re * q * a; b.vz -= re * q * c; } } const mx = nx - b.x, mz = nz - b.z, L = Math.hypot(mx, mz); b.x = nx; b.z = nz; if (L > 1e-5) { const y = Math.atan2(mx, mz); b.r = M.mul(M.chain(M.ry(y), M.rx(L / 0.2), M.ry(-y)), b.r); } const k = Math.exp(-1.15 * dt); b.vx *= k; b.vz *= k; }
    if (!b.gol && b.x < ARCO.x - 0.12 && b.x > ARCO.x - 0.75 && Math.abs(b.z - ARCO.z) < ARCO.w) { b.gol = 2.2; goles++; festejar(ARCO.x + 0.3, 0.9, ARCO.z); son.fiesta(); aviso(goles > 1 ? tx([`¡GOOOL! Van ${goles}`, `GOAL! That makes ${goles}`]) : tx(['¡GOOOL!', 'GOAL!']), 2200); if (!yo.salto) yo.salto = 1; }
    if (b.gol) { b.gol = Math.max(0, b.gol - dt); if (!b.gol) { const h = pel[1]; b.x = h.x0; b.z = h.z0 + (i ? 0 : 0.7); b.vx = b.vz = 0; } }
    b.y = damp(b.y, piso(b.x, b.z) + 0.2, 14, dt); casa.pelotas[i].m = M.mul(M.t(b.x, b.y, b.z), b.r);
  });
}
function huella(dt) { /* el cuarto de los chicos se colorea con los pasos */
  const r = CUARTOS[4].r, W = PINTA.w, H = PINTA.h, k = W / (r[2] - r[0]), cx = (yo.x - r[0]) * k, cy = (yo.z - r[1]) * k, R = 1.75 * k; let ch = false;
  for (let j = Math.max(0, (cy - R) | 0); j < Math.min(H, cy + R); j++) for (let i = Math.max(0, (cx - R) | 0); i < Math.min(W, cx + R); i++) { const d = Math.hypot(i - cx, j - cy) / R; if (d > 1) continue; const n = j * W + i, v = Math.min(255, pinta[n] + (1 - d * d) * 900 * dt + 1); if ((v | 0) > pinta[n]) { pinta[n] = v; ch = true; } }
  if (ch) { motor.mascara(pinta, W, H); if (++brocha % 12 === 0) { let s = 0; for (const v of pinta) s += v > 110; pintado = s / pinta.length; if (pintado > 0.86 && !festejo) { festejo = true; festejar(yo.x, 1.2, yo.z); aviso(tx(['¡Pintaste todo el cuarto!', 'You coloured in the whole room!']), 3600); son.campana(1.6); yo.salto = 1; } } }
  if (festejo) todo = Math.min(1, todo + dt * 0.8);
}
function brazo(t) { const pr = manoPuntos(), u = (t * 0.16 % 1.25), q = pr[Math.min(pr.length - 1, Math.floor(Math.min(1, u) * pr.length))]; const obj = u > 1 ? [4.75, 1.75, 6.9] : [4.36 + (q[2] ? 0.08 : 0), 1.54 + 0.62 - (q[1] / 256) * 1.24, 6.35 + 0.89 - (q[0] / 256) * 1.78]; const m = brazo.m || (brazo.m = [...obj]); for (let i = 0; i < 3; i++) m[i] = lerp(m[i], obj[i], 0.5); const h = [5.35, 0.62, 6.35], d = [m[0] - h[0], m[1] - h[1], m[2] - h[2]], L = Math.min(1.98, Math.hypot(...d)), a = Math.sqrt(Math.max(0, 1 - (L / 2) ** 2)); const c = [h[0] + d[0] / 2 + a * 0.55, h[1] + d[1] / 2 + a * 0.84, h[2] + d[2] / 2]; const pon = (it, p, e) => { const x = e[0] - p[0], y = e[1] - p[1], z = e[2] - p[2], l = Math.hypot(x, y, z); it.m = M.chain(M.t(...p), M.ry(Math.atan2(x, z)), M.rx(-Math.asin(y / l)), M.s(1, 1, l)); }; pon(casa.brazo[0], h, c); pon(casa.brazo[1], c, m); casa.brazo[2].m = M.t(...m); }

function cuadro(now) {
  requestAnimationFrame(cuadro); if (document.hidden) return; if (estado.arcade) { ult = now; return; } const dt = clamp((now - ult) / 1000 || 0.016, 0, 0.06); const cru = now - ult; ult = now; estado.tiempo += dt; const t = estado.tiempo;
  /* sin cronómetro de GPU, se regula por el ritmo de cuadros */
  if (!motor.ext && cru < 400) { cuadros++; lentos += cru; if (cuadros === 24) { const m = lentos / 24; if (m > 26 && motor.q > 0.6) motor.q = Math.max(0.6, motor.q * 0.82); cuadros = lentos = 0; } }
  motor.medidas(); const v = mover(dt), c = cuartoDe(yo.x, yo.z); if (c === 4) huella(dt);
  cam.sx = cam.sx === undefined ? yo.x : damp(cam.sx, yo.x, 5.5, dt); cam.sz = cam.sz === undefined ? yo.z : damp(cam.sz, yo.z, 5.5, dt); cam.dx = damp(cam.dx, estado.abierto && innerWidth > 720 && estado.juego ? 1 : 0, 6, dt);
  const cc = camara(modoCam()); if (tr < 1) { tr = Math.min(1, tr + dt / 1.5); const k = tr * tr * (3 - 2 * tr); for (let i = 0; i < 3; i++) { cam.ojo[i] = lerp(desde.ojo[i], cc.ojo[i], k); cam.mira[i] = lerp(desde.mira[i], cc.mira[i], k); } cam.fov = lerp(desde.fov, cc.fov, k); } else { cam.ojo = cc.ojo; cam.mira = cc.mira; cam.fov = cc.fov; }
  const dist = Math.hypot(cam.ojo[0] - cam.mira[0], cam.ojo[1] - cam.mira[1], cam.ojo[2] - cam.mira[2]), cerc = Math.max(0.06, Math.min(dist - 34, dist * 0.35)); const V = M.look(cam.ojo, cam.mira, modoCam() === 'alto' && tr >= 1 ? [0, 1, 0] : [0, 1, 0]); const nn = dist < 10 ? 0.06 : cerc, ff = dist + 60, th = Math.tan(cam.fov / 2); VP = M.mul(M.persp(cam.fov, asp(), nn, ff), V); IVP = M.inv(VP); const eje = { f: [-V[2], -V[6], -V[10]], r: [V[0], V[4], V[8]].map((x) => x * th * asp()), u: [V[1], V[5], V[9]].map((x) => x * th), n: nn, l: ff };
  muros(dt, c);
  for (const it of casa.vivos) it.upd && it.upd(t, it); brazo(t); tocar = Math.max(0, tocar - dt * 0.22); casa.campana.oculto = casa.muros.cN.corte < casa.muros.cN.h - 0.05; casa.campana.m = M.mul(M.t(-17.5, 6.98, 5), M.rz(Math.sin(t * 5.2) * 0.55 * tocar * tocar));
  /* a quién tengo cerca */
  let ce = null, cd = 1.15; if (estado.juego) for (const p of casa.puntos) { if (p.room !== c || veloA) continue; const b = p.caja, d = Math.min(Math.hypot(p.st[0] - yo.x, p.st[1] - yo.z) * 0.9, Math.hypot(Math.max(b[0] - yo.x, 0, yo.x - b[2]), Math.max(b[1] - yo.z, 0, yo.z - b[3])) * 1.2); if (d + (p.id === 'asiento' ? 0.3 : 0) < cd) { cd = d + (p.id === 'asiento' ? 0.3 : 0); ce = p; } } if (yo.sent) ce = yo.sent;
  cercano = ce; if (ce) { const b = $('#accion'), s = yo.sent ? (ce.pesca ? tx(pesca.rotulo()) : ce.haz === 'canal' ? tx(['Cambiar de canal', 'Change the channel']) : tx(['Levantarse', 'Stand up'])) : ce.accion || ce.info ? nombre(ce) : tx(['Abrir', 'Open']) + ' ' + nombre(ce); if (b.dataset.s !== s) { b.dataset.s = s; b.innerHTML = `<kbd>E</kbd> ${esc(s)}`; } }
  $('#accion').hidden = !cercano || !!estado.abierto || !estado.juego;
  const fp = estado.vista === 'fpv' && estado.juego; yo.ver(!(fp && tr > 0.72)); if (pide && !yo.salto) { pide = false; saltar(); }
  /* si la dejan esperando, mira a cámara y saluda */
  quieto = v > 0.2 || !estado.juego || estado.abierto || yo.sent || yo.salto || fp ? 0 : quieto + dt; yo.saluda = quieto > 14 && (quieto - 14) % 11 < 2.6; if (yo.saluda) { yo.obj = null; yo.dir += angDelta(yo.dir, estado.vista === 'alto' ? 0 : 0.7) * Math.min(1, dt * 6); }
  yo.reza = yo.sent && yo.sent.rodillas; yo.anim(t, dt, v, cercano && !yo.sent && !yo.saluda ? Math.atan2(cercano.pos[0] - yo.x, cercano.pos[2] - yo.z) : null); if (yo.piso) son.paso(c); gato.anim(t, dt, yo, mapa, piso);
  casa.puntos.forEach((p, i) => { const m = marcas[i], s = P[p.id] && estado.vistos.has(p.id), n = p === cercano; m.k = damp(m.k || 0, n ? 1.5 : s ? 0.6 : 1, 8, dt); m.m = M.chain(M.t(p.pos[0], p.pos[1] + Math.sin(t * 2.2 + i) * 0.05, p.pos[2]), M.ry(t * 1.3 + i), M.s(m.k * 1.7)); m.tinte = s ? [1, 1, 1] : [1, 0.80, 0.16]; m.oculto = (p.id === 'asiento' && !p.marca) || !!p.callado || p === yo.sent; }); patear(dt, v); volar(dt); pesca.cuadro(dt, t, yo); $('#accion').classList.toggle('pica', pesca.est === 'pica'); monedas(t);
  if (pulso) { pulso.t += dt * 2.2; aro.oculto = pulso.t > 1; aro.m = M.chain(M.t(pulso.x, piso(pulso.x, pulso.z) + 0.03, pulso.z), M.s(0.3 + pulso.t * 0.7, 1, 0.3 + pulso.t * 0.7)); if (pulso.t > 1) pulso = null; }
  /* pantallas vivas: una por cuadro, sólo las que están cerca */
  const VS = [['tele', -9.9, 0], ['salidas', -6.9, -8], ['monitor', -6.5, -4], ['mano', 4.1, 6.3], ['onda', -4.45, 0], ['arcade', -6.33, 0], ['pc', -11.5, 2], ['roseton', -17.5, 5], ['datos', 30, 1.7]]; if (++turno % 2 === 0) { const q = VS[(turno / 2) % VS.length]; const lejos = Math.hypot(q[1] - yo.x, q[2] - yo.z) > 12; if ((!lejos || turno % 5 === 0) && !(q[0] === 'salidas' && turno % 4)) motor.viva(VIVA[q[0]] - 64, (pintarViva(q[0], q[0] === 'tele' ? t + (estado.canal || 0) * 4.2 : t), lienzos[VIVA[q[0]] - 64])); }
  /* pasadizo */
  velo = damp(velo, veloA, 9, dt); puertaA.k = damp(puertaA.k, puertaA.abierta ? 1 : 0, 2.6, dt); casa.puerta.m = M.chain(M.t(3.875, 0, -7.5), M.ry(puertaA.k * 1.42)); palT = Math.max(0, palT - dt * 2.2); casa.palanca.m = M.chain(M.t(34.9, 0.86, -2.45), M.rx(-0.5 + Math.sin(palT * Math.PI) * 1.1)); if (estado.sala && turno % 20 === 0) DATOS.filas = [[['triángulos', 'triangles'], Math.round(motor.ntri).toLocaleString(en() ? 'en' : 'es')], [['dibujos', 'draw calls'], motor.ndib], [['resolución', 'resolution'], `${motor.W}×${motor.H}`], [['placa, ms', 'GPU, ms'], motor.ms ? motor.ms.toFixed(1) : '–'], [['librerías', 'libraries'], 0]];
  /* hora */
  estado.fiesta = Math.max(0, (estado.fiesta || 0) - dt); const fie = estado.fiesta > 0, H = HORAS[fie ? 2 : estado.hora]; for (const k of ['sol', 'amb', 'solC', 'bg', 'bg2']) for (let i = 0; i < 3; i++) amb[k][i] = damp(amb[k][i], H[k][i], 3, dt); amb.lamp = damp(amb.lamp, H.lamp, 3, dt); amb.noche = damp(amb.noche, H.noche, 3, dt); const sl = Math.hypot(...amb.sol);
  let nl = 0; for (const l of casa.luces) { if (nl >= 28) break; lp.set(l.p, nl * 4); const k = Math.max(amb.lamp, l.siempre ? 0.5 : 0) * (1 + Math.sin(t * 7 + nl) * 0.015); const fc = fie ? tono(t * (RM ? 0.08 : 0.35) + l.room * 0.17) : l.c; lc.set([fc[0] * k, fc[1] * k, fc[2] * k, l.room], nl * 4); nl++; }
  const sala = !!estado.sala, por = !estado.juego || tr < 1 || sala; const cen = por ? [-3, 0, 2.5] : [Math.round((cam.sx || 0) * 2) / 2, 0, Math.round((cam.sz || 0) * 2) / 2];
  if (!(estado.abierto && innerWidth <= 720 && turno % 4)) motor.dibujar({ VP, IVP, cam: cam.ojo, fov: cam.fov, t, sol: amb.sol.map((x) => x / sl), amb: sala ? [0.62, 0.70, 0.86] : amb.amb, solC: sala ? [0, 0, 0] : amb.solC, bg: sala ? [0.03, 0.08, 0.17] : amb.bg, bg2: sala ? [0.02, 0.05, 0.12] : amb.bg2, noche: amb.noche, centro: cen, radio: por ? 26 : 15 * Math.max(1, estado.zoom), cuartos: rooms, lp, lc, lr: casa.lr, eje, chicos: CUARTOS[4].r, todo, mezcla: fie ? 1 + (Math.floor((26 - estado.fiesta) / (RM ? 8 : 3.2)) % 6) : 0, fpv: fp, reflejo: fp && tr >= 1 && !estado.abierto ? reflejo(nn, ff) : null, velo, modo: sala ? -1 : estado.modo || 0, prof: por ? [70, 130] : fp ? [0, 22] : [cam.fov && dist - 13, dist + 15], pantalla: sala ? pantalla(t) : null, trazo: fp ? 1 : clamp((motor.css[1] / 2 / Math.tan(cam.fov / 2)) / dist / 68, 0.5, 1.3) }, sala ? listaSala : listaCasa);
  /* rótulos: primero el cercano, después el señalado; los que se encimarían no salen */
  const puestos = []; for (const p of [...casa.puntos].sort((a, b) => (b === cercano) - (a === cercano) || (b === hover) - (a === hover))) {
    const near = p === cercano && !yo.sent; let ver = estado.juego && !estado.abierto && !(yo.sent && p === yo.sent) && (near || p === hover || (p.room === c && p.id !== 'asiento' && !p.callado && !fp && !TACTIL && Math.hypot(p.pos[0] - yo.x, p.pos[2] - yo.z) < 4.2));
    if (ver) { const s = M.pt(VP, [p.pos[0], p.pos[1] + 0.36, p.pos[2]]), X = (s[0] * 0.5 + 0.5) * motor.css[0], Y = (0.5 - s[1] * 0.5) * motor.css[1], w = p.w || (p.w = p.el.offsetWidth); if (s[3] < 0 || puestos.some((q) => Math.abs(q[0] - X) < (q[2] + w) / 2 + 6 && Math.abs(q[1] - Y) < 38)) ver = false; else { puestos.push([X, Y, w]); p.el.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px) translate(-50%,-100%)`; } }
    p.el.classList.toggle('ve', ver); p.el.classList.toggle('cerca', near); p.el.classList.toggle('visto', !!P[p.id] && estado.vistos.has(p.id)); }
  if (c !== nomCuarto) { const pri = nomCuarto === -1; nomCuarto = c; const e = $('#cuarto'); e.classList.add('sale'); setTimeout(() => { e.dataset.c = c; $('b', e).textContent = tx(CUARTOS[c].n); e.classList.remove('sale'); }, pri ? 0 : 190); son.cuarto(c); if (c === 4 && !estado.kid) { estado.kid = 1; aviso(tx(['Caminá por el cuarto para colorearlo', 'Walk around the room to colour it in']), 4200); } }
}
let lienzos, aro;

/* ───── Arranque ───── */
async function arrancar() {
  try { await Promise.race([Promise.all(['600 30px "IBM Plex Mono"', '700 30px "IBM Plex Sans"', '30px "DM Serif Display"', 'italic 30px "DM Serif Display"', '30px VT323', '30px "Bowlby One"', '600 30px "Grenze Gotisch"', '800 30px "Baloo 2"'].map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 2500))]); } catch (e) { /* sigue con las del sistema */ }
  const movil = TACTIL && Math.min(screen.width, screen.height) < 900; lienzos = lienzosVivos();
  motor = new Motor(cv, { capas: { fijas: pintarFijas(), vivas: lienzos }, movil }); casa = construir(motor, movil); motor.mascara(pinta, PINTA.w, PINTA.h); mapa = new Mapa(casa.solidos);
  yo = new Personita(motor, casa.items); gato = new Gato(motor, casa.items);
  { const m = new Malla(); m.obj(233).f(F.LUZ).lathe(0, 0, 0, [[0, -0.13], [0.085, 0], [0, 0.13]], 4); const g = motor.malla(m); marcas = casa.puntos.map(() => { const it = { g, m: M.id(), tinte: [1, 1, 1], sinSombra: true }; casa.items.push(it); return it; }); const a = new Malla(); a.obj(232).f(F.LUZ).c('#fff6d8').push(M.rx(Math.PI / 2)).torus(0, 0, 0, 0.3, 0.02, 28, 5).pop(); aro = { g: motor.malla(a), m: M.id(), oculto: true, sinSombra: true }; casa.items.push(aro); casa.items.push(casa.items.fondo); }
  pesca = new Pescador({ cana: casa.cana, hilo: casa.hilo, boya: casa.boya, son, agua: SUELO + 0.085, aviso: (p) => aviso(tx(p), 2200), alSacar: sacar }); casa.monedas.forEach((m) => { m.oculto = bol.m.includes(m.id); }); if (bol.m.length >= TOTAL_MONEDAS) yo.oro = true; bolso();
  { const suyos = new Set([...Object.values(yo.p), ...Object.values(gato.p), ...casa.papelitos, aro]); listaSala = casa.items.filter((i) => i.sala || suyos.has(i) || casa.puntos.some((p, k) => p.room === 8 && marcas[k] === i)); listaCasa = casa.items.filter((i) => !i.sala && !casa.puntos.some((p, k) => p.room === 8 && marcas[k] === i)); mapaCasa = mapa; mapaSala = new Mapa(casa.solidos, 0.22, SALA); }
  rotulos(); contar(); body.dataset.estado = 'portada'; body.dataset.vista = 'iso'; $('#bEntrar').disabled = false; const h = new Date().getHours(); if (h >= 20 || h < 6) { estado.hora = 1; hora(); $('#toast').classList.remove('ve'); }
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); location.reload(); });
  const q = casa.puntos.find((p) => '#' + p.id === location.hash); requestAnimationFrame((n) => { ult = n; cuadro(n); if (q) viajar(q); });
  window.__casa = { get piso() { return mapa; }, cambiarPiso, siguienteCapa, tirarLibro, bol, moneda, pesca, usar, pel, irA, saltar, mimar, festejar, estado, cam, yo, motor, casa, mapa, gato, vista, viajar, abrir, cerrar, entrar, HORAS };
}
arrancar().catch((e) => { console.error(e); body.dataset.estado = 'portada'; const b = $('#bEntrar'); b.remove(); $('#como').textContent = tx(['Tu navegador no pudo abrir la casa en 3D (necesita WebGL 2). El portfolio clásico tiene los mismos proyectos.', 'Your browser could not open the 3D house (it needs WebGL 2). The classic portfolio has the same projects.']); });
