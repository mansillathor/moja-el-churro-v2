import { e, l, p, r, TINTA } from './svg';

// Los tres jefes. "abre" es la cara que se ve cuando se les puede hacer daño: tiene que distinguirse de lejos.
const CROMO = '#c3cede', CROMO2 = '#93a2b8', LOZA = '#fbf7ff', SOMBRA = '#dcd6e6', PIEL = '#f0b48c';
const ojo = (x: number, y: number, t: number, mira: number) => e(x, y, t, t, '#fff') + e(x + mira, y + t * .15, t * .5, t * .5, TINTA) + e(x + mira + t * .16, y - t * .08, t * .16, t * .16, '#fff');

/** La Cafetera: los manómetros son los ojos y la boca, la resistencia */
export const cafetera = (abre: boolean) => {
  let f = '';
  for (const x of [-46, 0, 46]) f += l(`M${x + 11} -78 q9 0 8 5 q-1 5 -9 4`, SOMBRA, 3.5) + p(`M${x - 13} -83 h26 q0 17 -9 17 h-8 q-9 0 -9 -17Z`, LOZA) + e(x, -82, 13, 2.6, '#6b3416');
  f += r(-72, -68, 144, 14, 7, CROMO) + r(-72, -61, 144, 7, 3.5, CROMO2);
  for (const d of [-1, 1]) f += l(`M${d * 80} -34 H${d * 87} V10 q0 8 ${-d * 4} 12`, CROMO2, 5) + e(d * 82, 24, 4.5, 4.5, TINTA);
  f += r(-76, 34, 13, 42, 5, CROMO2) + r(63, 34, 13, 42, 5, CROMO2);
  f += r(-82, -56, 164, 102, 24, '#e8432e') + p('M50 -56 H58 Q82 -56 82 -32 V22 Q82 46 58 46 H36 Q62 10 50 -56Z', '#b02c1a', .55) + l('M-68 -28 V12', '#ff8a72', 7, 'opacity=".8"') + r(-82, 36, 164, 10, 5, '#b02c1a', .5);
  for (const d of [-1, 1]) {
    f += e(d * 34, -14, 25, 25, CROMO2) + e(d * 34, -15, 23, 23, CROMO);
    f += abre ? e(d * 34, -14, 18, 18, '#fff6c8') + ojo(d * 34, -14, 16, -d * 4) + l(`M${d * 34 - 13} 2 A18 18 0 0 0 ${d * 34 + 13} 2`, '#ff8a1e', 4)
      : e(d * 34, -14, 18, 18, '#8e2416') + l(`M${d * 34 - 11} -11 Q${d * 34} -4 ${d * 34 + 11} -11`, TINTA, 4.5);
    f += l(abre ? `M${d * 56} -46 L${d * 14} -31` : `M${d * 56} -40 L${d * 14} -29`, TINTA, 8);
    f += r(d * 44 - 17, 46, 34, 9, 4, CROMO) + r(d * 44 - 12, 54, 24, 7, 3, CROMO2) + l(`M${d * 44 + d * 14} 57 H${d * 44 + d * 20}`, TINTA, 7);
    if (abre) f += l(`M${d * 44 - 5} 63 V73 M${d * 44 + 5} 63 V70`, '#6b3416', 4);
  }
  f += abre ? r(-36, 13, 72, 27, 13, TINTA) + r(-30, 19, 60, 17, 8.5, '#ff8a1e') + r(-19, 25, 38, 10, 5, '#ffe06a') + p('M-24 14 h12 l-6 8Z M12 14 h12 l-6 8Z', '#fff')
    : r(-32, 18, 64, 16, 8, TINTA) + [-20, -10, 0, 10, 20].map(x => l(`M${x} 23 V29`, CROMO, 4)).join('');
  return f + r(-80, 72, 160, 11, 5.5, CROMO) + r(-80, 78, 160, 5, 2.5, CROMO2);
};

