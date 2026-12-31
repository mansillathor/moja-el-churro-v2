// Piezas para escribir dibujos SVG en corto
export const TINTA = '#3a1a1c';
export const p = (d: string, c: string, o = 1) => `<path d="${d}" fill="${c}" opacity="${o}"/>`;
export const e = (x: number, y: number, a: number, b: number, c: string, o = 1) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${c}" opacity="${o}"/>`;
export const r = (x: number, y: number, w: number, h: number, q: number, c: string, o = 1) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q}" fill="${c}" opacity="${o}"/>`;
export const l = (d: string, c: string, w: number, mas = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${mas}/>`;
export const g = (x: number, y: number, s: number, h: string, giro = 0) => `<g transform="translate(${x} ${y}) rotate(${giro}) scale(${s})">${h}</g>`;
