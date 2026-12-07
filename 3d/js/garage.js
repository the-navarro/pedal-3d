import * as THREE from 'three';
import { makePed, animPed, makeCyclist, FEMALE } from './actors.js';
import { LN } from './world.js';
import { clamp } from './util.js';

const BX = 10.4, BZ = -1.5;                 // bike na garagem (x, z)
const HEAD_OUT = -Math.PI / 2;               // olhando para a rua (-x)
const ease = u => u * u * (3 - 2 * u);

/** Cena inicial: abre o portão, a Lary pega a bike, sai pedalando e fecha o portão pelo controle. */
export class Garage {
  constructor(scene, world, traffic, banner) {
    this.scene = scene; this.world = world; this.tr = traffic; this.banner = banner; this.phase = 'off'; this.t = 0;
    this.lady = makePed(1, { skin: '#f1c7a5', hair: '#5a3426', top: '#ff8fc6', pant: '#8b5cd6', fem: true, helmet: true }); this.lady.visible = false; scene.add(this.lady);
    this.bikeOnly = null;
  }
  setBike(extras) { // reconstrói a bike parada (com itens comprados)
    if (this.bikeOnly) this.scene.remove(this.bikeOnly.group);
    this.bikeOnly = makeCyclist(this.pal || FEMALE, false, Object.assign({ noRider: true }, extras)); this.bikeOnly.group.visible = false; this.scene.add(this.bikeOnly.group);
  }
  start(pal, extras) {
    this.pal = pal; this.setBike(extras); this.phase = 'opening'; this.t = 0; this.x = BX; this.z = BZ; this.th = HEAD_OUT; this.v = 0; this.remote = false;
    const me = this.tr.me.group; this.tr.meLock = true; me.visible = false;
    this.bikeOnly.group.visible = true; this.bikeOnly.group.position.set(BX, 0, BZ); this.bikeOnly.group.rotation.y = HEAD_OUT;
    this.lady.visible = true; this.lady.position.set(13.8, 0, -3.6); this.world.setDoor(0);
  }
  get active() { return this.phase !== 'off' && this.phase !== 'done'; }
  get ready() { return this.phase === 'ready'; }
  go() { if (this.phase === 'ready') { this.phase = 'leaving'; this.t = 0; } }
  /** devolve true quando entregou o controle (S em this.S) */
  update(dt, T) {
    const me = this.tr.me, g = me.group; this.t += dt;
    if (this.phase === 'opening') { this.world.setDoor(ease(clamp(this.t / 2, 0, 1))); this.lady.position.set(13.8, 0, -3.6); if (this.t > 2.2) { this.phase = 'walking'; this.t = 0; } }
    else if (this.phase === 'walking') {
      const u = clamp(this.t / 2.6, 0, 1), x = 13.8 + (BX + .1 - 13.8) * u, z = -3.6 + (BZ - .85 + 3.6) * u;
      this.lady.position.set(x, 0, z); this.lady.rotation.y = Math.atan2(BX - 13.8, BZ + 3.6 - 1.0) + .0; animPed(this.lady, T * 8);
      if (u >= 1) { this.phase = 'mounting'; this.t = 0; }
    } else if (this.phase === 'mounting') {
      const u = clamp(this.t / 1.1, 0, 1); this.lady.rotation.y = HEAD_OUT; animPed(this.lady, 0);
      this.lady.position.set(BX, .35 * Math.sin(Math.PI * u), BZ - .85 * (1 - u));
      if (u >= .55) { this.lady.visible = false; this.bikeOnly.group.visible = false; g.visible = true; g.position.set(BX, .12 * Math.sin(Math.PI * (u - .55) / .45), BZ); g.rotation.y = HEAD_OUT; }
      if (u >= 1) { this.phase = 'ready'; g.position.set(BX, 0, BZ); this.banner('🚲 Pronta! Toque em ▶ para sair'); }
    } else if (this.phase === 'ready') { g.visible = true; g.position.set(BX, 0, BZ); g.rotation.y = HEAD_OUT; }
    else if (this.phase === 'leaving') { // sai rolando até a calçada
      this.v = Math.min(2.4, this.v + 1.6 * dt);
      this.x += Math.sin(this.th) * this.v * dt; g.position.set(this.x, 0, this.z); g.rotation.y = this.th;
      if (this.x <= 6.7) { this.phase = 'closing'; this.t = 0; this.closeT = -.7; this.banner('🔘 Apertando o controle: fechando a garagem'); }
    } else if (this.phase === 'closing') { // para, olha para trás e fecha o portão com o controle
      this.v = Math.max(0, this.v - 3.5 * dt); this.x += Math.sin(this.th) * this.v * dt; g.position.set(this.x, 0, this.z);
      this.closeT += dt; if (this.closeT > 0) this.world.setDoor(1 - clamp(this.closeT / 2.6, 0, 1));
      const hd = g.userData.head; if (hd) hd.rotation.y = -1.15 * Math.min(1, this.t / .6) * (this.closeT < 2.9 ? 1 : Math.max(0, 1 - (this.closeT - 2.9) / .5));
      if (this.closeT > 3.4) { this.world.setDoor(0); if (hd) hd.rotation.y = 0; this.phase = 'turning'; this.t = 0; }
    } else if (this.phase === 'turning') { // vira para a rua e segue
      this.v = Math.min(3.2, this.v + 1.6 * dt); this.th = Math.max(-Math.PI, this.th - 1.25 * dt);
      this.x += Math.sin(this.th) * this.v * dt; this.z += Math.cos(this.th) * this.v * dt;
      g.position.set(this.x, 0, this.z); g.rotation.y = this.th;
      if (this.th <= -Math.PI + .001) { this.phase = 'done'; this.S = -this.z; this.world.setDoor(0); this.tr.meLock = false; return true; }
    }
    return false;
  }
  /** câmera: 'first' = pelos olhos dela; senão, da rua olhando para a garagem */
  cam(camera, view) {
    if (window.__gcam) { window.__gcam(camera); return; }
    const me = this.tr.me.group, ph = this.phase;
    if (ph === 'closing') { camera.position.set(2.2, 1.7, BZ + 4.6); camera.lookAt(7.4, 1.25, BZ - .3); return; }
    if (view !== 'first') {
      const mv = ph === 'leaving' || ph === 'turning', tx = mv ? me.position.x : BX - .5, tz = mv ? me.position.z : BZ;
      camera.position.set(.4, 2.1, BZ + 4.2); camera.lookAt(tx + 1.2, 1.0, tz - .4); return;
    }
    const eye = this.tr.me.group.userData.eye;
    if (ph === 'opening') { camera.position.set(12.9, 1.6, BZ + .3); camera.lookAt(7.2, 1.3, BZ); }
    else if (ph === 'walking') { const p = this.lady.position; camera.position.set(p.x, 1.52, p.z); camera.lookAt(BX - 1.5, .9, BZ); }
    else if (ph === 'mounting') { const u = clamp(this.t / 1.1, 0, 1), p = this.lady.position; camera.position.set(p.x + (BX - p.x) * u, 1.52 + (eye[1] - 1.52) * u, p.z + (BZ - p.z) * u); camera.lookAt(BX - 4, 1.2, BZ); }
    else { me.updateMatrixWorld(true); const e = new THREE.Vector3(eye[0], eye[1], eye[2]).applyMatrix4(me.matrixWorld), th = me.rotation.y; camera.position.copy(e); camera.lookAt(e.x + Math.sin(th) * 5, e.y - .6, e.z + Math.cos(th) * 5); }
  }
}
