import Phaser from 'phaser';
import { encajar, T } from './textos';
import { ANCHO, esTactil, FUENTE, PERMANENTES, type TipoPermanente } from './config';

const Y = [330, 470, 610], ALTO_CARTA = 120, ANCHO_CARTA = 470;

/** Cartas de mejora permanente que aparecen tras vencer a un jefe */
export class Eleccion {
  private piezas: Phaser.GameObjects.GameObject[] = [];
  private cajas: Phaser.GameObjects.Rectangle[] = [];
  private marcada = 0;
  private edad = 0;

  constructor(s: Phaser.Scene, private opciones: TipoPermanente[], niveles: Record<TipoPermanente, number>, private alElegir: (t: TipoPermanente) => void) {
    const texto = (x: number, y: number, t: string, tam: number, color: string) => {
      const o = s.add.text(x, y, t, { fontFamily: FUENTE, fontSize: `${tam}px`, color }).setOrigin(0.5).setDepth(34);
      this.piezas.push(encajar(o, tam, ANCHO_CARTA - 30));
      return o;
    };
    this.piezas.push(s.add.rectangle(270, 440, ANCHO, 560, 0xfff6e8, 0.98).setDepth(32));
    for (const y of [160, 720]) this.piezas.push(s.add.rectangle(270, y, ANCHO, 4, 0xe8432e).setDepth(32));
    texto(270, 200, T('eleccion.titulo'), 20, '#d8321e');
    texto(270, 236, T('eleccion.subtitulo'), 12, '#8a5436');
    opciones.forEach((t, i) => {
      const p = PERMANENTES[t], color = '#' + p.color.toString(16).padStart(6, '0');
      const caja = s.add.rectangle(270, Y[i], ANCHO_CARTA, ALTO_CARTA, 0xffffff).setRounded(18).setDepth(33);
      this.cajas.push(caja);
      this.piezas.push(caja, s.add.rectangle(270 - ANCHO_CARTA / 2 + 10, Y[i], 10, ALTO_CARTA - 34, p.color).setRounded(5).setDepth(34));
      texto(270, Y[i] - 24, p.nombre, 16, color);
      texto(270, Y[i] + 8, p.efecto, 12, '#4a2418');
      if (p.max > 1) texto(270, Y[i] + 36, T('eleccion.nivel', { n: niveles[t] + 1, max: p.max }), 10, '#8f6f5c');
    });
    texto(270, 697, T(esTactil() ? 'eleccion.ayuda.movil' : 'eleccion.ayuda.teclado'), 11, '#8f6f5c');
    this.pintar();
  }

  update(dt: number) { this.edad += dt; }

  // Medio segundo de margen: que no se elija sin querer al venir pulsando
  private get lista() { return this.edad > 0.6; }

  tocar(p: Phaser.Input.Pointer) {
    const i = this.opciones.findIndex((_, k) => Math.abs(p.y - Y[k]) < ALTO_CARTA / 2 && Math.abs(p.x - 270) < ANCHO_CARTA / 2);
    if (i >= 0) this.elegir(i);
  }

  tecla(code: string) {
    const n = this.opciones.length;
    if (['ArrowUp', 'ArrowLeft', 'KeyW'].includes(code)) this.marcada = (this.marcada + n - 1) % n;
    else if (['ArrowDown', 'ArrowRight', 'KeyS'].includes(code)) this.marcada = (this.marcada + 1) % n;
    else if (code === 'Enter' || code === 'KeyG') { this.elegir(this.marcada); return; }
    this.pintar();
  }

  private pintar() {
    this.cajas.forEach((c, i) => {
      const si = i === this.marcada && !esTactil();
      c.setFillStyle(si ? 0xffe39a : 0xffffff).setStrokeStyle(3, si ? 0xe8432e : 0xe6d3c0);
    });
  }

  private elegir(i: number) {
    if (!this.lista) return;
    for (const o of this.piezas) o.destroy();
    this.alElegir(this.opciones[i]);
  }
}
