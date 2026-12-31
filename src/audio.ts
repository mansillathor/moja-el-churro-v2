import nombres from './nombres.json';
import { leerLista } from './textos';
import volumenes from '../personalizar/volumenes.txt?raw';

// Efectos sintetizados con Web Audio. Si en "personalizar/sonidos" hay un archivo con el
// nombre del efecto (ver nombres.json), suena ese en su lugar.
// El navegador no permite sonido hasta la primera pulsación del jugador.
let ctx: AudioContext | null = null;
let salida: GainNode | null = null;
let sala: ConvolverNode | null = null;
let mudo = false;

const URLS: Record<string, string> = {};
for (const [ruta, url] of Object.entries(import.meta.glob('../personalizar/sonidos/*.{mp3,wav,m4a,MP3,WAV,M4A}', { eager: true, query: '?url', import: 'default' })))
  URLS[ruta.split('/').pop()!.replace(/\.\w+$/, '')] = url as string;
const archivos: Record<string, AudioBuffer | 'cargando' | undefined> = {};
const VOLUMEN = leerLista(volumenes);
const volumen = (n: string) => { const v = Number.parseFloat((VOLUMEN[n] ?? '100').replace(',', '.')); return Number.isFinite(v) ? Math.min(300, Math.max(0, v)) / 100 : 1; };

// Los archivos se descifran al activar el sonido; si uno falla, se queda el original
function cargarArchivos(c: AudioContext) {
  for (const [n, url] of Object.entries(URLS)) {
    archivos[n] = 'cargando';
    fetch(url).then(r => r.arrayBuffer()).then(b => c.decodeAudioData(b)).then(b => { archivos[n] = b; })
      .catch(() => { archivos[n] = undefined; console.warn(`No se puede leer el sonido "${n}": suena el original`); });
  }
}

// Un control de volumen por sonido. "destino" es el del efecto que está sonando ahora
let destino: AudioNode | null = null;
const controles = new Map<string, GainNode>();
function control(n: string): AudioNode | null {
  if (!ctx || !salida) return null;
  let g = controles.get(n);
  if (!g) {
    g = ctx.createGain(); g.gain.value = volumen(n); g.connect(salida); controles.set(n, g);
    // Un poco de sala para los efectos del juego; los archivos propios y la música van tal cual
    if (sala && n !== 'musica' && !URLS[n]) { const e = ctx.createGain(); e.gain.value = 0.16; g.connect(e).connect(sala); }
  }
  return g;
}
function reproducir(b: AudioBuffer, n: string, bucle = false) {
  const f = ctx!.createBufferSource(), d = control(n);
  f.buffer = b; f.loop = bucle;
  if (d) f.connect(d);
  f.start();
  return f;
}

/** Eco de una sala: ruido que se apaga, algo distinto en cada oído */
export function crearSala(c: AudioContext, dura: number) {
  const b = c.createBuffer(2, Math.ceil(c.sampleRate * dura), c.sampleRate);
  for (const canal of [0, 1]) {
    const d = b.getChannelData(canal);
    let suave = 0;
    for (let i = 0; i < d.length; i++) { const p = i / d.length; suave += ((Math.random() * 2 - 1) - suave) * (0.7 - p * 0.55); d[i] = suave * (1 - p) ** 3; }
  }
  const s = c.createConvolver(); s.buffer = b; return s;
}

export function activarAudio() {
  try {
    if (!ctx) {
      ctx = new AudioContext();
      salida = ctx.createGain();
      salida.gain.value = mudo ? 0 : 0.35;
      // Tope final: si coinciden muchos sonidos, los contiene en vez de distorsionar
      const tope = ctx.createDynamicsCompressor();
      tope.threshold.value = -9; tope.knee.value = 6; tope.ratio.value = 12; tope.attack.value = 0.002; tope.release.value = 0.15;
      salida.connect(tope).connect(ctx.destination);
      sala = crearSala(ctx, 0.9); sala.connect(salida);
      cargarArchivos(ctx);
    }
    if (ctx.state !== 'running') void ctx.resume().catch(() => {}); // también tras una llamada o un aviso del iPhone
  } catch { ctx = null; }
}

