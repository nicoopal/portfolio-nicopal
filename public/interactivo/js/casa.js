/* La casa: terreno, muros, muebles, choques y puntos de interés.
   x crece hacia el este, z hacia el sur; 1 unidad = 1 metro. */
import { Malla, M, F, rng } from './mate.js';
import { CAPA as K, VIVA } from './pintura.js';

export const CUARTOS = [
  { id: 'jardin', n: ['El jardín', 'The garden'] },
  { id: 'hall', r: [-3, -0.5, 4, 8], n: ['La entrada', 'The hallway'] },
  { id: 'taller', r: [-12, -8, -3, -0.5], n: ['El taller', 'The workshop'] },
  { id: 'biblioteca', r: [-3, -8, 4, -0.5], n: ['La biblioteca', 'The library'] },
  { id: 'chicos', r: [4, -8, 12, -0.5], n: ['El cuarto de los chicos', "The kids' room"] },
  { id: 'ocio', r: [-12, -0.5, -3, 8], n: ['La sala de ocio', 'The den'] },
  { id: 'descargas', r: [4, -0.5, 12, 8], n: ['El depósito de descargas', 'The download depot'] },
  { id: 'capilla', r: [-20, 5, -15, 11], n: ['La capilla', 'The chapel'] },
  { id: 'sala', r: [30, -3.5, 38, 3.5], n: ['La sala de máquinas', 'The engine room'], oculto: 1 }
];
export const SALA = [29.2, -4.3, 38.8, 4.3];
export const ISLA = [-23, -11.5, 17, 17];
export const SUELO = -0.12;
export const cuartoDe = (x, z) => { for (let i = 1; i < 9; i++) { const r = CUARTOS[i].r; if (x > r[0] && x < r[2] && z > r[1] && z < r[3]) return i; } return 0; };
/* superficies que reflejan: punto y normal */
export const REFLEJOS = [{ p: [11.45 + Math.sin(-1.0708) * 0.045, 1, -5.55 + Math.cos(-1.0708) * 0.045], n: [Math.sin(-1.0708), 0, Math.cos(-1.0708)], room: 4, lejos: 9 }, { p: [8.6, SUELO + 0.085, 12.9], n: [0, 1, 0], room: 0, lejos: 13 }];
export const ARCO = { x: -10.9, z: 13.9, w: 1.05 };
/* monedas a la vista (o casi). y: 0,45 al paso; 1,82 pide doble salto; 2,4 pide el triple. Las otras dos: `estanque` se pesca y `arcade` se gana */
export const MONEDAS = [['hall', 3.55, 6.5, 0.45], ['taller', -11.3, -6.9, 0.45], ['biblioteca', 0.5, -6.55, 2.4], ['chicos', 11.4, -1.0, 0.45], ['ocio', -8.5, 7.0, 1.82], ['descargas', 11.62, 2.6, 0.45], ['capilla', -15.6, 10.5, 0.45], ['jardin', 3.0, -9.7, 0.45]];
export const TOTAL_MONEDAS = MONEDAS.length + 2;
export const PINTA = { w: 64, h: 60 };

const COLM = ['#ef9a72', '#f6dcae', '#ffffff', '#5b8a76', '#ffe39a', '#ff8d5c', '#68b6ea', '#6f8fd0', '#1c4a86'];

