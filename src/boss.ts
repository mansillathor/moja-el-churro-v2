import Phaser from 'phaser';
import { T } from './textos';
import { ANCHO, JEFE, SUELO_Y } from './config';

export interface Disparo { x: number; y: number; vx: number; vy: number }
/** Lo que un jefe puede pedirle a la escena */
export interface Acciones {
  disparar(d: Disparo): void;
  invocar(): void;
  roca(x: number): void;
  impacto(x: number, y: number): void; // golpe contra el suelo
  rayo(): void;                         // sonido del rayo
}
export type TipoJefe = 'matriz' | 'geoda' | 'prensa';

/** Parte común: vida, destello al recibir daño y estado abierto (vulnerable) o cerrado */
export abstract class Jefe {
  abstract readonly nombre: string;
  abstract readonly consejo: string;
  abstract readonly frase: string; // lo que le dice a Fermín al llegar
  abstract readonly mw: number; // mitad de la caja de colisión
  abstract readonly mh: number;
  readonly o: Phaser.GameObjects.Image;
  readonly vidaMax: number;
  vida: number;
  abierto = false;
  protected t = 0;
  protected empuje = 0;
  private destello = 0;

  constructor(protected s: Phaser.Scene, protected nivel: number, private clave: TipoJefe, factorVida: number) {
    this.vidaMax = this.vida = (JEFE.vida + JEFE.vidaExtra * (nivel - 1)) * factorVida;
    this.o = s.add.image(270, -120, clave).setDepth(3);
  }

  get furioso() { return this.vida < this.vidaMax / 2; }
  get enEscena() { return this.o.y > 150; }
  get piezas(): Phaser.GameObjects.Image[] { return [this.o]; }

  update(dt: number, xJugador: number, a: Acciones) {
    this.apagarDestello(dt);
    if (this.t === 0 && !this.enEscena) { this.o.y += 110 * dt; this.entrar(); return; }
    this.t += dt * (this.furioso ? 1.35 : 1);
    this.empuje *= 1 - Math.min(1, 6 * dt);
    this.actuar(dt, xJugador, a);
  }

  protected abstract actuar(dt: number, xJugador: number, a: Acciones): void;
  protected entrar() { /* animación de entrada propia, si la hay */ }

  protected textura() { this.o.setTexture(this.abierto ? this.clave + '_abierta' : this.clave); }

  // Aparte de update() porque también debe correr con el jefe paralizado
  apagarDestello(dt: number) { if (this.destello > 0 && (this.destello -= dt) <= 0) this.textura(); }

  /** Devuelve true si muere */
  golpear(dano: number, completo = false): boolean {
    this.vida -= dano * (this.abierto || completo ? 1 : JEFE.cerrado);
    if (this.abierto || completo) { this.destello = 0.05; this.o.setTexture(this.clave + '_b'); }
    if (completo) { this.empuje = 50; this.interrumpir(); }
    return this.vida <= 0;
  }

  /** Pieza que para una chispa en ese punto, si la hay */
  bloquear(_x: number, _y: number, _dano: number, _ya: Set<object>): object | null { return null; }
  /** ¿Hace daño estar en esa columna ahora mismo? */
  peligro(_x: number): boolean { return false; }
  /** El martillazo corta el ataque en curso */
  protected interrumpir() { /* nada por defecto */ }
  destruir() { this.o.destroy(); }
}

/** La Cafetera: manómetros que se abren para atacar. A media vida se enfurece. */
class Matriz extends Jefe {
  readonly nombre = T('jefe.cafetera.nombre');
  readonly consejo = T('jefe.cafetera.consejo');
  readonly frase = T('jefe.cafetera.frase');
  readonly mw = 78; readonly mh = 56;
  private fase = JEFE.tCerrado + 1; private ataque = 0; private quedan = 0; private ritmo = 0; private giro = 0;

  constructor(s: Phaser.Scene, nivel: number) { super(s, nivel, 'matriz', 1); }

