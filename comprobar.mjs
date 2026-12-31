// Revisa la carpeta "personalizar" y explica en palabras normales lo que no encaja.
// Con --limpiar quita además los datos ocultos (autor, lugar, programa) de los PNG.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { propias } from './propias.mjs';
const raiz = fileURLToPath(new URL('.', import.meta.url)), P = raiz + 'personalizar/';
const nombres = JSON.parse(readFileSync(raiz + 'src/nombres.json', 'utf8'));
const errores = [], avisos = [];
const ver = d => readdirSync(P + d).filter(f => !f.startsWith('.') && !/^LEEME/i.test(f));
const lista = f => {
  const r = new Map();
  readFileSync(f, 'utf8').replace(/^\uFEFF/, '').split(/\r\n|\r|\n/).forEach((l, n) => {
    if (!l.trim() || /^\s*#/.test(l)) return;
    const i = l.indexOf('='), c = l.slice(0, i).trim();
    if (i < 1) { errores.push(`${f.split('/').pop()}, línea ${n + 1}: falta el signo = en «${l.trim().slice(0, 40)}»`); return; }
    if (r.has(c)) avisos.push(`${f.split('/').pop()}, línea ${n + 1}: «${c}» está repetido; vale el último`);
    r.set(c, l.slice(i + 1).trim());
  });
  return r;
};

const FIRMA = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const VALE = new Set([...Object.keys(nombres.imagenes), ...Object.keys(nombres.extras)]);
for (const f of ver('imagenes')) {
  const n = f.replace(/\.png$/i, '');
  if (n === f) { errores.push(`imagenes/${f}: tiene que ser un PNG. Ábrela en Vista Previa y usa Archivo > Exportar > PNG`); continue; }
  if (!VALE.has(n)) { errores.push(`imagenes/${f}: ese nombre no existe en el juego. Mira la lista en LEEME.txt`); continue; }
  const b = readFileSync(P + 'imagenes/' + f);
  if (!b.subarray(0, 8).equals(FIRMA)) { errores.push(`imagenes/${f}: por dentro no es un PNG, aunque se llame así. Expórtala como PNG`); continue; }
  const trozos = [FIRMA]; let quitado = false;
  for (let i = 8; i + 12 <= b.length;) {
    const fin = i + 12 + b.readUInt32BE(i), tipo = b.toString('latin1', i + 4, i + 8);
    if (['tEXt', 'zTXt', 'iTXt', 'eXIf', 'tIME'].includes(tipo)) quitado = true; else trozos.push(b.subarray(i, fin));
    if (tipo === 'IEND') break; // lo que venga detrás no es imagen
    i = fin;
  }
  if (quitado && process.argv.includes('--limpiar')) writeFileSync(P + 'imagenes/' + f, Buffer.concat(trozos));
}

const SONIDOS = new Set([...Object.keys(nombres.sonidos), ...Object.keys(nombres.musica)]), vistos = new Set();
for (const f of ver('sonidos')) {
  const n = f.replace(/\.(mp3|wav|m4a)$/i, '');
  if (n === f) { errores.push(`sonidos/${f}: tiene que ser MP3, WAV o M4A`); continue; }
  if (!SONIDOS.has(n)) { errores.push(`sonidos/${f}: ese nombre no existe en el juego. Mira la lista en LEEME.txt`); continue; }
  if (vistos.has(n)) errores.push(`sonidos/${f}: hay dos archivos para «${n}». Deja solo uno`);
  vistos.add(n);
  const mb = readFileSync(P + 'sonidos/' + f).length / 1e6;
  if (mb > 5) avisos.push(`sonidos/${f}: pesa ${mb.toFixed(1)} MB y tardará en cargar en el móvil. Mejor un MP3 de menos de 3 MB`);
}

const base = lista(raiz + 'src/textos-originales.txt'), textos = lista(P + 'textos.txt');
for (const [c, v] of textos) {
  if (!base.has(c)) { errores.push(`textos.txt: «${c}» no existe. Lo que va a la izquierda del = no se cambia`); continue; }
  const huecos = t => [...new Set(t.match(/\{\w+\}/g) ?? [])];
  for (const h of huecos(base.get(c))) if (!v.includes(h)) avisos.push(`textos.txt: a «${c}» le falta ${h}, así que ese dato no se verá`);
  for (const h of huecos(v)) if (!base.get(c).includes(h)) errores.push(`textos.txt: en «${c}» sobra ${h}`);
}
for (const [c, v] of lista(P + 'volumenes.txt')) {
  if (c !== 'musica' && !(c in nombres.sonidos)) errores.push(`volumenes.txt: «${c}» no existe`);
  else if (!/^\d+([.,]\d+)?$/.test(v)) errores.push(`volumenes.txt: «${c}» tiene que ser un número, sin nada más`);
}

for (const a of avisos) console.log(`  AVISO  ${a}`);
for (const e of errores) console.log(`  ERROR  ${e}`);
console.log(errores.length ? `\nHay ${errores.length} cosa(s) que arreglar.` : `Todo en orden: ${propias().length} imágenes cambiadas, ${vistos.size} sonidos tuyos y ${textos.size} textos.`);
process.exit(errores.length ? 1 : 0);