// En el móvil solo vale levantar el dedo: al ponerlo, el navegador aún no deja sonar
for (const suceso of ['touchend', 'pointerup', 'mousedown', 'click', 'keydown']) window.addEventListener(suceso, () => { if (ctx?.state !== 'running') activarAudio(); }, true);

export function alternarSonido(): boolean {
  mudo = !mudo;
  if (salida) salida.gain.value = mudo ? 0 : 0.35;
  return mudo;
}

// Tono con entrada suave (sin chasquido) y, si se pide, filtro para quitarle aspereza
function tono(tipo: OscillatorType, de: number, a: number, dur: number, vol: number, espera = 0, corte = 0) {
  if (!ctx || !salida || ctx.state !== 'running') return;
  const t = ctx.currentTime + espera;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = tipo;
  o.frequency.setValueAtTime(de, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, a), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
  if (corte) { const q = ctx.createBiquadFilter(); q.type = 'lowpass'; q.frequency.setValueAtTime(corte, t); q.frequency.exponentialRampToValueAtTime(Math.max(120, corte * 0.3), t + dur); o.connect(q).connect(g); } else o.connect(g);
  g.connect(destino ?? salida);
  o.start(t); o.stop(t + dur);
}

// Soplo de ruido. "a" mueve el filtro hasta otra frecuencia; "ataque" hace que entre poco a poco
function ruido(dur: number, vol: number, corte: number, o: { tipo?: BiquadFilterType; a?: number; espera?: number; ataque?: number; q?: number } = {}) {
  if (!ctx || !salida || ctx.state !== 'running') return;
  const t = ctx.currentTime + (o.espera ?? 0);
  const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
  const f = ctx.createBufferSource(), q = ctx.createBiquadFilter(), g = ctx.createGain();
  f.buffer = b; q.type = o.tipo ?? 'lowpass'; q.Q.value = o.q ?? 1;
  q.frequency.setValueAtTime(corte, t);
  if (o.a) q.frequency.exponentialRampToValueAtTime(o.a, t + dur);
  g.gain.setValueAtTime(o.ataque ? 0.001 : vol, t);
  if (o.ataque) g.gain.exponentialRampToValueAtTime(vol, t + o.ataque);
  f.connect(q).connect(g).connect(destino ?? salida);
  f.start(t);
}

const azar = (a: number, b: number) => a + Math.random() * (b - a);
// Burbuja: un tono que sube muy deprisa, como una gota al caer en una taza
const burbuja = (f: number, vol: number, espera = 0, dur = 0.07) => tono('sine', f, f * 2.3, dur, vol, espera);
// Aceite saltando: chasquidos sueltos y agudos
const chasquidos = (n: number, durante: number, vol: number) => {
  for (let i = 0; i < n; i++) ruido(0.012, azar(vol * 0.5, vol), azar(3500, 8000), { tipo: 'bandpass', espera: azar(0, durante), q: 2 });
};

// Lámina de madera, como una marimba: cálida y corta
const lamina = (f: number, vol: number, espera = 0, dur = 0.35) => { tono('sine', f, f, dur, vol, espera); tono('sine', f * 4, f * 4, dur * 0.25, vol * 0.3, espera); tono('sine', f * 9.2, f * 9.2, 0.03, vol * 0.12, espera); };
// Campanilla de cristal
const cristal = (f: number, vol: number, espera = 0, dur = 0.7) => { tono('sine', f, f, dur, vol, espera); tono('sine', f * 2.76, f * 2.76, dur * 0.45, vol * 0.35, espera); tono('sine', f * 5.4, f * 5.4, dur * 0.2, vol * 0.14, espera); };
// Golpe grave y redondo
const bombazo = (vol: number, dur = 0.35, de = 150, a = 38) => { tono('sine', de, a, dur, vol); tono('triangle', de * 2.4, a * 2, dur * 0.25, vol * 0.4); };
// Escala pentatónica de la menor: los golpes afinados casan con la música
const PENTA = [440, 523.25, 587.33, 659.25, 783.99, 880];
const deEscala = () => PENTA[Math.floor(Math.random() * PENTA.length)];