  protected actuar(dt: number, xJugador: number, a: Acciones) {
    this.o.setPosition(270 + Math.sin(this.t * 0.6) * 150, 205 + Math.sin(this.t * 1.7) * 16 - this.empuje).setAngle(Math.sin(this.t * 1.2) * 3);
    this.fase -= dt;
    if (this.fase <= 0) {
      this.abierto = !this.abierto;
      this.fase = this.abierto ? JEFE.tAbierto : this.furioso ? JEFE.tCerrado * 0.65 : JEFE.tCerrado;
      this.textura();
      if (this.abierto) {
        this.ataque = (this.ataque + 1) % 3;
        this.quedan = this.ataque === 2 ? 1 : this.ataque === 1 ? 3 : 14;
        this.ritmo = 0.6; // margen para que se vea venir
      }
    }
    if (!this.abierto || !this.quedan || (this.ritmo -= dt) > 0) return;

    this.quedan--;
    const x = this.o.x, y = this.o.y + 10, v = 235 + this.nivel * 20;
    if (this.ataque === 1) {
      // Abanicos dirigidos: hay hueco entre esporas
      const base = Math.atan2(790 - y, xJugador - x), n = this.furioso ? 7 : 5;
      for (let i = 0; i < n; i++) {
        const g = base + (i - (n - 1) / 2) * 0.3;
        a.disparar({ x, y, vx: Math.cos(g) * v, vy: Math.sin(g) * v });
      }
      this.ritmo = 0.85;
    } else if (this.ataque === 0) {
      // Barrido de lado a lado
      this.giro += 0.42;
      const g = Math.PI / 2 + Math.sin(this.giro) * 0.8;
      a.disparar({ x, y, vx: Math.cos(g) * v, vy: Math.sin(g) * v });
      this.ritmo = 0.2;
    } else a.invocar();
  }
}

/** El Azucarero: cuatro sobres giran y paran los churros; suelta chorros de azúcar en columna. */
const RAYO = { aviso: 1.15, dura: 0.4, ancho: 18 };
class Geoda extends Jefe {
  readonly nombre = T('jefe.azucarero.nombre');
  readonly consejo = T('jefe.azucarero.consejo');
  readonly frase = T('jefe.azucarero.frase');
  readonly mw = 58; readonly mh = 58;
  private esquirlas: { o: Phaser.GameObjects.Image; vida: number; vuelve: number; destello: number }[];
  private rayos: { x: number; t: number }[] = [];
  private g: Phaser.GameObjects.Graphics;
  private espera = 1.4; private ataque = 0;

  constructor(s: Phaser.Scene, nivel: number) {
    super(s, nivel, 'geoda', 0.9);
    this.abierto = true; // no se cierra: su defensa son las esquirlas
    this.textura();
    this.g = s.add.graphics().setDepth(2);
    this.esquirlas = [0, 1, 2, 3].map(() => ({ o: s.add.image(0, -200, 'esquirla').setDepth(4), vida: 5, vuelve: 0, destello: 0 }));
  }

  get piezas() { return [this.o, ...this.esquirlas.map(e => e.o)]; }
  protected entrar() { this.colocar(); }

  private colocar() {
    this.esquirlas.forEach((e, i) => {
      const a = this.t * 1.5 + (i / 4) * Math.PI * 2;
      e.o.setPosition(this.o.x + Math.cos(a) * 108, this.o.y + Math.sin(a) * 88).setRotation(a + Math.PI / 2);
    });
  }

  apagarDestello(dt: number) {
    super.apagarDestello(dt);
    for (const e of this.esquirlas) if (e.destello > 0 && (e.destello -= dt) <= 0) e.o.setTexture('esquirla');
  }

  protected actuar(dt: number, xJugador: number, a: Acciones) {
    // Recorre un ocho
    this.o.setPosition(270 + Math.sin(this.t * 0.7) * 125, 235 + Math.sin(this.t * 1.4) * 45 - this.empuje);
    this.colocar();
    for (const e of this.esquirlas) {
      if (e.vida > 0 || (e.vuelve -= dt) > 0) continue;
      e.vida = 5; e.o.setVisible(true).setScale(0.1);
      this.s.tweens.add({ targets: e.o, scale: 1, duration: 300 });
    }

    this.moverRayos(dt, a);
    if ((this.espera -= dt) > 0) return;
    const x = this.o.x, y = this.o.y, v = 150 + this.nivel * 18;
    switch (this.ataque++ % 3) {
      case 0: { // columnas: una sobre Brasa y otras separadas
        const xs = [xJugador];
        for (let k = 0; k < 40 && xs.length < (this.furioso ? 3 : 2); k++) {
          const c = Phaser.Math.Between(45, ANCHO - 45);
          if (xs.every(q => Math.abs(q - c) > 150)) xs.push(c);
        }
        this.rayos = xs.map(q => ({ x: q, t: 0 }));
        this.espera = 2.7;
        break;
      }
      case 1: { // corona de esporas con un hueco
        const n = this.furioso ? 10 : 8, hueco = Phaser.Math.Between(2, n - 4);
        for (let i = 0; i < n; i++) {
          if (i === hueco || i === hueco + 1) continue;
          const g = Math.PI * (0.1 + (0.8 * i) / (n - 1));
          a.disparar({ x, y, vx: Math.cos(g) * v, vy: Math.sin(g) * v });
        }
        this.espera = this.furioso ? 1.5 : 2;
        break;
      }
      default:
        a.invocar();
        this.espera = 2.2;
    }
  }

