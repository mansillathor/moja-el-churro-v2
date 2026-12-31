import type Phaser from 'phaser';
import { lienzoAlto } from './alta';
import { FUENTE } from './config';
import { azucarero, cafetera, inspector, sobre } from './jefes-dibujos';
import { e, g, l, p, r, TINTA } from './svg';

// Dibujos de la v2: vectores planos, de colores claros y sin contorno.
const CHOCO = '#6b3416', LOZA = '#fbf7ff', SOMBRA = '#dcd6e6', ROJO = '#e8432e', PIEL = '#f0b48c', MASA = '#ffd28a', DORADO = '#d98a34';

// Cara enfadada común a los enemigos
const cara = (y: number, s = 1) => g(0, y, s, e(-11, 0, 7.5, 7.5, '#fff') + e(11, 0, 7.5, 7.5, '#fff') + e(-9, 1.5, 3.8, 3.8, TINTA) + e(9, 1.5, 3.8, 3.8, TINTA)
  + l('M-20 -10 L-5 -4', TINTA, 4.5) + l('M20 -10 L5 -4', TINTA, 4.5) + p('M-8 13 Q0 7 8 13 Q0 17 -8 13Z', TINTA));

const asa = (d: string) => l(d, SOMBRA, 9);
const taza = asa('M28 -10 Q50 -12 45 8 Q41 20 22 18') + e(0, 32, 36, 6, '#c9c0d8') + p('M-32 -22 L32 -22 Q34 30 12 32 L-12 32 Q-34 30 -32 -22Z', LOZA)
  + p('M20 -22 L32 -22 Q34 30 12 32 L4 32 Q24 22 20 -22Z', SOMBRA, .7) + e(0, -22, 32, 9, CHOCO) + p('M-30 -18 Q-26 4 -21 -10 Q-18 -18 -12 -13 Z', CHOCO) + e(-8, -24, 12, 3, '#b8703c', .8) + cara(4);
const cucharilla = r(-5, -46, 10, 56, 5, '#8c9ab0') + r(-5, -46, 4, 56, 2, '#b4c0d2') + e(0, 22, 24, 25, '#a9b6ca') + e(-3, 19, 18, 19, '#d3dcea') + cara(20, .78);
const saco = p('M-14 -24 Q-46 -8 -36 26 Q-30 38 0 37 Q30 38 36 26 Q46 -8 14 -24Z', '#c98a4a') + p('M14 -24 Q46 -8 36 26 Q30 38 4 37 Q34 20 8 -24Z', '#a86c34', .55)
  + p('M-18 -42 Q0 -34 18 -42 L12 -24 L-12 -24Z', '#b87a3e') + r(-16, -29, 32, 9, 4, ROJO) + cara(4);
const pan = p('M-44 10 Q-46 -26 0 -28 Q46 -26 44 10 Q42 28 0 28 Q-42 28 -44 10Z', '#a8642c') + p('M-40 6 Q-40 -22 0 -24 Q40 -22 40 6 Q30 16 0 16 Q-30 16 -40 6Z', '#c88240')
  + l('M-24 -18 L-16 -8 M-4 -22 L2 -11 M16 -20 L23 -9', '#f0c080', 5) + cara(6);
const bote = r(-24, -38, 48, 14, 6, '#8c9ab0') + r(-24, -38, 48, 6, 3, '#b4c0d2') + [-12, -4, 4, 12].map(x => e(x, -34, 1.8, 1.8, '#56617a')).join('')
  + p('M-28 -25 L28 -25 L32 30 Q32 38 24 38 L-24 38 Q-32 38 -32 30Z', '#bfe6f2') + p('M-28 -8 Q-10 -16 4 -8 Q18 0 30 -8 L32 30 Q32 38 24 38 L-24 38 Q-32 38 -32 30Z', '#ffffff') + p('M18 -25 L28 -25 L32 30 Q32 38 24 38 L16 38 Q24 20 18 -25Z', '#9fc4d6', .5) + cara(12);
