import type Phaser from 'phaser';
import { letra } from './letra';
import originales from './textos-originales.txt?raw';
import propios from '../personalizar/textos.txt?raw';

/** Lee líneas "clave = valor"; ignora las notas (#) y las vacías */
export function leerLista(t: string): Record<string, string> {
  const r: Record<string, string> = {};
  for (const linea of t.replace(/^\uFEFF/, '').split(/\r\n|\r|\n/)) {
    const i = linea.indexOf('=');
    if (i < 1 || /^\s*#/.test(linea)) continue;
    r[linea.slice(0, i).trim()] = linea.slice(i + 1).trim();
  }
  return r;
}

const TEXTOS = { ...leerLista(originales), ...leerLista(propios) };

/** Texto del juego. "|" es salto de línea y {n} se sustituye por el dato */
export function T(clave: string, datos: Record<string, string | number> = {}): string {
  const t = (TEXTOS[clave] ?? '').normalize('NFC');
  return t.replace(/\{(\w+)\}/g, (h, d: string) => String(datos[d] ?? h)).replace(/\|/g, '\n');
}

/** Pone el tamaño de letra y lo reduce lo justo si el texto no cabe a lo ancho */
const encajados = new WeakMap<Phaser.GameObjects.Text, string>();
export function encajar(o: Phaser.GameObjects.Text, tam: number, ancho = 520) {
  const estado = `${tam} ${ancho} ${o.text}`;
  if (encajados.get(o) === estado) return o; // el marcador llama en cada fotograma: no se redibuja sin cambios
  encajados.set(o, estado);
  const real = letra(tam);
  o.setFontSize(real);
  if (o.width > ancho) o.setFontSize(Math.max(8, Math.floor((real * ancho) / o.width)));
  return o;
}