  private moverRayos(dt: number, a: Acciones) {
    this.g.clear();
    for (const r of this.rayos) {
      const antes = r.t;
      r.t += dt;
      if (r.t < RAYO.aviso) {
        // Aviso: columna tenue que se estrecha hasta disparar
        const p = r.t / RAYO.aviso;
        this.g.fillStyle(0xe8432e, 0.1 + p * 0.14).fillRect(r.x - RAYO.ancho, 0, RAYO.ancho * 2, SUELO_Y);
        this.g.fillStyle(0xc93522, 0.4 + p * 0.5).fillRect(r.x - 2, 0, 4, SUELO_Y);
      } else {
        if (antes < RAYO.aviso && r === this.rayos[0]) a.rayo();
        this.g.fillStyle(0xb5702c, 0.7).fillRect(r.x - RAYO.ancho - 6, 0, RAYO.ancho * 2 + 12, SUELO_Y);
        this.g.fillStyle(0xfffaf0, 1).fillRect(r.x - RAYO.ancho + 6, 0, RAYO.ancho * 2 - 12, SUELO_Y);
      }
    }
    this.rayos = this.rayos.filter(r => r.t < RAYO.aviso + RAYO.dura);
  }

  bloquear(x: number, y: number, dano: number, ya: Set<object>) {
    for (const e of this.esquirlas) {
      if (e.vida <= 0 || ya.has(e) || Math.abs(e.o.x - x) > 27 || Math.abs(e.o.y - y) > 27) continue;
      e.vida -= dano; e.destello = 0.06; e.o.setTexture('esquirla_b');
      if (e.vida <= 0) { e.vuelve = this.furioso ? 6 : 8; e.o.setVisible(false); }
      return e;
    }
    return null;
  }

  peligro(x: number) { return this.rayos.some(r => r.t >= RAYO.aviso && Math.abs(r.x - x) < RAYO.ancho + 14); }
  /** Columnas anunciadas o activas */
  get columnas() { return this.rayos.map(r => r.x); }
  protected interrumpir() {
    this.rayos = []; this.g.clear();
    for (const e of this.esquirlas) if (e.vida > 0) { e.vida = 0; e.vuelve = 5; e.o.setVisible(false); }
  }
  destruir() { super.destruir(); this.g.destroy(); for (const e of this.esquirlas) e.o.destroy(); }
}

/** El Inspector: te busca, avisa y cae con su sello. Al subir va sofocado y es cuando duele. */
class Prensa extends Jefe {
  readonly nombre = T('jefe.inspector.nombre');
  readonly consejo = T('jefe.inspector.consejo');
  readonly frase = T('jefe.inspector.frase');
  readonly mw = 70; readonly mh = 62;
  estado: 'busca' | 'avisa' | 'cae' | 'clavada' | 'sube' = 'busca';
  private reloj = 2; private xObjetivo = 270; private goteo = 1.2; private seguidos = 0;
  private g: Phaser.GameObjects.Graphics;
  private static ARRIBA = 185;

  constructor(s: Phaser.Scene, nivel: number) {
    super(s, nivel, 'prensa', 0.95);
    this.g = s.add.graphics().setDepth(2);
  }

  protected entrar() { this.pintar(); }

  private pasar(e: Prensa['estado'], t: number) {
    this.estado = e; this.reloj = t;
    this.abierto = e === 'sube' || e === 'clavada';
    this.textura();
  }

