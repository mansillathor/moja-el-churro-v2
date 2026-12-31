import Phaser from 'phaser';
import { encajar } from './textos';
import { FUENTE } from './config';

/** Botón rectangular del estilo del juego */
export class Boton {
  private caja: Phaser.GameObjects.Rectangle;
  private txt: Phaser.GameObjects.Text;

  constructor(s: Phaser.Scene, private x: number, private y: number, private w: number, private h: number, t: string, tam: number, depth: number, visible = true) {
    this.caja = s.add.rectangle(x, y, w, h, 0xffd24a).setRounded(Math.min(h / 2, 22)).setDepth(depth);
    this.txt = s.add.text(x, y, t, { fontFamily: FUENTE, fontSize: `${tam}px`, color: '#4a2418', strokeThickness: 0 }).setOrigin(0.5).setDepth(depth + 1);
    encajar(this.txt, tam, w - 14);
    this.ver(visible);
  }

  get visible() { return this.caja.visible; }
  ver(si: boolean) { this.caja.setVisible(si); this.txt.setVisible(si); }

  /** Borde para la opción elegida con el teclado */
  marcar(si: boolean) { this.caja.setStrokeStyle(si ? 5 : 0, 0xd8321e); }

  /** true si el dedo está encima, con algo de holgura */
  toca(p: Phaser.Input.Pointer) {
    return this.visible && Math.abs(p.x - this.x) < this.w / 2 + 8 && Math.abs(p.y - this.y) < this.h / 2 + 8;
  }
}
