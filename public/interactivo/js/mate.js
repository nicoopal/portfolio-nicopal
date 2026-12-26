/* Matemática mínima (matrices por columnas) y el modelador: todo lo que se ve en la casa
   sale de estas primitivas, no hay ningún archivo de modelo. */
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const angDelta = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
export const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

export const M = {
  id: () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
  mul(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  },
  t: (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]),
  s: (x, y = x, z = x) => new Float32Array([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]),
  rx(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); },
  ry(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); },
  rz(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); },
  chain: (...m) => m.reduce((a, b) => M.mul(a, b)),
  persp(fov, asp, n, f) { const k = 1 / Math.tan(fov / 2); return new Float32Array([k / asp, 0, 0, 0, 0, k, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, (2 * f * n) / (n - f), 0]); },
  ortho: (l, r, b, t, n, f) => new Float32Array([2 / (r - l), 0, 0, 0, 0, 2 / (t - b), 0, 0, 0, 0, -2 / (f - n), 0, -(r + l) / (r - l), -(t + b) / (t - b), -(f + n) / (f - n), 1]),
  look(e, c, u) {
    let zx = e[0] - c[0], zy = e[1] - c[1], zz = e[2] - c[2]; let l = 1 / Math.hypot(zx, zy, zz); zx *= l; zy *= l; zz *= l;
    let xx = u[1] * zz - u[2] * zy, xy = u[2] * zx - u[0] * zz, xz = u[0] * zy - u[1] * zx; l = 1 / Math.hypot(xx, xy, xz); xx *= l; xy *= l; xz *= l;
    const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    return new Float32Array([xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0, -(xx * e[0] + xy * e[1] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1]);
  },
  inv(m) {
    const [a, b, c, d, e, f, g, h, i, j, k, l, n, o, p, q] = m;
    const A = a * f - b * e, B = a * g - c * e, C = a * h - d * e, D = b * g - c * f, E = b * h - d * f, F = c * h - d * g;
    const G = i * o - j * n, H = i * p - k * n, I = i * q - l * n, J = j * p - k * o, K = j * q - l * o, L = k * q - l * p;
    const t = 1 / (A * L - B * K + C * J + D * I - E * H + F * G);
    return new Float32Array([(f * L - g * K + h * J) * t, (c * K - b * L - d * J) * t, (o * F - p * E + q * D) * t, (k * E - j * F - l * D) * t, (g * I - e * L - h * H) * t, (a * L - c * I + d * H) * t, (p * C - n * F - q * B) * t, (i * F - k * C + l * B) * t, (e * K - f * I + h * G) * t, (b * I - a * K - d * G) * t, (n * E - o * C + q * A) * t, (j * C - i * E - l * A) * t, (f * H - e * J - g * G) * t, (a * J - b * H + c * G) * t, (o * B - n * D - p * A) * t, (i * D - j * B + k * A) * t]);
  },
  pt(m, p) { const w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return [(m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w, (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w, (m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]) / w, w]; }
};

const HEX = new Map();
export function hex(h) { let v = HEX.get(h); if (!v) { const n = parseInt(h.slice(1), 16); v = [n >> 16, (n >> 8) & 255, n & 255]; HEX.set(h, v); } return v; }

/* Banderas por vértice */
export const F = { LUZ: 1, TAPA: 2, DINTEL: 4, AGUA: 8, ESPEJO: 16 };
const NOTEX = 255;
let nextId = 10;

export class Malla {
  constructor() { this.v = []; this.i = []; this.st = [M.id()]; this.col = [255, 255, 255]; this.tex = NOTEX; this.oid = 10; this.flag = 0; this.sway = 0; this.auto = true; }
  /* estado */
  c(h) { this.col = hex(h); return this; }
  t(layer) { this.tex = layer === undefined ? NOTEX : layer; return this; }
  f(flag) { this.flag = flag || 0; return this; }
  obj(id) { this.oid = id || (10 + (nextId++ % 240)); return this; }
  push(m) { this.st.push(M.mul(this.st[this.st.length - 1], m)); return this; }
  pop() { this.st.pop(); return this; }
  at(x, y, z, ry, fn) { this.push(ry ? M.mul(M.t(x, y, z), M.ry(ry)) : M.t(x, y, z)); fn(this); return this.pop(); }
  /* vértices */
  vtx(x, y, z, nx, ny, nz, u, v) {
    const m = this.st[this.st.length - 1];
    const X = m[0] * x + m[4] * y + m[8] * z + m[12], Y = m[1] * x + m[5] * y + m[9] * z + m[13], Z = m[2] * x + m[6] * y + m[10] * z + m[14];
    let a = m[0] * nx + m[4] * ny + m[8] * nz, b = m[1] * nx + m[5] * ny + m[9] * nz, c = m[2] * nx + m[6] * ny + m[10] * nz; const l = 1 / (Math.hypot(a, b, c) || 1);
    this.v.push([X, Y, Z, a * l, b * l, c * l, u, v, this.col[0], this.col[1], this.col[2], this.tex, this.oid, this.flag, this.sway, 0]);
    return this.v.length - 1;
  }
  tri(a, b, c) { this.i.push(a, b, c); }
  quad(p, n, uv = [[0, 0], [1, 0], [1, 1], [0, 1]]) { const k = p.map((q, i) => this.vtx(q[0], q[1], q[2], n[0], n[1], n[2], uv[i][0], uv[i][1])); this.tri(k[0], k[1], k[2]); this.tri(k[0], k[2], k[3]); return this; }
  /* caja: centro en x/z, base en y. `caras` permite otro color por lado. */
  box(x, y, z, w, h, d, caras) {
    const a = x - w / 2, b = x + w / 2, e = z - d / 2, g = z + d / 2, t = y + h, base = this.col, fl = this.flag;
    const cara = (k, p, n, uv) => { if (caras && caras[k] === null) return; if (caras && caras[k]) this.col = hex(caras[k]); if (k === 'py' && caras && caras.tapa) this.flag = fl | F.TAPA; this.quad(p, n, uv); this.col = base; this.flag = fl; };
    cara('pz', [[a, y, g], [b, y, g], [b, t, g], [a, t, g]], [0, 0, 1]);
    cara('nz', [[b, y, e], [a, y, e], [a, t, e], [b, t, e]], [0, 0, -1]);
    cara('px', [[b, y, g], [b, y, e], [b, t, e], [b, t, g]], [1, 0, 0]);
    cara('nx', [[a, y, e], [a, y, g], [a, t, g], [a, t, e]], [-1, 0, 0]);
    cara('py', [[a, t, g], [b, t, g], [b, t, e], [a, t, e]], [0, 1, 0]);
    if (y > 0.02) cara('ny', [[a, y, e], [b, y, e], [b, y, g], [a, y, g]], [0, -1, 0]);
    return this;
  }
  /* caja de bordes blandos: almohadones, juguetes, el personaje */
  soft(x, y, z, w, h, d, r = 0.08, seg = 4) {
    r = Math.min(r, w / 2, h / 2, d / 2); const hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r, cy = y + h / 2, N = seg * 2;
    const g = (i) => { const s = i < seg ? -1 : i > seg ? 1 : 0; return [s, Math.tan((Math.abs(i - seg) / seg) * Math.PI / 4) * Math.sign(i - seg)]; };
    const faces = [[0, 1, 2, 1], [0, 1, 2, -1], [2, 1, 0, 1], [2, 1, 0, -1], [0, 2, 1, 1], [0, 2, 1, -1]];
    for (const [ua, va, na, s] of faces) {
      const idx = [];
      for (let j = 0; j <= N + 1; j++) for (let i = 0; i <= N + 1; i++) {
        const iu = i > seg ? i - 1 : i, iv = j > seg ? j - 1 : j;
        const su = i <= seg ? -1 : 1, sv = j <= seg ? -1 : 1;
        const n = [0, 0, 0]; n[ua] = g(iu)[1]; n[va] = g(iv)[1]; n[na] = s;
        const l = 1 / Math.hypot(n[0], n[1], n[2]); n[0] *= l; n[1] *= l; n[2] *= l;
        const sg = [0, 0, 0]; sg[ua] = su; sg[va] = sv; sg[na] = s;
        idx.push(this.vtx(x + sg[0] * hx + n[0] * r, cy + sg[1] * hy + n[1] * r, z + sg[2] * hz + n[2] * r, n[0], n[1], n[2], i / (N + 1), j / (N + 1)));
      }
      const W = N + 2; for (let j = 0; j < W - 1; j++) for (let i = 0; i < W - 1; i++) { const a = idx[j * W + i], b = idx[j * W + i + 1], c = idx[(j + 1) * W + i + 1], e = idx[(j + 1) * W + i]; this.tri(a, b, c); this.tri(a, c, e); }
    }
    return this;
  }
  cyl(x, y, z, r0, r1, h, seg = 18, tapas = true) {
    const s = (r0 - r1) / (h || 1), k = []; 
    for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI * 2, c = Math.cos(a), q = Math.sin(a); k.push(this.vtx(x + c * r0, y, z + q * r0, c, s, q, i / seg, 0), this.vtx(x + c * r1, y + h, z + q * r1, c, s, q, i / seg, 1)); }
    for (let i = 0; i < seg; i++) { const a = k[i * 2], b = k[i * 2 + 1], c = k[i * 2 + 3], d = k[i * 2 + 2]; this.tri(a, b, c); this.tri(a, c, d); }
    if (tapas) { if (r1 > 0.001) this.disc(x, y + h, z, r1, seg, 1); if (r0 > 0.001 && y > 0.02) this.disc(x, y, z, r0, seg, -1); }
    return this;
  }
  disc(x, y, z, r, seg = 24, up = 1) {
    const c = this.vtx(x, y, z, 0, up, 0, 0.5, 0.5); let p = -1;
    for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI * 2, u = Math.cos(a), v = Math.sin(a), k = this.vtx(x + u * r, y, z + v * r, 0, up, 0, 0.5 + u / 2, 0.5 - v / 2); if (p >= 0) this.tri(c, p, k); p = k; }
    return this;
  }
  ball(x, y, z, rx, ry = rx, rz = rx, su = 18, sv = 12, a0 = 0, a1 = Math.PI) {
    const W = su + 1, k = [];
    for (let j = 0; j <= sv; j++) { const p = a0 + (a1 - a0) * (j / sv), sp = Math.sin(p), cp = Math.cos(p); for (let i = 0; i <= su; i++) { const t = (i / su) * Math.PI * 2, nx = Math.cos(t) * sp, nz = Math.sin(t) * sp; k.push(this.vtx(x + nx * rx, y + cp * ry, z + nz * rz, nx / rx, cp / ry, nz / rz, i / su, 1 - j / sv)); } }
    for (let j = 0; j < sv; j++) for (let i = 0; i < su; i++) { const a = k[j * W + i], b = k[j * W + i + 1], c = k[(j + 1) * W + i + 1], d = k[(j + 1) * W + i]; this.tri(a, b, c); this.tri(a, c, d); }
    return this;
  }
  /* perfil [[r, y]...] girado */
  lathe(x, y, z, prof, seg = 20) {
    for (let j = 0; j < prof.length - 1; j++) {
      const [r0, y0] = prof[j], [r1, y1] = prof[j + 1], nr = y1 - y0, ny = r0 - r1, k = [];
      for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); k.push(this.vtx(x + c * r0, y + y0, z + s * r0, c * nr, ny, s * nr, i / seg, 0), this.vtx(x + c * r1, y + y1, z + s * r1, c * nr, ny, s * nr, i / seg, 1)); }
      for (let i = 0; i < seg; i++) { const a = k[i * 2], b = k[i * 2 + 1], c = k[i * 2 + 3], d = k[i * 2 + 2]; this.tri(a, b, c); this.tri(a, c, d); }
    }
    return this;
  }
  torus(x, y, z, R, r, su = 24, sv = 8, arc = Math.PI * 2) {
    const k = [], W = sv + 1;
    for (let i = 0; i <= su; i++) { const a = (i / su) * arc, ca = Math.cos(a), sa = Math.sin(a); for (let j = 0; j <= sv; j++) { const b = (j / sv) * Math.PI * 2, cb = Math.cos(b), sb = Math.sin(b); k.push(this.vtx(x + ca * (R + r * cb), y + sa * (R + r * cb), z + r * sb, ca * cb, sa * cb, sb, i / su, j / sv)); } }
    for (let i = 0; i < su; i++) for (let j = 0; j < sv; j++) { const a = k[i * W + j], b = k[(i + 1) * W + j], c = k[(i + 1) * W + j + 1], d = k[i * W + j + 1]; this.tri(a, b, c); this.tri(a, c, d); }
    return this;
  }
  /* varilla entre dos puntos */
  rod(p, q, r = 0.02, seg = 8) {
    const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], L = Math.hypot(...d), yaw = Math.atan2(d[0], d[2]), pit = Math.acos(d[1] / L);
    this.push(M.chain(M.t(...p), M.ry(yaw), M.rx(pit))); this.cyl(0, 0.0201, 0, r, r, L - 0.0201, seg); return this.pop();
  }
  tube(pts, r = 0.02, seg = 6) { for (let i = 0; i < pts.length - 1; i++) this.rod(pts[i], pts[i + 1], r, seg); return this; }
  /* polígono convexo en planta, extruido */
  prism(poly, y, h) {
    let ar = 0; poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length]; ar += p[0] * q[1] - q[0] * p[1]; }); if (ar < 0) poly = [...poly].reverse();
    const c = poly.map((p) => this.vtx(p[0], y + h, p[1], 0, 1, 0, p[0] / 2, p[1] / 2)); for (let i = 1; i < c.length - 1; i++) this.tri(c[0], c[i], c[i + 1]);
    poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], dx = q[0] - p[0], dz = q[1] - p[1]; this.quad([[p[0], y, p[1]], [q[0], y, q[1]], [q[0], y + h, q[1]], [p[0], y + h, p[1]]], [dz, 0, -dx]); });
    return this;
  }
  /* lámina con dibujo: mira hacia +z salvo que se gire */
  pic(x, y, z, w, h, layer, cara = 'z', uv) {
    const T = this.tex, C = this.col; this.tex = layer; if (layer !== undefined) this.col = [255, 255, 255];
    const a = w / 2, b = h / 2;
    if (cara === 'z') this.quad([[x - a, y - b, z], [x + a, y - b, z], [x + a, y + b, z], [x - a, y + b, z]], [0, 0, 1], uv);
    else if (cara === 'x') this.quad([[x, y - b, z + a], [x, y - b, z - a], [x, y + b, z - a], [x, y + b, z + a]], [1, 0, 0], uv);
    else if (cara === '-x') this.quad([[x, y - b, z - a], [x, y - b, z + a], [x, y + b, z + a], [x, y + b, z - a]], [-1, 0, 0], uv);
    else if (cara === '-z') this.quad([[x + a, y - b, z], [x - a, y - b, z], [x - a, y + b, z], [x + a, y + b, z]], [0, 0, -1], uv);
    else this.quad([[x - a, y, z + b], [x + a, y, z + b], [x + a, y, z - b], [x - a, y, z - b]], [0, 1, 0], uv);
    this.tex = T; this.col = C; return this;
  }
  /* empaquetado para la GPU: 32 bytes de floats + 8 de bytes */
  pack() {
    /* orienta cada triángulo según su normal, para poder descartar las caras de atrás */
    for (let k = 0; k < this.i.length; k += 3) { const a = this.v[this.i[k]], b = this.v[this.i[k + 1]], c = this.v[this.i[k + 2]], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2]; const d = (uy * wz - uz * wy) * (a[3] + b[3] + c[3]) + (uz * wx - ux * wz) * (a[4] + b[4] + c[4]) + (ux * wy - uy * wx) * (a[5] + b[5] + c[5]); if (d < 0) { const t = this.i[k + 1]; this.i[k + 1] = this.i[k + 2]; this.i[k + 2] = t; } }
    const n = this.v.length, buf = new ArrayBuffer(n * 40), f = new Float32Array(buf), u = new Uint8Array(buf);
    this.v.forEach((v, k) => { for (let j = 0; j < 8; j++) f[k * 10 + j] = v[j]; for (let j = 0; j < 8; j++) u[k * 40 + 32 + j] = v[8 + j]; });
    return { buf, idx: n > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i), big: n > 65535 };
  }
}
