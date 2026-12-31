import Phaser from 'phaser';
import { ALTO, ANCHO } from './config';
import { letra } from './letra';

// El juego piensa en 540x960, pero se pinta al doble para que se vea nítido.
export const RES = 2;   // resolución de la pantalla
const DETALLE = 4;      // resolución de los dibujos (la portada y el chocolatazo los amplían)

/** Lienzo de alta resolución que para el juego mide w x h: no cambia posiciones ni colisiones */
export function lienzoAlto(s: Phaser.Scene, clave: string, w: number, h: number, pinta: (c: CanvasRenderingContext2D) => void, detalle = DETALLE) {
  if (s.textures.exists(clave)) s.textures.remove(clave);
  const t = s.textures.createCanvas(clave, Math.round(w * detalle), Math.round(h * detalle));
  if (!t) return;
  const c = t.getContext();
  c.save(); c.scale(detalle, detalle); pinta(c); c.restore();
  t.refresh();
  // Las coordenadas de la textura ya están calculadas: aquí solo cambia el tamaño con que se coloca
  const f = t.get();
  f.width = f.cutWidth = w; f.height = f.cutHeight = h;
  f.halfWidth = f.centerX = w / 2; f.halfHeight = f.centerY = h / 2;
  const d = (f as unknown as { data: { sourceSize: { w: number; h: number } } }).data;
  d.sourceSize.w = w; d.sourceSize.h = h;
}

/** Llamar antes de crear el juego: textos nítidos, con borde claro para leerse sobre cualquier fondo */
export function prepararTextos() {
  const f = Phaser.GameObjects.GameObjectFactory.prototype, original = f.text;
  f.text = function (this: Phaser.GameObjects.GameObjectFactory, x: number, y: number, t: string | string[], e: Phaser.Types.GameObjects.Text.TextStyle = {}) {
    const tam = letra(parseFloat(String(e.fontSize ?? 16)));
    return original.call(this, x, y, t, {
      stroke: '#fff6e8', strokeThickness: 4, fontStyle: '600', resolution: RES, ...e,
      fontSize: `${tam}px`, lineSpacing: Math.max(0, (Number(e.lineSpacing) || 0) - 10),
    });
  } as typeof original;
}

/** Cámaras y dedo: por dentro todo sigue en 540x960 */
export function prepararPantalla(juego: Phaser.Game) {
  const e = juego.scale, x = e.transformX.bind(e), y = e.transformY.bind(e), xy = e.transformXY.bind(e);
  e.transformX = p => x(p) / RES;
  e.transformY = p => y(p) / RES;
  e.transformXY = (px, py, o) => { const r = xy(px, py, o); r.x /= RES; r.y /= RES; return r; };
  for (const s of juego.scene.scenes) s.sys.events.on('create', () => s.cameras.main.setOrigin(0, 0).setZoom(RES));
}
export const PANTALLA = { width: ANCHO * RES, height: ALTO * RES };