let ultimoChapoteo = -1;

export const sfx = {
  // Churro al aceite: corto y suave, porque suena mucho. Más agudo con el calor: así se oye venir el quemado
  freir: (calor: number) => {
    ruido(0.09, 0.15 + calor * 0.12, 2600 + calor * 3600, { tipo: 'bandpass', q: 0.7 });
    if (calor > 0.6) chasquidos(2, 0.08, 0.6);
    tono('sine', 330 + calor * 300, 170 + calor * 170, 0.07, 0.2);
  },
  // La jarra se inclina: gorgoteo que se acelera sobre un aire que sube
  carga: () => { [0, 0.1, 0.18, 0.25, 0.31, 0.36, 0.4].forEach((t, i) => burbuja(180 + i * 42, 0.34, t, 0.09)); ruido(0.5, 0.25, 400, { tipo: 'bandpass', a: 3200, ataque: 0.4 }); },
  chocolatazo: () => {
    bombazo(1, 0.8, 170, 30); ruido(0.9, 0.95, 3200, { a: 160 });                 // ¡chof!
    ruido(0.9, 0.4, 420, { espera: 0.15, a: 1700, ataque: 0.25 });               // ola que resbala
    [220, 330, 440].forEach(f => tono('triangle', f, f * 0.5, 0.7, 0.12, 0.02, 1400));
    for (let i = 0; i < 9; i++) burbuja(azar(200, 560), 0.2, 0.32 + i * 0.085);  // goteo final
  },
  mejora: () => { [523.25, 659.25, 783.99, 987.77, 1318.5].forEach((f, i) => lamina(f, 0.26, i * 0.065, 0.4)); cristal(2093, 0.07, 0.33, 0.6); ruido(0.4, 0.07, 5000, { tipo: 'highpass', ataque: 0.25 }); },
  // Cucurucho de papel que se arruga y un aire que se va
  escudo: () => { for (let i = 0; i < 6; i++) ruido(0.05, azar(0.5, 0.9), azar(1800, 4500), { tipo: 'bandpass', espera: i * 0.035 }); bombazo(0.35, 0.22, 260, 90); ruido(0.4, 0.2, 2400, { tipo: 'bandpass', a: 500 }); },
  // Chorro de azúcar cayendo sobre el mostrador
  rayo: () => { ruido(0.6, 0.42, 7000, { tipo: 'highpass', a: 3200, ataque: 0.04 }); ruido(0.5, 0.35, 1300, { tipo: 'bandpass' }); bombazo(0.4, 0.4, 130, 45); },
  // Sellazo del Inspector: peso, madera y papeles que vuelan
  aplasta: () => { bombazo(1.1, 0.5, 140, 32); ruido(0.18, 1.1, 1100, { a: 250 }); lamina(196, 0.4, 0, 0.16); ruido(0.35, 0.22, 4000, { tipo: 'bandpass', espera: 0.1 }); },
  // Entra un jefe: dos golpes graves de cine
  alerta: () => [0, 0.55].forEach((t, i) => {
    for (const f of [55, 110.4, 164.8, 220.9]) tono('sawtooth', f * (i ? 0.944 : 1), f * (i ? 0.94 : 0.995), 0.6 + i * 0.4, 0.2, t, 1500);
    tono('sine', 110, 36, 0.4, 0.6, t);
  }),
  // Toque seco de madera: también son los botones
  rebote: () => { lamina(880, 0.16, 0, 0.08); ruido(0.02, 0.14, 2600, { tipo: 'bandpass' }); },
  // Churro que entra en la taza: ¡plop!, afinado con la música
  mojar: () => { burbuja(deEscala() * 0.75, 0.3, 0, 0.06); ruido(0.04, 0.12, 1500, { espera: 0.015 }); },
  // Taza vencida: chapoteo y nota de marimba
  chapoteo: () => {
    // Si caen varias a la vez, suena como una sola: así no satura con el chocolatazo
    const ahora = ctx?.currentTime ?? 0;
    if (Math.abs(ahora - ultimoChapoteo) < 0.04) return;
    ultimoChapoteo = ahora;
    ruido(0.18, 0.3, 2600, { a: 450 }); burbuja(azar(220, 300), 0.22, 0.015, 0.1); lamina(deEscala() * 2, 0.13, 0.02, 0.25);
  },
  dano: () => { bombazo(0.9, 0.4, 190, 40); ruido(0.3, 0.7, 1600, { a: 200 }); tono('sawtooth', 330, 98, 0.45, 0.22, 0, 1600); },
  // Aceite quemado: siseo largo con chasquidos y un bajón
  sobrecarga: () => { ruido(1, 0.38, 5200, { tipo: 'bandpass', a: 1800, q: 0.6 }); chasquidos(12, 0.6, 0.8); tono('sawtooth', 294, 73, 0.5, 0.2, 0, 1200); },
  // Aceite listo y subida de combo
  listo: () => { cristal(1318.5, 0.16, 0, 0.5); cristal(1760, 0.18, 0.09, 0.7); },
  golpe: () => { bombazo(0.75, 0.28, 180, 48); ruido(0.12, 0.5, 1500, { a: 300 }); burbuja(300, 0.2, 0.04); },
  oleada: () => { ruido(0.4, 0.16, 700, { tipo: 'bandpass', a: 5000, ataque: 0.32 }); [440, 659.25, 880].forEach((f, i) => lamina(f, 0.24, 0.12 + i * 0.09, 0.4)); },
  // Se apagan las luces: acorde que cae despacio
  fin: () => {
    [[440, 523.25, 659.25], [392, 493.88, 587.33], [349.23, 440, 523.25]].forEach((ac, i) => ac.forEach(f => { tono('triangle', f, f, i === 2 ? 1.6 : 0.5, 0.13, i * 0.36, 1800); }));
    tono('sine', 87.3, 86, 1.6, 0.4, 0.72);
  },
};

