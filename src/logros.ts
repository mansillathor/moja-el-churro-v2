import { T } from './textos';

// Logros: retos que se guardan solo en este navegador
export const LOGROS = {
  primero: { nombre: T('logro.primero.nombre'), reto: T('logro.primero.reto') },
  trio: { nombre: T('logro.trio.nombre'), reto: T('logro.trio.reto') },
  martillo: { nombre: T('logro.martillo.nombre'), reto: T('logro.martillo.reto') },
  intacto: { nombre: T('logro.intacto.nombre'), reto: T('logro.intacto.reto') },
  cadena: { nombre: T('logro.cadena.nombre'), reto: T('logro.cadena.reto') },
  eterna: { nombre: T('logro.eterna.nombre'), reto: T('logro.eterna.reto') },
  rojo: { nombre: T('logro.rojo.nombre'), reto: T('logro.rojo.reto') },
  fria: { nombre: T('logro.fria.nombre'), reto: T('logro.fria.reto') },
  bombazo: { nombre: T('logro.bombazo.nombre'), reto: T('logro.bombazo.reto') },
  oscuras: { nombre: T('logro.oscuras.nombre'), reto: T('logro.oscuras.reto') },
  veterano: { nombre: T('logro.veterano.nombre'), reto: T('logro.veterano.reto') },
  leyenda: { nombre: T('logro.leyenda.nombre'), reto: T('logro.leyenda.reto') },
} as const;
export type Logro = keyof typeof LOGROS;
export const TODOS = Object.keys(LOGROS) as Logro[];

const CLAVE = 'churro2.logros';

function cargar(): Set<Logro> {
  try {
    const l: unknown = JSON.parse(localStorage.getItem(CLAVE) ?? '[]');
    if (Array.isArray(l)) return new Set(TODOS.filter(t => l.includes(t)));
  } catch { /* sin almacenamiento o datos dañados */ }
  return new Set();
}

const ganados = cargar();
export const tieneLogro = (l: Logro) => ganados.has(l);
export const totalLogros = () => ganados.size;

/** Devuelve true solo la primera vez que se consigue */
export function ganarLogro(l: Logro): boolean {
  if (ganados.has(l)) return false;
  ganados.add(l);
  try { localStorage.setItem(CLAVE, JSON.stringify([...ganados])); } catch { /* sin almacenamiento */ }
  return true;
}