const mosca = `<g opacity=".85">${e(-16, -11, 15, 8, '#8fc6ea')}${e(16, -11, 15, 8, '#8fc6ea')}</g>` + e(0, 3, 17, 14, '#5b4a78') + e(-6, 0, 5.5, 5.5, '#fff') + e(6, 0, 5.5, 5.5, '#fff') + e(-5, 1, 2.8, 2.8, TINTA) + e(5, 1, 2.8, 2.8, TINTA) + l('M-4 10 Q0 7 4 10', '#fff', 2);
const terron = (a: string, b: string, c: string) => p('M-30 -14 L-4 -30 L30 -18 L6 0Z', a) + p('M-30 -14 L6 0 L6 32 L-28 16Z', b) + p('M6 0 L30 -18 L28 14 L6 32Z', c) + g(-12, 10, .72, cara(0)) + [[-14, -14], [2, -20], [12, -12]].map(([x, y]) => e(x, y, 2, 2, '#fff', .9)).join('');
const gota = p('M0 -22 Q20 2 16 12 Q12 24 0 24 Q-12 24 -16 12 Q-20 2 0 -22Z', '#fff6e8') + p('M0 -15 Q14 4 11.5 11 Q9 19 0 19 Q-9 19 -11.5 11 Q-14 4 0 -15Z', CHOCO) + e(-4, 9, 3, 5, '#b8703c');

const L = 'M-9 25 C-6 8 13 0 11 -13 C9 -27 -9 -27 -11 -13 C-13 0 6 8 9 25';
const churro = (borde: string, masa: string, luz: string) => l(L, borde, 13) + l(L, masa, 8) + l(L, luz, 2.6, 'stroke-dasharray="1 7"');
const cono = (vacia = false) => p('M-17 -8 L17 -8 L3 24 Q0 27 -3 24Z', vacia ? '#c4b4a8' : ROJO) + p('M-13 -4 L-4 -4 L-1 18Z', '#fff', vacia ? .35 : .85);
const racion = (k: number) => l(`M-9 -4 L${-12 - k} ${-24 - k}`, DORADO, 8) + l(`M0 -4 L${1 + k} ${-28 + k}`, DORADO, 8) + l(`M9 -4 L${13 + k} ${-22 - k}`, DORADO, 8)
  + l(`M-9 -6 L${-12 - k} ${-24 - k} M0 -6 L${1 + k} ${-28 + k} M9 -6 L${13 + k} ${-22 - k}`, MASA, 3) + cono();
const jarra = asa('M20 -12 Q44 -12 38 8 Q34 20 18 18') + p('M-24 -26 L-30 -32 L22 -26 L26 26 Q26 32 18 32 L-18 32 Q-26 32 -26 26Z', LOZA) + p('M14 -26 L22 -26 L26 26 Q26 32 18 32 L10 32 Q18 10 14 -26Z', SOMBRA, .8)
  + e(-1, -26, 22, 6, CHOCO) + p('M-23 -24 Q-22 14 -14 6 Q-10 -6 -4 0 Q2 10 6 -6 Q10 -14 21 -24Z', CHOCO);

// ---------- El churrero: cuerpo, perol, churros en el aceite y mano, cada uno en su pieza ----------
const cuerpo = p('M-30 92 L-34 124 L-6 124 L-4 92Z M30 92 L34 124 L6 124 L4 92Z', '#3b3560') + p('M-46 18 Q-72 32 -66 66 Q-62 80 -46 74 L-40 40Z', '#e9e2f2')
  + p('M-46 14 Q0 -4 46 14 Q58 60 46 104 L-46 104 Q-58 60 -46 14Z', '#ffffff') + p('M-26 12 L26 12 L30 44 Q42 80 36 106 L-36 106 Q-42 80 -30 44Z', ROJO)
  + p('M-22 8 Q0 24 22 8 L14 24 L0 18 L-14 24Z', '#ffd24a') + e(-40, -26, 8, 11, '#e09c74') + e(40, -26, 8, 11, '#e09c74') + p('M-39 -48 Q-44 12 0 14 Q44 12 39 -48Z', PIEL)
  + e(-25, -10, 7, 7, '#ff7a6a', .45) + e(25, -10, 7, 7, '#ff7a6a', .45) + e(-14, -26, 8, 9, '#fff') + e(14, -26, 8, 9, '#fff') + e(-12, -27, 4.6, 4.6, TINTA) + e(16, -27, 4.6, 4.6, TINTA) + e(-10.5, -29, 1.6, 1.6, '#fff') + e(17.5, -29, 1.6, 1.6, '#fff')
  + l('M-25 -40 Q-15 -46 -5 -39', TINTA, 6) + l('M25 -42 Q15 -48 6 -41', TINTA, 6) + p('M0 -8 Q-10 -14 -20 -6 Q-28 0 -33 -5 Q-28 11 -12 7 Q-4 5 0 0 Q4 5 12 7 Q28 11 33 -5 Q28 0 20 -6 Q10 -14 0 -8Z', '#4a2418') + e(0, -14, 8, 6.5, '#e28e6c')
  + p('M-36 -50 Q-62 -62 -52 -84 Q-42 -102 -22 -94 Q-8 -112 12 -98 Q34 -108 48 -86 Q58 -64 36 -50Z', '#ffffff') + p('M20 -100 Q38 -104 48 -86 Q58 -64 36 -50 L18 -50 Q38 -70 20 -100Z', '#e4dcee') + r(-40, -60, 80, 18, 8, '#f3eef9');
