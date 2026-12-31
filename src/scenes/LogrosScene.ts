import Phaser from 'phaser';
import { FUENTE } from '../config';
import { encajar, T } from '../textos';
import { Boton } from '../boton';
import { Estrellas } from '../starfield';
import { sfx } from '../audio';
import { LOGROS, tieneLogro, TODOS, totalLogros } from '../logros';

export class LogrosScene extends Phaser.Scene {
  private estrellas!: Estrellas;

  constructor() { super('Logros'); }

  create() {
    this.estrellas = new Estrellas(this);
    const texto = (x: number, y: number, t: string, tam: number, color: string) =>
      this.add.text(x, y, t, { fontFamily: FUENTE, fontSize: `${tam}px`, color }).setDepth(5);
    texto(270, 60, T('boton.logros', { n: totalLogros(), total: TODOS.length }), 24, '#d8321e').setOrigin(0.5);
    TODOS.forEach((l, i) => {
      const y = 112 + i * 60, si = tieneLogro(l);
      this.add.rectangle(270, y + 24, 500, 52, si ? 0xffe39a : 0xffffff, 0.95).setRounded(14).setStrokeStyle(2, si ? 0xe8432e : 0xe6d3c0).setDepth(4);
      encajar(texto(34, y + 2, LOGROS[l].nombre, 14, si ? '#d8321e' : '#a08878'), 14, 430);
      encajar(texto(34, y + 25, LOGROS[l].reto, 12, si ? '#4a2418' : '#8f6f5c'), 12, si ? 430 : 474);
      if (si) this.add.image(490, y + 24, 'jarra').setDepth(5);
    });
    const volver = new Boton(this, 270, 890, 340, 60, T('boton.volver'), 16, 4);
    const salir = () => { sfx.rebote(); this.scene.start('Intro', { directo: true }); };
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => { if (volver.toca(p)) salir(); });
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => { if (!e.repeat && ['Enter', 'Escape', 'KeyL'].includes(e.code)) salir(); });
  }

  update(_t: number, ms: number) { this.estrellas.update(Math.min(ms, 50) / 1000); }
}