export function construir(motor, movil) {
  const S = new Malla(), Pi = new Malla(), items = [], muros = {}, solidos = [], luces = [], puntos = [], vivos = [];
  const sol = (x0, z0, x1, z1, bajo) => solidos.push([x0, z0, x1, z1, bajo ? 1 : 0]);
  const solC = (x, z, w, d) => sol(x - w / 2, z - d / 2, x + w / 2, z + d / 2);
  const punto = (o) => puntos.push(o);
  /* asiento: dónde queda sentado, hacia dónde mira y desde dónde se llega. `haz` cambia lo que hace E una vez sentado */
  const asiento = (o) => puntos.push({ id: 'asiento', accion: 1, pos: [o.x, o.y + 0.75, o.z], ...o });
  const luz = (room, x, y, z, r, c, siempre) => luces.push({ room, p: [x, y, z, r], c, siempre });
  const din = (fn, upd, extra) => { const m = new Malla(); fn(m); const it = { g: motor.malla(m), m: M.id(), upd, ...extra }; items.push(it); vivos.push(it); return it; };
  const suelo = (r, layer, esc, c, y = 0, id = 1) => { Pi.obj(id).c(c || '#ffffff').t(layer); const [a, b, e, f] = r; Pi.quad([[a, y, f], [e, y, f], [e, y, b], [a, y, b]], [0, 1, 0], [[a / esc, -f / esc], [e / esc, -f / esc], [e / esc, -b / esc], [a / esc, -b / esc]]); Pi.t(); };

  /* ───── Terreno ───── */
  { const [a, b, e, f] = ISLA, k = 2.2, pol = [[a + k, b], [e - k, b], [e - 0.6, b + 0.6], [e, b + k], [e, f - k], [e - 0.6, f - 0.6], [e - k, f], [a + k, f], [a + 0.6, f - 0.6], [a, f - k], [a, b + k], [a + 0.6, b + 0.6]];
    Pi.obj(3).c('#ffffff').t(K.pasto); const c = pol.map((p) => Pi.vtx(p[0], SUELO, p[1], 0, 1, 0, p[0] / 5, p[1] / 5)); for (let i = 1; i < c.length - 1; i++) Pi.tri(c[0], c[i], c[i + 1]);
    pol.forEach((p, i) => { const q = pol[(i + 1) % pol.length], dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz); Pi.obj(4).c('#7db85c').t(); Pi.quad([[p[0], SUELO - 0.28, p[1]], [q[0], SUELO - 0.28, q[1]], [q[0], SUELO, q[1]], [p[0], SUELO, p[1]]], [dz, 0, -dx]); Pi.obj(5).c('#ffffff').t(K.tierra); Pi.quad([[p[0], -2.2, p[1]], [q[0], -2.2, q[1]], [q[0], SUELO - 0.28, q[1]], [p[0], SUELO - 0.28, p[1]]], [dz, 0, -dx], [[0, 0], [L / 3, 0], [L / 3, 1], [0, 1]]); }); Pi.t(); }
  /* basamento de la casa y la capilla */
  S.obj(6).c('#d9c7a2').box(-4 + 4, -0.13, 0, 24.7, 0.115, 16.7); S.box(-17.5, -0.13, 8, 5.6, 0.115, 6.6);

  /* ───── Pisos ───── */
  suelo([-3, -0.5, 4, 8], K.tablas, 3); suelo([-12, -8, -3, -0.5], undefined, 1, '#ffffff'); suelo([-3, -8, 4, -0.5], K.parquet, 3); suelo([4, -8, 12, -0.5], undefined, 1, '#ffd9a0'); suelo([-12, -0.5, -3, 8], K.damero, 3); suelo([4, -0.5, 12, 8], K.cemento, 2); suelo([-20, 5, -15, 11], undefined, 1, '#8b84c9');

  /* ───── Muros ───── */
  const TH = 0.16;
  function muro(n, eje, en, de, a, rn, rp, ab = [], h = 2.6, ext = [TH / 2, TH / 2]) {
    if (n[0] === 'i') { const b = eje === 'z' ? 8 : 12; ext = [de <= -b ? -TH / 2 : TH / 2, a >= b ? -TH / 2 : TH / 2]; if (eje === 'x') ext = ext.map((v) => v - 0.006); }
    const m = new Malla(); m.obj(2); const cortes = [...ab].sort((p, q) => p.c - q.c); let u = de - ext[0];
    const caja = (p, q, y, hh, fl) => { if (q - p < 0.01) return; m.f(fl); const c = (p + q) / 2, w = q - p; if (eje === 'x') m.c('#d9c7a2').box(c, y, en, w, hh, TH, { nz: COLM[rn], pz: COLM[rp], px: '#f6e6c6', nx: '#f6e6c6', tapa: 1 }); else m.c('#d9c7a2').box(en, y, c, TH, hh, w, { nx: COLM[rn], px: COLM[rp], pz: '#f6e6c6', nz: '#f6e6c6', tapa: 1 }); m.f(0); };
    for (const o of cortes) { const p = o.c - o.w / 2, q = o.c + o.w / 2; caja(u, p, 0, h); if (o.v) { caja(p, q, 0, 0.95); caja(p, q, 2.05, h - 2.05, F.DINTEL); m.c('#fffaf0').f(F.DINTEL); const mr = (c, y, w, hh, t = 0.05) => (eje === 'x' ? m.box(c, y, en, w, hh, t) : m.box(en, y, c, t, hh, w)); mr(o.c, 0.95, 0.05, 1.1); mr(o.c, 1.5, o.w, 0.05); mr(o.c, 0.95, o.w, 0.06, 0.24); m.f(0).obj(2); } else caja(p, q, 2.1, h - 2.1, F.DINTEL); u = q; }
    caja(u, a + ext[1], 0, h);
    let v = de; const solM = (p, q) => (eje === 'x' ? sol(p, en - TH / 2, q, en + TH / 2) : sol(en - TH / 2, p, en + TH / 2, q));
    for (const o of cortes) if (!o.v) { solM(v - TH / 2, o.c - o.w / 2); v = o.c + o.w / 2; } solM(v, a + TH / 2);
    const it = { g: motor.malla(m), corte: h, h, eje, en, de, a, rn, rp, deco: null, hmax: h }; items.push(it); muros[n] = it; return it;
  }
  const deco = (n, fn) => { const m = new Malla(); fn(m); const it = { g: motor.malla(m), clip: 99 }; items.push(it); (muros[n].decos = muros[n].decos || []).push(it); };
  const V = (c, w = 1.5) => ({ c, w, v: 1 }), D = (c, w = 1.25) => ({ c, w });
  muro('nT', 'x', -8, -12, -3, 0, 2, [V(-11.05, 0.9)]); muro('nB', 'x', -8, -3, 4, 0, 3, [], 2.6, [0, 0]); muro('nK', 'x', -8, 4, 12, 0, 4, [V(8.6, 1.5)]);
  muro('wT', 'z', -12, -8, -0.5, 0, 2, []); muro('wO', 'z', -12, -0.5, 8, 0, 5, [D(4)], 2.6, [0, TH / 2]);
  muro('sO', 'x', 8, -12, -3, 5, 0, [V(-9.6), V(-5.6)]); muro('sH', 'x', 8, -3, 4, 1, 0, [D(0.5, 1.5), V(-1.7, 1.1), V(2.7, 1.1)], 2.6, [0, 0]); muro('sD', 'x', 8, 4, 12, 6, 0, [V(6.4), V(9.8)]);
  muro('eK', 'z', 12, -8, -0.5, 4, 0, [V(-4.2, 1.8)]); muro('eD', 'z', 12, -0.5, 8, 6, 0, [V(3.8, 1.8)], 2.6, [0, TH / 2]);
  muro('iTB', 'z', -3, -8, -0.5, 2, 3, [D(-4)]); muro('iBK', 'z', 4, -8, -0.5, 3, 4, [D(-4)]); muro('iOH', 'z', -3, -0.5, 8, 5, 1, [D(4)]); muro('iHD', 'z', 4, -0.5, 8, 1, 6, [D(4)]);
  muro('iTO', 'x', -0.5, -12, -3, 2, 5, [D(-7.5)]); muro('iBH', 'x', -0.5, -3, 4, 3, 1, [D(0.5)]); muro('iKD', 'x', -0.5, 4, 12, 4, 6, [D(8)]);
  muro('cN', 'x', 5, -20, -15, 0, 7, [], 4.3); muro('cW', 'z', -20, 5, 11, 0, 7, [V(6.95), V(8.75)], 3.2); muro('cS', 'x', 11, -20, -15, 7, 0, [], 2.6); muro('cE', 'z', -15, 5, 11, 7, 0, [D(8, 1.5)], 2.6);

  /* ───── Muebles comunes ───── */
  const mesa = (x, z, w, d, h, c, pata = c, t = 0.06) => { S.obj().c(c).box(x, h - t, z, w, t, d); S.c(pata); for (const a of [-1, 1]) for (const b of [-1, 1]) S.box(x + a * (w / 2 - 0.06), 0, z + b * (d / 2 - 0.06), 0.07, h - t, 0.07); solC(x, z, w, d); };
  const planta = (x, z, e = 1, mac = '#d9683f', y = 0) => { S.obj().c(mac).cyl(x, y, z, 0.15 * e, 0.21 * e, 0.32 * e, 14); S.obj(); const r = rng((x * 71 + z * 13) | 0); for (let i = 0; i < 11; i++) { const a = r() * 6.28, L = (0.35 + r() * 0.35) * e, h = (0.45 + r() * 0.55) * e; S.sway = 0.5; S.c(i & 1 ? '#3f9a56' : '#2f7d4c'); S.push(M.chain(M.t(x, y + 0.3 * e, z), M.ry(a), M.rx(0.35 + r() * 0.6))); S.ball(0, h * 0.62, 0, 0.09 * e, h * 0.55, 0.025 * e, 8, 6); S.pop(); void L; } S.sway = 0; if (!y) solC(x, z, 0.4 * e, 0.4 * e); };
  const lampara = (x, y, z, h, c, room, col, r = 3.4) => { S.obj().c('#3a3344').cyl(x, y, z, 0.13, 0.13, 0.03, 14); S.rod([x, y, z], [x, y + h, z], 0.016); S.obj().f(F.LUZ).c(c).cyl(x, y + h - 0.02, z, 0.2, 0.12, 0.24, 16, false).f(0); luz(room, x, y + h + 0.05, z, r, col); };
  const silla = (x, z, ry, c, as = 0.44) => S.at(x, 0, z, ry, (m) => { m.obj().c(c).box(0, as - 0.05, 0, 0.44, 0.06, 0.44); m.box(0, as, -0.2, 0.44, 0.5, 0.05); for (const a of [-0.18, 0.18]) for (const b of [-0.18, 0.18]) m.box(a, 0, b, 0.045, as - 0.05, 0.045); solC(x, z, 0.44, 0.44); });
  const caja = (x, y, z, s, ry = 0, c = '#ffffff', t = K.caja) => S.at(x, y, z, ry, (m) => m.obj().c(c).t(t).box(0, 0, 0, s, s * 0.86, s).t());

  /* ═════ HALL ═════ */
  S.obj().c('#ffffff').t(K.alfombraHall).disc(0.5, 0.012, 4, 1.62, 48).t();
  S.obj().c('#b5432f').box(0.5, 0, 7.45, 1.3, 0.02, 0.7); /* felpudo */
  /* la caja de herramientas: el primer proyecto */
  mesa(-1.75, 0.15, 1.7, 0.7, 0.78, '#b9793f', '#8a5429'); S.at(-1.75, 0.78, 0.17, 0.06, (m) => { m.obj().c('#d8352a').box(0, 0, 0, 0.86, 0.3, 0.42); m.c('#f0b23e').box(0, 0.13, 0.215, 0.12, 0.1, 0.02); m.obj().c('#b32419').box(0, 0.3, -0.2, 0.86, 0.26, 0.04); m.obj().c('#7d8794'); m.push(M.chain(M.t(-0.22, 0.24, 0), M.rz(0.4))).box(0, 0, 0, 0.06, 0.42, 0.03).box(0, 0.38, 0, 0.16, 0.12, 0.035).pop(); m.obj().c('#f0b23e').push(M.chain(M.t(0.12, 0.22, 0.05), M.rz(-0.35))).cyl(0, 0, 0, 0.035, 0.03, 0.24, 10); m.c('#8a94a3').cyl(0, 0.24, 0, 0.012, 0.012, 0.2, 8).pop(); m.obj().c('#0f7b4f').push(M.chain(M.t(0.3, 0.24, -0.06), M.rz(-0.1))).box(0, 0, 0, 0.09, 0.34, 0.09).pop(); });
  punto({ id: 'kit', room: 1, pos: [-1.75, 1.75, 0.2], st: [-1.5, 1.15], caja: [-2.6, -0.2, -0.9, 0.6, 1.5] });
  /* afiche "quién soy" + consola */
  deco('iBH', (m) => { m.obj().c('#5a3217').box(2.55, 1.0, -0.4, 1.3, 1.3, 0.06); m.obj().pic(2.55, 1.65, -0.36, 1.18, 1.18, K.afiche); for (const [x, y, s, c] of [[-2.5, 1.75, 0.42, '#e0633a'], [-1.95, 1.95, 0.32, '#1d5f78'], [-1.5, 1.6, 0.36, '#0f7b4f'], [-1.0, 1.9, 0.3, '#f0b23e']]) { m.obj().c('#fff6e2').box(x, y - s / 2, -0.4, s, s, 0.04); m.obj().c(c).pic(x, y, -0.375, s * 0.66, s * 0.66); } });
  mesa(2.55, 0.0, 1.3, 0.42, 0.72, '#8a5429'); planta(3.05, 0.0, 0.6, '#1d5f78', 0.72); S.obj().c('#f3e3c3').box(2.2, 0.72, 0.02, 0.34, 0.05, 0.24); S.obj().c('#e0633a').box(2.2, 0.77, 0.02, 0.3, 0.05, 0.22);
  punto({ id: 'yo', info: 1, room: 1, pos: [2.55, 2.2, -0.1], st: [2.5, 0.85], caja: [1.8, -0.6, 3.3, 0.25, 2.5] });
  /* corcho */
  deco('iOH', (m) => { m.obj().c('#7a4a22').box(-2.9, 0.92, 1.65, 0.06, 1.36, 1.56); m.obj().pic(-2.862, 1.6, 1.65, 1.44, 1.24, K.corcho, 'x'); });
  punto({ id: 'metodo', info: 1, room: 1, pos: [-2.7, 2.35, 1.65], st: [-2.1, 1.7], caja: [-3.1, 0.9, -2.7, 2.4, 2.5] });
  S.obj().c('#8a5429').box(-2.68, 0, 6.3, 0.42, 0.42, 1.5); S.obj().c('#1d5f78').soft(-2.68, 0.42, 6.3, 0.4, 0.1, 1.45, 0.05); solC(-2.7, 6.3, 0.46, 1.5); asiento({ room: 1, x: -2.66, z: 6.5, y: 0.52, dir: Math.PI / 2, st: [-2.08, 6.6], caja: [-2.95, 5.55, -2.45, 7.05, 0.6] }); deco('iOH', (m) => { m.obj().c('#8a5429').box(-2.89, 1.62, 6.3, 0.05, 0.09, 1.5); [['#0f7b4f', 5.8], ['#f0b23e', 6.3], ['#b5432f', 6.75]].forEach(([c, z], i) => { m.obj().c('#5a3217').rod([-2.88, 1.66, z], [-2.76, 1.7, z], 0.018); if (i < 2) m.obj().c(c).soft(-2.77, 0.95, z, 0.16, 0.74, 0.36, 0.07); else m.obj().c(c).ball(-2.78, 1.72, z, 0.12, 0.09, 0.15); }); });
  for (const [z, c] of [[5.9, '#e0633a'], [6.12, '#e0633a']]) S.obj().c(c).soft(-2.3, 0, z, 0.24, 0.1, 0.11, 0.045);
  planta(3.5, 7.3, 1.25); planta(3.45, 5.7, 0.8, '#0f7b4f'); lampara(3.55, 0, 2.2, 1.45, '#ffe2a0', 1, [1.0, 0.72, 0.42], 5.5); solC(3.55, 2.2, 0.3, 0.3); luz(1, 0.3, 2.3, 4.2, 6, [0.85, 0.62, 0.38]);

  /* ═════ TALLER ═════ */
  /* separador por región: entra una hoja, salen bandejas */
  S.at(-9.9, 0, -7.35, 0, (m) => { m.obj().c('#ffffff').box(0, 0, 0, 1.9, 0.62, 0.7); m.obj().c('#0f7b4f').box(0, 0.62, -0.05, 1.5, 0.7, 0.5); m.c('#ffffff').box(0, 0.86, 0.205, 1.2, 0.16, 0.03); m.obj(); m.push(M.chain(M.t(0, 1.3, -0.06), M.rx(-0.25))).pic(0, 0.48, 0, 1.0, 1.0, K.hoja).pop(); ['#f0b23e', '#38bdf8', '#e0633a', '#0f7b4f', '#8b5cc7'].forEach((c, i) => { const x = -0.74 + i * 0.37; m.obj().c(c).box(x, 0.36, 0.5, 0.32, 0.05, 0.36); m.box(x, 0.41, 0.66, 0.32, 0.1, 0.03); m.obj().c('#ffffff').box(x, 0.41, 0.48, 0.24, 0.03 + 0.02 * ((i * 3) % 4), 0.28); }); });
  solC(-9.9, -7.25, 1.9, 1.1); punto({ id: 'split', room: 2, pos: [-9.9, 2.5, -7.3], st: [-9.9, -6.1], caja: [-10.9, -7.8, -8.9, -6.6, 2.2] });
  /* tablero de salidas */
  deco('nT', (m) => { m.obj().c('#0b5c3a').box(-6.9, 1.12, -7.86, 2.05, 1.32, 0.12); m.obj().f(F.LUZ).pic(-6.9, 1.78, -7.79, 1.9, 1.18, VIVA.salidas).f(0); });
  S.obj().c('#ffffff').box(-6.9, 0, -7.6, 1.9, 0.44, 0.5); for (let i = 0; i < 3; i++) S.obj().c(['#0f7b4f', '#ffffff', '#f0b23e'][i]).soft(-7.5 + i * 0.6, 0.44, -7.6, 0.54, 0.1, 0.46, 0.04); solC(-6.9, -7.6, 1.9, 0.5);
  punto({ id: 'gantt', room: 2, pos: [-6.9, 2.75, -7.5], st: [-6.9, -6.7], caja: [-7.95, -8, -5.85, -7.3, 2.5] });
  /* control de lotes: consola con palanca y barrera */
  S.at(-4.45, 0, -7.3, 0, (m) => { m.obj().c('#ffffff').box(0, 0, -0.1, 1.5, 0.8, 0.6); m.obj().c('#0f7b4f').push(M.chain(M.t(0, 0.8, 0.2), M.rx(0.66))).box(0, 0, -0.36, 1.5, 0.06, 0.74); m.obj().f(F.LUZ).pic(-0.06, 0.068, -0.36, 1.24, 0.64, K.consola, 'y').f(0).pop(); m.obj().c('#e0633a').rod([0.66, 0.86, 0.16], [0.66, 1.2, 0.36], 0.025); m.ball(0.66, 1.22, 0.37, 0.065); });
  solC(-4.45, -7.35, 1.5, 0.75); punto({ id: 'batch', room: 2, pos: [-4.45, 1.95, -7.3], st: [-4.45, -6.35], caja: [-5.2, -7.8, -3.7, -6.9, 1.6] });
  /* planificador en la pared oeste */
  deco('wT', (m) => { m.obj().c('#0f7b4f').box(-11.88, 0.72, -4.9, 0.08, 1.62, 2.0); m.obj().pic(-11.83, 1.54, -4.9, 1.86, 1.48, K.tablero, 'x'); });
  punto({ id: 'sched', room: 2, pos: [-11.6, 2.6, -4.9], st: [-10.9, -4.9], caja: [-12.1, -5.95, -11.6, -3.85, 2.5] });
  /* mesa central: balanza + compu */
  mesa(-7.4, -4.1, 3.3, 1.15, 0.8, '#ffffff', '#0f7b4f');
  S.obj().c('#0f7b4f').cyl(-8.3, 0.8, -4.1, 0.2, 0.15, 0.07, 18); S.cyl(-8.3, 0.87, -4.1, 0.03, 0.025, 0.72, 10); S.ball(-8.3, 1.62, -4.1, 0.05);
  din((m) => { m.obj().c('#f0b23e').box(0, -0.02, 0, 1.0, 0.04, 0.05); }, (t, it) => { it.m = M.mul(M.t(-8.3, 1.55, -4.1), M.rz(Math.sin(t * 0.9) * 0.13)); });
  for (const s of [-1, 1]) din((m) => { m.obj().c('#0f7b4f'); m.rod([0, 0, 0], [-0.16, -0.4, 0], 0.008); m.rod([0, 0, 0], [0.16, -0.4, 0], 0.008); m.c('#f0b23e').lathe(0, -0.46, 0, [[0.01, 0], [0.13, 0.01], [0.2, 0.06]], 18); m.obj(); if (s < 0) { for (let i = 0; i < 4; i++) m.c(i & 1 ? '#f0b23e' : '#e09a1e').cyl(0.01 * i, -0.44 + i * 0.045, 0, 0.09, 0.09, 0.04, 14); } else m.c('#ffffff').box(0, -0.44, 0, 0.18, 0.15, 0.22); }, (t, it) => { const a = Math.sin(t * 0.9) * 0.13; it.m = M.t(-8.3 + s * 0.48 * Math.cos(a), 1.55 + s * 0.48 * Math.sin(a), -4.1); });
  punto({ id: 'conc', room: 2, pos: [-8.3, 2.05, -4.1], st: [-8.3, -3.1], caja: [-8.95, -4.7, -7.7, -3.5, 1.8] });
  S.obj().c('#ffffff').box(-6.55, 0.8, -4.3, 0.3, 0.04, 0.22); S.box(-6.55, 0.84, -4.34, 0.06, 0.16, 0.05); S.obj().c('#0b5c3a').box(-6.55, 0.98, -4.32, 0.94, 0.62, 0.05); S.obj().f(F.LUZ).pic(-6.55, 1.29, -4.285, 0.86, 0.54, VIVA.monitor).f(0); S.obj().c('#ffffff').box(-6.55, 0.8, -3.86, 0.62, 0.025, 0.2); S.obj().c('#e0633a').cyl(-6.05, 0.8, -3.9, 0.05, 0.05, 0.12, 12); silla(-6.55, -3.15, Math.PI, '#0f7b4f'); asiento({ room: 2, x: -6.55, z: -3.15, y: 0.46, dir: Math.PI, st: [-6.0, -2.85], caja: [-6.8, -3.4, -6.3, -2.9, 0.95] });
  lampara(-7.45, 0.8, -4.35, 0.55, '#fff3c4', 2, [0.95, 0.85, 0.55], 4); luz(2, -7.4, 2.4, -4, 6.5, [0.6, 0.66, 0.56]);
  /* año a año: tres torres que crecen */
  S.obj().c('#ffffff').box(-11.2, 0, -1.7, 1.0, 0.5, 1.5); S.obj().c('#0f7b4f').box(-11.2, 0.5, -1.7, 1.02, 0.04, 1.52); solC(-11.2, -1.7, 1.0, 1.5);
  ['#9cc5b3', '#f0b23e', '#0f7b4f'].forEach((c, i) => din((m) => m.obj().c(c).box(0, 0.001, 0, 0.42, 1, 0.34), (t, it) => { it.m = M.mul(M.t(-11.2, 0.54, -2.2 + i * 0.5), M.s(1, 0.45 + i * 0.3 + Math.sin(t * 0.7 + i * 1.7) * 0.14, 1)); }));
  punto({ id: 'yoy', room: 2, pos: [-11.2, 2.1, -1.7], st: [-10.2, -1.7], caja: [-11.75, -2.5, -10.65, -0.9, 1.8] });
  S.obj().c('#ffffff').box(-3.42, 0, -2.0, 0.56, 1.1, 1.0); for (let i = 0; i < 3; i++) { S.obj().c(i === 1 ? '#0f7b4f' : '#ffffff').box(-3.72, 0.06 + i * 0.35, -2.0, 0.03, 0.31, 0.92); S.obj().c('#e0633a').box(-3.75, 0.2 + i * 0.35, -2.0, 0.03, 0.04, 0.2); } solC(-3.42, -2.0, 0.56, 1.0); planta(-3.45, -6.0, 0.9, '#0f7b4f'); planta(-3.42, -2.0, 0.55, '#f0b23e', 1.1);

  /* ═════ BIBLIOTECA ═════ */
  const S0 = S;
  const biblio = (x, w, h = 2.45, S_ = S, X = x) => { const S = S_; S.obj().c('#6b3a22').box(X, 0, -7.85, w, h, 0.05); for (const s of [-1, 1]) S.box(X + s * (w / 2 - 0.03), 0, -7.68, 0.06, h, 0.36); const n = 5; for (let i = 0; i <= n; i++) S.box(X, (i * (h - 0.06)) / n, -7.68, w, 0.05, 0.36); for (let i = 0; i < n; i++) { const y = (i * (h - 0.06)) / n + 0.05, k = (i * 0.37 + x * 0.21) % 1, u = (w - 0.14) / 1.5; S.obj().pic(X, y + 0.19, -7.55, w - 0.14, 0.38, K.lomos, 'z', [[k, 0], [k + u, 0], [k + u, 1], [k, 1]]); } if (S_ === S0) solC(x, -7.68, w, 0.4); };
  biblio(-2.0, 1.75); 
  /* la estantería de la derecha es una puerta: gira sobre su borde y atrás hay una escalera */
  solC(3.0, -7.68, 1.75, 0.4); const puerta = din((m) => { m.push(M.t(-3.875, 0, 7.5)); biblio(3.0, 1.75, 2.45, m); m.pop(); m.obj().c('#d8352a').box(-1.12, 1.03, 0.0, 0.075, 0.36, 0.2); m.c('#ffd23d').box(-1.12, 1.28, 0.101, 0.045, 0.045, 0.006); m.box(-1.12, 1.1, 0.101, 0.045, 0.02, 0.006); });
  deco('nB', (m) => { m.obj().f(F.LUZ).pic(3.0, 1.1, -7.905, 1.3, 2.1, K.escalera).f(0); });
  punto({ id: 'secreto', accion: 1, callado: 1, room: 3, pos: [2.75, 1.9, -7.3], st: [2.85, -6.7], caja: [2.55, -7.95, 3.9, -7.35, 2.4] });
  biblio(0.5, 3.1, 1.0);
  S.obj().c('#a8713f').rod([-1.55, 0, -7.0], [-1.35, 2.3, -7.45], 0.025); S.rod([-1.1, 0, -7.0], [-0.9, 2.3, -7.45], 0.025); for (let i = 1; i < 7; i++) S.rod([-1.55 + i * 0.029, i * 0.32, -7.0 - i * 0.063], [-1.1 + i * 0.029, i * 0.32, -7.0 - i * 0.063], 0.018); sol(-1.6, -7.4, -0.9, -6.95);
  S.obj().pic(0.5, 0.012, -4, 4.2, 3.0, K.persa, 'y');
  /* segundo cerebro: un grafo dentro de una campana */
  S.obj().c('#6b3a22').cyl(0.5, 0, -4.6, 0.42, 0.34, 0.1, 24); S.cyl(0.5, 0.1, -4.6, 0.11, 0.16, 0.66, 16); S.cyl(0.5, 0.76, -4.6, 0.4, 0.4, 0.06, 24); S.obj().c('#d9a441').torus(0.5, 1.36, -4.6, 0.54, 0.018, 30, 6); S.at(0.5, 1.36, -4.6, Math.PI / 2, (m) => m.torus(0, 0, 0, 0.54, 0.018, 30, 6)); solC(0.5, -4.6, 0.8, 0.8);
  din((m) => { const r = rng(5), n = []; for (let i = 0; i < 22; i++) { const y = 1 - (i / 21) * 2, a = i * 2.4, q = Math.sqrt(1 - y * y), k = 0.24 + r() * 0.16; n.push([Math.cos(a) * q * k, y * k, Math.sin(a) * q * k]); } n.forEach((p, i) => { m.obj().f(F.LUZ).c(['#f5a623', '#ffffff', '#e2543a', '#3b7fc4'][i % 4]).ball(p[0], p[1], p[2], 0.028 + r() * 0.025, undefined, undefined, 10, 7).f(0); }); m.obj().c('#8f2733'); n.forEach((p, i) => { n.map((q, j) => [Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), j]).sort((a, b) => a[0] - b[0]).slice(1, 3).forEach(([, j]) => { if (j > i) m.rod(p, n[j], 0.0065, 5); }); }); }, (t, it) => { it.m = M.chain(M.t(0.5, 1.36 + Math.sin(t) * 0.03, -4.6), M.ry(t * 0.35), M.rx(0.3)); });
  luz(3, 0.5, 1.5, -4.6, 3.6, [1.0, 0.66, 0.25], 1); punto({ id: 'vault', room: 3, pos: [0.5, 2.25, -4.6], st: [0.5, -3.6], caja: [-0.05, -5.15, 1.05, -4.05, 2] });
  /* atril legislativo */
  S.at(-2.35, 0, -1.65, Math.PI / 2, (m) => { m.obj().c('#8a4b2a').box(0, 0, 0, 0.86, 0.1, 0.6); m.box(0, 0.1, 0, 0.62, 0.86, 0.38); m.obj().c('#d9a441').box(0, 0.3, 0.2, 0.36, 0.4, 0.02); m.obj().c('#8a4b2a').push(M.chain(M.t(0, 1.0, 0.02), M.rx(0.42))).box(0, 0, 0, 0.86, 0.06, 0.6); m.obj().pic(0, 0.075, 0, 0.5, 0.52, K.ley, 'y').pop(); m.obj().c('#5a2f1a').push(M.chain(M.t(0.33, 1.13, 0.1), M.rz(1.3))).cyl(0, -0.12, 0, 0.012, 0.012, 0.22, 8).cyl(0, 0.08, 0, 0.045, 0.045, 0.1, 12).pop(); });
  solC(-2.35, -1.65, 0.62, 0.9); punto({ id: 'portal', room: 3, pos: [-2.3, 1.95, -1.65], st: [-1.4, -1.65], caja: [-2.7, -2.15, -1.95, -1.15, 1.6] });
  /* escritorio con la bitácora */
  mesa(3.2, -2.0, 0.95, 1.5, 0.76, '#7a4426', '#5a2f1a'); S.at(3.2, 0.77, -1.9, 0.12, (m) => { m.obj().c('#8f2733').box(0, 0, 0, 0.78, 0.03, 0.56); m.obj().pic(0, 0.036, 0, 0.74, 0.52, K.libroHoras, 'y'); }); S.obj().c('#d9a441').cyl(3.42, 0.76, -2.5, 0.1, 0.1, 0.03, 14); S.rod([3.42, 0.78, -2.5], [3.42, 1.12, -2.5], 0.014); S.obj().f(F.LUZ).c('#4fa37a').push(M.chain(M.t(3.42, 1.14, -2.5), M.rx(Math.PI / 2))).cyl(0, -0.16, 0, 0.09, 0.09, 0.32, 12).pop().f(0); luz(3, 3.3, 1.3, -2.3, 3.6, [0.9, 0.75, 0.4]); silla(2.45, -1.95, Math.PI / 2 * 1, '#8f2733'); asiento({ room: 3, x: 2.45, z: -1.95, y: 0.46, dir: Math.PI / 2, st: [1.95, -2.2], caja: [2.2, -2.2, 2.68, -1.7, 0.95] });
  punto({ id: 'bita', room: 3, pos: [3.2, 1.75, -1.9], st: [2.4, -1.25], caja: [2.7, -2.75, 3.7, -1.25, 1.3] });
  /* sillón y grabador: "y también" */
  S.at(-1.9, 0, -6.2, 0.5, (m) => { m.obj().c('#8f2733').soft(0, 0.12, 0, 0.86, 0.34, 0.8, 0.1); m.obj().soft(0, 0.3, -0.32, 0.86, 0.78, 0.22, 0.1); m.obj().soft(-0.4, 0.2, 0.02, 0.18, 0.46, 0.78, 0.08); m.obj().soft(0.4, 0.2, 0.02, 0.18, 0.46, 0.78, 0.08); m.obj().c('#d9a441').soft(0.02, 0.44, -0.12, 0.4, 0.34, 0.14, 0.06); }); solC(-1.9, -6.2, 0.95, 0.95); asiento({ room: 3, x: -1.86, z: -6.12, y: 0.47, dir: 0.5, st: [-1.45, -5.4], caja: [-2.4, -6.7, -1.42, -5.7, 1.1] });
  S.obj().c('#6b3a22').cyl(-1.0, 0, -6.5, 0.17, 0.05, 0.05, 16); S.cyl(-1.0, 0.05, -6.5, 0.03, 0.03, 0.46, 10); S.cyl(-1.0, 0.5, -6.5, 0.26, 0.26, 0.04, 20); S.obj().c('#2f5d46').box(-1.0, 0.54, -6.5, 0.36, 0.13, 0.24); S.c('#e9dcc0').cyl(-1.09, 0.67, -6.5, 0.065, 0.065, 0.012, 14); S.cyl(-0.91, 0.67, -6.5, 0.065, 0.065, 0.012, 14); solC(-1.0, -6.5, 0.4, 0.4);
  punto({ id: 'also', room: 3, pos: [-1.05, 1.5, -6.45], st: [-0.95, -5.7], caja: [-1.35, -6.8, -0.7, -6.2, 1.1] });
  S.obj().c('#23395b').ball(1.1, 1.32, -7.65, 0.2, 0.2, 0.2); S.c('#d9a441').torus(1.1, 1.32, -7.65, 0.23, 0.012, 24, 6); S.cyl(1.1, 1.0, -7.65, 0.12, 0.05, 0.08, 14); planta(-0.3, -7.66, 0.55, '#d9a441', 1.0); luz(3, -0.5, 2.4, -3.2, 6, [0.75, 0.55, 0.32]);

  /* ═════ CHICOS ═════ */
  deco('nK', (m) => { m.obj().c('#8b5cc7').box(5.9, 0.86, -7.9, 2.4, 1.5, 0.05); m.obj().pic(5.9, 1.61, -7.87, 2.28, 1.38, K.mural); });
  S.obj().pic(9.6, 0.012, -2.35, 3.3, 2.6, K.pista, 'y');
  /* libro gigante y crayones */
  S.at(6.55, 0, -6.1, 0.18, (m) => { m.obj().c('#e8484f').box(0, 0, 0, 2.3, 0.05, 1.62); m.obj().c('#ffffff').box(0, 0.05, 0, 2.16, 0.07, 1.5); m.obj().pic(0, 0.125, 0, 2.14, 1.48, K.libroColor, 'y'); }); sol(5.45, -6.95, 7.7, -5.25);
  [['#e8484f', 5.2, -4.85, 0.5], ['#4aa8e0', 7.95, -6.5, 1.35], ['#6cc24a', 8.15, -5.65, 1.9]].forEach(([c, x, z, a]) => { S.obj().c(c).push(M.chain(M.t(x, 0.1, z), M.ry(a), M.rx(Math.PI / 2))); S.cyl(0, -0.42, 0, 0.1, 0.1, 0.84, 14); S.cyl(0, 0.42, 0, 0.085, 0.02, 0.2, 14); S.c('#3a2e5c').cyl(0, -0.3, 0, 0.103, 0.103, 0.06, 14); S.pop(); });
  punto({ id: 'color', room: 4, pos: [6.55, 1.25, -6.1], st: [6.6, -4.85], caja: [5.45, -6.95, 7.7, -5.25, 0.4] });
  /* ropero, maniquí y espejo */
  S.obj().c('#ff8fb8').box(10.55, 0, -7.6, 1.5, 0.08, 0.6); S.box(10.55, 1.95, -7.6, 1.5, 0.08, 0.6); for (const s of [-1, 1]) S.box(10.55 + s * 0.72, 0.08, -7.6, 0.06, 1.87, 0.6); S.obj().c('#ffd0e2').box(10.55, 0.08, -7.87, 1.4, 1.87, 0.05); S.obj().c('#8b5cc7').rod([9.86, 1.72, -7.6], [11.24, 1.72, -7.6], 0.02); ['#e8484f', '#ffd23d', '#4aa8e0', '#6cc24a', '#8b5cc7'].forEach((c, i) => { const x = 10.05 + i * 0.25; S.obj().c(c).push(M.t(x, 0.86, -7.6)); S.cyl(0, 0, 0, 0.2, 0.05, 0.78, 10).pop(); }); solC(10.55, -7.6, 1.56, 0.62);
  S.obj().c('#ffd23d').cyl(9.35, 0, -6.95, 0.2, 0.2, 0.05, 16); S.cyl(9.35, 0.05, -6.95, 0.025, 0.025, 0.6, 8); S.obj().c('#ff8fb8').lathe(9.35, 0.5, -6.95, [[0.34, 0], [0.13, 0.42], [0.2, 0.66], [0.17, 0.82], [0.05, 0.86], [0.05, 0.96], [0, 0.98]], 18); solC(9.35, -6.95, 0.5, 0.5);
  punto({ id: 'fashion', room: 4, pos: [10.35, 2.45, -7.3], st: [10.4, -6.6], caja: [9.05, -7.95, 11.4, -6.7, 2.1] });
  S.at(11.45, 0, -5.55, -Math.PI / 2 + 0.5, (m) => { m.obj().c('#8b5cc7').soft(0, 0.03, 0, 1.02, 1.92, 0.08, 0.04); m.obj().f(F.ESPEJO).c('#d6f3ff').pic(0, 0.99, 0.045, 0.86, 1.72).c('#d6f3ff').f(0); }); solC(11.45, -5.55, 0.6, 0.95); punto({ id: 'espejo', accion: 1, room: 4, pos: [11.4, 2.5, -5.55], st: [10.6, -5.2], caja: [11.1, -6.0, 11.8, -5.1, 1.7] });
  /* carpa, bloques, oso, pelota */
  S.obj().c('#ff9a3d'); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283 + 0.52, b = ((i + 1) / 6) * 6.283 + 0.52, p = [4.95 + Math.cos(a) * 0.82, -1.7 + Math.sin(a) * 0.82], q = [4.95 + Math.cos(b) * 0.82, -1.7 + Math.sin(b) * 0.82]; if (i === 0) continue; S.obj().c(i & 1 ? '#ff9a3d' : '#fff3d6'); const nx = Math.cos((a + b) / 2), nz = Math.sin((a + b) / 2), k = [S.vtx(p[0], 0, p[1], nx, 0.45, nz, 0, 0), S.vtx(q[0], 0, q[1], nx, 0.45, nz, 1, 0), S.vtx(4.95, 1.75, -1.7, nx, 0.45, nz, 0.5, 1)]; S.tri(...k); } S.obj().c('#8a5429'); for (let i = 0; i < 3; i++) { const a = i * 2.094; S.rod([4.95, 1.7, -1.7], [4.95 + Math.cos(a) * 0.12, 1.98, -1.7 + Math.sin(a) * 0.12], 0.018); } solC(4.95, -1.7, 1.4, 1.4);
  [['#e8484f', 11.3, 0, -3.6], ['#4aa8e0', 11.32, 0, -3.18], ['#ffd23d', 11.3, 0.36, -3.4], ['#6cc24a', 10.86, 0, -3.72]].forEach(([c, x, y, z], i) => S.at(x, y, z, i * 0.5, (m) => m.obj().c(c).soft(0, 0, 0, 0.36, 0.36, 0.36, 0.04, 2))); solC(11.25, -3.45, 0.75, 0.85);
  S.at(5.0, 0, -3.0, 0.9, (m) => { m.obj().c('#b87a45').ball(0, 0.24, 0, 0.21, 0.24, 0.19); m.ball(0, 0.58, 0.02, 0.17); m.ball(-0.13, 0.72, 0, 0.065); m.ball(0.13, 0.72, 0, 0.065); for (const s of [-1, 1]) { m.ball(s * 0.2, 0.34, 0.08, 0.075, 0.075, 0.14); m.ball(s * 0.13, 0.08, 0.2, 0.09, 0.09, 0.14); } m.obj().c('#f6dcae').ball(0, 0.54, 0.16, 0.075, 0.06, 0.05); m.obj().c('#3a2e5c').ball(0, 0.56, 0.21, 0.02); m.ball(-0.065, 0.63, 0.165, 0.018); m.ball(0.065, 0.63, 0.165, 0.018); }); solC(5.0, -3.0, 0.4, 0.4);
  const pelotas = [0, 1].map(() => din((m) => { m.obj().c('#e8484f').ball(0, 0, 0, 0.2); m.obj().c('#ffffff').torus(0, 0, 0, 0.196, 0.018, 20, 6); m.push(M.ry(Math.PI / 2)).torus(0, 0, 0, 0.196, 0.018, 20, 6).pop(); }));
  din((m) => { [['#e8484f', 0], ['#ffd23d', -0.36], ['#4aa8e0', -0.68]].forEach(([c, z], i) => { m.obj().c(c).soft(0, 0.06, z, 0.2, 0.16, 0.27, 0.03, 2); m.obj().c('#3a2e5c'); for (const a of [-0.1, 0.1]) for (const b of [-0.07, 0.07]) m.push(M.chain(M.t(a, 0.05, z + b), M.rz(Math.PI / 2))).cyl(0, -0.015, 0, 0.045, 0.045, 0.03, 10).pop(); if (!i) { m.obj().c('#3a2e5c').cyl(0, 0.2, 0.06, 0.035, 0.045, 0.1, 10); m.obj().c('#e8484f').box(0, 0.2, -0.07, 0.18, 0.12, 0.11); } }); }, (t, it) => { const a = -t * 0.5; it.m = M.chain(M.t(9.6 + Math.cos(a) * 1.13, 0.02, -2.35 + Math.sin(a) * 0.89), M.ry(Math.atan2(Math.sin(a) * 1.13, -Math.cos(a) * 0.89))); });
  luz(4, 8, 2.4, -4, 7, [0.95, 0.8, 0.55]); luz(4, 4.95, 0.7, -1.4, 2, [1, 0.6, 0.25]);

  /* ═════ OCIO ═════ */
  S.obj().pic(-9.7, 0.012, 2.0, 3.6, 2.7, K.neon, 'y');
  S.obj().c('#4a2380').box(-9.9, 0, 0.0, 2.1, 0.42, 0.55); S.obj().c('#ffc23d').box(-10.55, 0.08, 0.28, 0.7, 0.26, 0.02); S.box(-9.25, 0.08, 0.28, 0.7, 0.26, 0.02); solC(-9.9, 0, 2.1, 0.6);
  S.at(-9.9, 0.42, 0.02, 0, (m) => { m.obj().c('#27d3c3').soft(0, 0.05, 0, 1.2, 0.86, 0.5, 0.08); m.obj().c('#1d0d38').box(-0.12, 0.13, 0.25, 0.86, 0.68, 0.02); m.obj().f(F.LUZ).pic(-0.12, 0.47, 0.268, 0.78, 0.6, VIVA.tele).f(0); m.obj().c('#ffc23d'); for (const y of [0.66, 0.48]) m.push(M.chain(M.t(0.46, y, 0.25), M.rx(Math.PI / 2))).cyl(0, 0.021, 0, 0.06, 0.05, 0.05, 14).pop(); m.obj().c('#fff1d6'); m.rod([0, 0.9, 0], [-0.3, 1.36, 0], 0.012); m.rod([0, 0.9, 0], [0.34, 1.3, 0], 0.012); }); luz(5, -9.9, 1.0, 0.9, 3.2, [0.35, 0.75, 0.9], 1);
  punto({ id: 'zap', room: 5, pos: [-9.9, 2.1, 0.1], st: [-9.9, 1.15], caja: [-10.95, -0.4, -8.85, 0.4, 1.6] });
  S.at(-9.7, 0, 2.62, Math.PI, (m) => { m.obj().c('#ff4f7b').soft(0, 0.1, 0, 2.2, 0.34, 0.8, 0.1); m.obj().soft(0, 0.26, -0.33, 2.2, 0.56, 0.22, 0.1); for (const s of [-1, 1]) m.obj().soft(s * 1.06, 0.14, 0, 0.2, 0.46, 0.82, 0.09); m.obj().c('#ffc23d').soft(-0.62, 0.42, -0.1, 0.42, 0.36, 0.16, 0.07); m.obj().c('#27d3c3').soft(0.6, 0.42, -0.1, 0.42, 0.36, 0.16, 0.07); }); solC(-9.7, 2.65, 2.3, 0.75); asiento({ room: 5, x: -9.7, z: 2.5, y: 0.45, dir: Math.PI, st: [-9.7, 1.97], caja: [-10.8, 2.2, -8.6, 3.05, 0.85], haz: 'canal' });
  /* discos */
  S.obj().c('#4a2380').box(-11.72, 0, 6.15, 0.42, 0.06, 2.5); for (let i = 0; i < 3; i++) S.box(-11.72, 0.42 + i * 0.44 - 0.02, 6.15, 0.42, 0.05, 2.5); for (const z of [4.93, 5.75, 6.55, 7.37]) S.box(-11.72, 0, z, 0.42, 1.3, 0.05); for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) S.obj().pic(-11.55, 0.23 + j * 0.435, 5.34 + i * 0.81, 0.74, 0.35, K.vinilos, 'x', [[i * 0.33, 0], [i * 0.33 + 0.33, 0], [i * 0.33 + 0.33, 0.9], [i * 0.33, 0.9]]); solC(-11.72, 6.15, 0.46, 2.5);
  S.obj().c('#ff7a3d').box(-11.72, 1.33, 5.6, 0.4, 0.1, 0.52); din((m) => { m.obj().c('#1d0d38').cyl(0, 0.021, 0, 0.18, 0.18, 0.015, 26); m.c('#ffc23d').cyl(0, 0.037, 0, 0.06, 0.06, 0.006, 16); m.obj().c('#fff1d6').box(0.12, 0.037, 0, 0.05, 0.004, 0.012); }, (t, it) => { it.m = M.mul(M.t(-11.7, 1.42, 5.6), M.ry(-t * 3)); }); S.obj().c('#fff1d6').rod([-11.86, 1.44, 5.4], [-11.72, 1.49, 5.56], 0.012);
  deco('wO', (m) => { m.obj().c('#1d0d38').box(-11.9, 1.58, 6.75, 0.04, 0.94, 0.94); m.obj().pic(-11.875, 2.05, 6.75, 0.86, 0.86, K.tapas, 'x'); }); punto({ id: 'music', room: 5, pos: [-11.5, 2.1, 5.9], st: [-10.8, 5.9], caja: [-12, 4.9, -11.4, 7.4, 2] });
  /* murmur: sintetizador y parlantes */
  S.at(-4.45, 0, 0.05, 0, (m) => { for (const s of [-1, 1]) { m.obj().c('#4a2380').box(s * 1.05, 0, 0, 0.5, 1.35, 0.46); m.obj().c('#ff7a3d'); m.push(M.chain(M.t(s * 1.05, 0.46, 0.225), M.rx(Math.PI / 2))).cyl(0, 0.021, 0, 0.19, 0.16, 0.03, 20).pop(); m.push(M.chain(M.t(s * 1.05, 1.02, 0.225), M.rx(Math.PI / 2))).cyl(0, 0.021, 0, 0.11, 0.09, 0.03, 18).pop(); } m.obj().c('#1d0d38').box(0, 0.72, 0.06, 1.44, 0.12, 0.5); for (const s of [-0.6, 0.6]) m.box(s, 0, 0.06, 0.06, 0.72, 0.4); m.obj().c('#fff1d6').box(0, 0.84, 0.2, 1.3, 0.025, 0.2); m.obj().c('#1d0d38'); for (let i = 0; i < 12; i++) if (![2, 6, 9].includes(i)) m.box(-0.57 + i * 0.104, 0.865, 0.16, 0.05, 0.02, 0.12); m.obj().c('#4a2380').box(0, 0.84, -0.1, 1.3, 0.62, 0.14); m.obj().f(F.LUZ).pic(0, 1.17, -0.022, 1.16, 0.46, VIVA.onda).f(0); }); solC(-4.45, 0.05, 2.65, 0.6); luz(5, -4.45, 1.3, 0.8, 2.8, [0.6, 0.45, 1.0], 1);
  punto({ id: 'murmur', room: 5, pos: [-4.45, 2.05, 0.1], st: [-4.45, 1.05], caja: [-5.75, -0.4, -3.1, 0.4, 1.6] });
  /* arcade */
  S.at(-6.33, 0, 0.02, 0, (m) => { m.obj().c('#ff4f7b'); for (const s of [-1, 1]) { m.box(s * 0.4, 0, -0.05, 0.05, 1.95, 0.62); m.box(s * 0.4, 0, 0.32, 0.05, 0.86, 0.22); } m.obj().c('#4a2380').box(0, 0, 0.3, 0.75, 0.8, 0.2); m.box(0, 0, -0.32, 0.75, 1.95, 0.05); m.obj().c('#1d0d38').push(M.chain(M.t(0, 0.84, 0.26), M.rx(0.22))).box(0, 0, 0, 0.75, 0.05, 0.36).pop(); m.obj().c('#ffc23d').rod([-0.18, 0.86, 0.28], [-0.18, 1.0, 0.3], 0.014); m.ball(-0.18, 1.02, 0.3, 0.036); for (const [x, c] of [[0.08, '#ff4d5e'], [0.18, '#35d07f'], [0.28, '#4cb4ff']]) m.obj().c(c).cyl(x, 0.86, 0.29, 0.034, 0.03, 0.03, 12);
    m.obj().c('#1d0d38').push(M.chain(M.t(0, 0.98, 0.06), M.rx(-0.2))).box(0, 0, -0.03, 0.75, 0.66, 0.05); m.obj().f(F.LUZ).pic(0, 0.33, 0.004, 0.56, 0.6, VIVA.arcade).f(0).pop(); m.obj().c('#ffc23d').box(0, 1.68, 0.02, 0.75, 0.27, 0.5); m.obj().f(F.LUZ).pic(0, 1.815, 0.275, 0.7, 0.23, K.marquesina, 'z', [[0, 0.33], [1, 0.33], [1, 0.67], [0, 0.67]]).f(0); m.obj().c('#4a2380').box(0, 1.64, 0.0, 0.75, 0.04, 0.5); m.obj().c('#ff4f7b').box(0, 1.95, -0.05, 0.85, 0.05, 0.64); });
  solC(-6.33, 0.03, 0.85, 0.78); luz(5, -6.33, 1.3, 0.7, 1.9, [0.3, 0.9, 0.55], 1); punto({ id: 'arcade', info: 1, room: 5, pos: [-6.33, 2.45, 0.1], st: [-6.33, 0.95], caja: [-6.76, -0.4, -5.9, 0.42, 2.0] });
  /* rincón 1999 */
  mesa(-11.5, 2.0, 0.75, 1.3, 0.72, '#ffc23d', '#ff7a3d'); S.at(-11.55, 0.72, 2.0, Math.PI / 2, (m) => { m.obj().c('#e9dfc8').box(0, 0, 0, 0.62, 0.1, 0.44); m.obj().soft(0, 0.1, -0.03, 0.6, 0.5, 0.44, 0.05, 2); m.obj().f(F.LUZ).pic(0, 0.36, 0.195, 0.46, 0.36, VIVA.pc).f(0); m.obj().c('#e9dfc8').box(0, 0, 0.36, 0.56, 0.03, 0.17); m.obj().c('#fff1d6').soft(0.44, 0, 0.32, 0.08, 0.035, 0.12, 0.016, 2); }); punto({ id: 'iee', room: 5, pos: [-11.4, 1.85, 2.0], st: [-10.75, 2.35], caja: [-11.95, 1.3, -11.05, 2.7, 1.5] });
  deco('iTO', (m) => { m.obj().c('#1d0d38').box(-11.35, 0.95, -0.4, 0.94, 1.24, 0.03); m.obj().pic(-11.35, 1.57, -0.38, 0.86, 1.16, K.aficheRock); });
  /* ludo bajo, pufs y máquina */
  S.obj().c('#27d3c3').cyl(-6.2, 0, 5.6, 0.12, 0.12, 0.3, 16); S.cyl(-6.2, 0.3, 5.6, 0.62, 0.62, 0.06, 28); solC(-6.2, 5.6, 1.1, 1.1); S.obj().c('#ff4f7b').box(-6.35, 0.36, 5.55, 0.26, 0.05, 0.16); S.obj().c('#ffc23d').box(-6.0, 0.36, 5.75, 0.26, 0.05, 0.16); S.obj().c('#fff1d6').lathe(-6.1, 0.36, 5.35, [[0.05, 0], [0.09, 0.1]], 12); [['#ff7a3d', -7.35, 5.9], ['#8b45c9', -5.3, 6.5], ['#ffc23d', -5.35, 4.75]].forEach(([c, x, z]) => { S.obj().c(c).lathe(x, 0, z, [[0.3, 0], [0.42, 0.12], [0.4, 0.28], [0.22, 0.44], [0, 0.46]], 18); solC(x, z, 0.7, 0.7); const l = Math.hypot(x + 6.2, z - 5.6); asiento({ room: 5, x, z, y: 0.44, dir: Math.atan2(-6.2 - x, 5.6 - z), st: [x + ((x + 6.2) / l) * 0.68, z + ((z - 5.6) / l) * 0.68], caja: [x - 0.4, z - 0.4, x + 0.4, z + 0.4, 0.5] }); });
  S.obj().c('#27d3c3').box(-3.5, 0, 6.6, 0.56, 0.5, 0.56); S.obj().c('#ffc23d').cyl(-3.5, 0.5, 6.6, 0.13, 0.08, 0.14, 16); S.cyl(-3.5, 1.02, 6.6, 0.07, 0.04, 0.1, 16); S.obj().f(F.LUZ).c('#ff7a9c').cyl(-3.5, 0.64, 6.6, 0.115, 0.07, 0.38, 16).f(0); luz(5, -3.5, 0.9, 6.6, 2.2, [1.0, 0.35, 0.5], 1); solC(-3.5, 6.6, 0.6, 0.6); planta(-3.75, 2.3, 0.85, '#ff4f7b'); luz(5, -6.2, 2.2, 5.4, 5.5, [1.0, 0.42, 0.62]); luz(5, -10.5, 2.2, 5.8, 4.5, [1.0, 0.6, 0.3]);

  /* ═════ DESCARGAS ═════ */
  /* la máquina que baja cosas + cinta */
  S.at(10.75, 0, 0.35, 0, (m) => { m.obj().c('#35b08c').box(0, 0, 0, 1.6, 1.5, 1.2); m.obj().c('#ffd84a').box(0, 1.5, 0, 1.2, 0.2, 0.9); m.obj().c('#26365e').box(0, 0.35, 0.61, 1.0, 0.72, 0.03); m.obj().c('#ffffff').box(0, 2.06, 0.02, 0.2, 0.3, 0.12); m.push(M.t(0, 1.72, 0.02)); const a = [[-0.26, 0.36], [0.26, 0.36], [0, 0]]; for (const z of [0.06, -0.06]) { const k = a.map((p) => m.vtx(p[0], p[1], z, 0, 0, z, 0, 0)); m.tri(...k); } m.pop(); for (const s of [-1, 1]) { m.obj().f(F.LUZ).c(s > 0 ? '#ff5a4d' : '#8dff7a').box(s * 0.62, 1.2, 0.61, 0.14, 0.14, 0.03).f(0); } }); solC(10.75, 0.35, 1.6, 1.2);
  S.obj().c('#3b4a6b').box(10.75, 0, 2.9, 0.95, 0.34, 3.9); S.obj().c('#1b2440').box(10.75, 0.34, 2.9, 0.8, 0.03, 3.9); S.obj().c('#ffd84a').box(10.31, 0.34, 2.9, 0.07, 0.07, 3.9); S.box(11.19, 0.34, 2.9, 0.07, 0.07, 3.9); solC(10.75, 2.9, 0.98, 3.9);
  /* al final de la cinta las cajas saltan a la carpeta de descargas, que las traga y avisa con un tilde */
  const VC = 0.35, PASO = 1.05, FIN = 3.75, SALTO = 0.8, llega = (t) => ((t - FIN / VC - SALTO) % (PASO / VC) + PASO / VC) % (PASO / VC);
  for (let i = 0; i < 4; i++) din((m) => m.obj().c('#ffffff').t(K.caja).box(0, 0.021, 0, 0.5, 0.42, 0.5).t(), (t, it) => {
    const u = (t * VC + i * PASO) % (PASO * 4), k = Math.max(0, (u - FIN) / VC / SALTO), e = 1 - 0.5 * Math.max(0, Math.min(1, (k - 0.5) * 2)); it.oculto = u < 0.1 || k >= 1;
    it.m = M.chain(M.t(10.75, 0.57 - 0.32 * k + 3 * k * (1 - k), 0.9 + Math.min(u, FIN) + 0.7 * k), M.rx(k * k * (3 - 2 * k) * Math.PI * 2), M.ry(i * 0.13 * (1 - Math.min(1, k))), M.s(e, e, e), M.t(0, -0.231, 0));
  });
  din((m) => {
    m.obj().c('#f2a81d').box(0, 0, -0.37, 1.04, 0.5, 0.05); for (const s of [-1, 1]) m.box(s * 0.5, 0, 0, 0.05, 0.5, 0.74); m.c('#7a4a10').box(0, 0.02, 0, 0.96, 0.03, 0.72);
    m.obj().c('#ffc23d').box(0, 0, 0.38, 1.12, 0.74, 0.06); m.box(-0.3, 0.74, 0.38, 0.44, 0.12, 0.06);
    m.obj().c('#ffffff').rod([0, 0.6, 0.42], [0, 0.26, 0.42], 0.03); for (const s of [-1, 1]) m.rod([s * 0.13, 0.39, 0.42], [0, 0.25, 0.42], 0.03); m.rod([-0.2, 0.14, 0.42], [0.2, 0.14, 0.42], 0.03);
  }, (t, it) => { const a = llega(t), q = Math.exp(-4.5 * a) * Math.sin(a * 17) * 0.2; it.m = M.chain(M.t(10.75, 0, 5.35), M.s(1 + q * 0.5, 1 - q, 1 + q * 0.5)); });
  din((m) => { m.obj().f(F.LUZ).c('#35d07f').rod([-0.15, 0.02, 0], [-0.04, -0.1, 0], 0.04); m.rod([-0.04, -0.1, 0], [0.18, 0.15, 0], 0.04).f(0); }, (t, it) => { const a = llega(t) / 1.3, e = Math.min(1, a * 6) * Math.min(1, (1 - a) * 5); it.oculto = a >= 1; it.m = M.chain(M.t(10.75, 0.95 + 0.6 * a * (2 - a), 5.35), M.ry(0.7), M.s(Math.max(0.01, e), Math.max(0.01, e), Math.max(0.01, e))); }, { sinSombra: true });
  solC(10.75, 5.35, 0.98, 0.84);
  punto({ id: 'down', room: 6, pos: [10.75, 2.75, 0.4], st: [9.5, 1.2], caja: [9.9, -0.3, 11.6, 1.0, 2.4] });
  /* invisipal: la pantalla que aparece y desaparece */
  S.at(5.75, 0, 0.3, 0, (m) => { m.obj().c('#26365e').box(0, 0, 0, 0.9, 0.06, 0.5); m.rod([-0.3, 0, 0], [0, 0.8, 0], 0.03); m.rod([0.3, 0, 0], [0, 0.8, 0], 0.03); m.obj().c('#5a6e9a').box(0, 0.78, -0.03, 1.36, 1.02, 0.04, {}); }); const pant = din((m) => { m.obj().f(F.LUZ).pic(5.75, 1.29, 0.32, 1.26, 0.92, K.prompter); }, (t, it) => { it.oculto = Math.sin(t * 1.1) < -0.62 || (Math.sin(t * 1.1) < -0.45 && (t * 14 % 2) < 1); }, { sinSombra: true }); void pant; solC(5.75, 0.3, 1.2, 0.5);
  punto({ id: 'invisi', room: 6, pos: [5.75, 2.25, 0.35], st: [5.75, 1.3], caja: [5.0, 0, 6.5, 0.6, 1.9] });
  /* handpal: el brazo que escribe */
  deco('iHD', (m) => { m.obj().c('#ffd84a').box(4.1, 0.86, 6.35, 0.05, 1.36, 1.9); m.obj().pic(4.135, 1.54, 6.35, 1.78, 1.24, VIVA.mano, 'x'); });
  S.obj().c('#ff7a3d').cyl(5.35, 0, 6.35, 0.36, 0.3, 0.24, 20); S.cyl(5.35, 0.24, 6.35, 0.17, 0.15, 0.34, 16); solC(5.35, 6.35, 0.75, 0.75);
  const brazo = [din((m) => { m.obj().c('#ffd84a').rod([0, 0, 0], [0, 0, 1], 0.07, 12); m.ball(0, 0, 0, 0.12); }), din((m) => { m.obj().c('#ff7a3d').rod([0, 0, 0], [0, 0, 1], 0.055, 12); m.ball(0, 0, 0, 0.1); }), din((m) => { m.obj().c('#1f3fbf').rod([0, 0, 0], [-0.22, 0, 0], 0.03, 10); m.obj().c('#26365e').ball(0, 0, 0, 0.075); })];
  punto({ id: 'hand', room: 6, pos: [5.0, 2.45, 6.35], st: [6.2, 6.0], caja: [4.1, 5.4, 5.75, 7.3, 2.2] });
  /* mostrador: todo lo que se puede bajar */
  S.obj().c('#ff7a3d').box(7.6, 0, 3.7, 1.5, 0.86, 0.6); S.obj().c('#ffffff').box(7.6, 0.86, 3.7, 1.66, 0.06, 0.72); S.obj().c('#26365e').box(7.6, 0.2, 4.01, 1.1, 0.42, 0.02); caja(7.2, 0.92, 3.68, 0.34, 0.3); caja(7.62, 0.92, 3.7, 0.28, -0.2); S.obj().c('#ffd84a').cyl(8.1, 0.92, 3.7, 0.07, 0.05, 0.06, 12); S.ball(8.1, 1.0, 3.7, 0.05); solC(7.6, 3.7, 1.6, 0.72);
  punto({ id: 'mostrador', info: 1, room: 6, pos: [7.6, 1.85, 3.7], st: [7.6, 4.75], caja: [6.8, 3.3, 8.4, 4.1, 1.4] });
  for (const [x, y, z, s, r] of [[11.4, 0, 7.4, 0.62, 0.1], [10.7, 0, 7.45, 0.56, -0.15], [11.15, 0.54, 7.42, 0.5, 0.35], [7.9, 0, 7.5, 0.6, 0.2], [8.55, 0, 7.45, 0.46, -0.3], [6.95, 0, -0.05, 0.5, 0.1]]) caja(x, y, z, s, r); sol(10.4, 7.1, 11.75, 7.8); sol(7.55, 7.15, 8.8, 7.85); solC(6.95, -0.05, 0.5, 0.5);
  S.obj().c('#c98f58'); for (let i = 0; i < 4; i++) S.box(9.05, 0.08, 6.0 + i * 0.27, 1.1, 0.04, 0.2); for (const a of [-0.45, 0, 0.45]) S.box(9.05 + a, 0, 6.4, 0.09, 0.08, 1.05); caja(8.85, 0.12, 6.3, 0.52, 0.15); caja(9.32, 0.12, 6.65, 0.4, -0.2); solC(9.05, 6.4, 1.15, 1.1); luz(6, 7.8, 2.4, 3.4, 7, [0.75, 0.85, 1.0]); luz(6, 10.7, 1.6, 1.4, 3, [0.4, 1.0, 0.6]);

  /* ═════ CAPILLA ═════ */
  deco('cN', (m) => { m.obj().c('#d4a84a').push(M.t(-17.5, 3.85, 5.12)); m.torus(0, 0, 0, 1.1, 0.07, 40, 8); m.pop(); m.obj().f(F.LUZ).push(M.chain(M.t(-17.5, 3.85, 5.13), M.rx(Math.PI / 2))).t(VIVA.roseton).c('#ffffff').disc(0, 0, 0, 1.06, 40).t().f(0).pop(); });
  /* altar mayor: gradas, mantel, frontal con el IHS, sagrario, seis cirios y crucifijo */
  [[2.5, 1.5, 5.93], [2.24, 1.2, 5.78], [2.0, 0.92, 5.64]].forEach(([w, d, z], i) => S.obj().c(['#c9b8e8', '#ddd0f0', '#efe6f8'][i]).box(-17.5, i * 0.12, z, w, 0.12, d));
  S.obj().c('#f2e6cf').box(-17.5, 0.36, 5.5, 1.7, 0.78, 0.5); S.obj().pic(-17.5, 0.74, 5.756, 1.66, 0.74, K.frontal); S.obj().c('#fffdf6').box(-17.5, 1.14, 5.5, 1.82, 0.05, 0.58); S.obj().c('#e8d7b0').box(-17.5, 1.19, 5.33, 1.82, 0.14, 0.2);
  S.obj().c('#e0b040').box(-17.5, 1.19, 5.4, 0.42, 0.44, 0.32); S.push(M.t(-17.5, 1.63, 5.4)); S.lathe(0, 0, 0, [[0.24, 0], [0.2, 0.1], [0.06, 0.17], [0, 0.18]], 16); S.pop(); S.obj().c('#fff6d8').box(-17.5, 1.23, 5.565, 0.3, 0.34, 0.012); S.obj().c('#a3261f').box(-17.5, 1.29, 5.575, 0.045, 0.22, 0.012); S.box(-17.5, 1.4, 5.575, 0.14, 0.045, 0.012);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const x = -17.5 + s * (0.36 + i * 0.22); S.obj().c('#e0b040').cyl(x, 1.33, 5.33, 0.055, 0.02, 0.1, 12); S.obj().c('#fffaf0').cyl(x, 1.43, 5.33, 0.03, 0.028, 0.44 - i * 0.05, 10); S.obj().f(F.LUZ).c('#ffcf5a').ball(x, 1.93 - i * 0.05, 5.33, 0.034, 0.07, 0.034, 8, 6).f(0); }
  const crucifijo = (m, e) => { m.obj().c('#5a2f1a').box(0, 0, 0, 0.085 * e, 1.0 * e, 0.05 * e); m.box(0, 0.66 * e, 0, 0.62 * e, 0.085 * e, 0.05 * e); m.obj().c('#fff6d8').box(0, 0.88 * e, 0.03 * e, 0.17 * e, 0.07 * e, 0.012 * e); m.obj().c('#f0d2b0'); m.ball(0, 0.735 * e, 0.065 * e, 0.047 * e, 0.056 * e, 0.045 * e, 12, 8); m.soft(0, 0.44 * e, 0.045 * e, 0.12 * e, 0.25 * e, 0.06 * e, 0.028 * e, 2); for (const s of [-1, 1]) m.rod([s * 0.04 * e, 0.655 * e, 0.05 * e], [s * 0.28 * e, 0.71 * e, 0.045 * e], 0.021 * e, 8); m.rod([0.012 * e, 0.42 * e, 0.055 * e], [0, 0.12 * e, 0.045 * e], 0.034 * e, 8); m.obj().c('#fffdf6').soft(0, 0.37 * e, 0.05 * e, 0.145 * e, 0.11 * e, 0.075 * e, 0.03 * e, 2); };
  S.at(-17.5, 1.78, 5.4, 0, (m) => crucifijo(m, 0.92));
  solC(-17.5, 5.93, 2.5, 1.5);
  /* lámpara del Santísimo, siempre encendida */
  deco('cN', (m) => { m.obj().c('#d4a84a').rod([-16.12, 2.62, 5.08], [-16.12, 2.62, 5.72], 0.02); m.rod([-16.12, 2.3, 5.7], [-16.12, 2.62, 5.7], 0.008); m.push(M.t(0, -0.1, 0)); m.obj().c('#d4a84a').torus(-16.12, 2.34, 5.7, 0.09, 0.014, 16, 6); m.lathe(-16.12, 2.08, 5.7, [[0, 0], [0.05, 0.02], [0.09, 0.08]], 14); m.obj().f(F.LUZ).c('#ff2f2f').cyl(-16.12, 2.16, 5.7, 0.085, 0.095, 0.17, 14).f(0).pop();
    /* Sagrado Corazón y bandera pontificia */
    m.obj().pic(-19.2, 3.0, 5.1, 0.98, 0.98, K.corazon); m.obj().c('#d4a84a').rod([-16.35, 4.02, 5.12], [-15.25, 4.02, 5.12], 0.025); m.obj().pic(-15.8, 3.48, 5.1, 1.06, 1.06, K.vaticano); });
  luz(7, -16.12, 2.1, 5.95, 1.8, [1.0, 0.18, 0.14], 1);
  /* Nuestra Señora, con corona de doce estrellas, rosas y velas votivas */
  S.at(-15.68, 0, 5.56, -0.12, (m) => {
    m.obj().c('#f2e6cf').box(0, 0, 0, 0.62, 0.62, 0.56); m.obj().c('#d4a84a').box(0, 0.62, 0, 0.68, 0.05, 0.62);
    m.obj().c('#ffffff').lathe(0, 0.67, 0, [[0.19, 0], [0.16, 0.25], [0.115, 0.6], [0.13, 0.76], [0.06, 0.88]], 18);
    m.obj().c('#2f6fd0').lathe(0, 0.67, -0.035, [[0.23, 0.02], [0.2, 0.3], [0.165, 0.62], [0.165, 0.8], [0.13, 0.98], [0.095, 1.12], [0, 1.16]], 18); m.obj().c('#ffffff').push(M.chain(M.t(0, 0.67, 0.075), M.s(0.62, 1, 0.9))).lathe(0, 0, 0, [[0.22, 0], [0.19, 0.28], [0.15, 0.6], [0.13, 0.78], [0.08, 0.9]], 18).pop();
    m.obj().c('#f6d3b4').ball(0, 1.66, 0.045, 0.078, 0.098, 0.075, 14, 10); m.obj().c('#ffffff').push(M.chain(M.t(0, 1.665, 0.06), M.s(1, 1.25, 1))).torus(0, 0, 0, 0.083, 0.013, 20, 6).pop(); m.obj().c('#5a3a2e'); for (const s of [-1, 1]) m.ball(s * 0.029, 1.668, 0.116, 0.013, 0.005, 0.005, 8, 5); m.c('#c96a5e').ball(0, 1.618, 0.115, 0.014, 0.005, 0.005, 8, 5); m.obj().c('#f6d3b4'); for (const s of [-1, 1]) m.push(M.chain(M.t(s * 0.017, 1.4, 0.205), M.rx(0.3), M.rz(s * 0.12))).ball(0, 0, 0, 0.019, 0.066, 0.016, 10, 8).pop(); m.obj().c('#2f6fd0'); for (const s of [-1, 1]) m.rod([s * 0.15, 1.42, 0.03], [s * 0.035, 1.34, 0.19], 0.042, 10); m.obj().c('#4aa0ff').push(M.chain(M.t(0, 0.67, 0.075), M.s(0.62, 1, 0.9))).lathe(0, 0, 0, [[0.172, 0.5], [0.168, 0.545]], 18).pop(); m.push(M.chain(M.t(0.02, 1.18, 0.226), M.rx(-0.08))).box(0, -0.3, 0, 0.034, 0.3, 0.012).pop();
    m.obj().f(F.LUZ).c('#ffd95a'); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; m.ball(Math.cos(a) * 0.2, 1.7 + Math.sin(a) * 0.2, -0.02, 0.02, 0.02, 0.02, 6, 4); } m.f(0);
    m.obj(); for (let i = 0; i < 7; i++) m.c(i & 1 ? '#ff5a78' : '#fff0f3').ball(-0.24 + i * 0.08, 0.71, 0.24, 0.045, 0.04, 0.045, 8, 6);
    m.obj().c('#26201a').box(0, 0, 0.5, 0.6, 0.34, 0.2); m.obj().f(F.LUZ); for (let i = 0; i < 5; i++) m.c(i % 2 ? '#ff4b3a' : '#ffb84a').cyl(-0.22 + i * 0.11, 0.34, 0.5, 0.036, 0.04, 0.08, 10); m.f(0);
  }); solC(-15.68, 5.66, 0.7, 0.9);
  /* Vía Crucis: siete estaciones por lado */
  for (const [w, x, cara] of [['cW', -19.9, 'x'], ['cE', -15.1, '-x']]) deco(w, (m) => { for (let i = 0; i < 7; i++) { const k = cara === 'x' ? i : 13 - i, u = (k % 4) / 4, v = 1 - ((k / 4) | 0) / 4, z = cara === 'x' ? 10.55 - i * 0.78 : 10.5 - i * 0.5 - (i > 3 ? 1.75 : 0), y = cara === 'x' ? 2.55 : 1.65; m.obj().pic(x, y, z, 0.38, 0.42, K.viacrucis, cara, [[u, v - 0.25], [u + 0.25, v - 0.25], [u + 0.25, v], [u, v]]); } });
  /* alfombra, pila de agua bendita */
  S.obj().c('#a3261f').box(-17.57, 0, 8.7, 0.62, 0.012, 4.1); S.obj().c('#d4a84a').box(-17.9, 0, 8.7, 0.05, 0.014, 4.1); S.box(-17.24, 0, 8.7, 0.05, 0.014, 4.1);
  S.obj().c('#f2e6cf').cyl(-15.4, 0, 9.25, 0.15, 0.08, 0.12, 14); S.cyl(-15.4, 0.12, 9.25, 0.06, 0.06, 0.6, 12); S.lathe(-15.4, 0.7, 9.25, [[0.06, 0], [0.2, 0.1], [0.21, 0.19], [0.17, 0.19]], 18); S.obj().c('#7fd0ff').disc(-15.4, 0.87, 9.25, 0.17, 18); solC(-15.4, 9.25, 0.4, 0.4);
  asiento({ room: 7, x: -17.57, z: 7.05, y: 0, dir: Math.PI, st: [-17.57, 7.25], caja: [-17.95, 6.0, -17.2, 6.68, 1.2], rodillas: 1, t: ['Arrodillarse', 'Kneel'] });
  for (const x of [-18.6, -16.55]) for (const z of [8.25, 9.25]) { S.obj().c('#8a4b2a').box(x, 0.36, z, 1.25, 0.05, 0.36); S.box(x, 0.41, z + 0.17, 1.25, 0.42, 0.04); S.obj().c('#a3261f').box(x, 0, z - 0.3, 1.1, 0.12, 0.14); S.obj().c('#8a4b2a'); for (const s of [-0.58, 0.58]) S.box(x + s, 0, z, 0.05, 0.4, 0.34); solC(x, z, 1.25, 0.45); asiento({ room: 7, x, z: z - 0.02, y: 0.41, dir: Math.PI, st: [x, z - 0.5], caja: [x - 0.62, z - 0.22, x + 0.62, z + 0.2, 0.85] }); }
  /* Libro de Horas en su atril: Burmidoro */
  S.at(-19.2, 0, 6.3, 0.55, (m) => { m.obj().c('#8a4b2a').cyl(0, 0, 0, 0.27, 0.2, 0.09, 16); m.cyl(0, 0.09, 0, 0.055, 0.045, 0.86, 12); m.ball(0, 0.5, 0, 0.085, 0.07, 0.085, 12, 8); m.obj().c('#d4a84a').push(M.chain(M.t(0, 0.98, 0), M.rx(0.6))).box(0, 0, 0, 0.78, 0.045, 0.54); m.box(0, 0.04, 0.26, 0.78, 0.05, 0.03); m.obj().c('#7d1f2b').box(0, 0.045, -0.01, 0.72, 0.04, 0.48); m.obj().pic(0, 0.09, -0.01, 0.68, 0.45, K.horas, 'y'); m.obj().c('#a3261f').box(0.05, 0.088, 0.2, 0.03, 0.01, 0.2).pop(); }); solC(-19.2, 6.3, 0.6, 0.6);
  /* la campana va donde corresponde: afuera, en la espadaña */
  const campana = din((m) => { m.obj().c('#d4a84a').lathe(0, -0.5, 0, [[0.2, 0], [0.19, 0.04], [0.13, 0.14], [0.105, 0.3], [0.06, 0.38], [0, 0.39]], 20); m.c('#8a5a20').ball(0, -0.5, 0, 0.04); m.rod([0, -0.12, 0], [0, 0, 0], 0.018); });
  punto({ id: 'burmi', room: 7, pos: [-19.2, 1.95, 6.3], st: [-18.85, 6.95], caja: [-19.65, 5.9, -18.75, 6.7, 1.5] }); luz(7, -17.5, 2.6, 6.8, 6.5, [0.6, 0.38, 0.55], 1); luz(7, -17.5, 2.1, 6.3, 3.5, [0.7, 0.46, 0.18], 1);
  /* confesionario: examen de conciencia. Al fondo, contra la pared lateral */
  S.at(-19.52, 0, 10.3, Math.PI / 2, (m) => {
    m.obj().c('#8a4b2a').box(0, 0, 0, 1.14, 0.1, 0.72); m.box(0, 0.1, -0.31, 1.1, 1.9, 0.06); for (const x of [-0.52, 0, 0.52]) m.box(x, 0.1, 0, 0.07, 1.9, 0.64); m.obj().c('#6b3a22').box(0, 2.0, 0, 1.2, 0.1, 0.76);
    m.c('#8a4b2a'); for (const z of [0.36, -0.34]) { const n = z > 0 ? 1 : -1; m.tri(m.vtx(-0.6, 2.1, z, 0, 0, n, 0, 0), m.vtx(0.6, 2.1, z, 0, 0, n, 1, 0), m.vtx(0, 2.46, z, 0, 0, n, 0.5, 1)); } for (const s of [-1, 1]) m.push(M.chain(M.t(0, 2.46, 0.01), M.rz(-s * 0.54))).box(s * 0.36, -0.02, 0, 0.74, 0.05, 0.78).pop();
    m.obj().c('#d4a84a').box(0, 2.46, 0.2, 0.05, 0.36, 0.05); m.box(0, 2.66, 0.2, 0.22, 0.05, 0.05);
    m.obj().c('#a3261f'); for (let i = 0; i < 5; i++) m.cyl(-0.44 + i * 0.09, 0.32, 0.22, 0.052, 0.045, 1.62, 8); /* cortina */
    m.obj().c('#6b3a22').box(0.26, 0.1, 0.24, 0.45, 0.86, 0.05); m.obj().c('#d4a84a'); for (let i = 0; i < 4; i++) { m.box(0.11 + i * 0.1, 1.06, 0.24, 0.025, 0.72, 0.025); m.box(0.26, 1.12 + i * 0.19, 0.24, 0.42, 0.025, 0.025); } /* reja */
    m.obj().f(F.LUZ).c('#ffcf5a').ball(0, 1.92, 0.36, 0.045).f(0);
  });
  solC(-19.52, 10.3, 0.76, 1.16); luz(7, -18.7, 1.6, 10.3, 2.4, [1.0, 0.6, 0.3], 1);
  punto({ id: 'examen', room: 7, pos: [-19.4, 3.05, 10.3], st: [-18.5, 10.3], caja: [-19.95, 9.7, -19.1, 10.9, 2.6] });
  /* techito a dos aguas del muro norte */
  deco('cN', (m) => { m.obj(2).c(COLM[7]); const k = (z, n, c) => { m.c(c); m.tri(m.vtx(-20.08, 4.3, z, 0, 0, n, 0, 0), m.vtx(-14.92, 4.3, z, 0, 0, n, 1, 0), m.vtx(-17.5, 6.1, z, 0, 0, n, 0.5, 1)); }; k(5.08, 1, COLM[7]); k(4.92, -1, COLM[0]); m.obj().c('#a3261f'); for (const s of [-1, 1]) m.push(M.chain(M.t(-17.5, 6.12, 5), M.rz(-s * 0.609))).box(s * 1.6, -0.02, 0, 3.24, 0.1, 0.4).pop(); m.obj().c('#f6e6c6'); for (const s of [-1, 1]) m.box(-17.5 + s * 0.36, 5.75, 5, 0.17, 1.25, 0.34); m.box(-17.5, 7.0, 5, 0.98, 0.14, 0.42); m.obj().c('#a3261f').push(M.chain(M.t(-17.5, 7.14, 5), M.rz(Math.PI / 4))).box(0, -0.24, 0, 0.48, 0.48, 0.36).pop(); m.obj().c('#d4a84a').box(-17.5, 7.42, 5, 0.07, 0.62, 0.07); m.box(-17.5, 7.77, 5, 0.32, 0.07, 0.07); });

  /* ═════ JARDÍN ═════ */
  const losa = (x, z, r, a) => { S.obj().c('#e8dcc0'); const p = []; for (let i = 0; i < 7; i++) { const t = (i / 7) * 6.283 + a; p.push([x + Math.cos(t) * r * (0.85 + ((i * 37) % 10) / 40), z + Math.sin(t) * r * (0.8 + ((i * 53) % 10) / 45)]); } S.prism(p, SUELO, 0.05); };
  for (let i = 0; i < 9; i++) losa(0.5 + Math.sin(i * 1.3) * 0.22, 8.9 + i * 0.86, 0.42, i); for (let i = 0; i < 3; i++) losa(-12.75 - i * 0.82, 4.2 + i * 1.15, 0.38, i); for (let i = 0; i < 1; i++) losa(-14.55, 7.7, 0.36, 2); for (let i = 0; i < 16; i++) losa(-0.6 - i * 0.86, 12.6 - Math.sin(i * 0.2) * 1.2 - (i > 11 ? (i - 11) * 0.62 : 0), 0.36, i * 2);
  const arbol = (x, z, e, tipo) => { const r = rng((x * 37 + z * 91) | 0); S.obj().c('#8a5a3a').cyl(x, SUELO, z, 0.17 * e, 0.1 * e, 1.3 * e, 10); if (tipo) { S.obj(); for (let i = 0; i < 4; i++) { S.sway = 0.25 + i * 0.15; S.c(['#2f7a58', '#37885f', '#439868', '#55a874'][i]).cyl(x, SUELO + (0.7 + i * 0.62) * e, z, (1.05 - i * 0.22) * e, 0.04, 1.0 * e, 14); } } else { const cs = [['#4c9a52', '#5dab58', '#6fbb60'], ['#e58a4e', '#eea05a', '#f4b768'], ['#e88fa8', '#f0a6ba', '#f6bccb']][(r() * 2.99) | 0]; S.obj(); for (let i = 0; i < 6; i++) { S.sway = 0.6; const a = i * 1.05 + r(), k = i ? 0.55 * e : 0, h = i ? 1.7 + r() * 0.5 : 2.2; S.c(cs[i % 3]).ball(x + Math.cos(a) * k, SUELO + h * e, z + Math.sin(a) * k, (0.62 + r() * 0.2) * e, (0.56 + r() * 0.16) * e, (0.62 + r() * 0.2) * e, 14, 10); } } S.sway = 0; solC(x, z, 0.4 * e, 0.4 * e); };
  [[-21, -9.4, 1.25, 1], [-18.2, -10.0, 1.0, 0], [-15.4, -9.2, 1.2, 0], [-20.6, -5.6, 1.15, 0], [-21.3, -1.4, 1.2, 1], [-21.4, 2.6, 0.95, 0], [14.8, -9.5, 1.15, 0], [15.4, -6.3, 1.1, 1], [14.6, -2.2, 1.0, 0], [15.2, 2.6, 1.05, 1], [-15.2, 14.9, 0.8, 0], [-21.4, 13.6, 0.95, 1], [14.9, 15, 0.85, 0], [-15.6, -5.2, 0.95, 0]].forEach((a) => arbol(...a));
  const r = rng(77), flor = (x, z) => { if (cuartoDe(x, z)) return; Pi.obj(); Pi.sway = 0.6; Pi.c('#3f8a4e').rod([x, SUELO, z], [x, SUELO + 0.26, z], 0.012, 5); const c = ['#ffffff', '#ff8fb8', '#ffd23d', '#e8484f', '#a98be0'][(r() * 5) | 0]; Pi.c(c).ball(x, SUELO + 0.29, z, 0.075, 0.045, 0.075, 8, 5); Pi.c('#f0b23e').ball(x, SUELO + 0.33, z, 0.028, 0.02, 0.028, 6, 4); Pi.sway = 0; };
  for (let i = 0; i < 34; i++) { const w = r() > 0.5; flor((w ? -2.8 : 1.9) + r() * 2.0, 8.6 + r() * 0.9); } for (let i = 0; i < 60; i++) { const x = ISLA[0] + 1.5 + r() * 37, z = ISLA[1] + 1 + r() * 26.5; if (x > -13.5 && x < 13.5 && z > -9 && z < 10) continue; if (Math.abs(x - 0.5) < 1.2 || (x < -13 && z > 3.5 && z < 12) || (x > 5.8 && x < 11.4 && z > 11 && z < 14.8)) continue; flor(x, z); }
  const mata = (x, z, e) => { S.obj(); S.sway = 0.35; S.c('#3f8a4e').ball(x, SUELO + 0.26 * e, z, 0.46 * e, 0.4 * e, 0.42 * e, 12, 8); S.c('#54a05a').ball(x + 0.3 * e, SUELO + 0.2 * e, z + 0.12, 0.34 * e, 0.3 * e, 0.32 * e, 12, 8); S.sway = 0; solC(x + 0.1, z, 0.75 * e, 0.6 * e); }; [[-4.2, 8.9, 1.1], [-6.4, 8.85, 1], [-8.4, 8.95, 1.15], [-10.8, 8.9, 1], [5.4, 8.9, 1.1], [7.8, 8.85, 1], [10.6, 8.9, 1.15], [13.0, 6.2, 1], [13.0, -4.6, 1.1], [-13.1, -6.6, 1.1], [-13.1, -2, 1]].forEach((a) => mata(...a));
  /* estanque */
  { const p = [], q = []; for (let i = 0; i < 22; i++) { const a = (i / 22) * 6.283, k = 1 + Math.sin(a * 3) * 0.09; p.push([8.6 + Math.cos(a) * 2.35 * k, 12.9 + Math.sin(a) * 1.5 * k]); q.push([8.6 + Math.cos(a) * 2.05 * k, 12.9 + Math.sin(a) * 1.22 * k]); } S.obj().c('#e8dcc0').prism(p, SUELO, 0.07); S.obj().f(F.AGUA).c('#4fb3c8').prism(q, SUELO, 0.085).f(0); sol(6.6, 11.8, 10.6, 14.0); for (const [x, z, s] of [[7.5, 12.6, 0.26], [9.7, 13.3, 0.3], [9.3, 12.35, 0.2]]) S.obj().c('#5dab58').cyl(x, SUELO + 0.08, z, s, s, 0.03, 14); S.obj().c('#ff8fb8').ball(9.7, SUELO + 0.16, 13.3, 0.11, 0.08, 0.11, 10, 6); }
  din((m) => { m.obj().c('#ffd23d').ball(0, 0.1, 0, 0.13, 0.1, 0.19); m.ball(0, 0.26, 0.12, 0.085); m.ball(0, 0.15, -0.18, 0.05, 0.04, 0.09); m.obj().c('#e8742c').ball(0, 0.25, 0.21, 0.04, 0.018, 0.05); m.obj().c('#26201a').ball(0.05, 0.29, 0.18, 0.014); m.ball(-0.05, 0.29, 0.18, 0.014); }, (t, it) => { const a = t * 0.22; it.m = M.chain(M.t(8.5 + Math.cos(a) * 1.2, SUELO + 0.06 + Math.sin(t * 2) * 0.012, 12.95 + Math.sin(a) * 0.62), M.ry(Math.atan2(-Math.sin(a) * 1.2, Math.cos(a) * 0.62)), M.rz(Math.sin(t * 2.6) * 0.05)); });
  /* pescar */
  S.obj().c('#1d5f78').cyl(7.35, SUELO, 11.0, 0.13, 0.17, 0.26, 16); S.obj().c('#4fb3c8').disc(7.35, SUELO + 0.262, 11.0, 0.155, 16); S.obj().c('#8a5a3a').rod([7.62, SUELO, 11.05], [7.3, 1.05, 10.85], 0.016); solC(7.35, 11.0, 0.35, 0.35);
  asiento({ room: 0, x: 8.6, z: 11.36, y: 0, dir: 0, st: [8.6, 11.2], caja: [6.9, 11.35, 10.4, 14.1, 0.25], pesca: 1, marca: 1, pos: [8.6, 1.25, 12.0], t: ['Pescar', 'Fish'] });
  const cana = din((m) => m.obj().c('#a8713f').rod([0, 0, 0], [0, 0, 1], 0.017, 8), null, { oculto: true }), hilo = din((m) => m.obj().c('#fffdf6').rod([0, 0, 0], [0, 0, 1], 0.006, 5), null, { oculto: true, sinSombra: true }), boya = din((m) => { m.obj().c('#e8484f').ball(0, 0.03, 0, 0.055, 0.045, 0.055, 12, 8); m.obj().c('#ffffff').ball(0, -0.005, 0, 0.052, 0.04, 0.052, 12, 8); m.c('#26201a').rod([0, 0.05, 0], [0, 0.12, 0], 0.008, 6); }, null, { oculto: true });
  /* monedas */
  const mM = new Malla(); mM.obj(230).push(M.rx(Math.PI / 2)); mM.c('#ffc21f').cyl(0, -0.022, 0, 0.17, 0.17, 0.044, 26); mM.push(M.t(0, -0.05, 0)); mM.disc(0, 0.028, 0, 0.17, 26, -1); mM.pop(); mM.pop(); mM.obj(229).c('#b8730f'); for (const z of [0.026, -0.026]) { mM.box(-0.045, -0.075, z, 0.026, 0.15, 0.012); mM.box(0.045, -0.075, z, 0.026, 0.15, 0.012); mM.push(M.chain(M.t(0, 0, z), M.rz(0.56))).box(0, -0.075, 0, 0.026, 0.15, 0.012).pop(); }
  const gM = motor.malla(mM), monedas = MONEDAS.map(([id, x, z, y]) => { const it = { g: gM, m: M.id(), id, x, y, z }; items.push(it); return it; });
  /* buzón: contacto */
  S.obj().c('#6b4226').box(2.3, SUELO, 12.6, 0.12, 0.95, 0.12); S.at(2.3, 0.82, 12.6, 0.35, (m) => { m.obj().c('#d8352a').box(0, 0, 0, 0.42, 0.26, 0.66); m.push(M.chain(M.t(0, 0.26, -0.33), M.rx(Math.PI / 2))).cyl(0, 0.0201, 0, 0.21, 0.21, 0.64, 20).pop(); m.obj().c('#ffd23d').box(0.23, 0.24, 0.05, 0.03, 0.34, 0.05); m.box(0.23, 0.46, 0.13, 0.03, 0.12, 0.16); m.obj().pic(0, 0.15, 0.335, 0.32, 0.22, K.sobre); }); solC(2.3, 12.6, 0.5, 0.7); punto({ id: 'contacto', info: 1, room: 0, pos: [2.3, 1.85, 12.6], st: [1.5, 13.1], caja: [1.95, 12.2, 2.7, 13.0, 1.4] });
  /* arco de fútbol: poste, travesaño y red */
  { const X = ARCO.x, Z = ARCO.z, w = ARCO.w, h = 1.15, f = 0.75; S.obj().c('#ffffff'); for (const k of [-w, w]) { S.rod([X, SUELO, Z + k], [X, h, Z + k], 0.05, 10); S.rod([X - f, SUELO, Z + k], [X, h, Z + k], 0.02); } S.rod([X, h, Z - w], [X, h, Z + w], 0.05, 10); S.rod([X - f, SUELO + 0.02, Z - w], [X - f, SUELO + 0.02, Z + w], 0.02);
    S.c('#e9eef2'); for (let i = 1; i < 9; i++) { const z = Z - w + (i * 2 * w) / 9; S.rod([X - f, SUELO, z], [X, h, z], 0.007, 4); } for (let i = 1; i < 6; i++) { const k = i / 6, x = X - f + f * k, y = SUELO + (h - SUELO) * k; S.rod([x, y, Z - w], [x, y, Z + w], 0.007, 4); }
    sol(X - f - 0.06, Z - w, X - f + 0.04, Z + w); for (const k of [-w, w]) sol(X - f, Z + k - 0.05, X + 0.04, Z + k + 0.05); }
  /* cartel de bienvenida, banco, cerco */
  S.at(-1.3, SUELO, 13.7, 0.3, (m) => { m.obj().c('#8a5a3a').box(-0.42, 0, 0, 0.09, 1.0, 0.09); m.box(0.42, 0, 0, 0.09, 1.0, 0.09); m.obj().c('#8a5a3a').box(0, 0.52, 0.02, 1.24, 0.74, 0.06); m.obj().pic(0, 0.89, 0.056, 1.14, 0.64, K.puertaCartel); }); solC(-1.3, 13.7, 1.1, 0.4);
  S.obj().c('#1d5f78'); for (let i = 0; i < 3; i++) S.box(12.6, 0.3, 11.2 + i * 0.16, 1.7, 0.05, 0.13); for (let i = 0; i < 2; i++) S.box(12.6, 0.46 + i * 0.18, 11.08, 1.7, 0.13, 0.05); for (const s of [-0.72, 0.72]) S.box(12.6 + s, SUELO, 11.35, 0.08, 0.42, 0.44); solC(12.6, 11.35, 1.7, 0.6); asiento({ room: 0, x: 12.6, z: 11.36, y: 0.35, dir: 0, st: [12.6, 12.0], caja: [11.75, 11.0, 13.45, 11.65, 0.85] });
  { const cer = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 0.42), hx = x1 !== x0; S.obj().c('#fffaf0'); for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, z = z0 + ((z1 - z0) * i) / n; S.box(x, SUELO, z, hx ? 0.14 : 0.05, 0.56, hx ? 0.05 : 0.14); } for (const y of [0.06, 0.26]) S.box((x0 + x1) / 2, y, (z0 + z1) / 2, hx ? L : 0.03, 0.06, hx ? 0.03 : L); }; cer(-19.8, 16.3, -1.6, 16.3); cer(2.6, 16.3, 14.8, 16.3); cer(-19.8, -10.9, 14.8, -10.9); cer(-22.4, -8.6, -22.4, 14.4); cer(16.4, -8.6, 16.4, 14.4); }
  for (const x of [-0.75, 1.75]) { S.obj().c('#26365e').cyl(x, SUELO, 8.75, 0.07, 0.05, 1.3, 10); S.obj().f(F.LUZ).c('#ffe6a3').ball(x, 1.3, 8.75, 0.13).f(0); } luz(0, 0.5, 1.6, 9.3, 5.5, [1.0, 0.7, 0.36]); luz(0, -14, 1.5, 7.9, 4, [0.95, 0.6, 0.4]); luz(0, 1.6, 1.8, 13.4, 4, [0.9, 0.6, 0.35]);
  S.obj().c('#26365e').cyl(-14.2, SUELO, 6.8, 0.06, 0.05, 1.3, 10); S.obj().f(F.LUZ).c('#ffe6a3').ball(-14.2, 1.3, 6.8, 0.12).f(0);

  const papelitos = [], PAP = new Malla(); PAP.obj(231).f(F.LUZ).box(0, 0.03, 0, 0.11, 0.012, 0.07); { const g = motor.malla(PAP); for (let i = 0; i < 48; i++) { const it = { g, m: M.id(), tinte: [[1, 0.31, 0.48], [1, 0.76, 0.24], [0.15, 0.83, 0.76], [0.42, 0.76, 0.29], [0.55, 0.36, 0.78], [1, 1, 1]][i % 6], oculto: true, sinSombra: true }; items.push(it); papelitos.push(it); } }
  items.unshift({ g: motor.malla(S) }); items.fondo = { g: motor.malla(Pi), sinSombra: true };
  /* ═════ SALA DE MÁQUINAS (fuera de la isla, sólo se dibuja estando adentro) ═════ */
  const nPrev = items.length, Q = new Malla(); const sueloSala = new Malla(); sueloSala.obj(1).c('#2a62a8').quad([[30, 0, 3.5], [38, 0, 3.5], [38, 0, -3.5], [30, 0, -3.5]], [0, 1, 0]);
  muro('zN', 'x', -3.5, 30, 38, 8, 8, [], 3.1); muro('zW', 'z', 30, -3.5, 3.5, 8, 8, [], 3.1); muro('zS', 'x', 3.5, 30, 38, 8, 8, [], 3.1); muro('zE', 'z', 38, -3.5, 3.5, 8, 8, [], 3.1);
  /* pantalla grande: la casa en vivo */
  Q.obj().c('#0b2444').box(34, 0.95, -3.36, 4.7, 2.0, 0.08); Q.obj().f(F.ESPEJO).c('#0b2444').pic(34, 1.95, -3.31, 4.5, 1.84).f(0);
  /* consola y palanca */
  Q.obj().c('#5fa8e8').box(34, 0, -2.45, 2.4, 0.78, 0.6); Q.push(M.chain(M.t(34, 0.8, -2.42), M.rx(0.28))); Q.obj().c('#cfe6ff').box(0, 0, 0, 2.4, 0.06, 0.66); for (let i = 0; i < 8; i++) Q.obj().f(F.LUZ).c(['#ffffff', '#ffd23d', '#ff7a9c', '#7ad0ff', '#fff0b0', '#ff8a3d', '#8dff7a', '#c08bff'][i]).cyl(-0.98 + i * 0.2, 0.06, 0.12, 0.055, 0.05, 0.035, 12).f(0); Q.pop(); solC(34, -2.45, 2.4, 0.62);
  const palanca = din((m) => { m.obj().c('#cfe6ff').rod([0, 0, 0], [0, 0.42, 0], 0.024, 10); m.obj().f(F.LUZ).c('#ff5a4d').ball(0, 0.46, 0, 0.07).f(0); }); Q.obj().c('#0b2444').box(34.9, 0.82, -2.45, 0.2, 0.08, 0.34);
  punto({ id: 'capas', accion: 1, room: 8, pos: [34, 1.5, -2.2], st: [34, -1.65], caja: [32.8, -3.45, 35.2, -2.1, 2.9] });
  /* plano del motor y datos en vivo */
  Q.obj().c('#0b2444').box(30.11, 0.85, -1.2, 0.06, 1.7, 2.7); Q.obj().f(F.LUZ).pic(30.15, 1.7, -1.2, 2.56, 1.56, K.plano, 'x').f(0); punto({ id: 'plano', info: 1, room: 8, pos: [30.4, 2.85, -1.2], st: [31.1, -1.2], caja: [30, -2.6, 30.4, 0.2, 2.7] });
  Q.obj().c('#0b2444').box(30.11, 0.95, 1.75, 0.06, 1.4, 1.75); Q.obj().f(F.LUZ).pic(30.15, 1.65, 1.75, 1.62, 1.28, VIVA.datos, 'x').f(0);
  /* de acá sale todo: las primitivas */
  ['#ffd23d', '#ff7a9c', '#8dff7a', '#c08bff'].forEach((col, i) => { const x = 31.7 + i * 1.15, z = 2.55; Q.obj().c('#5fa8e8').cyl(x, 0, z, 0.3, 0.24, 0.6, 20); Q.obj().c('#cfe6ff').cyl(x, 0.6, z, 0.28, 0.28, 0.05, 20); solC(x, z, 0.56, 0.56); din((m) => { m.obj().c(col); if (i === 0) m.box(0, -0.17, 0, 0.34, 0.34, 0.34).box(0, -0.17, 0, 0.34, 0.34, 0.34); if (i === 1) m.ball(0, 0, 0, 0.22); if (i === 2) { m.cyl(0, -0.19, 0, 0.17, 0.17, 0.38, 20); m.disc(0, -0.19, 0, 0.17, 20, -1); } if (i === 3) m.torus(0, 0, 0, 0.17, 0.07, 28, 12); }, (t, it) => { it.m = M.chain(M.t(x, 1.0 + Math.sin(t * 1.6 + i) * 0.04, z), M.ry(t * 0.9 + i), M.rx(0.5)); }); });
  /* el motor: engranajes que empujan triángulos */
  Q.obj().c('#5fa8e8').box(36.72, 0, -1.55, 2.3, 0.5, 1.1); Q.obj().c('#1c4a86').box(36.72, 0.5, -1.9, 2.2, 1.5, 0.36); for (const [x, y] of [[35.97, 1.15], [36.76, 1.32], [37.42, 1.12]]) Q.obj().c('#cfe6ff').rod([x, y, -1.8], [x, y, -1.3], 0.05, 10); solC(36.72, -1.6, 2.3, 1.2);
  const engranaje = (R, n, col) => (m) => { m.obj().c(col); m.push(M.rx(Math.PI / 2)); m.cyl(0, 0.021, 0, R, R, 0.12, 28); m.disc(0, 0.021, 0, R, 28, -1); for (let i = 0; i < n; i++) m.push(M.ry((i / n) * 6.283)).box(R + 0.035, 0.021, 0, 0.1, 0.12, 0.09).pop(); m.obj().c('#0b2444').cyl(0, 0.142, 0, R * 0.32, R * 0.32, 0.02, 16); m.pop(); };
  [[0.44, 14, '#ffd23d', 1.15, 35.97, 1], [0.27, 9, '#ff7a9c', 1.32, 36.76, -14 / 9], [0.35, 11, '#8dff7a', 1.12, 37.42, 14 / 11]].forEach(([R, n, col, y, x, k], i) => din(engranaje(R, n, col), (t, it) => { it.m = M.chain(M.t(x, y, -1.5), M.rz(t * 0.9 * k + (i ? 0.17 : 0))); }));
  /* escalera de vuelta */
  for (let i = 0; i < 6; i++) Q.obj().c(i & 1 ? '#cfe6ff' : '#5fa8e8').box(37.28, 0, 3.1 - i * 0.24, 1.0, 0.2 + i * 0.2, 0.24); solC(37.35, 2.5, 1.1, 1.5); punto({ id: 'subir', accion: 1, room: 8, pos: [37.3, 2.0, 2.3], st: [36.4, 2.4], caja: [36.8, 1.7, 37.9, 3.3, 1.5] });
  luz(8, 34, 2.5, -1.2, 6, [0.55, 0.75, 1.0], 1); luz(8, 31.4, 2.0, 1.6, 4, [0.4, 0.8, 1.0], 1); luz(8, 36.6, 2.0, -0.6, 4, [1.0, 0.7, 0.5], 1);
  items.push({ g: motor.malla(Q) }, { g: motor.malla(sueloSala) }); for (let i = nPrev; i < items.length; i++) items[i].sala = 1;
  void movil; luces.sort((a, b) => a.room - b.room); const lr = new Int32Array(18); for (let r = 0; r < 9; r++) { const a = luces.findIndex((l) => l.room === r), n = luces.filter((l) => l.room === r).length; lr[r * 2] = Math.max(0, a); lr[r * 2 + 1] = Math.max(0, a) + n; }
  return { lr, items, muros, solidos, luces, puntos, vivos, campana, brazo, pelotas, papelitos, cana, hilo, boya, monedas, puerta, palanca };
}

