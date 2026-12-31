import Phaser from 'phaser';
import { ANCHO, FUENTE } from '../config';
import { encajar, T } from '../textos';
import { Boton } from '../boton';
import { Estrellas } from '../starfield';
import { activarAudio, sfx } from '../audio';
import { diaMes, hoy, mejorDe, racha, reglaDe } from '../diario';

export class RetoScene extends Phaser.Scene {
  private estrellas!: Estrellas;

  constructor() { super('Reto'); }

  create() {
    const fecha = hoy(), regla = reglaDe(fecha), mejor = mejorDe(fecha), dias = racha(fecha);
    this.estrellas = new Estrellas(this);
    const texto = (y: number, t: string, tam: number, color: string) =>
      encajar(this.add.text(270, y, t, { fontFamily: FUENTE, fontSize: `${tam}px`, color, align: 'center', lineSpacing: 10 }).setOrigin(0.5).setDepth(5), tam, ANCHO - 70);
    texto(120, T('reto.titulo'), 28, '#d8321e');
    texto(170, diaMes(fecha), 20, '#8a5436');
    this.add.rectangle(270, 310, ANCHO - 60, 170, 0xfff6e8, 0.95).setRounded(24).setStrokeStyle(3, 0xe8432e).setDepth(4);
    texto(255, T('reto.regla'), 12, '#8a5436');
    texto(305, regla.nombre, 24, '#4a2418');
    texto(355, regla.efecto, 14, '#d8321e');
    texto(450, T('reto.explica'), 13, '#8f6f5c');
    texto(540, mejor ? T('reto.mejor', { n: mejor }) : T('reto.sin_jugar'), 16, '#4a2418');
    if (dias) texto(585, dias === 1 ? T('reto.racha_un_dia') : T('reto.racha', { n: dias }), 16, '#d95f00');

    const jugar = new Boton(this, 270, 690, 340, 68, T('boton.jugar'), 18, 4), volver = new Boton(this, 270, 790, 340, 60, T('boton.volver'), 16, 4);
    const empezar = () => { sfx.oleada(); this.scene.start('Juego', { oleada: 1, diario: hoy() }); };
    const salir = () => { sfx.rebote(); this.scene.start('Intro', { directo: true }); };
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      activarAudio();
      if (jugar.toca(p)) empezar(); else if (volver.toca(p)) salir();
    });
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === 'Enter') empezar(); else if (e.code === 'Escape' || e.code === 'KeyR') salir();
    });
  }

  update(_t: number, ms: number) { this.estrellas.update(Math.min(ms, 50) / 1000); }
}
