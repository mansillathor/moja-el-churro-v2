import Phaser from 'phaser';
import { ALTO, ANCHO, esTactil, FUENTE, JEFE, REDUCIR_MOVIMIENTO } from '../config';
import { Estrellas } from '../starfield';
import { activarAudio, sfx } from '../audio';
import { TIPOS_JEFE, type TipoJefe } from '../boss';
import { musica } from '../music';
import { encajar, T } from '../textos';
import { Boton } from '../boton';
import { Brasa } from '../brasa';
import { TODOS, totalLogros } from '../logros';
import { tabla } from '../records';

// Desde dónde entra cada letra: posición inicial y giro
const ENTRADAS = [
  { k: 'M', x: -160, y: 120, giro: -200, fx: 128, fy: 214 },
  { k: 'O', x: 120, y: -200, giro: 160, fx: 234, fy: 214 },
  { k: 'J', x: 420, y: -200, giro: -160, fx: 325, fy: 214 },
  { k: 'A', x: ANCHO + 160, y: 160, giro: 200, fx: 414, fy: 214 },
  { k: 'EL', x: 270, y: ALTO + 160, giro: -120, fx: 270, fy: 296 },
];

export class IntroScene extends Phaser.Scene {
  private estrellas!: Estrellas;
  private lista = false;
  private brasa: Brasa | null = null;
  private ritmo = 0;
  private btnLogros: Boton | null = null;
  private btnReto: Boton | null = null;
  private finales: (() => void)[] = []; // colocan cada letra en su sitio al saltar la intro
  private chispas!: Phaser.GameObjects.Particles.ParticleEmitter;

  constructor() { super('Intro'); }

