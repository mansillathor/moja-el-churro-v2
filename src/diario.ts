// Reto diario: la fecha decide la partida, así que es igual para todos sin necesidad de servidor
import { T } from './textos';
import { Azar } from './azar';
import type { TipoPermanente } from './config';

export interface Regla {
  nombre: string; efecto: string;
  vidas?: number; bombas?: number;
  puntos?: number;   // multiplica los puntos
  calor?: number;    // multiplica el calor de cada golpe
  velocidad?: number;
  mejoras?: number;  // multiplica la frecuencia con que caen
  niveles?: Partial<Record<TipoPermanente, number>>;
}

export const REGLAS: Regla[] = [
  { nombre: T('regla.1.nombre'), efecto: T('regla.1.efecto'), vidas: 2, puntos: 2 },
  { nombre: T('regla.2.nombre'), efecto: T('regla.2.efecto'), bombas: 0, mejoras: 2 },
  { nombre: T('regla.3.nombre'), efecto: T('regla.3.efecto'), niveles: { bomba: 1 } },
  { nombre: T('regla.4.nombre'), efecto: T('regla.4.efecto'), calor: 1.25, niveles: { rojo: 2 } },
  { nombre: T('regla.5.nombre'), efecto: T('regla.5.efecto'), velocidad: 1.3 },
];

const CLAVE = 'churro2.diario';
interface Estado { fecha: string; mejor: number; oleada: number; racha: number }

const dos = (n: number) => String(n).padStart(2, '0');
/** Fecha local, AAAA-MM-DD */
export const hoy = (d = new Date()) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
export const diaMes = (fecha: string) => { const [, m, d] = fecha.split('-'); return `${d}/${m}`; };
const numeroDia = (fecha: string) => { const [a, m, d] = fecha.split('-').map(Number); return Math.round(Date.UTC(a, m - 1, d) / 864e5); };

// Las reglas se barajan por tandas: no se repite ninguna hasta que han salido todas
export function reglaDe(fecha: string): Regla {
  const n = numeroDia(fecha), tanda = Math.floor(n / REGLAS.length);
  const ordenDe = (t: number) => new Azar(`reglas ${t}`).barajar('orden', REGLAS);
  const orden = ordenDe(tanda);
  // Que la primera de una tanda no repita la última de la anterior
  if (orden[0] === ordenDe(tanda - 1)[REGLAS.length - 1]) [orden[0], orden[1]] = [orden[1], orden[0]];
  return orden[n % REGLAS.length];
}

let estado: Estado = { fecha: '', mejor: 0, oleada: 0, racha: 0 };
try {
  const e = JSON.parse(localStorage.getItem(CLAVE) ?? 'null') as Estado | null;
  if (e && /^\d{4}-\d\d-\d\d$/.test(e.fecha) && [e.mejor, e.oleada, e.racha].every(Number.isFinite)) estado = e;
} catch { /* sin almacenamiento o datos dañados */ }

export const mejorDe = (fecha: string) => (estado.fecha === fecha ? estado.mejor : 0);

/** Días seguidos jugando el reto; se conserva hasta que pasa un día entero sin jugar */
export function racha(fecha: string): number {
  const salto = numeroDia(fecha) - (estado.fecha ? numeroDia(estado.fecha) : -Infinity);
  return salto >= 0 && salto <= 1 ? estado.racha : 0;
}

/** Guarda el resultado y devuelve true si es la mejor marca de ese día */
export function anotarReto(fecha: string, puntos: number, oleada: number): boolean {
  const mismo = estado.fecha === fecha;
  // Partida empezada antes de medianoche y otra ya jugada después. Una fecha futura (reloj mal puesto) no cuenta
  if (estado.fecha > fecha && estado.fecha <= hoy()) return false;
  const record = puntos > mejorDe(fecha);
  estado = {
    fecha,
    racha: mismo ? estado.racha : racha(fecha) + 1,
    mejor: record ? puntos : mejorDe(fecha),
    oleada: record || !mismo ? oleada : estado.oleada,
  };
  try { localStorage.setItem(CLAVE, JSON.stringify(estado)); } catch { /* sin almacenamiento */ }
  return record;
}

/** Abre el menú de compartir del móvil o copia el texto. Llamar al levantar el dedo */
export async function compartir(fecha: string, puntos: number, oleada: number, combo: number): Promise<'compartido' | 'copiado' | 'error'> {
  const text = T('compartir.mensaje', { juego: T('juego.nombre'), fecha: diaMes(fecha), puntos, oleada, combo });
  const url = location.origin + location.pathname;
  if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share({ text, url }); return 'compartido'; } catch (e) {
      if ((e as Error).name === 'AbortError') return 'compartido'; // lo ha cerrado sin enviar
    }
  }
  try { await navigator.clipboard.writeText(`${text} ${url}`); return 'copiado'; } catch { return 'error'; }
}