/* ───── Caminar: grilla + A* ───── */
export class Mapa {
  constructor(sol, r = 0.22, lim = ISLA) {
    this.lim = lim; this.c = 0.2; const [a, b, e, f] = lim; this.x0 = a; this.z0 = b; this.w = Math.ceil((e - a) / this.c); this.h = Math.ceil((f - b) / this.c); this.g = new Uint8Array(this.w * this.h); this.sol = sol; this.r = r;
    for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) { const x = a + (i + 0.5) * this.c, z = b + (j + 0.5) * this.c; if (x < a + 0.9 || x > e - 0.9 || z < b + 0.9 || z > f - 1.0) this.g[j * this.w + i] = 1; }
    for (const s of sol) { const i0 = Math.floor((s[0] - r - a) / this.c), i1 = Math.floor((s[2] + r - a) / this.c), j0 = Math.floor((s[1] - r - b) / this.c), j1 = Math.floor((s[3] + r - b) / this.c); for (let j = Math.max(0, j0); j <= Math.min(this.h - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(this.w - 1, i1); i++) { const x = a + (i + 0.5) * this.c, z = b + (j + 0.5) * this.c; const dx = Math.max(s[0] - x, 0, x - s[2]), dz = Math.max(s[1] - z, 0, z - s[3]); if (dx * dx + dz * dz < r * r) this.g[j * this.w + i] = 1; } }
  }
  cel(x, z) { return [Math.floor((x - this.x0) / this.c), Math.floor((z - this.z0) / this.c)]; }
  libre(i, j) { return i >= 0 && j >= 0 && i < this.w && j < this.h && !this.g[j * this.w + i]; }
  cerca(x, z) { const [i, j] = this.cel(x, z); if (this.libre(i, j)) return [i, j]; for (let r = 1; r < 14; r++) { let best = null, bd = 1e9; for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { if (Math.max(Math.abs(a), Math.abs(b)) !== r || !this.libre(i + a, j + b)) continue; const d = a * a + b * b; if (d < bd) { bd = d; best = [i + a, j + b]; } } if (best) return best; } return null; }
  recta(a, b) { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / (this.c * 0.45)); for (let k = 0; k <= n; k++) { const t = k / (n || 1), [i, j] = this.cel(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t); if (!this.libre(i, j)) return false; } return true; }
  ruta(x0, z0, x1, z1) {
    const A = this.cerca(x0, z0), B = this.cerca(x1, z1); if (!A || !B) return null; const W = this.w, s = A[1] * W + A[0], e = B[1] * W + B[0];
    const g = new Float32Array(W * this.h).fill(1e9), pa = new Int32Array(W * this.h).fill(-1), hp = [], H = (k) => { const dx = Math.abs((k % W) - B[0]), dy = Math.abs(((k / W) | 0) - B[1]); return Math.max(dx, dy) + 0.414 * Math.min(dx, dy); };
    const push = (k, f) => { let i = hp.length; hp.push([f, k]); while (i) { const p = (i - 1) >> 1; if (hp[p][0] <= hp[i][0]) break; [hp[p], hp[i]] = [hp[i], hp[p]]; i = p; } }, pop = () => { const t = hp[0], l = hp.pop(); if (hp.length) { hp[0] = l; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= hp.length) break; if (c + 1 < hp.length && hp[c + 1][0] < hp[c][0]) c++; if (hp[i][0] <= hp[c][0]) break; [hp[i], hp[c]] = [hp[c], hp[i]]; i = c; } } return t; };
    g[s] = 0; push(s, H(s)); let ok = s === e;
    while (hp.length) { const [f, k] = pop(); if (k === e) { ok = true; break; } if (f > g[k] + H(k) + 0.01) continue; const i = k % W, j = (k / W) | 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { if (!a && !b) continue; if (!this.libre(i + a, j + b) || (a && b && (!this.libre(i + a, j) || !this.libre(i, j + b)))) continue; const n = k + b * W + a, c = g[k] + (a && b ? 1.414 : 1); if (c < g[n]) { g[n] = c; pa[n] = k; push(n, c + H(n)); } } }
    if (!ok) return null; const p = []; for (let k = e; k !== -1; k = pa[k]) p.push([this.x0 + ((k % W) + 0.5) * this.c, this.z0 + (((k / W) | 0) + 0.5) * this.c]); p.reverse();
    const out = []; let i = 0; while (i < p.length - 1) { let j = p.length - 1; while (j > i + 1 && !this.recta(p[i], p[j])) j--; out.push(p[j]); i = j; } if (!out.length) out.push([x1, z1]); return out;
  }
  choca(x, z) { const r = 0.2; for (let k = 0; k < 2; k++) for (const s of this.sol) { const cx = Math.max(s[0], Math.min(x, s[2])), cz = Math.max(s[1], Math.min(z, s[3])), dx = x - cx, dz = z - cz, d = dx * dx + dz * dz; if (d >= r * r) continue; if (d > 1e-7) { const l = Math.sqrt(d); x = cx + (dx / l) * r; z = cz + (dz / l) * r; } else { const o = [x - s[0], s[2] - x, z - s[1], s[3] - z], m = Math.min(...o); if (m === o[0]) x = s[0] - r; else if (m === o[1]) x = s[2] + r; else if (m === o[2]) z = s[1] - r; else z = s[3] + r; } } const [a, b, e, f] = this.lim; return [Math.max(a + 0.9, Math.min(e - 0.9, x)), Math.max(b + 0.9, Math.min(f - 1, z))]; }
}