// Cada efecto pasa por su volumen y, si hay archivo propio, suena el archivo
const ultimo: Record<string, number> = {};
for (const [archivo, clave] of Object.entries(nombres.sonidos) as [string, keyof typeof sfx][]) {
  const original = sfx[clave] as (x: number) => void;
  (sfx as Record<string, (x: number) => void>)[clave] = x => {
    if (!ctx || ctx.state !== 'running') return;
    const b = archivos[archivo];
    if (b instanceof AudioBuffer) {
      // Repetido casi a la vez suena como uno solo, para que no sature
      if (Math.abs(ctx.currentTime - (ultimo[archivo] ?? -1)) < 0.04) return;
      ultimo[archivo] = ctx.currentTime;
      reproducir(b, archivo);
      return;
    }
    destino = control(archivo);
    try { original(x); } finally { destino = null; }
  };
}

// Música desde un archivo. "poner" devuelve false si ese momento usa la original
let cancion: { n: string; f: AudioBufferSourceNode } | null = null;
export const musicaArchivo = {
  poner(modo: string): boolean {
    const n = Object.entries(nombres.musica).find(([, m]) => m === modo)?.[0] ?? '', b = archivos[n];
    if (cancion && cancion.n !== n) this.quitar();
    if (b instanceof AudioBuffer && !cancion) cancion = { n, f: reproducir(b, 'musica', true) };
    return b !== undefined;
  },
  quitar() { cancion?.f.stop(); cancion = null; },
};

/** Lo que necesita music.ts: el reloj de audio y la salida con el volumen de la música */
export const motor = {
  get ctx() { return ctx && ctx.state === 'running' ? ctx : null; },
  get salida() { return control('musica'); },
};
