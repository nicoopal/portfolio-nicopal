/* La personita (vos) y el gato. Partes rígidas y animación por código. */
import { Malla, M, damp, angDelta, lerp } from './mate.js';
const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
export const ROPA = [
  { buzo: '#12935e', pant: '#2f4468', zapa: '#ef6b3a', moch: '#f0b23e' },
  { buzo: '#ff5a86', pant: '#4a2a72', zapa: '#ffd23d', moch: '#27c3b5' },
  { buzo: '#f4b63a', pant: '#2c3b52', zapa: '#e23b3b', moch: '#3a78c9' },
  { buzo: '#3a8fd6', pant: '#e9dcc0', zapa: '#7a4426', moch: '#d8352a' },
  { buzo: '#f4f1e8', pant: '#23262e', zapa: '#12935e', moch: '#8b5cc7' },
  { buzo: '#ffc21f', pant: '#d98e12', zapa: '#fff0b0', moch: '#ffe27a', oro: 1 } /* se gana con todas las monedas */
];
export class Personita {
  constructor(motor, items) {
    this.x = 0.5; this.z = 14.6; this.y = -0.12; this.dir = Math.PI; this.v = 0; this.f = 0; this.amt = 0; this.ropa = 0; this.salto = 0; this.mira = 0; this.parp = 2; this.p = {};
    const id = 251, parte = (n, col, fn) => { const m = new Malla(); m.obj(id); fn(m); const it = { g: motor.malla(m), m: M.id(), tinte: rgb(col) }; items.push(it); this.p[n] = it; return it; };
    parte('torso', '#ffffff', (m) => { m.soft(0, 0, 0, 0.36, 0.4, 0.26, 0.11); });
    parte('capucha', '#ffffff', (m) => { m.obj(252); m.push(M.chain(M.t(0, 0.38, -0.05), M.rx(Math.PI / 2 - 0.25))).torus(0, 0, 0, 0.125, 0.05, 20, 8).pop(); });
    parte('bolsillo', '#ffffff', (m) => { m.obj(253).soft(0, 0.06, 0.125, 0.2, 0.11, 0.03, 0.014, 2); });
    parte('mochila', '#ffffff', (m) => { m.obj(254).soft(0, 0.05, -0.19, 0.27, 0.3, 0.14, 0.06); m.soft(0, 0.07, -0.27, 0.17, 0.13, 0.05, 0.024, 2); });
    parte('cabeza', '#f0b48c', (m) => { m.obj(250).soft(0, 0, 0, 0.43, 0.4, 0.4, 0.17); m.ball(-0.215, 0.17, 0, 0.035, 0.055, 0.045, 10, 8); m.ball(0.215, 0.17, 0, 0.035, 0.055, 0.045, 10, 8); m.ball(0, 0.145, 0.2, 0.026, 0.022, 0.024, 8, 6); });
    parte('pelo', '#3b241c', (m) => { m.obj(249); m.ball(0, 0.235, -0.02, 0.236, 0.2, 0.225, 22, 12, 0, 1.72); m.soft(0, 0.06, -0.15, 0.4, 0.26, 0.13, 0.06); m.push(M.chain(M.t(-0.05, 0.345, 0.15), M.rz(0.24), M.rx(0.35))).ball(0, 0, 0, 0.16, 0.055, 0.08, 14, 8).pop(); m.push(M.chain(M.t(0.13, 0.33, 0.14), M.rz(-0.55), M.rx(0.35))).ball(0, 0, 0, 0.09, 0.045, 0.07, 12, 8).pop(); m.push(M.chain(M.t(0.03, 0.44, -0.04), M.rz(-0.5))).ball(0, 0, 0, 0.03, 0.07, 0.03, 8, 6).pop(); });
    parte('ojos', '#2a1a1e', (m) => { m.obj(248); for (const s of [-1, 1]) m.ball(s * 0.085, 0, 0.196, 0.024, 0.034, 0.014, 10, 8); });
    parte('cachetes', '#ee8f78', (m) => { m.obj(250); for (const s of [-1, 1]) m.ball(s * 0.14, 0.1, 0.178, 0.034, 0.022, 0.014, 10, 6); });
    parte('boca', '#8a3b32', (m) => { m.obj(247).ball(0, 0.085, 0.196, 0.03, 0.009, 0.008, 10, 6); });
    for (const s of ['I', 'D']) {
      parte('brazo' + s, '#ffffff', (m) => { m.obj(246).soft(0, -0.2, 0, 0.115, 0.23, 0.115, 0.055); });
      parte('ante' + s, '#ffffff', (m) => { m.obj(246).soft(0, -0.17, 0, 0.105, 0.19, 0.105, 0.05); });
      parte('mano' + s, '#f0b48c', (m) => { m.obj(245).ball(0, -0.2, 0, 0.052); });
      parte('muslo' + s, '#ffffff', (m) => { m.obj(244).soft(0, -0.2, 0, 0.145, 0.24, 0.15, 0.065); });
      parte('pierna' + s, '#ffffff', (m) => { m.obj(244).soft(0, -0.17, 0, 0.13, 0.2, 0.135, 0.055); });
      parte('zapa' + s, '#ffffff', (m) => { m.obj(243).soft(0, -0.225, 0.035, 0.14, 0.09, 0.235, 0.042); });
    }
    this.vestir(0);
  }
  get trajes() { return this.oro ? ROPA.length : ROPA.length - 1; }
  vestir(i) { this.ropa = (i + this.trajes) % this.trajes; const r = ROPA[this.ropa], t = (n, c) => { this.p[n].tinte = rgb(c); }; ['torso', 'capucha', 'bolsillo', 'brazoI', 'brazoD', 'anteI', 'anteD'].forEach((n) => t(n, r.buzo)); this.p.capucha.tinte = this.p.bolsillo.tinte = rgb(r.buzo).map((v) => v * 0.82); ['musloI', 'musloD', 'piernaI', 'piernaD'].forEach((n) => t(n, r.pant)); t('zapaI', r.zapa); t('zapaD', r.zapa); t('mochila', r.moch); }
  ver(si) { for (const k in this.p) this.p[k].soloSombra = !si; }
  anim(t, dt, v, mirar) {
    this.sit = damp(this.sit || 0, this.sent && !this.sent.pesca ? 1 : 0, 9, dt); const pe = (this.pes = damp(this.pes || 0, this.sent && this.sent.pesca ? 1 : 0, 9, dt)); this.rez = damp(this.rez || 0, this.reza ? 1 : 0, 9, dt); const re = this.rez, se = this.sit * (1 - re); this.v = v; this.amt = damp(this.amt, Math.min(1, v / 2.6), 10, dt); const a = this.amt, paso = this.f; this.f += v * dt * 3.5; const f = this.f, s = Math.sin(f), c = Math.cos(f);
    this.piso = Math.floor(paso / Math.PI) !== Math.floor(f / Math.PI) && a > 0.3;
    /* saltos: el segundo sube más y el tercero, si va encadenado, es una vuelta en el aire */
    const tp = this.tipo || 1, an0 = this.salto; this.salto = Math.max(0, an0 - dt * [0, 1.9, 1.7, 1.2][tp]); const h = this.h = Math.sin(this.salto * Math.PI) * [0, 0.42, 0.68, 1.35][tp], vk = 1 - this.salto, vu = tp === 3 && this.salto > 0 ? Math.PI * 2 * vk * vk * (3 - 2 * vk) : 0;
    if (an0 > 0 && !this.salto) { this.fin = t; this.cayo = tp; this.tipo = 1; }
    const bob = Math.abs(c) * 0.045 * a + Math.sin(t * 2.1) * 0.007 * (1 - a), P = this.p, base = M.chain(M.t(this.x, this.y + h, this.z), M.ry(this.dir), M.t(0, 0.62, 0), M.rx(vu), M.t(0, -0.62, 0), M.rx(0.07 * a), M.rz(s * 0.035 * a));
    const cad = M.mul(base, M.t(0, 0.42 + bob, 0)), tor = M.chain(cad, M.ry(-s * 0.16 * a), M.s(1, 1 + Math.sin(t * 2.1) * 0.012, 1));
    P.torso.m = P.capucha.m = P.bolsillo.m = P.mochila.m = tor;
    this.mira = damp(this.mira, mirar === null ? Math.sin(t * 0.6) * 0.18 * (1 - a) : Math.max(-1, Math.min(1, angDelta(this.dir, mirar))), 6, dt);
    const cab = M.chain(cad, M.t(0, 0.4, 0.01), M.ry(this.mira), M.rz(Math.sin(t * 0.8) * 0.03 * (1 - a)), M.rx(-0.05 * a + re * 0.3)); P.cabeza.m = P.pelo.m = P.cachetes.m = P.boca.m = cab;
    this.parp -= dt; if (this.parp < -0.12) this.parp = 1.8 + Math.random() * 3; P.ojos.m = M.chain(cab, M.t(0, 0.17, 0), M.s(1, this.parp < 0 ? 0.12 : 1, 1));
    [['I', -1], ['D', 1]].forEach(([n, l]) => {
      const q = s * l, up = h > 0.02 ? 1 : 0; const pi = M.chain(cad, M.t(l * 0.085, 0.02, 0), M.rx(-q * 0.72 * a - up * 0.4 - se * 1.42)), ro = Math.max(0, c * l) * 1.05 * a + up * 0.7 + se * 1.25 + re * 1.5; P['muslo' + n].m = pi; const ca = M.chain(pi, M.t(0, -0.18, 0), M.rx(ro)); P['pierna' + n].m = ca; P['zapa' + n].m = ca;
      const sa = l > 0 ? (this.sal = damp(this.sal || 0, this.saluda ? 1 : 0, 9, dt)) : 0, br = M.chain(tor, M.t(l * 0.205, 0.33, 0), M.rz(l * (0.16 + up * 1.7) + sa * (2.35 + Math.sin(t * 9) * 0.28)), M.rx(q * 0.85 * a - se * 0.35 - re * 0.75 - pe * (l > 0 ? 0.95 : 0.6)), M.rz(-l * re * 0.42 - (l < 0 ? -pe * 0.5 : pe * 0.12))); P['brazo' + n].m = br; const an = M.chain(br, M.t(0, -0.18, 0), M.rx(-0.25 - 0.65 * a - re * 0.95)); P['ante' + n].m = an; P['mano' + n].m = an;
    });
  }
}
export class Gato {
  constructor(motor, items) {
    this.x = -1.2; this.z = 5.2; this.dir = 0.6; this.f = 0; this.v = 0; this.est = 'duerme'; this.tm = 6; this.p = {}; this.ruta = null;
    const pt = (n, c, fn) => { const m = new Malla(); m.obj(240); fn(m); const it = { g: motor.malla(m), m: M.id(), tinte: rgb(c) }; items.push(it); this.p[n] = it; };
    pt('cuerpo', '#f0a24a', (m) => { m.soft(0, 0, 0, 0.17, 0.17, 0.42, 0.08); }); pt('pecho', '#fff3dd', (m) => { m.obj(239).ball(0, 0.06, 0.17, 0.066, 0.07, 0.055, 10, 8); });
    pt('cabeza', '#f0a24a', (m) => { m.obj(238).soft(0, -0.08, 0, 0.21, 0.17, 0.17, 0.075); for (const s of [-1, 1]) m.cyl(s * 0.07, 0.065, 0, 0.042, 0.002, 0.085, 6, false); });
    pt('cara', '#2a1a1e', (m) => { m.obj(237); for (const s of [-1, 1]) m.ball(s * 0.05, 0.015, 0.084, 0.013, 0.02, 0.007, 8, 6); m.ball(0, -0.012, 0.09, 0.011, 0.008, 0.006, 6, 5); });
    for (let i = 0; i < 4; i++) pt('pata' + i, i < 2 ? '#fff3dd' : '#f0a24a', (m) => m.obj(236).soft(0, -0.14, 0, 0.05, 0.16, 0.055, 0.024, 2)); for (let i = 0; i < 4; i++) pt('cola' + i, i === 3 ? '#fff3dd' : '#e08c34', (m) => m.obj(235).soft(0, -0.01, 0, 0.045, 0.11, 0.045, 0.02, 2));
  }
  anim(t, dt, yo, mapa, y) {
    this.tm -= dt; this.mimo = Math.max(0, (this.mimo || 0) - dt); const d = Math.hypot(yo.x - this.x, yo.z - this.z);
    if (this.mimo > 0) { this.est = 'sienta'; this.tm = 3; }
    if (this.est === 'duerme' || this.est === 'sienta') { this.v = damp(this.v, 0, 8, dt); if ((this.tm < 0 || (d > 4.2 && this.est === 'sienta')) && d > 1.6) { const a = Math.random() * 6.28; this.ruta = mapa.ruta(this.x, this.z, yo.x + Math.cos(a) * 1.1, yo.z + Math.sin(a) * 1.1); this.est = this.ruta ? 'camina' : 'sienta'; this.tm = this.ruta ? 30 : 4; } else if (this.tm < 0) this.tm = 3; if (this.est === 'sienta' && d < 3) this.dir += angDelta(this.dir, Math.atan2(yo.x - this.x, yo.z - this.z)) * Math.min(1, dt * 3); }
    else { const p = this.ruta && this.ruta[0]; if (!p || this.tm < 0) { this.est = 'sienta'; this.tm = 5 + Math.random() * 6; } else { const dx = p[0] - this.x, dz = p[1] - this.z, l = Math.hypot(dx, dz); this.v = damp(this.v, d > 5 ? 3.1 : 1.6, 5, dt); if (l < 0.14) this.ruta.shift(); else { this.dir += angDelta(this.dir, Math.atan2(dx, dz)) * Math.min(1, dt * 9); const s = Math.min(l, this.v * dt); this.x += (dx / l) * s; this.z += (dz / l) * s; } } }
    this.f += this.v * dt * 7; const a = Math.min(1, this.v / 1.4), se = this.est === 'camina' ? 0 : 1, du = this.est === 'duerme' ? 1 : 0; this.q = damp(this.q || 0, se, 7, dt); this.w = damp(this.w === undefined ? 1 : this.w, du, 5, dt); const q = this.q * (1 - this.w), w = this.w, b = M.chain(M.t(this.x, y(this.x, this.z), this.z), M.ry(this.dir), M.s(this.esc = damp(this.esc || 1, this.gigante > 0 ? 4.2 : 1, 3, dt))), P = this.p; this.gigante = Math.max(0, (this.gigante || 0) - dt);
    const cu = M.chain(b, M.t(0, lerp(lerp(0.13, 0.08, q), 0.01, w) + Math.abs(Math.sin(this.f)) * 0.012 * a, 0), M.rx(-0.62 * q), M.s(1 + 0.12 * w, 1 + 0.02 * Math.sin(t * 1.8), 1)); P.cuerpo.m = P.pecho.m = cu;
    const ca = M.chain(b, M.t(0.05 * w, lerp(lerp(0.33, 0.4, q), 0.12, w), lerp(lerp(0.24, 0.13, q), 0.22, w)), M.ry(0.5 * w), M.rz(0.25 * w + (this.mimo > 0 ? Math.sin(t * 7) * 0.2 : 0))); P.cabeza.m = ca; P.cara.m = M.mul(ca, M.s(1, w > 0.6 || this.mimo > 0 ? 0.15 : 1, 1));
    for (let i = 0; i < 4; i++) { const s = i & 1 ? 1 : -1, z = i < 2 ? 0.14 : -0.14; P['pata' + i].m = M.chain(b, M.t(s * 0.055, lerp(0.15, 0.09, w), z * (1 - 0.35 * q)), M.rx(Math.sin(this.f + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.6 * a - w * 1.2)); }
    let co = M.chain(b, M.t(0, lerp(lerp(0.26, 0.07, q), 0.06, w), -0.19), M.rx(lerp(-0.7, -1.35, Math.max(q, w)))); for (let i = 0; i < 4; i++) { P['cola' + i].m = co; co = M.chain(co, M.t(0, 0.09, 0), M.rx(lerp(0.3, -0.05, q)), M.rz(Math.sin(t * 1.7 - i * 0.7) * 0.28 + w * 0.5)); }
  }
}