  protected actuar(dt: number, xJugador: number, a: Acciones) {
    const o = this.o, abajo = SUELO_Y - 72;
    this.reloj -= dt;
    switch (this.estado) {
      case 'busca': {
        const v = (this.furioso ? 250 : 190) + this.nivel * 15;
        o.x += Phaser.Math.Clamp((xJugador - o.x) * 3, -v, v) * dt;
        o.y += (Prensa.ARRIBA - this.empuje - o.y) * Math.min(1, 5 * dt);
        if ((this.goteo -= dt) <= 0) { this.goteo = this.furioso ? 0.75 : 1; a.roca(o.x + Phaser.Math.Between(-150, 150)); }
        if (this.reloj <= 0) { this.xObjetivo = Phaser.Math.Clamp(o.x, 76, ANCHO - 76); this.pasar('avisa', this.furioso ? 0.62 : 0.78); }
        break;
      }
      case 'avisa':
        o.setPosition(this.xObjetivo + Math.sin(this.reloj * 70) * 5, o.y - 25 * dt);
        if (this.reloj <= 0) { o.x = this.xObjetivo; this.pasar('cae', 9); }
        break;
      case 'cae':
        o.y += 1500 * dt;
        if (o.y >= abajo) {
          o.y = abajo;
          this.pasar('clavada', 0.55);
          a.impacto(o.x, SUELO_Y);
          // El golpe desprende terrones del techo, lejos del sello para que dé tiempo a verla
          for (let i = 0; i < (this.furioso ? 2 : 1); i++) a.roca(o.x > ANCHO / 2 ? Phaser.Math.Between(30, o.x - 130) : Phaser.Math.Between(o.x + 130, ANCHO - 30));
        }
        break;
      case 'clavada':
        if (this.reloj <= 0) this.pasar('sube', 9);
        break;
      case 'sube': {
        o.y -= (this.furioso ? 215 : 180) * dt;
        const corto = this.furioso && this.seguidos === 0; // enfurecida, encadena un segundo golpe
        if (o.y <= (corto ? 330 : Prensa.ARRIBA)) {
          this.seguidos = corto ? 1 : 0;
          this.pasar('busca', corto ? 0.7 : 2);
        }
      }
    }
    this.pintar();
  }

  // Barra que lo sujeta al techo y sombra de aviso en el suelo
  private pintar() {
    const { x, y } = this.o, g = this.g.clear(), alto = Math.max(0, y - 60);
    g.fillStyle(0x93a2b8).fillRect(x - 13, 0, 26, alto);
    g.fillStyle(0xc3cede).fillRect(x - 13, 0, 17, alto);
    g.fillStyle(0xe8432e);
    for (let k = alto - 26; k > -16; k -= 44) g.fillRect(x - 13, Math.max(0, k), 26, Math.min(12, k + 12)); // anillas de clausurado
    if (this.estado === 'avisa' || this.estado === 'cae') {
      g.fillStyle(0xe8432e, 0.14 + 0.12 * Math.abs(Math.sin(this.reloj * 14))).fillRect(this.xObjetivo - 72, 0, 144, SUELO_Y);
      g.fillStyle(0xc93522, 0.9).fillRoundedRect(this.xObjetivo - 72, SUELO_Y - 8, 144, 8, 4);
    }
  }

  peligro(x: number) {
    const baja = this.o.y + 72 > 752; // la base está a la altura de Brasa
    return (this.estado === 'cae' || this.estado === 'clavada') && baja && Math.abs(x - this.o.x) < 72 + 14;
  }
  get columnas() { return this.estado === 'avisa' || this.estado === 'cae' || this.estado === 'clavada' ? [this.xObjetivo] : []; }
  protected interrumpir() { if (this.estado === 'avisa' || this.estado === 'cae') { this.pasar('sube', 9); this.pintar(); } }
  destruir() { super.destruir(); this.g.destroy(); }
}

export const TIPOS_JEFE: TipoJefe[] = ['matriz', 'geoda', 'prensa'];
export function crearJefe(s: Phaser.Scene, tipo: TipoJefe, nivel: number): Jefe {
  return tipo === 'matriz' ? new Matriz(s, nivel) : tipo === 'geoda' ? new Geoda(s, nivel) : new Prensa(s, nivel);
}
