// Tabla de mejores marcas con tres letras. Se guarda solo en este navegador.
const CLAVE = 'churro2.tabla', CLAVE_ANTIGUA = 'churro2.record', CLAVE_NOMBRE = 'churro2.nombre';
const MAXIMO = 5;

export interface Marca { nombre: string; puntos: number }

const leer = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const guardar = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } };

const esMarca = (m: unknown): m is Marca => {
  const q = m as Marca | null;
  return typeof q?.nombre === 'string' && /^[A-Z-]{3}$/.test(q.nombre) && Number.isFinite(q.puntos);
};

function cargar(): Marca[] {
  try {
    const t: unknown = JSON.parse(leer(CLAVE) ?? 'null');
    if (Array.isArray(t)) return t.filter(esMarca).slice(0, MAXIMO);
  } catch { /* datos dañados: se empieza de cero */ }
  // Conserva el récord de las versiones sin nombres
  const antiguo = Number(leer(CLAVE_ANTIGUA)) || 0;
  return antiguo > 0 ? [{ nombre: '---', puntos: antiguo }] : [];
}

const marcas = cargar(); // en memoria, por si el navegador no deja guardar
const salvar = () => guardar(CLAVE, JSON.stringify(marcas));

export const tabla = (): readonly Marca[] => marcas;
export const mejor = () => marcas[0]?.puntos ?? 0;
export const ultimoNombre = () => { const n = leer(CLAVE_NOMBRE); return n && /^[A-Z]{3}$/.test(n) ? n : 'AAA'; };

/** Anota la puntuación si entra en la tabla. Devuelve su puesto (0 es el primero) o -1 */
export function anotar(puntos: number): number {
  if (puntos <= 0) return -1;
  const i = marcas.findIndex(m => puntos > m.puntos);
  const puesto = i < 0 ? marcas.length : i;
  if (puesto >= MAXIMO) return -1;
  marcas.splice(puesto, 0, { nombre: ultimoNombre(), puntos });
  marcas.length = Math.min(marcas.length, MAXIMO);
  salvar();
  return puesto;
}

export function ponerNombre(puesto: number, nombre: string) {
  marcas[puesto].nombre = nombre;
  guardar(CLAVE_NOMBRE, nombre);
  salvar();
}
