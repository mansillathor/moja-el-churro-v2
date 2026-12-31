import { T } from './textos';

// Todos los valores que conviene tocar para ajustar el juego están aquí.

export const ANCHO = 540;
export const ALTO = 960;
export const PIXEL = 3; // cada píxel del arte ocupa 3x3 en pantalla
export const FUENTE = 'Fredoka, ui-rounded, sans-serif';
export const SUELO_Y = 836; // si un enemigo llega aquí, daña la fundición

// Con el dedo o el ratón por debajo de esta altura, Brasa se mueve sin forjar
export const FRANJA = { y: SUELO_Y, margen: 10 }; // margen: evita que parpadee justo en el borde

export const esTactil = () => window.matchMedia('(pointer: coarse)').matches;

export const JUGADOR = {
  y: 792,
  velMax: 430,      // px/s
  aceleracion: 14,  // cuanto más alto, más seca la respuesta
  margen: 40,
  vidas: 3,
  invulnerable: 1.1, // segundos tras recibir daño
};

// Brasa no dispara: golpea el yunque y las chispas salen despedidas
export const FORJA = {
  cadencia: 0.24,        // segundos entre martillazos
  velocidad: 760,        // de las chispas
  calorPorGolpe: 0.15,
  enfriamiento: 0.3,     // calor que pierde por segundo
  alRojo: 0.65,          // a partir de aquí se puntúa doble
  bloqueo: 1.7,          // segundos sin forjar al sobrecalentarse
};

// La "bomba": un golpe de martillo que daña a todos y los deja paralizados
export const MARTILLAZO = {
  cantidad: 2,
  carga: 0.45,           // segundos levantando el martillo
  paralisis: 3,          // segundos con los enemigos quietos
  dano: 3,
  danoJefe: 12,
};

export type TipoMejora = 'abanico' | 'fuelle' | 'perfora' | 'temple' | 'martillo';
export const MEJORAS: Record<TipoMejora, { nombre: string; dura: number; color: number }> = {
  abanico: { nombre: T('mejora.abanico'), dura: 7, color: 0xf2a900 },
  fuelle: { nombre: T('mejora.aceite'), dura: 7, color: 0x1f9bd0 },
  perfora: { nombre: T('mejora.crujiente'), dura: 7, color: 0x9a5be0 },
  temple: { nombre: T('mejora.escudo'), dura: 0, color: 0x6f86a8 },   // dura hasta el primer golpe
  martillo: { nombre: T('mejora.bomba'), dura: 0, color: 0xe8632e },
};
export const BAJAS_POR_MEJORA = 26; // cae una mejora cada 26 enemigos, más o menos

// Encadenar bajas multiplica los puntos. Se pierde al recibir daño o al tardar demasiado
export const COMBO = {
  tiempo: 2.5,                // segundos para la siguiente baja; se para si no hay enemigos a la vista
  niveles: [8, 20, 40],       // bajas seguidas para x2, x3 y x4
};

// Mejoras para toda la partida: se elige una tras cada jefe
export type TipoPermanente = 'fuelles' | 'ancha' | 'rojo' | 'tiempo' | 'bomba' | 'fuego';
export const PERMANENTES: Record<TipoPermanente, { nombre: string; efecto: string; max: number; valor: number; color: number }> = {
  fuelles: { nombre: T('carta.freidora.nombre'), efecto: T('carta.freidora.efecto'), max: 3, valor: 0.2, color: 0x1f9bd0 }, // +20% por nivel
  ancha: { nombre: T('carta.masa.nombre'), efecto: T('carta.masa.efecto'), max: 2, valor: 7, color: 0xf2a900 },            // px por lado
  rojo: { nombre: T('carta.fuego.nombre'), efecto: T('carta.fuego.efecto'), max: 2, valor: 0.07, color: 0xd8321e },            // baja el umbral
  tiempo: { nombre: T('carta.mano.nombre'), efecto: T('carta.mano.efecto'), max: 2, valor: 0.35, color: 0x9a5be0 },        // +35% por nivel
  bomba: { nombre: T('carta.jarra.nombre'), efecto: T('carta.jarra.efecto'), max: 1, valor: 1, color: 0xe8632e },
  fuego: { nombre: T('carta.racion.nombre'), efecto: T('carta.racion.efecto'), max: 1, valor: 1, color: 0xd98a00 },
};

export const JEFE = {
  cada: 5,               // aparece cada 5 oleadas
  vida: 95,
  vidaExtra: 40,         // por cada jefe ya derrotado
  puntos: 1000,
  cerrado: 1 / 3,        // daño que recibe con el ojo cerrado
  tCerrado: 1.9,
  tAbierto: 3.4,
};

export type TipoEnemigo = 'brote' | 'aguja' | 'saco' | 'costra' | 'vaina' | 'larva' | 'escoria' | 'mena';

export const ENEMIGOS: Record<TipoEnemigo, { vida: number; puntos: number; mw: number; mh: number }> = {
  // mw y mh: mitad de la caja de colisión
  brote: { vida: 1, puntos: 10, mw: 23, mh: 18 },
  aguja: { vida: 1, puntos: 20, mw: 14, mh: 20 },
  saco: { vida: 4, puntos: 50, mw: 26, mh: 22 },
  costra: { vida: 4, puntos: 40, mw: 24, mh: 18 },  // blindada: ver DANO_COSTRA
  vaina: { vida: 3, puntos: 30, mw: 21, mh: 22 },   // al romperse suelta 3 larvas
  larva: { vida: 1, puntos: 5, mw: 14, mh: 12 },
  escoria: { vida: 2, puntos: 15, mw: 15, mh: 15 }, // roca de la lluvia
  mena: { vida: 3, puntos: 60, mw: 18, mh: 18 },    // roca dorada: suelta una mejora
};

// La costra premia jugar con el calor
export const DANO_COSTRA = { normal: 0.6, rojo: 2 };

export const LLUVIA = { dura: 13, cada: 0.85, cadaMin: 0.4, vel: 150, menaCada: 8 };

// El escenario cambia tras cada jefe
export const SECTORES = [ // el color de cada uno está en dibujos.ts
  { nombre: T('lugar.1') },
  { nombre: T('lugar.2') },
  { nombre: T('lugar.3') },
  { nombre: T('lugar.4') },
];

export const OLEADAS = {
  velBase: 52,       // descenso en la oleada 1 (px/s)
  velPorOleada: 7,
  velMax: 125,
  separacion: 4.2,   // segundos entre racimos en la oleada 1
  separacionMin: 2.4,
  // Desde la oleada 2 los brotes también escupen: segundos entre disparos
  fuegoBrotes: 2.4,
  fuegoBrotesMin: 0.7,
  velEspora: 250,
  velPicado: 310,
};

export const REDUCIR_MOVIMIENTO = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
