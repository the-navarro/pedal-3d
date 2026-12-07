import * as THREE from 'three';

export const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const rnd2 = (a, b) => rnd(a * 37.17 + b * 91.3 + 5.1);
export const mod = (a, n) => ((a % n) + n) % n;
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const _c = new THREE.Color(), _cache = {};
/** hex -> [r,g,b] (linear) */
export function C(h) {
  if (Array.isArray(h)) return h;
  if (!_cache[h]) { _c.set(h); _cache[h] = [_c.r, _c.g, _c.b]; }
  return _cache[h];
}

const _m3 = new THREE.Matrix3(), _v = new THREE.Vector3(), _w = new THREE.Vector3();
const _q = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0), _s = new THREE.Vector3(), _p = new THREE.Vector3();

/** MeshBuilder: junta geometrias simples em um único BufferGeometry com cor por vértice. */
export class MB {
  constructor(uv = false) { this.uv = uv; this.p = []; this.n = []; this.c = []; this.u = uv ? [] : null; this.x = 0; this.y = 0; this.z = 0; this.r = 0; }
  at(x, y, z, r = 0) { this.x = x; this.y = y; this.z = z; this.r = r; return this; }
  _v(a) {
    if (!this.r) return [a[0] + this.x, a[1] + this.y, a[2] + this.z];
    const c = Math.cos(this.r), s = Math.sin(this.r);
    return [a[0] * c + a[2] * s + this.x, a[1] + this.y, -a[0] * s + a[2] * c + this.z];
  }
  _n(n) {
    if (!this.r) return n;
    const c = Math.cos(this.r), s = Math.sin(this.r);
    return [n[0] * c + n[2] * s, n[1], -n[0] * s + n[2] * c];
  }
  _push(p, n, col, uv) {
    const q = this._v(p), nn = this._n(n);
    this.p.push(q[0], q[1], q[2]); this.n.push(nn[0], nn[1], nn[2]); this.c.push(col[0], col[1], col[2]);
    if (this.uv) this.u.push(uv ? uv[0] : 0, uv ? uv[1] : 0);
  }
  tri(a, b, c, col, uv) {
    col = C(col);
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1; const n = [nx / l, ny / l, nz / l];
    this._push(a, n, col, uv && uv[0]); this._push(b, n, col, uv && uv[1]); this._push(c, n, col, uv && uv[2]);
  }
  quad(a, b, c, d, col, uv) {
    this.tri(a, b, c, col, uv && [uv[0], uv[1], uv[2]]);
    this.tri(a, c, d, col, uv && [uv[0], uv[2], uv[3]]);
  }
  /** quad com orientação corrigida para apontar para fora de "center" */
  quadO(a, b, c, d, col, center, uv) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    const mx = (a[0] + b[0] + c[0] + d[0]) / 4 - center[0], my = (a[1] + b[1] + c[1] + d[1]) / 4 - center[1], mz = (a[2] + b[2] + c[2] + d[2]) / 4 - center[2];
    if (n[0] * mx + n[1] * my + n[2] * mz >= 0) this.quad(a, b, c, d, col, uv);
    else this.quad(d, c, b, a, col, uv && [uv[3], uv[2], uv[1], uv[0]]);
  }
  /** caixa alinhada aos eixos. o: {top:cor, bot:cor, sides:false, uv:{tile,uo,vo}, side:cor} */
  box(x0, y0, z0, x1, y1, z1, col, o = {}) {
    const U = o.uv, side = o.side || col;
    const uvf = (hor, y, hm) => [(hor - hm) / U.tile + U.uo, y / U.tile + U.vo];
    if (o.sides !== false) {
      const f = (a, b, c, d, h) => { const hm = h === 2 ? z0 : x0; this.quad(a, b, c, d, side, U && [uvf(a[h], a[1], hm), uvf(b[h], b[1], hm), uvf(c[h], c[1], hm), uvf(d[h], d[1], hm)]); };
      const n0 = this.c.length / 3, ao = o.ao !== false && (y1 - y0) >= 2.5 ? ((y1 - y0) >= 6 ? .78 : .87) : 1; // sombra suave: parede mais escura embaixo
      f([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], 2);
      f([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], 2);
      f([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], 0);
      f([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], 0);
      if (ao < 1) for (let i = n0; i < this.c.length / 3; i++) { if (Math.abs(this.p[i * 3 + 1] - (y0 + this.y)) < 1e-4) { this.c[i * 3] *= ao; this.c[i * 3 + 1] *= ao; this.c[i * 3 + 2] *= ao; } }
    }
    if (o.top !== false) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], o.top || col);
    if (o.bot) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], o.bot);
    return this;
  }
  /** caixa arredondada (almofadada): esfera "achatada" nos lados; p menor = mais quadrada */
  rbox(x0, y0, z0, x1, y1, z1, col, p = .42) {
    const g = new THREE.SphereGeometry(1, 16, 10), P = g.attributes.position, sg = v => Math.sign(v) * Math.pow(Math.abs(v), p);
    for (let i = 0; i < P.count; i++) P.setXYZ(i, sg(P.getX(i)), sg(P.getY(i)), sg(P.getZ(i)));
    g.computeVertexNormals();
    return this.geom(g, new THREE.Matrix4().compose(new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), new THREE.Quaternion(), new THREE.Vector3((x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2)), col);
  }
  /** prisma: 4 pontos embaixo, 4 em cima (ordem em volta) */
  prism(b, t, col, topCol) {
    const cx = (b[0][0] + b[2][0] + t[0][0] + t[2][0]) / 4, cy = (b[0][1] + t[0][1]) / 2, cz = (b[0][2] + b[2][2] + t[0][2] + t[2][2]) / 4;
    const ctr = [cx, cy, cz];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.quadO(b[i], b[j], t[j], t[i], col, ctr); }
    this.quadO(t[0], t[1], t[2], t[3], topCol || col, ctr);
    this.quadO(b[0], b[1], b[2], b[3], col, ctr);
    return this;
  }
  /** telhado de duas águas com cumeeira ao longo do eixo X */
  gableX(x0, x1, z0, z1, y, h, col, wallCol) {
    const zm = (z0 + z1) / 2, ym = y + h, ctr = [(x0 + x1) / 2, y, zm];
    this.quadO([x0, y, z0], [x1, y, z0], [x1, ym, zm], [x0, ym, zm], col, ctr);
    this.quadO([x0, y, z1], [x1, y, z1], [x1, ym, zm], [x0, ym, zm], col, ctr);
    const wc = wallCol || col;
    const t = (a, b, c) => { const n = a[0] === x0 ? -1 : 1; this.tri(a, b, c, wc); this.tri(c, b, a, wc); };
    t([x0, y, z0], [x0, y, z1], [x0, ym, zm]); t([x1, y, z0], [x1, y, z1], [x1, ym, zm]);
    return this;
  }
  /** pirâmide de base retangular */
  pyramid(x0, x1, z0, z1, y, h, col) {
    const ap = [(x0 + x1) / 2, y + h, (z0 + z1) / 2], ctr = [ap[0], y, ap[2]];
    const b = [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.quadO(b[i], b[j], ap, ap, col, ctr); }
    return this;
  }
  /** mistura uma geometria three (matriz m); col fixa ou fn(x,y,z)->cor */
  geom(g, m, col, fn) {
    g = g.index ? g.toNonIndexed() : g;
    const P = g.attributes.position, N = g.attributes.normal, nm = _m3.getNormalMatrix(m);
    const cc = fn ? null : C(col);
    for (let i = 0; i < P.count; i++) {
      _v.fromBufferAttribute(P, i).applyMatrix4(m); _w.fromBufferAttribute(N, i).applyMatrix3(nm).normalize();
      const k = fn ? C(fn(_v.x, _v.y, _v.z)) : cc;
      this._push([_v.x, _v.y, _v.z], [_w.x, _w.y, _w.z], k, null);
    }
    return this;
  }
  /** cilindro/tubo entre dois pontos */
  tube(a, b, r0, col, r1 = r0, seg = 6) {
    _s.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const L = _s.length() || 1e-4;
    _q.setFromUnitVectors(_up, _s.divideScalar(L)); _p.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    const m = new THREE.Matrix4().compose(_p, _q, new THREE.Vector3(1, L, 1));
    return this.geom(new THREE.CylinderGeometry(r1, r0, 1, seg, 1, false), m, col);
  }
  ball(x, y, z, rx, col, ry = rx, rz = rx, det = 1) {
    const m = new THREE.Matrix4().makeScale(rx, ry, rz).setPosition(x, y, z);
    return this.geom(new THREE.IcosahedronGeometry(1, det), m, col);
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    if (this.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.computeBoundingSphere();
    return g;
  }
  get empty() { return this.p.length === 0; }
}
