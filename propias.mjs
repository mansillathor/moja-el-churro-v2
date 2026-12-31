// Qué imágenes de "personalizar/imagenes" ha cambiado el usuario: las que ya no son
// iguales a las exportadas (sus huellas están en src/originales.json).
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const raiz = fileURLToPath(new URL('.', import.meta.url));
export const DIR = raiz + 'personalizar/imagenes/';
export const huella = ruta => createHash('sha256').update(readFileSync(ruta)).digest('hex').slice(0, 16);
export function propias() {
  const originales = JSON.parse(readFileSync(raiz + 'src/originales.json', 'utf8'));
  return readdirSync(DIR).filter(f => /^[^.].*\.png$/i.test(f) && huella(DIR + f) !== originales[f.replace(/\.png$/i, '')]);
}

/** Para Vite: el juego solo lleva dentro las imágenes cambiadas; las demás ya las dibuja él */
export function imagenesPropias() {
  const V = '\0virtual:imagenes';
  return {
    name: 'imagenes-propias',
    resolveId: id => (id === 'virtual:imagenes' ? V : undefined),
    load(id) {
      if (id !== V) return;
      const fs = propias();
      return fs.map((f, i) => `import i${i} from ${JSON.stringify(DIR + f + '?url')};`).join('\n')
        + `\nexport default {${fs.map((f, i) => `${JSON.stringify(f.replace(/\.png$/i, ''))}: i${i}`).join(', ')}};`;
    },
    configureServer(s) {
      s.watcher.add(DIR);
      let espera;
      s.watcher.on('all', (_, f) => {
        if (!f.startsWith(DIR)) return;
        clearTimeout(espera); // al copiar varias, una sola recarga
        espera = setTimeout(() => {
          const m = s.moduleGraph.getModuleById(V);
          if (m) s.moduleGraph.invalidateModule(m);
          s.ws.send({ type: 'full-reload' });
        }, 200);
      });
    },
  };
}
