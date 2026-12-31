import Phaser from 'phaser';
import URLS from 'virtual:imagenes';
import { lienzoAlto } from './alta';
import { colorDestello } from './dibujos';
import nombres from './nombres.json';

// Imágenes cambiadas en la carpeta "personalizar" (ver propias.mjs). Las demás las dibuja el juego
const cargadas = new Map<string, HTMLImageElement>();

export async function cargarImagenes() {
  await Promise.all(Object.entries(URLS).map(async ([nombre, url]) => {
    const img = new Image();
    // Con onload y no con decode(), que se queda esperando en las pestañas de fondo
    try { await new Promise((si, no) => { img.onload = si; img.onerror = no; img.src = url; }); cargadas.set(nombre, img); }
    catch { console.warn(`No se puede leer la imagen "${nombre}": se usa el dibujo original`); }
  }));
}

// Se ajusta al hueco sin deformarla, para no cambiar el tamaño de los blancos. "cubrir" la recorta en vez de dejar bordes
function pintar(c: CanvasRenderingContext2D, img: HTMLImageElement, cubrir: boolean) {
  const { width: w, height: h } = c.canvas, e = Math[cubrir ? 'max' : 'min'](w / img.width, h / img.height);
  const an = Math.round(img.width * e), al = Math.round(img.height * e);
  c.clearRect(0, 0, w, h);
  c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
  c.drawImage(img, Math.round((w - an) / 2), Math.round((h - al) / 2), an, al);
}

/** Llamar después de crear las texturas originales */
export function ponerImagenes(s: Phaser.Scene) {
  for (const [nombre, clave] of Object.entries(nombres.imagenes)) {
    const img = cargadas.get(nombre), t = s.textures.get(clave);
    if (!img || !(t instanceof Phaser.Textures.CanvasTexture)) continue;
    pintar(t.getContext(), img, clave === 'fundicion');
    t.refresh();
    // Destello al recibir un golpe: su silueta. Los jefes solo lo usan con la postura de ataque
    const b = s.textures.exists(clave + '_b') && !s.textures.exists(clave + '_abierta') ? clave + '_b' : clave.endsWith('_abierta') ? clave.replace('_abierta', '_b') : '';
    const silueta = b && s.textures.get(b);
    if (!(silueta instanceof Phaser.Textures.CanvasTexture)) continue;
    const c = silueta.getContext(), { width: w, height: h } = c.canvas;
    pintar(c, img, false);
    c.globalCompositeOperation = 'source-in'; c.fillStyle = colorDestello(b.slice(0, -2)); c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'source-over';
    silueta.refresh();
  }
  // Opcionales: un fondo para todas las pantallas y un título de una sola pieza
  for (const [nombre, [w, h]] of Object.entries(nombres.extras)) {
    const img = cargadas.get(nombre);
    if (img) lienzoAlto(s, nombre, w, h, c => { c.setTransform(1, 0, 0, 1, 0, 0); pintar(c, img, nombre === 'fondo'); }, 2);
  }
}
