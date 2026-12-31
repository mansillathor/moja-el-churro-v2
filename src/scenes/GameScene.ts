import Phaser from 'phaser';
import {
  ALTO, ANCHO, BAJAS_POR_MEJORA, COMBO, DANO_COSTRA, ENEMIGOS, esTactil, FORJA, FRANJA, FUENTE, JEFE, JUGADOR, LLUVIA, MARTILLAZO, MEJORAS, OLEADAS, PERMANENTES,
  REDUCIR_MOVIMIENTO, SECTORES, SUELO_Y, type TipoEnemigo, type TipoMejora, type TipoPermanente,
} from '../config';
import { Azar } from '../azar';
import { Boton } from '../boton';
import { Brasa } from '../brasa';
import { crearJefe, TIPOS_JEFE, type Acciones, type Disparo, type Jefe, type TipoJefe } from '../boss';
import { BOTON, Controles } from '../controls';
import { anotarReto, compartir, diaMes, mejorDe, reglaDe, type Regla } from '../diario';
import { encajar, T } from '../textos';
import { Eleccion } from '../eleccion';
import { Estrellas } from '../starfield';
import { activarAudio, alternarSonido, sfx } from '../audio';
import { musica } from '../music';
import { ganarLogro, LOGROS, type Logro } from '../logros';
import { vibrar } from '../vibrar';
import { anotar, mejor } from '../records';
import { salirDelJuego } from '../salir';
import { eventoDe, planOleada, posicion, type Evento, type PlanRacimo } from '../waves';

interface Enemigo { o: Phaser.GameObjects.Image; tipo: TipoEnemigo; i: number; vida: number; destello: number; recarga: number; picado: { vx: number; vy: number; onda: number } | null; viva: boolean }
interface Racimo { plan: PlanRacimo; t: number; bajada: number; miembros: Enemigo[]; proximoPicado: number }
interface Bala { o: Phaser.GameObjects.Image; vx: number; vy: number }
interface Chispa extends Bala { roja: boolean; perfora: boolean; tocados: Set<object> }
interface Capsula { o: Phaser.GameObjects.Image; tipo: TipoMejora }

const pistasVistas = new Set<number | string>();
let ultimoPrimero: TipoJefe | null = null;
const TEMPORALES = ['abanico', 'fuelle', 'perfora'] as const;

export class GameScene extends Phaser.Scene {
  private controles!: Controles;
  private estrellas!: Estrellas;
  private brasa!: Brasa;
  private brillo!: Phaser.GameObjects.Image;
  private cupula!: Phaser.GameObjects.Arc;
  private micelio!: Phaser.GameObjects.Graphics;
  private barra!: Phaser.GameObjects.Graphics;
  private txtPuntos!: Phaser.GameObjects.Text;
  private txtOleada!: Phaser.GameObjects.Text;
  private txtCalor!: Phaser.GameObjects.Text;
  private txtJefe!: Phaser.GameObjects.Text;
  private aviso!: Phaser.GameObjects.Text;
  private iconos!: Record<(typeof TEMPORALES)[number], Phaser.GameObjects.Image>;
  private bombasHud: Phaser.GameObjects.Image[] = [];
  private vidasHud: Phaser.GameObjects.Image[] = [];
  private botonBomba!: Phaser.GameObjects.Image;
  private polvo!: Phaser.GameObjects.Particles.ParticleEmitter;
  private restos!: Phaser.GameObjects.Particles.ParticleEmitter;
  private vapor!: Phaser.GameObjects.Particles.ParticleEmitter;

  private racimos: Racimo[] = [];
  private pendientes: PlanRacimo[] = [];
  private chispas: Chispa[] = [];
  private esporas: Bala[] = [];
  private capsulas: Capsula[] = [];
  private bolsa: TipoMejora[] = [];
  private jefe: Jefe | null = null;
  private ordenJefes: TipoJefe[] = [];
  private tiempos = { abanico: 0, fuelle: 0, perfora: 0 };
  private escudo = false; private bombas = 0; private bajas = 0;
  private cargando = -1;  // segundos de carga del martillazo; -1 si no se usa
  private paralisis = 0;
  private recargaBrotes = 0;
  private evento: Evento | null = null;
  private lluvia = 0; private gota = 0; private gotas = 0;
  private sombra!: Phaser.GameObjects.Rectangle;
  private pista!: Phaser.GameObjects.Text;
  private halo!: Phaser.GameObjects.Image; // luz bajo Brasa con el dedo en la franja
  private btnMenu!: Boton; private btnSalir!: Boton;
  private opciones: { b: Boton; hacer: () => void }[] = []; private elegida = 0; // menú de pausa
  private panelPausa!: Phaser.GameObjects.Rectangle;
  private vx = 0; private calor = 0; private bloqueo = 0; private recarga = 0;
  private vidas = 0; private invul = 0; private puntos = 0; private puesto = -1;
  private oleada = 0; private espera = 0; private congelado = 0;
  private combo = 0; private comboT = 0; private comboMax = 0;
  private niveles!: Record<TipoPermanente, number>;
  private eleccion: Eleccion | null = null; private porElegir = 0; // segundos hasta ofrecer la mejora; 0 si no toca
  private txtLogro!: Phaser.GameObjects.Text;
  private colaLogros: Logro[] = []; private logroT = 0;
  // Lo que hay que recordar para los logros
  private cuenta = { jefes: 0, rojas: 0, bloqueos: 0, bombasJefe: 0, danoJefe: 0, danoOleada: 0, desdeInicio: true };
  private txtCombo!: Phaser.GameObjects.Text;
  private diario: string | null = null; // fecha del reto, o null en la partida normal
  private regla: Partial<Regla> = {};
  private azar!: Azar; private desfase = 0;
  private btnCompartir: Boton | null = null; private dedoCompartir = -1;
  private pausado = false; private fin = false; private finT = 0;

  constructor() { super('Juego'); }