const mano = p('M-14 8 Q-16 -14 0 -22 Q16 -14 14 8 Q0 18 -14 8Z', '#e9e2f2') + r(-5, -84, 10, 72, 5, '#76819a') + e(0, -104, 30, 26, '#aeb9cc') + e(-3, -107, 24, 20, '#d3dcea')
  + [[-12, -112], [0, -116], [12, -112], [-14, -100], [0, -102], [14, -100], [-7, -90], [7, -90]].map(([x, y]) => e(x, y, 3.6, 3.6, '#5b637a')).join('') + e(0, -20, 14, 13, PIEL);
const perol = [-44, -15, 15, 44].map((x, i) => p(`M${x - 13} 128 Q${x - 18} 108 ${x} ${i % 2 ? 90 : 96} Q${x + 18} 108 ${x + 13} 128Z`, '#ff8a1e') + p(`M${x - 6} 128 Q${x - 8} 116 ${x} 110 Q${x + 8} 116 ${x + 6} 128Z`, '#ffe06a')).join('')
  + l('M-92 66 Q-112 60 -106 82', '#7a3a1c', 9) + l('M92 66 Q112 60 106 82', '#7a3a1c', 9) + p('M-94 60 L94 60 Q88 112 40 116 L-40 116 Q-88 112 -94 60Z', '#d9772e') + p('M60 60 L94 60 Q88 112 40 116 L10 116 Q58 104 60 60Z', '#b85a20', .6)
  + e(0, 60, 95, 14, '#a84e1a') + e(0, 61, 84, 9, '#ffc23a') + [[-60, 60], [-2, 64], [62, 62], [30, 66]].map(([x, y]) => e(x, y, 3.5, 3.5, '#fff3b0')).join('');
const friendo = l('M-46 60 L-10 57', DORADO, 10) + l('M-46 59 L-10 56', MASA, 4) + l('M8 62 L50 58', DORADO, 10) + l('M8 61 L50 57', MASA, 4);

// ---------- Mejoras: chapa blanca con aro de color ----------
const chapa = (c: string, dentro: string) => e(0, 2, 40, 40, TINTA, .16) + e(0, 0, 40, 40, c) + e(0, 0, 33, 33, '#fffaf2') + dentro;
const MEJORA: Record<string, string> = {
  abanico: chapa('#f2a900', [-34, 0, 34].map(a => g(Math.sin(a * Math.PI / 180) * 15, 6 - Math.cos(a * Math.PI / 180) * 9, .62, churro('#a8541a', '#f0ac50', '#fff'), a)).join('')),
  fuelle: chapa('#1f9bd0', p('M0 -24 Q20 0 17 9 Q13 22 0 22 Q-13 22 -17 9 Q-20 0 0 -24Z', '#ffc23a') + p('M-9 6 Q-8 15 0 16', 'none') + l('M-8 7 Q-7 14 0 15', '#fff', 4)),
  perfora: chapa('#9a5be0', g(0, 0, .85, churro('#6a2fb0', '#c79bf5', '#fff'))),
  temple: chapa('#6f86a8', g(0, 4, 1, racion(0))),
  martillo: chapa('#e8632e', g(-3, 0, .66, jarra)),
};