/** El Azucarero: loza redonda con ribete azul */
export const azucarero = (abre: boolean) => {
  const AZUL = '#4a7fe0', AZUL2 = '#2f5cb4';
  let f = l('M-54 -8 Q-80 -6 -72 18 Q-66 34 -48 30', SOMBRA, 9) + l('M54 -8 Q80 -6 72 18 Q66 34 48 30', '#c4bcd4', 9) + r(-30, 58, 60, 16, 7, AZUL) + r(-30, 67, 60, 7, 3.5, AZUL2);
  f += p('M-58 -32 H58 Q70 20 40 52 Q20 68 0 68 Q-20 68 -40 52 Q-70 20 -58 -32Z', LOZA) + p('M36 -32 H58 Q70 20 40 52 Q20 68 0 68 Q46 40 36 -32Z', SOMBRA, .8) + l('M-49 -18 Q-54 8 -42 28', '#fff', 6);
  f += p('M-52 -36 Q-46 -66 0 -66 Q46 -66 52 -36Z', LOZA) + p('M22 -64 Q48 -58 52 -36 H32 Q34 -52 22 -64Z', SOMBRA, .8) + l('M-40 -45 Q-22 -57 0 -57 Q22 -57 40 -45', AZUL, 4) + r(-60, -39, 120, 10, 5, AZUL) + r(-60, -34, 120, 5, 2.5, AZUL2) + e(0, -67, 9, 8, AZUL) + e(-3, -70, 3, 2.5, '#a9c6ff');
  for (const x of [-34, -17, 0, 17, 34]) f += e(x, 57 - Math.abs(x) * .22, 3, 3, AZUL);
  for (const d of [-1, 1]) f += e(d * 40, 14, 8, 6, '#ff8aa0', .5) + (abre ? ojo(d * 21, 1, 13, -d * 3) : l(`M${d * 21 - 10} 3 Q${d * 21} 10 ${d * 21 + 10} 3`, TINTA, 5)) + l(`M${d * 40} -23 L${d * 9} -9`, TINTA, 7.5);
  return f + (abre ? p('M-23 21 Q0 13 23 21 Q24 46 0 46 Q-24 46 -23 21Z', TINTA) + e(0, 40, 12, 6, '#e8432e') + p('M-17 20 l5 9 l6 -10Z M17 20 l-5 9 l-6 -10Z', '#fff') : l('M-14 30 Q0 22 14 30', TINTA, 5));
};
export const sobre = r(-24, -12, 48, 24, 4, '#9aa8c4') + r(-22.5, -10.5, 45, 21, 3, '#ffffff') + r(-22.5, -10.5, 6, 21, 2, '#4a7fe0') + r(16.5, -10.5, 6, 21, 2, '#4a7fe0') + r(-10, -5, 20, 10, 3, '#e8432e') + e(-4, 0, 1.6, 1.6, '#fff') + e(1, 0, 1.6, 1.6, '#fff') + e(6, 0, 1.6, 1.6, '#fff');

/** El Inspector: cuelga de una barra y clausura con su sello gigante */
export const inspector = (abre: boolean) => {
  const AZ = '#33497f', piel = abre ? '#f47a5a' : PIEL, piel2 = abre ? '#d8583c' : '#dc9870';
  let f = p('M-34 -8 Q0 -20 34 -8 Q54 0 54 40 H-54 Q-54 0 -34 -8Z', LOZA) + p('M24 -11 Q54 -4 54 40 H28 Q36 14 24 -11Z', SOMBRA) + p('M-13 -14 L0 4 L13 -14Z', '#a9c6ff') + p('M-5 -6 H5 L8 22 L0 30 L-8 22Z', '#e8432e');
  f += l('M-17 -11 L-6 14 M17 -11 L6 14', SOMBRA, 3) + r(21, 10, 17, 17, 5, '#3db873') + l('M29.5 14 V23 M25 18.5 H34', '#fff', 3.6);
  f += l('M-46 6 Q-60 22 -46 36', LOZA, 15) + l('M46 6 Q60 22 46 36', SOMBRA, 15) + e(-43, 37, 9, 8, piel) + e(43, 37, 9, 8, piel);
  f += e(-28, -32, 6, 8, piel2) + e(28, -32, 6, 8, piel2) + p('M-28 -48 H28 Q31 -10 0 -9 Q-31 -10 -28 -48Z', piel);
  for (const d of [-1, 1]) f += r(d * 13 - 11, -43, 22, 17, 7, TINTA) + r(d * 13 - 8, -40, 16, 11, 4.5, abre ? '#fff' : '#bfe6f2') + (abre ? e(d * 13 - d, -34, 3.4, 3.4, TINTA) : l(`M${d * 13 - 4} -36 l4 -3`, '#fff', 2.5));
  f += l('M-3 -36 H3', TINTA, 3) + e(0, -26, 5, 4.5, piel2) + p('M0 -22 Q-8 -27 -19 -18 Q-9 -14 0 -18 Q9 -14 19 -18 Q8 -27 0 -22Z', '#8d8796');
  f += abre ? e(0, -14, 7, 4, TINTA) + p('M36 -52 q6 9 0 12 q-6 -3 0 -12Z M-37 -46 q6 9 0 12 q-6 -3 0 -12Z', '#5ab4ff') : l('M-5 -14 H5', TINTA, 3);
  f += p('M-31 -50 Q-42 -68 -20 -71 H20 Q42 -68 31 -50Z', AZ) + p('M12 -71 H20 Q42 -68 31 -50 H18 Q24 -62 12 -71Z', '#24365f') + p('M-34 -52 Q0 -60 34 -52 Q36 -45 30 -45 Q0 -51 -30 -45 Q-36 -45 -34 -52Z', '#1d2a4c') + e(0, -62, 6.5, 6.5, '#ffd24a');
  return f + r(-72, 42, 144, 18, 8, '#b5702c') + r(-72, 42, 144, 7, 3.5, '#d9954a') + r(-72, 57, 144, 15, 5, '#e8432e') + r(-72, 66, 144, 6, 3, '#a82a18')
    + [-48, -24, 0, 24, 48].map(x => e(x, 52, 3, 3, '#8a5220')).join('');
};