  create(datos: { oleada?: number; jefe?: TipoJefe; diario?: string }) {
    this.diario = datos?.diario ?? null;
    this.regla = this.diario ? reglaDe(this.diario) : {};
    this.azar = new Azar(this.diario ?? String(Math.random()));
    this.desfase = this.diario ? this.azar.de('eventos').between(0, 2) : 0;
    this.btnCompartir = null; this.dedoCompartir = -1;
    // La escena se reutiliza al reiniciar, así que se restablece todo
    this.racimos = []; this.pendientes = []; this.chispas = []; this.esporas = []; this.capsulas = []; this.bolsa = [];
    this.jefe = null; this.sortearJefes(datos?.jefe); this.tiempos = { abanico: 0, fuelle: 0, perfora: 0 };
    this.escudo = this.pausado = this.fin = false;
    this.vx = this.calor = this.bloqueo = this.recarga = this.invul = this.puntos = this.congelado = this.finT = this.bajas = this.paralisis = 0;
    this.cargando = -1; this.recargaBrotes = 2; this.evento = null; this.lluvia = 0;
    this.puesto = -1;
    this.oleada = (datos?.oleada ?? 1) - 1;
    this.espera = 0;
    this.combo = this.comboT = this.comboMax = 0;
    this.niveles = { fuelles: 0, ancha: 0, rojo: 0, tiempo: 0, bomba: 0, fuego: 0, ...this.regla.niveles };
    this.bombas = this.maxBombas; this.vidas = this.maxVidas;
    this.eleccion = null; this.porElegir = 0;
    this.colaLogros = []; this.logroT = 0;
    this.cuenta = { jefes: 0, rojas: 0, bloqueos: 0, bombasJefe: 0, danoJefe: 0, danoOleada: 0, desdeInicio: this.oleada === 0 };

    this.estrellas = new Estrellas(this);
    this.sombra = this.add.rectangle(270, 417, ANCHO, 835, 0x1a1238, 0).setDepth(-4);
    this.cambiarSector();
    this.add.image(270, ALTO, 'fundicion').setOrigin(0.5, 1).setDepth(1);
    this.micelio = this.add.graphics().setDepth(2);
    this.brillo = this.add.image(270, JUGADOR.y, 'brillo').setTint(0xff8a1e).setDepth(3);
    this.brasa = new Brasa(this, 270, JUGADOR.y);
    this.brasa.setDepth(5);
    this.cupula = this.add.circle(270, JUGADOR.y, 62, 0xffffff, 0.35).setStrokeStyle(5, 0x3a9bd0, 0.9).setDepth(6).setVisible(false);

    this.polvo = this.add.particles(0, 0, 'px', {
      speed: { min: 60, max: 280 }, angle: { min: 180, max: 360 }, lifespan: { min: 120, max: 420 }, gravityY: 500,
      scale: { start: 1.2, end: 0 }, tint: [0xffe06a, 0xe8432e, 0xffffff], emitting: false,
    }).setDepth(8);
    this.restos = this.add.particles(0, 0, 'px', {
      speed: { min: 60, max: 300 }, lifespan: { min: 250, max: 650 }, gravityY: 320, scale: { start: 2.2, end: 0 },
      tint: [0x6b3416, 0xa85a28, 0xffffff, 0x8a4a24], emitting: false,
    }).setDepth(7);
    this.vapor = this.add.particles(0, 0, 'px', {
      speedY: { min: -170, max: -70 }, speedX: { min: -60, max: 60 }, lifespan: 700,
      scale: { start: 2, end: 5 }, alpha: { start: 0.5, end: 0 }, tint: 0x9a8a90, emitting: false,
    }).setDepth(8);

    this.controles = new Controles(this);
    this.crearHud();
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === 'KeyM') this.mensaje(T(alternarSonido() ? 'partida.sonido_no' : 'partida.sonido_si'), 700);
      else if ((e.code === 'KeyP' || e.code === 'Escape') && !this.fin) this.pausar(!this.pausado);
      else if (e.code === 'Escape' && this.puesto < 0) this.salir(); // con marca, antes va el nombre
      else if (this.pausado && !this.fin) this.teclaMenu(e.code);
      else if (this.eleccion) this.eleccion.tecla(e.code);
      else if (['Enter', 'Space', 'KeyG'].includes(e.code)) this.confirmar();
    });
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      activarAudio();
      if (this.btnCompartir?.toca(p)) { this.dedoCompartir = p.id; return; } // se atiende al levantar el dedo
      if (this.btnSalir.toca(p)) this.salir();
      else if (this.btnMenu.toca(p)) this.pausar(true);
      else if (this.pausado) this.opciones.find(o => o.b.toca(p))?.hacer(); // en pausa solo cuentan los botones
      else if (this.eleccion) this.eleccion.tocar(p);
      else this.confirmar();
    });

    // Los navegadores solo dejan compartir o copiar al levantar el dedo
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      const b = this.btnCompartir;
      const pulsado = this.dedoCompartir === p.id; // no vale un dedo que ya estaba apoyado al morir
      this.dedoCompartir = -1;
      if (!pulsado || !b?.toca(p) || !this.diario) return;
      void compartir(this.diario, this.puntos, this.oleada, this.comboMax).then(r => {
        if (r !== 'compartido' && this.btnCompartir === b) this.flotante(270, 780, T(r === 'copiado' ? 'partida.copiado' : 'partida.no_copiado'), '#d8321e', 13, 2500);
      });
    });

    const alPerderFoco = () => { if (!this.fin) this.pausar(true); };
    this.game.events.on('blur', alPerderFoco);
    this.events.once('shutdown', () => this.game.events.off('blur', alPerderFoco));
    this.pintarHud();
  }

  // Orden distinto en cada partida, sin repetir el primer jefe de la anterior
  private sortearJefes(primero?: TipoJefe) {
    const resto = this.azar.barajar('jefes', TIPOS_JEFE);
    if (this.diario) { this.ordenJefes = resto; return; }
    const p = primero ?? resto.find(t => t !== ultimoPrimero)!;
    this.ordenJefes = [p, ...resto.filter(t => t !== p)];
    ultimoPrimero = p;
  }

  private cambiarSector() {
    const n = Math.floor(Math.max(0, this.oleada) / JEFE.cada) % SECTORES.length;
    this.estrellas.lugar(n);
    return SECTORES[n].nombre;
  }

  private confirmar() {
    if (this.fin && this.finT > 0.8) {
      if (this.puesto >= 0) this.scene.start('Record', { puesto: this.puesto });
      else this.scene.restart({ oleada: 1, diario: this.diario ?? undefined });
    }
  }

  // Vuelve al título; si la puntuación entra en la tabla, antes pide las tres letras
  private salir() {
    const puesto = this.guardarMarca();
    if (puesto >= 0) this.scene.start('Record', { puesto }); else this.scene.start('Intro');
  }

  // Al dejar una partida a medias, sus puntos también cuentan
  private guardarMarca() {
    if (this.diario && !this.fin && this.puntos > 0) anotarReto(this.diario, this.puntos, this.oleada);
    return this.fin || this.diario ? -1 : anotar(this.puntos);
  }

  private teclaMenu(tecla: string) {
    const n = this.opciones.length, d = ['ArrowDown', 'KeyS'].includes(tecla) ? 1 : ['ArrowUp', 'KeyW'].includes(tecla) ? n - 1 : 0;
    if (d) { this.elegida = (this.elegida + d) % n; sfx.rebote(); this.marcarOpcion(); }
    else if (['Enter', 'Space', 'KeyG'].includes(tecla)) this.opciones[this.elegida].hacer();
  }
  private marcarOpcion() { const tactil = window.matchMedia('(pointer: coarse)').matches; this.opciones.forEach((o, i) => o.b.marcar(i === this.elegida && !tactil)); }

  private pausar(si: boolean) {
    this.pausado = si;
    this.panelPausa.setVisible(si);
    for (const o of this.opciones) o.b.ver(si);
    this.elegida = 0; this.marcarOpcion();
    this.btnMenu.ver(!si);
    if (si) musica.parar(); else this.ponerMusica();
    this.tweens.killTweensOf(this.aviso);
    this.aviso.setAlpha(1).setScale(1).setPosition(270, si ? 300 : 400).setText(si ? T('partida.pausa') : '');
  }

  // Más pulsaciones por minuto según avanza la partida
  private ponerMusica() {
    musica.iniciar(this.jefe ? 'jefe' : this.evento ? 'evento' : 'combate', Math.min(150, 112 + this.oleada * 3));
  }

  private mensaje(t: string, ms = 1100) {
    if (this.pausado || this.fin) return;
    this.tweens.killTweensOf(this.aviso);
    encajar(this.aviso.setText(t), 24, 430).setAlpha(1).setScale(1.25);
    this.tweens.add({ targets: this.aviso, scale: 1, duration: 180 });
    this.tweens.add({ targets: this.aviso, alpha: 0, delay: ms, duration: 250 });
  }

  update(_t: number, ms: number) {
    const dt = Math.min(ms, 50) / 1000;
    if (this.pausado) return;
    this.mostrarLogros(dt);
    if (this.fin) { this.estrellas.update(dt); this.finT += dt; return; }
    if (this.eleccion) {
      this.estrellas.update(dt);
      this.eleccion.update(dt);
      this.controles.martillazo(); // descarta la bomba pedida mientras se elige
      this.pintarHud();
      return;
    }
    // Micropausa al destruir algo grande: da peso al golpe
    if (this.congelado > 0) { this.congelado -= dt; return; }

    if (this.controles.martillazo() && this.bombas > 0 && this.cargando < 0 && this.paralisis <= 0 && (!this.jefe || this.jefe.enEscena)) {
      this.bombas--; this.cargando = 0; sfx.carga();
      this.cuenta.bombasJefe++;
    }
    if (this.cargando >= 0) {
      // Todo se detiene mientras Brasa levanta el martillo
      this.cargando += dt;
      this.brasa.animarMartillazo(Math.min(1, this.cargando / MARTILLAZO.carga));
      this.brasa.setAlpha(1);
      if (this.cargando >= MARTILLAZO.carga) this.soltarMartillazo();
      this.pintarHud();
      return;
    }

    if (this.porElegir > 0 && (this.porElegir -= dt) <= 0) { this.porElegir = 0; if (this.ofrecerMejora()) return; }

    this.estrellas.update(this.paralisis > 0 ? dt * 0.1 : dt);
    this.moverJugador(dt);
    this.moverChispas(dt);
    this.moverCapsulas(dt);
    if (this.paralisis > 0) {
      this.paralisis -= dt;
      this.jefe?.apagarDestello(dt);
      for (const r of this.racimos) for (const e of r.miembros) this.apagarDestello(e, dt);
      if (this.paralisis <= 0) this.tintarEnemigos(false);
    } else {
      this.gestionarOleada(dt);
      this.moverEnemigos(dt);
      if (!this.fin) this.jefe?.update(dt, this.brasa.x, this.acciones);
      this.moverEsporas(dt);
    }
    if (!this.fin) this.colisiones();
    this.contarCombo(dt);
    this.pintarHud();
  }

  // ---------- Logros ----------
  private logro(l: Logro) { if (ganarLogro(l)) this.colaLogros.push(l); }

  // Si se consiguen varios a la vez, se anuncian de uno en uno
  private mostrarLogros(dt: number) {
    if (this.logroT > 0 && (this.logroT -= dt) > 0) return;
    const l = this.colaLogros.shift();
    this.txtLogro.setVisible(!!l);
    if (!l) return;
    encajar(this.txtLogro.setText(T('partida.logro', { nombre: LOGROS[l].nombre })), 14);
    this.logroT = 2.4;
    sfx.mejora();
  }

  // ---------- Combos y mejoras permanentes ----------
  private get multiplicador() { return 1 + COMBO.niveles.filter(n => this.combo >= n).length; }
  private get umbralRojo() { return FORJA.alRojo - this.niveles.rojo * PERMANENTES.rojo.valor; }
  private get maxBombas() { return (this.regla.bombas ?? MARTILLAZO.cantidad) + this.niveles.bomba; }
  private get maxVidas() { return (this.regla.vidas ?? JUGADOR.vidas) + this.niveles.fuego; }
  private duracion(t: (typeof TEMPORALES)[number]) { return MEJORAS[t].dura * (1 + this.niveles.tiempo * PERMANENTES.tiempo.valor); }

  private sumarCombo() {
    const antes = this.multiplicador;
    this.combo++;
    this.comboT = COMBO.tiempo;
    this.comboMax = Math.max(this.comboMax, this.combo);
    if (this.combo >= 20) this.logro('cadena');
    if (this.combo >= 60) this.logro('eterna');
    if (this.multiplicador > antes) {
      this.flotante(this.brasa.x, this.brasa.y - 90, T('partida.combo', { n: this.multiplicador }), '#d8321e', 18, 1100);
      sfx.listo();
    }
  }

  private contarCombo(dt: number) {
    if (!this.combo || this.paralisis > 0) return;
    const hayBlanco = this.jefe?.enEscena || this.racimos.some(r => r.miembros.some(e => e.o.y > 0));
    if (hayBlanco && (this.comboT -= dt) <= 0) this.combo = 0;
  }

  /** Devuelve false si ya no quedan mejoras por ofrecer */
  private ofrecerMejora(): boolean {
    // Se baraja la lista completa y luego se filtra: en el reto, el orden no depende de lo ya elegido
    const libres = this.azar.barajar(`mejora ${this.oleada}`, Object.keys(PERMANENTES) as TipoPermanente[])
      .filter(t => this.niveles[t] < PERMANENTES[t].max && !(t === 'bomba' && this.regla.bombas === 0));
    if (!libres.length) return false;
    this.tweens.killTweensOf(this.aviso);
    this.aviso.setText('');
    this.pista.setVisible(false);
    this.eleccion = new Eleccion(this, libres.slice(0, 3), this.niveles, t => {
      this.eleccion = null;
      this.niveles[t]++;
      if (t === 'bomba') this.bombas++;
      if (t === 'fuego') this.vidas++;
      sfx.mejora();
      this.polvo.explode(24, this.brasa.x, this.brasa.y);
      this.mensaje(PERMANENTES[t].nombre, 900);
      this.espera = 1.2;
    });
    return true;
  }

  // ---------- Jugador y forja ----------
  private moverJugador(dt: number) {
    const b = this.brasa;
    const objetivo = this.controles.eje(b.x) * JUGADOR.velMax * (this.regla.velocidad ?? 1);
    this.vx += (objetivo - this.vx) * Math.min(1, JUGADOR.aceleracion * dt);
    b.x = Phaser.Math.Clamp(b.x + this.vx * dt, JUGADOR.margen, ANCHO - JUGADOR.margen);

    this.invul = Math.max(0, this.invul - dt);
    b.setAlpha(this.invul > 0 && Math.floor(this.invul * 12) % 2 ? 0.35 : 1);
    for (const k of TEMPORALES) this.tiempos[k] = Math.max(0, this.tiempos[k] - dt);

    this.recarga -= dt;
    this.calor = Math.max(0, this.calor - FORJA.enfriamiento * (1 + this.niveles.fuelles * PERMANENTES.fuelles.valor) * dt);
    const forjando = this.controles.forjar && this.bloqueo <= 0;
    if (this.bloqueo > 0) {
      this.bloqueo -= dt;
      this.calor = Math.max(0, this.bloqueo / FORJA.bloqueo);
      if (Math.random() < 0.5) this.vapor.explode(1, b.x + Phaser.Math.Between(-28, 28), b.y + 10);
      if (this.bloqueo <= 0) { this.calor = 0; sfx.listo(); }
    } else if (forjando && this.recarga <= 0) this.golpeYunque();

    b.animar(this.recarga / FORJA.cadencia, forjando, this.calor, (this.vx / JUGADOR.velMax) * 6);
    this.brillo.setPosition(b.x, b.y).setAlpha(0.15 + this.calor * 0.5).setScale(1.4 + this.calor);
    this.cupula.setPosition(b.x, b.y).setVisible(this.escudo);
  }

  private golpeYunque() {
    const roja = this.calor >= this.umbralRojo, perfora = this.tiempos.perfora > 0;
    const x = this.brasa.x, y = this.brasa.y + 4;
    // Cada golpe despide varias chispas en abanico
    const lados = this.tiempos.abanico > 0 ? [-2.6, -1.2, 0, 1.2, 2.6] : [-0.5, 0.5];
    for (const l of lados) {
      const vx = l * (this.tiempos.abanico > 0 ? 75 : 24) + Phaser.Math.Between(-10, 10);
      const o = this.add.image(x + l * 20, y - Math.random() * 14, perfora ? 'chispa_perfora' : roja ? 'chispa_roja' : 'chispa')
        .setDepth(6).setRotation(Math.atan2(vx, FORJA.velocidad)).setScale(1 + this.niveles.ancha * 0.35, 1);
      this.chispas.push({ o, roja, perfora, vx, vy: -FORJA.velocidad, tocados: new Set() });
    }
    this.recarga = FORJA.cadencia;
    this.calor += FORJA.calorPorGolpe * (this.regla.calor ?? 1) * (this.tiempos.fuelle > 0 ? 0.35 : 1);
    this.polvo.explode(7, x, y + 6);
    sfx.freir(this.calor);
    if (this.calor >= 1) {
      this.calor = 1; this.bloqueo = FORJA.bloqueo;
      this.cuenta.bloqueos++; vibrar('bloqueo');
      sfx.sobrecarga(); this.vapor.explode(14, x, y); this.temblor(120, 0.004);
    }
  }

  // ---------- Martillazo ----------
  private soltarMartillazo() {
    const x = this.brasa.x, y = this.brasa.y + 10;
    this.cargando = -1;
    this.paralisis = MARTILLAZO.paralisis;
    this.recarga = 0.4; this.calor = 0; this.bloqueo = 0; // el golpe también descarga el calor
    this.invul = Math.max(this.invul, 0.6);
    sfx.chocolatazo(); vibrar('bomba');
    let rotos = 0;
    this.temblor(420, 0.02);
    if (!REDUCIR_MOVIMIENTO) this.cameras.main.flash(200, 255, 200, 120);
    this.polvo.explode(60, x, y);
    // Ondas de choque que barren la pantalla
    for (let i = 0; i < 3; i++) {
      const onda = this.add.circle(x, y, 40).setStrokeStyle(12 - i * 3, [0xffe8c8, 0xa85a28, 0x6b3416][i], 1).setDepth(9);
      this.tweens.add({ targets: onda, radius: 960, alpha: 0, delay: i * 80, duration: 650, ease: 'Cubic.easeOut', onComplete: () => onda.destroy() });
    }
    for (const s of this.esporas) { this.polvo.explode(3, s.o.x, s.o.y); s.o.destroy(); }
    this.esporas = [];
    for (const r of this.racimos) {
      for (const e of r.miembros) {
        if (e.o.y < -10) continue; // fuera de pantalla no afecta
        e.vida -= MARTILLAZO.dano;
        if (e.vida <= 0) { this.destruir(e, false); rotos++; }
      }
      r.miembros = r.miembros.filter(e => e.viva);
    }
    this.racimos = this.racimos.filter(r => r.miembros.length);
    if (rotos >= 8) this.logro('bombazo');
    this.congelado = 0;
    this.redibujarMicelio();
    if (this.jefe?.enEscena && this.jefe.golpear(MARTILLAZO.danoJefe, true)) this.matarJefe();
    this.tintarEnemigos(true);
  }

  // Los paralizados se ven de color ceniza
  private tintarEnemigos(si: boolean) {
    const os = this.racimos.flatMap(r => r.miembros.map(e => e.o));
    if (this.jefe) os.push(...this.jefe.piezas);
    for (const o of os) { if (si) o.setTint(0x8f8aa8); else o.clearTint(); }
  }

  // ---------- Proyectiles ----------
  private avanzar(l: Bala[], dt: number) { for (const b of l) { b.o.x += b.vx * dt; b.o.y += b.vy * dt; } }

  private moverChispas(dt: number) {
    this.avanzar(this.chispas, dt);
    this.chispas = this.chispas.filter(c => { if (c.o.active && c.o.y > -30) return true; c.o.destroy(); return false; });
  }

  private moverEsporas(dt: number) {
    this.avanzar(this.esporas, dt);
    this.esporas = this.esporas.filter(s => { if (s.o.active && s.o.y < SUELO_Y && s.o.x > -30 && s.o.x < ANCHO + 30) return true; s.o.destroy(); return false; });
  }

  // Lo que los jefes pueden hacer en la escena
  private acciones: Acciones = {
    disparar: d => this.lanzarEspora(d),
    invocar: () => this.invocar(),
    roca: x => this.soltarLibre('escoria', Phaser.Math.Clamp(x, 30, ANCHO - 30), 240, 0, 190, 0),
    impacto: (x, y) => { sfx.aplasta(); this.temblor(260, 0.016); this.polvo.explode(40, x, y); this.vapor.explode(10, x, y - 20); },
    rayo: () => { sfx.rayo(); this.temblor(200, 0.006); },
  };

  private lanzarEspora(d: Disparo) {
    this.esporas.push({ o: this.add.image(d.x, d.y, 'espora').setDepth(6), vx: d.vx, vy: d.vy });
  }

  // ---------- Mejoras ----------
  private soltarMejora(x: number, y: number) {
    if (!this.bolsa.length) this.bolsa = this.azar.barajar('bolsa', ['abanico', 'fuelle', 'perfora', 'temple', 'martillo'] as const);
    let tipo = this.bolsa.pop()!;
    // No ofrece algo que ya está al máximo
    if ((tipo === 'martillo' && this.bombas >= this.maxBombas) || (tipo === 'temple' && this.escudo)) tipo = 'abanico';
    this.capsulas.push({ o: this.add.image(Phaser.Math.Clamp(x, 40, ANCHO - 40), y, 'm_' + tipo).setDepth(6), tipo });
  }

  private moverCapsulas(dt: number) {
    this.capsulas = this.capsulas.filter(c => {
      c.o.y = Math.min(c.o.y + 170 * dt, JUGADOR.y + 20);
      // Al llegar al suelo espera un poco y parpadea antes de desaparecer
      if (c.o.y >= JUGADOR.y + 20) {
        const t = (c.o.getData('t') ?? 2.5) - dt;
        c.o.setData('t', t).setAlpha(t < 1.2 && Math.floor(t * 10) % 2 ? 0.3 : 1);
        if (t <= 0) { c.o.destroy(); return false; }
      }
      if (Math.abs(c.o.x - this.brasa.x) > 54 || Math.abs(c.o.y - this.brasa.y) > 60) return true;
      this.aplicarMejora(c.tipo);
      c.o.destroy();
      return false;
    });
  }

  private aplicarMejora(t: TipoMejora) {
    if (t === 'temple') this.escudo = true;
    else if (t === 'martillo') this.bombas = Math.min(this.maxBombas, this.bombas + 1);
    else {
      this.tiempos[t] = this.duracion(t);
      if (t === 'fuelle' && this.bloqueo > 0) { this.bloqueo = 0; this.calor = 0; }
    }
    sfx.mejora();
    this.polvo.explode(16, this.brasa.x, this.brasa.y);
    this.flotante(this.brasa.x, this.brasa.y - 64, MEJORAS[t].nombre, '#' + MEJORAS[t].color.toString(16).padStart(6, '0'), 13, 1300);
  }

  // ---------- Oleadas, enemigos y jefe ----------
  private gestionarOleada(dt: number) {
    this.espera -= dt;
    if (this.lluvia > 0) { this.llover(dt); return; }
    if (this.pendientes.length) {
      // El siguiente racimo entra por tiempo, o antes si la pantalla está limpia
      if (this.espera <= 0 || (!this.racimos.length && this.espera < this.separacion - 1)) {
        this.crearRacimo(this.pendientes.shift()!);
        this.espera = this.separacion;
      }
      return;
    }
    if (this.racimos.length || this.jefe || this.porElegir > 0) return;
    this.espera = Math.min(this.espera, 0.8);
    if (this.espera > 0) return;
    if (this.evento === 'apagon' && !this.cuenta.danoOleada) this.logro('oscuras');
    this.cuenta.danoOleada = 0;
    this.oleada++;
    if (this.oleada >= 6 && this.cuenta.desdeInicio && !this.cuenta.bloqueos) this.logro('fria');
    if (this.oleada >= 10) this.logro('veterano');
    if (this.oleada >= 20) this.logro('leyenda');
    this.evento = eventoDe(this.oleada, this.desfase);
    this.tweens.add({ targets: this.sombra, fillAlpha: this.evento === 'apagon' ? 0.75 : 0, duration: 600 });
    if (this.oleada % JEFE.cada === 0) {
      const n = this.oleada / JEFE.cada;
      this.cuenta.bombasJefe = this.cuenta.danoJefe = 0;
      const j = this.jefe = crearJefe(this, this.ordenJefes[(n - 1) % this.ordenJefes.length], n);
      this.mensaje(T('partida.alerta', { jefe: j.nombre }), 1700);
      this.decir(j.frase);
      this.mostrarPista(j.nombre, j.consejo);
      sfx.alerta();
      this.ponerMusica();
      return;
    }
    this.pendientes = planOleada(this.oleada, this.evento, this.azar, !!this.diario);
    this.espera = 1.4;
    this.ponerMusica();
    if (this.evento === 'lluvia') {
      this.lluvia = LLUVIA.dura; this.gota = 1.6; this.gotas = 0;
      this.mensaje(T('evento.lluvia'), 1600);
    } else if (this.evento === 'apagon') this.mensaje(T('evento.apagon'), 1600);
    else if (this.evento === 'enjambre') this.mensaje(T('evento.enjambre'), 1600);
    else if (this.oleada === 1 && this.diario) this.mensaje(`${T('reto.titulo')}\n\n${this.regla.nombre}`, 1800);
    else if (this.oleada % JEFE.cada === 1) this.mensaje(`${T('partida.oleada', { n: this.oleada })}\n\n${this.cambiarSector()}`, 1800);
    else this.mensaje(T('partida.oleada', { n: this.oleada }));
    if (this.oleada > 1) sfx.oleada();
    this.ensenar();
  }

  // Explica la novedad de cada oleada, sin parar el juego y una vez por visita
  private ensenar() {
    const modo = esTactil() ? 'movil' : 'teclado';
    const pistas: Record<number, string> = {
      1: T(`consejo.1.${modo}`),
      2: T(`consejo.2.${modo}`),
      3: T('consejo.3'),
      4: T('consejo.4'),
      6: T('consejo.6'),
      8: T('consejo.8'),
    };
    // En el reto, los eventos y las bombas pueden no coincidir con la explicación
    if ((this.oleada === 2 && !this.maxBombas) || (this.oleada === 3 && this.evento !== 'lluvia') || (this.oleada === 8 && this.evento !== 'apagon')) return;
    if (pistas[this.oleada]) this.mostrarPista(this.oleada, pistas[this.oleada]);
  }

  // Frase del jefe al entrar, debajo de su nombre
  private decir(t: string) {
    const o = encajar(this.add.text(270, 505, t, { fontFamily: FUENTE, fontSize: '15px', color: '#4a2418', strokeThickness: 6 }).setOrigin(0.5).setDepth(31), 15, 500);
    this.tweens.add({ targets: o, alpha: 0, delay: 2800, duration: 300, onComplete: () => o.destroy() });
  }

  private mostrarPista(clave: number | string, p: string) {
    if (pistasVistas.has(clave)) return;
    pistasVistas.add(clave);
    encajar(this.pista.setText(p), 14).setVisible(true);
    this.time.delayedCall(4500, () => this.pista.setVisible(false));
  }

  // Cada oleada junta más los racimos
  private get separacion() { return Math.max(OLEADAS.separacionMin, OLEADAS.separacion - (this.oleada - 1) * 0.25); }

  private crearRacimo(plan: PlanRacimo) {
    const miembros = plan.tipos.map((tipo, i): Enemigo => ({
      o: this.add.image(-100, -100, tipo).setDepth(4), tipo, i,
      vida: ENEMIGOS[tipo].vida, destello: 0, recarga: 2 + Math.random() * 1.5, picado: null, viva: true,
    }));
    this.racimos.push({ plan, t: 0, bajada: 0, miembros, proximoPicado: 3.5 });
  }

  // Rocas que caen: algunas apuntan a Brasa para que no pueda quedarse quieto
  private llover(dt: number) {
    this.lluvia -= dt;
    if ((this.gota -= dt) > 0) return;
    this.gota = Math.max(LLUVIA.cadaMin, LLUVIA.cada - this.oleada * 0.022);
    const mena = ++this.gotas % LLUVIA.menaCada === 5;
    const s = this.azar.de(`lluvia ${this.oleada}`), azarX = s.between(30, ANCHO - 30), vx = s.between(-35, 35), vel = s.realInRange(0.85, 1.25);
    const x = !mena && this.gotas % 5 === 0 ? this.brasa.x : azarX;
    this.soltarLibre(mena ? 'mena' : 'escoria', x, -40, vx, LLUVIA.vel * vel + this.oleada * 6, 0);
  }

  // Enemigo suelto, sin racimo
  private soltarLibre(tipo: TipoEnemigo, x: number, y: number, vx: number, vy: number, onda: number) {
    this.crearRacimo({ forma: 'libre', tipos: [tipo], x, giro: 1 });
    const e = this.racimos[this.racimos.length - 1].miembros[0];
    e.o.setPosition(x, y);
    e.picado = { vx, vy, onda };
  }

  private invocar() {
    if (this.racimos.length < 2) this.crearRacimo({ forma: 'cadena', tipos: ['brote', 'brote', 'brote', 'brote', 'brote'], x: 270, giro: this.brasa.x > 270 ? 1 : -1 });
  }

  private moverEnemigos(dt: number) {
    const vel = Math.min(OLEADAS.velMax, OLEADAS.velBase + (this.oleada - 1) * OLEADAS.velPorOleada);
    for (const r of this.racimos) {
      r.t += dt;
      // Entran rápido y frenan al llegar a la zona de juego
      r.bajada += (r.bajada < 200 ? 170 : r.plan.tipos[0] === 'larva' ? vel * 1.35 : vel) * dt;

      // Las agujas se sueltan del racimo y caen hacia el jugador
      if (r.plan.forma === 'cuna' && r.t > r.proximoPicado) {
        const libres = r.miembros.filter(e => !e.picado);
        if (libres.length) {
          const e = Phaser.Utils.Array.GetRandom(libres);
          e.picado = { vx: Phaser.Math.Clamp((this.brasa.x - e.o.x) / 1.9, -130, 130), vy: OLEADAS.velPicado + this.oleada * 10, onda: 0 };
        }
        r.proximoPicado = r.t + Math.max(0.7, 1.5 - this.oleada * 0.08);
      }

      for (const e of r.miembros) {
        if (e.picado) {
          const q = e.picado;
          e.o.x += (q.vx + Math.sin(r.t * 5) * q.onda) * dt; e.o.y += q.vy * dt;
          if ((e.o.x < 24 && q.vx < 0) || (e.o.x > ANCHO - 24 && q.vx > 0)) q.vx *= -1;
          if (e.tipo === 'escoria' || e.tipo === 'mena') e.o.angle += q.vy * 0.4 * dt; else e.o.setAngle(-q.vx * 0.12);
        } else {
          const p = posicion(r.plan, e.i, r.t, r.bajada);
          e.o.setPosition(Phaser.Math.Clamp(p.x, 28, ANCHO - 28), p.y).setAngle(Math.sin(r.t * 3 + e.i) * 6);
        }
        this.apagarDestello(e, dt);

        if (e.tipo === 'saco' && e.o.y > 40 && e.o.y < 620 && (e.recarga -= dt) <= 0) {
          e.recarga = Math.max(1.3, 2.6 - this.oleada * 0.1);
          this.lanzarEspora({ x: e.o.x, y: e.o.y + 24, vx: Phaser.Math.Clamp((this.brasa.x - e.o.x) * 0.3, -90, 90), vy: OLEADAS.velEspora + this.oleada * 6 });
        }
        if (e.o.y + ENEMIGOS[e.tipo].mh >= SUELO_Y) {
          e.viva = false;
          this.restos.explode(10, e.o.x, e.o.y); e.o.destroy();
          if (e.tipo === 'escoria' || e.tipo === 'mena') continue; // las rocas se estrellan sin dañar la forja
          if (this.invul <= 0) this.recibirDano(); // un racimo entero no quita todas las vidas de golpe
          if (this.fin) return;
        }
      }
      r.miembros = r.miembros.filter(e => e.viva);
    }
    this.racimos = this.racimos.filter(r => r.miembros.length);
    this.fuegoBrotes(dt);
    this.iluminar();
    this.redibujarMicelio();
  }

  // En el apagón solo se ve lo que alumbran las chispas y la forja
  private iluminar() {
    const oscuro = this.evento === 'apagon';
    for (const r of this.racimos) {
      for (const e of r.miembros) {
        if (!oscuro) { e.o.setAlpha(1); continue; }
        let luz = 0.1;
        for (const c of this.chispas) luz = Math.max(luz, 1.25 - Math.hypot(c.o.x - e.o.x, c.o.y - e.o.y) / 150);
        luz = Math.max(luz, 1.3 - Math.abs(e.o.y - this.brasa.y) / 260);
        // La luz se apaga poco a poco para poder recordar dónde estaban
        e.o.setAlpha(Math.min(1, Math.max(luz, e.o.alpha - 0.012)));
      }
    }
  }

  private fuegoBrotes(dt: number) {
    if (this.oleada < 2 || (this.recargaBrotes -= dt) > 0) return;
    this.recargaBrotes = Math.max(OLEADAS.fuegoBrotesMin, OLEADAS.fuegoBrotes - this.oleada * 0.2) * (0.7 + Math.random() * 0.6);
    const aptos = this.racimos.flatMap(r => r.miembros).filter(e => e.tipo === 'brote' && e.o.y > 30 && e.o.y < 560);
    if (!aptos.length) return;
    const e = Phaser.Utils.Array.GetRandom(aptos);
    this.lanzarEspora({ x: e.o.x, y: e.o.y + 20, vx: Phaser.Math.Clamp((this.brasa.x - e.o.x) * 0.35, -110, 110), vy: OLEADAS.velEspora + this.oleada * 6 });
  }

  private apagarDestello(e: Enemigo, dt: number) {
    if (e.destello > 0 && (e.destello -= dt) <= 0) e.o.setTexture(e.tipo);
  }

  private redibujarMicelio() {
    this.micelio.clear();
    if (this.evento === 'apagon') return;
    for (const r of this.racimos) {
      const u = r.miembros.filter(e => !e.picado);
      for (let k = 1; k < u.length; k++) {
        const a = u[k - 1].o, b = u[k].o;
        if (u[k].i - u[k - 1].i > 1) continue; // hilo roto si falta un miembro
        this.micelio.lineStyle(6, 0x8a4a24, 0.45).lineBetween(a.x, a.y, b.x, b.y);
        this.micelio.lineStyle(2, 0xfff3e0, 0.7).lineBetween(a.x, a.y, b.x, b.y);
      }
    }
  }

  private matarJefe() {
    const { x, y } = this.jefe!.o;
    this.jefe!.destruir();
    this.jefe = null;
    this.sumarCombo();
    const pts = JEFE.puntos * this.multiplicador * (this.regla.puntos ?? 1);
    this.puntos += pts;
    this.porElegir = 1.2; // lo justo para ver la explosión
    // Lo que quede en pantalla cae con el jefe, para que nada retrase la elección
    for (const r of this.racimos) for (const e of r.miembros) { this.restos.explode(8, e.o.x, e.o.y); e.o.destroy(); }
    this.racimos = [];
    this.redibujarMicelio();
    vibrar('jefe');
    this.logro('primero');
    if (++this.cuenta.jefes >= 3) this.logro('trio');
    if (!this.cuenta.bombasJefe && this.maxBombas) this.logro('martillo');
    if (!this.cuenta.danoJefe) this.logro('intacto');
    for (const s of this.esporas) s.o.destroy();
    this.esporas = [];
    this.vidas = Math.min(this.maxVidas, this.vidas + 1);
    this.bombas = Math.min(this.maxBombas, this.bombas + 1);
    for (let i = 0; i < 9; i++) {
      this.time.delayedCall(i * 110, () => {
        this.restos.explode(26, x + Phaser.Math.Between(-80, 80), y + Phaser.Math.Between(-60, 60));
        this.temblor(120, 0.008); sfx.chapoteo();
      });
    }
    this.flotante(x, y, `+${pts}`, '#d8321e', 24, 1500);
    this.mensaje(T(this.maxBombas ? 'partida.jefe_vencido_bomba' : 'partida.jefe_vencido'), 2000);
    this.soltarMejora(x, y);
    this.espera = 3;
  }

  // ---------- Colisiones ----------
  private colisiones() {
    const toca = (a: { x: number; y: number }, b: { x: number; y: number }, w: number, h: number) =>
      Math.abs(a.x - b.x) < w && Math.abs(a.y - b.y) < h;
    const gastar = (c: Chispa, blanco: object) => {
      this.polvo.explode(4, c.o.x, c.o.y);
      if (c.perfora) c.tocados.add(blanco); else c.o.destroy();
    };

    const extra = this.niveles.ancha * PERMANENTES.ancha.valor;
    for (const r of this.racimos) {
      for (const e of r.miembros) {
        const d = ENEMIGOS[e.tipo];
        for (const c of this.chispas) {
          if (!c.o.active || c.tocados.has(e) || !toca(c.o, e.o, d.mw + 6 + extra, d.mh + 12)) continue;
          gastar(c, e);
          e.vida -= e.tipo === 'costra' ? (c.roja || c.perfora ? DANO_COSTRA.rojo : DANO_COSTRA.normal) : 1;
          e.destello = 0.07; e.o.setTexture(e.tipo + '_b');
          if (e.vida <= 0) { this.destruir(e, c.roja); break; }
          if (e.tipo === 'costra' && !c.roja) sfx.rebote(); else sfx.mojar();
        }
        if (e.viva && this.invul <= 0 && toca(e.o, this.brasa, d.mw + 18, d.mh + 28)) {
          this.destruir(e, false);
          this.recibirDano();
          if (this.fin) return;
        }
      }
      r.miembros = r.miembros.filter(e => e.viva);
    }
    this.racimos = this.racimos.filter(r => r.miembros.length);
    if (this.paralisis > 0) this.redibujarMicelio();

    for (const c of this.chispas) {
      const j = this.jefe;
      if (!j) break;
      if (!c.o.active || c.tocados.has(j) || !j.enEscena) continue;
      const pieza = j.bloquear(c.o.x, c.o.y, c.roja ? 2 : 1, c.tocados);
      if (pieza) { gastar(c, pieza); sfx.rebote(); if (!c.o.active) continue; }
      if (!toca(c.o, j.o, j.mw, j.mh)) continue;
      gastar(c, j);
      if (this.combo) this.comboT = COMBO.tiempo; // golpear al jefe mantiene la cadena
      if (j.abierto) sfx.mojar(); else sfx.rebote();
      if (j.golpear(c.roja ? 1.5 : 1)) this.matarJefe(); // al rojo también hace más daño al jefe
    }

    if (this.invul <= 0 && this.paralisis <= 0 && this.jefe?.peligro(this.brasa.x)) {
      this.recibirDano();
      if (this.fin) return;
    }

    for (const s of this.esporas) {
      // Las esporas se pueden derribar
      const c = this.chispas.find(q => q.o.active && !q.tocados.has(s) && toca(q.o, s.o, 15 + extra, 20));
      if (c) { gastar(c, s); this.restos.explode(5, s.o.x, s.o.y); s.o.destroy(); continue; }
      if (this.invul <= 0 && toca(s.o, this.brasa, 25, 36)) {
        s.o.destroy(); this.recibirDano();
        if (this.fin) return;
      }
    }
    this.chispas = this.chispas.filter(c => c.o.active);
    this.esporas = this.esporas.filter(s => s.o.active);
  }

  private destruir(e: Enemigo, roja: boolean) {
    e.viva = false;
    const { x, y } = e.o;
    this.sumarCombo();
    if (roja && ++this.cuenta.rojas >= 100) this.logro('rojo');
    const pts = ENEMIGOS[e.tipo].puntos * (roja ? 2 : 1) * this.multiplicador * (this.regla.puntos ?? 1);
    this.puntos += pts;
    this.restos.explode(e.tipo === 'saco' ? 28 : 12, x, y);
    e.o.destroy();
    sfx.chapoteo();
    if (e.tipo === 'saco') { this.congelado = 0.05; this.temblor(130, 0.006); }
    this.flotante(x, y, `+${pts}`, roja ? '#d95f00' : '#4a2418', roja ? 18 : 13, 650);
    if (e.tipo === 'vaina') for (const l of [-1, 0, 1]) this.soltarLibre('larva', x + l * 16, y, l * 70, 135 + this.oleada * 4, 120);
    if (e.tipo === 'mena') { this.soltarMejora(x, y); return; }
    this.bajas += e.tipo === 'larva' || e.tipo === 'escoria' ? 0.4 : 1;
    if (this.bajas >= BAJAS_POR_MEJORA / (this.regla.mejoras ?? 1)) { this.bajas = this.azar.de('bajas').between(-4, 4); this.soltarMejora(x, y); }
  }

  private flotante(x: number, y: number, t: string, color: string, tam: number, ms: number) {
    const o = this.add.text(x, y, t, { fontFamily: FUENTE, fontSize: `${tam}px`, color }).setOrigin(0.5).setDepth(20);
    encajar(o, tam);
    o.x = Phaser.Math.Clamp(x, o.width / 2 + 10, ANCHO - o.width / 2 - 10);
    this.tweens.add({ targets: o, y: y - 42, alpha: 0, duration: ms, ease: 'Quad.easeIn', onComplete: () => o.destroy() });
  }

  private recibirDano() {
    this.invul = JUGADOR.invulnerable;
    if (this.escudo) {
      this.escudo = false;
      sfx.escudo(); vibrar('escudo'); this.polvo.explode(24, this.brasa.x, this.brasa.y); this.temblor(120, 0.005);
      return;
    }
    this.vidas--;
    this.combo = 0;
    this.cuenta.danoJefe++; this.cuenta.danoOleada++;
    vibrar('dano');
    sfx.dano();
    this.polvo.explode(20, this.brasa.x, this.brasa.y);
    this.temblor(260, 0.013);
    if (!REDUCIR_MOVIMIENTO) this.cameras.main.flash(120, 190, 30, 20);
    if (this.vidas <= 0) this.terminar();
  }

  private terminar() {
    this.fin = true;
    const recordReto = !!this.diario && anotarReto(this.diario, this.puntos, this.oleada);
    this.puesto = this.diario ? -1 : anotar(this.puntos); // se guarda ya, por si se cierra sin poner el nombre
    const entra = this.puesto >= 0;
    musica.parar();
    sfx.fin();
    this.polvo.explode(50, this.brasa.x, this.brasa.y);
    this.brasa.setVisible(false); this.brillo.setVisible(false); this.cupula.setVisible(false);
    this.pintarHud();
    this.pista.setVisible(false);
    this.tweens.killTweensOf(this.aviso);
    this.add.rectangle(270, 400, ANCHO, 330, 0xfff6e8, 0.97).setDepth(39);
    this.add.rectangle(270, 236, ANCHO, 4, 0xe8432e).setDepth(39);
    this.add.rectangle(270, 564, ANCHO, 4, 0xe8432e).setDepth(39);
    this.aviso.setPosition(270, 400).setAlpha(1).setScale(1).setLineSpacing(2).setStroke('#fff6e8', 0);
    const titulo = this.diario ? T('fin.titulo_reto', { fecha: diaMes(this.diario) }) : T('fin.titulo');
    const marca = this.diario ? (recordReto ? T('fin.mejor_hoy_nueva') : T('fin.mejor_hoy', { n: mejorDe(this.diario) }))
      : this.puesto === 0 ? T('fin.nueva_marca') : entra ? T('fin.puesto', { n: this.puesto + 1 }) : T('fin.mejor', { n: mejor() });
    encajar(this.aviso.setText(`${titulo}\n\n${T('fin.puntos', { n: this.puntos })}\n${T('fin.combo', { n: this.comboMax })}\n${marca}\n\n${T(entra ? 'fin.para_nombre' : 'fin.para_repetir')}`), 20);
    this.btnMenu.ver(false);
    this.btnSalir.ver(!entra);
    if (this.diario) this.btnCompartir = new Boton(this, 270, 700, 340, 60, T('boton.compartir'), 16, 41);
  }

  private temblor(ms: number, f: number) { if (!REDUCIR_MOVIMIENTO) this.cameras.main.shake(ms, f); }

  // ---------- Marcadores ----------
  private crearHud() {
    const texto = (x: number, y: number, t: string, tam: number, color: string) =>
      this.add.text(x, y, t, { fontFamily: FUENTE, fontSize: `${tam}px`, color, align: 'center', lineSpacing: 14 }).setDepth(30);
    this.txtPuntos = texto(18, 18, '', 16, '#4a2418');
    this.txtCombo = texto(170, 16, '', 18, '#d8321e').setOrigin(0.5, 0);
    this.txtOleada = texto(ANCHO - 18, 18, '', 16, '#8a5436').setOrigin(1, 0);
    this.txtJefe = texto(270, 52, '', 13, '#b3261e').setOrigin(0.5, 0);
    this.barra = this.add.graphics().setDepth(29);
    this.txtCalor = texto(270, 866, T('calor.normal'), 12, '#ffffff').setOrigin(0.5, 0).setStroke('#b02c1a', 4);
    this.halo = this.add.image(270, 918, 'brillo').setTint(0xffe06a).setScale(2.2, 0.8).setDepth(28).setVisible(false);
    this.pista = texto(270, 640, '', 14, '#4a2418').setOrigin(0.5).setBackgroundColor('#fff6e8').setPadding(12, 10, 12, 10).setVisible(false);
    this.txtLogro = texto(270, 130, '', 14, '#d8321e').setOrigin(0.5).setBackgroundColor('#ffd24a').setPadding(12, 10, 12, 10).setDepth(42).setVisible(false);
    this.vidasHud = Array.from({ length: JUGADOR.vidas + PERMANENTES.fuego.max }, (_, i) => this.add.image(18 + i * 30, 48, 'racion_1').setOrigin(0).setDepth(29));
    this.bombasHud = Array.from({ length: MARTILLAZO.cantidad + PERMANENTES.bomba.max }, () =>
      this.add.image(0, 64, 'jarra').setScale(2 / 3).setDepth(30));
    this.botonBomba = this.add.image(BOTON.x + 2, BOTON.y + 3, 'jarra').setScale(1.15).setDepth(30);
    this.iconos = {
      abanico: this.add.image(0, 0, 'm_abanico'), fuelle: this.add.image(0, 0, 'm_fuelle'), perfora: this.add.image(0, 0, 'm_perfora'),
    };
    for (const o of Object.values(this.iconos)) o.setDepth(30).setVisible(false);
    this.aviso = texto(270, 400, '', 24, '#d8321e').setOrigin(0.5).setDepth(40).setStroke('#fff6e8', 9);
    this.panelPausa = this.add.rectangle(270, 465, ANCHO, 430, 0xfff6e8, 0.97).setDepth(39).setVisible(false);
    this.btnMenu = new Boton(this, 270, 27, 84, 34, T('boton.menu'), 13, 31);
    const opcion = (i: number, clave: string, hacer: () => void) => ({ b: new Boton(this, 270, 384 + i * 74, 340, 60, T(clave), 16, 41, false), hacer });
    this.opciones = [
      opcion(0, 'boton.seguir', () => this.pausar(false)),
      opcion(1, 'boton.reiniciar', () => { this.guardarMarca(); this.scene.restart({ oleada: 1, diario: this.diario ?? undefined }); }),
      opcion(2, 'boton.salir', () => this.salir()),
      opcion(3, 'boton.salir_juego', () => { this.guardarMarca(); salirDelJuego(); }),
    ];
    this.btnSalir = new Boton(this, 270, 620, 340, 60, T('boton.salir'), 16, 41, false);
  }

  private pintarHud() {
    this.txtPuntos.setText(String(this.puntos).padStart(5, '0'));
    encajar(this.txtOleada.setText(T('partida.oleada', { n: Math.max(1, this.oleada) })), 16, 190);
    const g = this.barra.clear();
    // Combo: multiplicador y tiempo que queda para seguir la cadena
    const mult = this.multiplicador;
    this.txtCombo.setVisible(this.combo >= 3).setText(`x${mult}`).setColor(['#8f6f5c', '#d8321e', '#d95f00', '#d8321e'][mult - 1]);
    if (this.combo >= 3) {
      g.fillStyle(0x4a2418, 0.2).fillRoundedRect(140, 42, 60, 6, 3);
      g.fillStyle(0xe8432e).fillRoundedRect(140, 42, 60 * Math.max(0, this.comboT / COMBO.tiempo), 6, 3);
    }
    const caliente = this.calor >= this.umbralRojo;
    // Franja de solo mover: dos flechas siguen a Brasa y se encienden al moverse sin forjar
    const mueve = this.controles.soloMueve;
    const cx = Phaser.Math.Clamp(Math.round(this.brasa.x / 3) * 3, 174, ANCHO - 60);
    this.halo.setVisible(mueve && !this.fin).setPosition(cx, 918);
    g.lineStyle(8, mueve ? 0xffe06a : 0xf6aa9d);
    for (const l of [-1, 1]) g.beginPath().moveTo(cx + l * 22, 906).lineTo(cx + l * 36, 920).lineTo(cx + l * 22, 934).strokePath();
    g.fillStyle(mueve ? 0xffe06a : 0xf6aa9d);
    for (const l of [-1, 1]) for (const [a, b] of [[22, 906], [22, 934]]) g.fillCircle(cx + l * a, b, 4);
    // La barra de calor es el borde de la franja: el dedo no la tapa
    const x = 12, y = FRANJA.y + 6, w = ANCHO - 24, h = 12;
    g.fillStyle(0xffffff).fillRoundedRect(x - 4, y - 4, w + 8, h + 8, 10);
    const lleno = w * Math.min(1, this.calor);
    if (lleno > 4) g.fillStyle(this.bloqueo > 0 ? 0xa89a94 : this.tiempos.fuelle > 0 ? 0x3ab4ea : caliente ? 0xf03a1a : 0xffb52e).fillRoundedRect(x, y, lleno, h, Math.min(6, lleno / 2));
    g.fillStyle(0x4a2418).fillRoundedRect(x + w * this.umbralRojo - 2, y - 7, 5, h + 14, 2.5); // umbral de puntos dobles
    encajar(this.txtCalor.setText(T(this.bloqueo > 0 ? 'calor.quemado' : caliente ? 'calor.a_punto' : 'calor.normal')), 12, 300);

    // Botón para lanzar la bomba; las que quedan se ven arriba
    g.fillStyle(this.bombas ? 0xffd24a : 0xf0c8b4).fillRoundedRect(BOTON.x - 46, BOTON.y - 30, 92, 66, 20);
    this.botonBomba.setAlpha(this.bombas ? 1 : 0.18);
    const nb = this.maxBombas;
    this.bombasHud.forEach((o, i) => o.setVisible(i < nb).setX(ANCHO - 32 - (nb - 1 - i) * 28).setAlpha(i < this.bombas ? 1 : 0.18));

    // Cada vida es una ración que se mueve un poco; al perderla queda el cucurucho vacío
    this.vidasHud.forEach((o, i) => o.setVisible(i < this.maxVidas)
      .setTexture(i < this.vidas ? `racion_${(Math.floor(this.time.now / 170 + i) % 2) + 1}` : 'racion_vacia'));

    // Mejoras activas con su tiempo restante
    let n = 0;
    for (const k of TEMPORALES) {
      const t = this.tiempos[k], o = this.iconos[k];
      o.setVisible(t > 0);
      if (t <= 0) continue;
      const ix = 40 + n++ * 54;
      o.setPosition(ix, 114);
      g.fillStyle(0x4a2418, 0.2).fillRoundedRect(ix - 22, 141, 45, 7, 3.5);
      g.fillStyle(MEJORAS[k].color).fillRoundedRect(ix - 22, 141, 45 * (t / this.duracion(k)), 7, 3);
    }

    encajar(this.txtJefe.setVisible(!!this.jefe).setText(this.jefe?.nombre ?? ''), 13, 260);
    if (this.jefe) {
      const j = this.jefe;
      g.fillStyle(0xffffff).fillRoundedRect(150, 74, 240, 16, 8);
      g.fillStyle(j.furioso ? 0xd8321e : 0xff6a4a).fillRoundedRect(154, 78, 232 * Math.max(0.03, j.vida / j.vidaMax), 8, 4);
    }
  }
}