/** Dibujos sueltos: qué trozo del plano se ve (x, y, ancho, alto) y a qué escala se pinta */
const PIEZAS: Record<string, [string, number, number, number, number, number]> = {
  brote: [taza, -53, -33, 106, 74, .68], aguja: [cucharilla, -27, -48, 54, 98, .5], saco: [saco, -44, -45, 88, 85, .68], costra: [pan, -47, -31, 94, 62, .62],
  vaina: [bote, -35, -40, 70, 80, .66], larva: [mosca, -33, -22, 66, 42, .6], escoria: [terron('#ffffff', '#e4e9f2', '#b9c3d6'), -33, -33, 66, 68, .6], mena: [terron('#fff0a8', '#ffcf3a', '#e09a10'), -33, -33, 66, 68, .66],
  espora: [gota, -19, -25, 38, 52, .5],
  chispa: [churro('#a8541a', '#f6b455', '#fff3d0'), -20, -33, 40, 66, .52], chispa_roja: [churro('#c4200e', '#ff8a2a', '#fff3a0'), -20, -33, 40, 66, .52], chispa_perfora: [churro('#6a2fb0', '#c79bf5', '#ffffff'), -20, -33, 40, 66, .52],
  jarra: [jarra, -33, -35, 78, 70, .6], racion_1: [racion(0), -24, -34, 48, 60, .5], racion_2: [racion(2), -24, -34, 48, 60, .5], racion_vacia: [cono(true), -24, -34, 48, 60, .5],
  brasa: [cuerpo, -72, -108, 144, 236, .42], yunque: [perol, -114, 44, 228, 84, .42], lingote: [friendo, -56, 48, 112, 20, .42], martillo: [mano, -33, -133, 66, 153, .42],
  matriz: [cafetera(false), -92, -87, 184, 174, 1], matriz_abierta: [cafetera(true), -92, -87, 184, 174, 1],
  geoda: [azucarero(false), -78, -76, 156, 152, 1], geoda_abierta: [azucarero(true), -78, -76, 156, 152, 1], esquirla: [sobre, -25, -13, 50, 26, 1],
  prensa: [inspector(false), -72, -72, 144, 144, 1], prensa_abierta: [inspector(true), -72, -72, 144, 144, 1],
  ...Object.fromEntries(Object.entries(MEJORA).map(([k, d]) => ['m_' + k, [d, -43, -43, 86, 88, .54]])),
};

// ---------- La plaza, con otra luz tras cada jefe ----------
const LUCES = [
  { cielo: ['#ffeed8', '#ffd0ac'], casas: ['#8fd0cf', '#74bfc2'], sol: '#ffffff', luz: '#fff1dc' },   // plaza de día
  { cielo: ['#ffe0ea', '#ffb9b4'], casas: ['#b7a4e0', '#a08cd2'], sol: '#fff3c8', luz: '#fff0c0' },   // verbena
  { cielo: ['#e2e2ff', '#c3c8f6'], casas: ['#8fa2de', '#7a8dd0'], sol: '#ffffff', luz: '#ffe9a0' },   // madrugada
  { cielo: ['#eefadd', '#c9ecc0'], casas: ['#f0b184', '#e59c70'], sol: '#fffbe0', luz: '#fff3dc' },   // resaca
];
const BANDERINES = ['#ff5c5c', '#ffc93a', '#4ac98a', '#5ab4ff', '#ff8ac8'];
function plaza({ cielo, casas, sol, luz }: (typeof LUCES)[number]) {
  let f = `<defs><linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${cielo[0]}"/><stop offset=".85" stop-color="${cielo[1]}"/></linearGradient></defs><rect width="540" height="960" fill="url(#c)"/>` + e(415, 250, 92, 92, sol, .5);
  for (const [x, y, s] of [[60, 250, 1], [330, 170, .8], [250, 430, .9]]) f += g(x, y, s, p('M0 0 q8 -26 34 -20 q18 -24 40 -4 q30 -2 26 24Z', '#fff', .7));
  ([[0, 640, 110], [110, 600, 96], [206, 660, 120], [326, 590, 104], [430, 630, 110]] as const).forEach(([x, y, w], i) => {
    f += p(`M${x} 850 V${y} L${x + w / 2} ${y - 34} L${x + w} ${y} V850Z`, casas[i % 2]);
    for (let k = 0; k < 2; k++) for (let q = 0; q < 3; q++) f += r(x + 20 + k * (w - 62), y + 22 + q * 58, 22, 32, 11, luz, (i + k + q) % 3 ? .7 : .35);
  });
  f += r(0, 846, 540, 114, 0, '#fff3e0') + r(0, 846, 540, 5, 0, '#4a2418', .12); // suelo: se ve en los menús
  f += l('M-10 168 Q135 222 270 168 Q405 222 550 168', '#b86a4a', 2.5, 'opacity=".7"');
  for (let i = 0; i < 12; i++) { const u = ((i + .5) / 6) % 1, x = (i + .5) * 45, y = 168 + 2 * u * (1 - u) * 54; f += p(`M${x - 12} ${y} h24 l-12 23Z`, BANDERINES[i % 5], .8); }
  return f;
}
const mostrador = (() => {
  let f = r(0, 0, 540, 126, 0, ROJO);
  for (let x = 0; x < 540; x += 60) f += r(x, 12, 30, 114, 0, '#fff', .13);
  return f + r(0, 0, 540, 12, 0, '#fff3e0') + r(0, 12, 540, 4, 0, '#b02c1a', .5);
})();

