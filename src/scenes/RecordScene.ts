import Phaser from 'phaser';
import { FUENTE } from '../config';
import { encajar, T } from '../textos';
import { Boton } from '../boton';
import { Estrellas } from '../starfield';
import { activarAudio, sfx } from '../audio';
import { musica } from '../music';
import { ponerNombre, tabla, ultimoNombre } from '../records';

const RUEDAS = [130, 270, 410]; // x de cada letra
const Y_LETRA = 420, Y_SUBE = 310, Y_BAJA = 530;
const REPITE = { espera: 0.4, cada: 0.09 }; // al mantener pulsada una flecha

/** Tres letras, como en las recreativas, y después la tabla de mejores marcas */
export class RecordScene extends Phaser.Scene {
  private estrellas!: Estrellas;
  private puesto = 0;
  private letras: number[] = [];
  private activa = 0;
  private pulsada: { rueda: number; paso: number; t: number } | null = null;
  private guardado = false;
  private edad = 0;
  private textos: Phaser.GameObjects.Text[] = [];
  private cursor!: Phaser.GameObjects.Rectangle;
  private btnGuardar!: Boton;
  private btnRepetir!: Boton;
  private btnSalir!: Boton;
  private edicion: Phaser.GameObjects.GameObject[] = [];

  constructor() { super('Record'); }

  create(datos: { puesto: number }) {
    this.puesto = datos.puesto;
    this.letras = [...ultimoNombre()].map(c => c.charCodeAt(0) - 65);
    this.activa = 0; this.pulsada = null; this.guardado = false; this.edad = 0; this.edicion = [];
    musica.iniciar('calma');
    this.estrellas = new Estrellas(this);

    const puntos = tabla()[this.puesto].puntos;
    this.edicion.push(
      this.texto(270, 130, this.puesto === 0 ? T('marcas.nuevo_record') : T('fin.puesto', { n: this.puesto + 1 }), 24, '#d8321e'),
      this.texto(270, 180, T('fin.puntos', { n: puntos }), 16, '#4a2418'),
      this.texto(270, 236, T('marcas.elige'), 14, '#8a5436'),
    );
    this.cursor = this.add.rectangle(RUEDAS[0], Y_LETRA, 112, 112, 0xffffff, 0.9).setRounded(20).setStrokeStyle(3, 0xe8432e).setDepth(4);
    this.edicion.push(this.cursor);
    this.textos = RUEDAS.map(x => this.texto(x + 4, Y_LETRA + 4, '', 64, '#4a2418'));
    for (const x of RUEDAS) {
      this.edicion.push(
        this.add.triangle(x, Y_SUBE, 0, 40, 30, 0, 60, 40, 0xe8432e).setDepth(4),
        this.add.triangle(x, Y_BAJA, 0, 0, 30, 40, 60, 0, 0xe8432e).setDepth(4),
      );
    }
    this.edicion.push(...this.textos);
    this.btnGuardar = new Boton(this, 270, 660, 340, 64, T('boton.guardar'), 16, 4);
    this.btnRepetir = new Boton(this, 270, 640, 340, 64, T('boton.repetir'), 16, 4, false);
    this.btnSalir = new Boton(this, 270, 740, 340, 64, T('boton.salir'), 16, 4, false);
    this.pintar();

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.tocar(p));
    this.input.on('pointerup', () => { this.pulsada = null; });
    this.input.keyboard?.addCapture('SPACE,UP,DOWN,LEFT,RIGHT');
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => this.tecla(e));
  }

  private texto(x: number, y: number, t: string, tam: number, color: string) {
    return encajar(this.add.text(x, y, t, { fontFamily: FUENTE, fontSize: `${tam}px`, color }).setOrigin(0.5).setDepth(5), tam);
  }

  private tocar(p: Phaser.Input.Pointer) {
    activarAudio();
    if (this.guardado) {
      if (this.btnRepetir.toca(p)) this.scene.start('Juego', { oleada: 1 });
      else if (this.btnSalir.toca(p)) this.scene.start('Intro');
      return;
    }
    if (this.btnGuardar.toca(p)) { this.guardar(); return; }
    const rueda = RUEDAS.findIndex(x => Math.abs(p.x - x) < 68);
    if (rueda < 0 || p.y < Y_SUBE - 50 || p.y > Y_BAJA + 50) return;
    this.activa = rueda;
    const paso = p.y < Y_LETRA - 60 ? 1 : p.y > Y_LETRA + 60 ? -1 : 0;
    this.pulsada = paso ? { rueda, paso, t: REPITE.espera } : null;
    this.girar(paso);
  }

  private tecla(e: KeyboardEvent) {
    if (this.guardado) {
      if (e.repeat) return;
      if (e.code === 'Enter') this.scene.start('Juego', { oleada: 1 });
      else if (e.code === 'Escape') this.scene.start('Intro');
      return;
    }
    if (/^[a-z]$/i.test(e.key) && !e.ctrlKey && !e.metaKey && !e.repeat) {
      this.letras[this.activa] = e.key.toUpperCase().charCodeAt(0) - 65;
      this.activa = Math.min(2, this.activa + 1);
      this.girar(0);
    } else if (e.code === 'ArrowUp') this.girar(1);
    else if (e.code === 'ArrowDown') this.girar(-1);
    else if (e.code === 'ArrowLeft' || e.code === 'Backspace') { this.activa = Math.max(0, this.activa - 1); this.girar(0); }
    else if (e.code === 'ArrowRight') { this.activa = Math.min(2, this.activa + 1); this.girar(0); }
    else if (e.code === 'Enter' && !e.repeat && this.edad > 0.5) this.guardar();
  }

  private girar(paso: number) {
    this.letras[this.activa] = (this.letras[this.activa] + paso + 26) % 26;
    sfx.rebote();
    this.pintar();
  }

  private pintar() {
    this.textos.forEach((t, i) => t.setText(String.fromCharCode(65 + this.letras[i])));
    this.cursor.setX(RUEDAS[this.activa]);
  }

  private guardar() {
    this.guardado = true;
    this.pulsada = null;
    ponerNombre(this.puesto, String.fromCharCode(...this.letras.map(l => 65 + l)));
    sfx.mejora();
    for (const o of this.edicion) o.destroy();
    this.edicion = [];
    this.btnGuardar.ver(false);
    this.texto(270, 170, T('marcas.titulo'), 24, '#d8321e');
    tabla().forEach((m, i) =>
      this.texto(270, 270 + i * 56, `${i + 1}  ${m.nombre}  ${String(m.puntos).padStart(6, '0')}`, 20, i === this.puesto ? '#d95f00' : '#4a2418'));
    this.btnRepetir.ver(true);
    this.btnSalir.ver(true);
  }

  update(_t: number, ms: number) {
    const dt = Math.min(ms, 50) / 1000;
    this.edad += dt;
    this.estrellas.update(dt);
    const q = this.pulsada;
    if (q && (q.t -= dt) <= 0) { q.t = REPITE.cada; this.girar(q.paso); }
  }
}