  /** directo: sin animación, al volver de otra pantalla */
  create(datos?: { directo?: boolean }) {
    musica.iniciar('calma');
    this.lista = false;
    this.finales = [];
    this.brasa = null;
    this.btnLogros = this.btnReto = null;
    this.estrellas = new Estrellas(this);
    this.estrellas.velocidad = REDUCIR_MOVIMIENTO ? 1 : 9;

    this.chispas = this.add.particles(0, 0, 'px', {
      speed: { min: 80, max: 380 }, lifespan: { min: 250, max: 650 }, gravityY: 500,
      scale: { start: 1.6, end: 0 }, tint: [0xffe06a, 0xe8432e, 0xffffff], emitting: false,
    }).setDepth(20);

    // Con un "titulo.png" propio entra una sola pieza, en lugar de las letras
    const entero = this.textures.exists('titulo');
    if (!entero) ENTRADAS.forEach((e, i) => {
      const l = this.add.image(e.x, e.y, 'letra_' + e.k).setAngle(e.giro).setScale(2.4).setDepth(5);
      this.finales.push(() => l.setPosition(e.fx, e.fy).setAngle(0).setScale(1));
      this.tweens.add({
        targets: l, x: e.fx, y: e.fy, angle: 0, scale: 1,
        delay: 350 + i * 260, duration: 520, ease: 'Cubic.easeIn',
        onComplete: () => this.choque(l.x, l.y, 14, 0.004),
      });
    });

    // CHURRO cae el último, desde "la cámara", con el golpe más fuerte
    const halo = this.add.image(270, 362, 'brillo').setTint(0xffffff).setScale(4).setAlpha(0).setDepth(3);
    const churro = this.add.image(270, entero ? 300 : 380, entero ? 'titulo' : 'letra_CHURRO').setScale(5).setAlpha(0).setDepth(6);
    const rematar = () => {
      this.choque(270, 362, 50, 0.014);
      if (!REDUCIR_MOVIMIENTO) this.cameras.main.flash(180, 255, 190, 110);
      this.estrellas.velocidad = 1;
      halo.setAlpha(0.5);
      if (!REDUCIR_MOVIMIENTO) this.tweens.add({ targets: halo, alpha: 0.25, yoyo: true, repeat: -1, duration: 900 });
      this.presentar();
    };
    this.finales.push(() => { churro.setScale(1).setAlpha(1); rematar(); });
    this.tweens.add({
      targets: churro, scale: 1, alpha: 1, delay: 2250, duration: 420, ease: 'Quart.easeIn',
      onComplete: rematar,
    });

    const pulsar = (jefe?: TipoJefe) => {
      activarAudio();
      if (!this.lista) this.saltar();
      else { this.lista = false; sfx.oleada(); this.scene.start('Juego', { oleada: jefe ? JEFE.cada : 1, jefe }); }
    };
    const abrir = (escena: 'Logros' | 'Reto') => { this.lista = false; activarAudio(); sfx.rebote(); this.scene.start(escena); };
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (this.lista && this.btnLogros?.toca(p)) abrir('Logros');
      else if (this.lista && this.btnReto?.toca(p)) abrir('Reto');
      else pulsar();
    });
    this.input.keyboard?.addCapture('SPACE,UP,DOWN');
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (['Enter', 'Space', 'KeyG'].includes(e.code)) pulsar();
      if (e.code === 'KeyL' && this.lista) abrir('Logros');
      if (e.code === 'KeyR' && this.lista) abrir('Reto');
      const n = /^(?:Digit|Numpad)([123])$/.exec(e.code); // atajo de prueba: directo a un jefe
      if (n && this.lista) pulsar(TIPOS_JEFE[Number(n[1]) - 1]);
    });
    if (REDUCIR_MOVIMIENTO || datos?.directo) this.saltar();
  }

  private choque(x: number, y: number, n: number, fuerza: number) {
    sfx.golpe();
    this.chispas.explode(n, x, y + 40);
    if (!REDUCIR_MOVIMIENTO) this.cameras.main.shake(140, fuerza);
  }

  // Una pulsación durante la animación la completa al momento
  private saltar() {
    this.tweens.killAll();
    this.finales.forEach(f => f());
  }

  private presentar() {
    if (this.lista) return;
    this.lista = true;
    const texto = (y: number, t: string, tam: number, color: string) =>
      encajar(this.add.text(270, y, t, { fontFamily: FUENTE, fontSize: `${tam}px`, color, align: 'center', lineSpacing: tam < 14 ? 5 : 10 }).setOrigin(0.5).setDepth(8), tam, 510);

    texto(474, T('portada.lema'), 17, '#8a5436');
    texto(502, T('portada.firma'), 12, '#d8321e');
    const m = tabla()[0];
    if (m) texto(36, T('portada.record', { nombre: m.nombre, puntos: String(m.puntos).padStart(6, '0') }), 14, '#d8321e');
    this.btnLogros = new Boton(this, 152, 88, 212, 40, T('boton.logros', { n: totalLogros(), total: TODOS.length }), 13, 8);
    this.btnReto = new Boton(this, 388, 88, 212, 40, T('boton.reto'), 13, 8);

    // Estampa: el churrero en su mostrador y el desayuno que se le viene encima
    this.add.image(270, ALTO, 'fundicion').setOrigin(0.5, 1).setDepth(2);
    this.add.image(270, 790, 'brillo').setTint(0xffc23a).setAlpha(0.5).setScale(3).setDepth(1);
    this.brasa = new Brasa(this, 270, 750);
    this.brasa.setScale(2).setDepth(4);
    [['aguja', 60, 600], ['brote', 130, 640], ['brote', 410, 640], ['aguja', 480, 600], ['saco', 60, 716], ['saco', 480, 716]].forEach(([k, x, y], i) => {
      const e = this.add.image(x as number, y as number, k as string).setDepth(3);
      if (!REDUCIR_MOVIMIENTO) this.tweens.add({ targets: e, y: (y as number) + 12, yoyo: true, repeat: -1, duration: 900 + i * 90, ease: 'Sine.easeInOut' });
    });

    const tactil = esTactil();
    const p = texto(543, T(tactil ? 'portada.empezar.movil' : 'portada.empezar.teclado'), 16, '#4a2418');
    this.tweens.add({ targets: p, alpha: 0.15, yoyo: true, repeat: -1, duration: 650, ease: 'Stepped' });
    texto(904, T(tactil ? 'portada.ayuda.movil' : 'portada.ayuda.teclado'), 12, '#4a2418')
      .setStroke('#ffffff', 0).setColor('#ffffff');
  }

  update(_t: number, ms: number) {
    const dt = Math.min(ms, 50) / 1000;
    this.estrellas.update(dt);
    // El churrero fríe mientras espera
    if (this.brasa && !REDUCIR_MOVIMIENTO) {
      this.ritmo -= dt;
      if (this.ritmo <= 0) { this.ritmo = 0.8; this.chispas.explode(7, 270, 765); }
      this.brasa.animar(this.ritmo / 0.8, true, 0.4, 0);
    }
  }
}