// ---------- Carga ----------
const imagenes = new Map<string, HTMLImageElement>();
const cargar = (clave: string, dentro: string, x: number, y: number, w: number, h: number, px: number) => new Promise<void>(ok => {
  const i = new Image();
  i.onload = () => { imagenes.set(clave, i); ok(); };
  i.onerror = () => { console.warn(`No se puede dibujar "${clave}"`); ok(); };
  i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${Math.round(w * px)}" height="${Math.round(h * px)}">${dentro}</svg>`);
});
export const LUGARES = LUCES.length;
export const cargarDibujos = () => Promise.all([
  ...Object.entries(PIEZAS).map(([k, [d, x, y, w, h, s]]) => cargar(k, d, x, y, w, h, s * 4)),
  ...LUCES.map((c, i) => cargar('plaza' + i, plaza(c), 0, 0, 540, 960, 2)),
  cargar('fundicion', mostrador, 0, 0, 540, 126, 2),
]);

/** Sobre fondo claro el destello es rojo, salvo en los jefes que ya son de color */
export const colorDestello = (clave: string) => (['matriz', 'prensa'].includes(clave) ? '#ffffff' : '#ff6a4a');
const CON_DESTELLO = ['matriz', 'geoda', 'prensa', 'esquirla', 'brote', 'aguja', 'saco', 'costra', 'vaina', 'larva', 'escoria', 'mena'];

/** Sustituye los dibujos de píxeles por los de la v2 */
export function ponerDibujos(s: Phaser.Scene) {
  for (const [k, [, , , w, h, esc]] of Object.entries(PIEZAS)) {
    const i = imagenes.get(k); if (!i) continue;
    const an = Math.round(w * esc), al = Math.round(h * esc);
    lienzoAlto(s, k, an, al, c => c.drawImage(i, 0, 0, an, al));
    if (CON_DESTELLO.includes(k)) lienzoAlto(s, k + '_b', an, al, c => {
      c.drawImage(i, 0, 0, an, al); c.globalCompositeOperation = 'source-in'; c.fillStyle = colorDestello(k); c.fillRect(0, 0, an, al);
    });
  }
  for (let n = 0; n < LUGARES; n++) { const i = imagenes.get('plaza' + n); if (i) lienzoAlto(s, 'plaza' + n, 540, 960, c => c.drawImage(i, 0, 0, 540, 960), 2); }
  const m = imagenes.get('fundicion'); if (m) lienzoAlto(s, 'fundicion', 540, 126, c => c.drawImage(m, 0, 0, 540, 126), 2);
  lienzoAlto(s, 'px', 6, 6, c => { c.fillStyle = '#fff'; c.beginPath(); c.arc(3, 3, 3, 0, 7); c.fill(); });

  // Título: letra redonda y gruesa con relieve; CHURRO lleva masa dorada y azúcar
  const rotulo = (clave: string, t: string, w: number, h: number, tam: number, cara: string, canto: string, azucar = false) => lienzoAlto(s, clave, w, h, c => {
    c.font = `700 ${tam}px ${FUENTE}`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round';
    const mide = c.measureText(t), k = Math.min(1, (w - 18) / mide.width), y = (h + mide.actualBoundingBoxAscent - mide.actualBoundingBoxDescent) / 2 - 4;
    c.translate(w / 2, 0); c.scale(k, 1);
    const en = (dy: number, col: string, borde: number) => { c.fillStyle = c.strokeStyle = col; c.lineWidth = borde; if (borde) c.strokeText(t, 0, y + dy); c.fillText(t, 0, y + dy); };
    en(6, canto, 12); en(0, '#ffffff', 12); en(0, cara, 0);
    if (!azucar) return;
    c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(255,255,255,.95)';
    let q = 7;
    const azar = () => (q = (q * 16807) % 2147483647) / 2147483647; // siempre los mismos granos
    for (let n = 0; n < 420; n++) { c.beginPath(); c.arc((azar() - .5) * 500, 16 + azar() * (h - 40), .9 + azar() * 1.1, 0, 7); c.fill(); }
  });
  rotulo('letra_M', 'M', 118, 124, 112, '#6b3416', '#3f1c0c'); rotulo('letra_O', 'O', 112, 124, 112, '#6b3416', '#3f1c0c');
  rotulo('letra_J', 'J', 88, 124, 112, '#6b3416', '#3f1c0c'); rotulo('letra_A', 'A', 108, 124, 112, '#6b3416', '#3f1c0c');
  rotulo('letra_EL', 'el', 90, 74, 60, '#e8432e', '#a82a18');
  rotulo('letra_CHURRO', 'CHURRO', 510, 138, 122, '#f2a23a', '#a8541a', true);
}
