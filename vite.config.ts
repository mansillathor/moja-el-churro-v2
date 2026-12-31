import { defineConfig } from 'vite';
import { imagenesPropias } from './propias.mjs';

// base relativa: el mismo "dist" sirve para la web y, más adelante, para Capacitor
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [imagenesPropias()],
  build: {
    chunkSizeWarningLimit: 2000,
    // En el archivo único van dentro las imágenes y los sonidos (la fuente la mete unir.mjs)
    assetsInlineLimit: mode === 'unico' ? (f: string) => !/\.woff2?$/.test(f) : undefined,
  },
}));
