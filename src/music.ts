import { crearSala, motor, musicaArchivo } from './audio';

// Música original de la v2, generada al vuelo: lo-fi en la portada, house con aire
// latino en la partida, ritmo roto en los eventos y electrónica oscura con los jefes.
export type Modo = 'calma' | 'combate' | 'evento' | 'jefe';

/** [paso del compás 0-15, nota, duración en pasos] */
type Nota = [number, number, number];
interface Tema { bajos: number[]; acordes: number[][]; melodia: Nota[][] }

const TEMAS: Record<Modo, Tema> = {
  calma: { // Fa maj9, Mi m7, Re m9, Sol 13
    bajos: [41, 40, 38, 43, 41, 40, 38, 36],
    acordes: [[57, 60, 64, 67], [55, 59, 62, 67], [53, 57, 60, 64], [53, 57, 59, 64], [57, 60, 64, 67], [55, 59, 62, 67], [53, 57, 60, 64], [52, 55, 59, 62]],
    melodia: [
      [[4, 76, 2], [6, 79, 2], [8, 84, 5]], [[2, 83, 2], [4, 79, 6]], [[4, 77, 2], [6, 76, 2], [8, 72, 3], [12, 74, 4]], [[4, 71, 6]],
      [[4, 76, 2], [6, 79, 2], [8, 84, 3], [11, 86, 5]], [[2, 83, 2], [4, 79, 3], [8, 76, 6]], [[4, 77, 3], [7, 76, 3], [10, 72, 4]], [[0, 67, 3], [4, 71, 3], [8, 72, 7]],
    ],
  },
  combate: { // Fa, Sol, La m, Do... con estribillo sincopado
    bajos: [41, 43, 45, 48, 41, 43, 45, 45],
    acordes: [[60, 64, 65, 69], [59, 62, 67, 69], [60, 64, 67, 69], [60, 64, 67, 71], [60, 64, 65, 69], [59, 62, 67, 69], [60, 64, 67, 69], [59, 64, 67, 69]],
    melodia: [
      [[0, 76, 2], [3, 76, 2], [6, 79, 2], [8, 81, 3], [12, 79, 2], [14, 76, 2]], [[0, 74, 2], [3, 74, 2], [6, 76, 2], [8, 79, 4]],
      [[0, 72, 2], [3, 72, 2], [6, 74, 2], [8, 76, 3], [12, 74, 2], [14, 72, 2]], [[0, 74, 3], [4, 72, 2], [6, 69, 2], [8, 67, 5]],
      [[0, 76, 2], [3, 76, 2], [6, 79, 2], [8, 81, 3], [12, 84, 3]], [[0, 83, 2], [3, 81, 2], [6, 79, 2], [8, 74, 4], [14, 76, 2]],
      [[0, 81, 3], [4, 79, 2], [6, 76, 2], [8, 74, 2], [10, 72, 2], [12, 74, 3]], [[0, 69, 5], [10, 67, 2], [12, 69, 3]],
    ],
  },
  evento: { // Re m, Si b, Sol m, La
    bajos: [38, 34, 43, 45],
    acordes: [[62, 65, 69, 72], [62, 65, 70, 74], [62, 65, 67, 70], [61, 64, 67, 69]],
    melodia: [[[0, 81, 2], [4, 77, 2], [7, 74, 3], [12, 76, 2], [14, 77, 2]], [[0, 74, 5], [8, 70, 2], [10, 74, 2], [12, 77, 3]], [[0, 79, 2], [4, 74, 2], [7, 70, 3], [12, 72, 2], [14, 74, 2]], [[0, 73, 3], [4, 76, 3], [8, 79, 3], [12, 81, 4]]],
  },
  jefe: { // La m, Fa, Re m, Mi: tensión de vuelta y vuelta
    bajos: [33, 33, 41, 41, 38, 38, 40, 40],
    acordes: [[57, 60, 64], [57, 60, 64], [57, 60, 65], [57, 60, 65], [57, 62, 65], [57, 62, 65], [56, 59, 64], [56, 59, 62]],
    melodia: [
      [[0, 69, 2], [3, 72, 2], [6, 71, 2], [8, 69, 2], [11, 64, 3]], [[0, 69, 2], [3, 72, 2], [6, 76, 5]], [[0, 77, 2], [3, 76, 2], [6, 72, 2], [8, 69, 5]], [[4, 72, 2], [6, 71, 2], [8, 69, 2], [12, 65, 3]],
      [[0, 74, 2], [3, 77, 2], [6, 76, 2], [8, 74, 2], [11, 69, 3]], [[0, 74, 2], [3, 77, 2], [6, 81, 5]], [[0, 80, 2], [3, 76, 2], [6, 74, 2], [8, 71, 5]], [[0, 68, 2], [4, 71, 2], [8, 74, 2], [12, 76, 4]],
    ],
  },
};

const hz = (n: number) => 440 * 2 ** ((n - 69) / 12);
let modo: Modo = 'calma', tempo = 92, paso = 0, siguiente = 0, reloj: number | undefined;

// ---------- Mesa de mezclas: se crea una por tema, para que al cambiar se funda la anterior ----------
interface Mesa { todo: GainNode; bombeo: GainNode; eco: GainNode; retardo: DelayNode }
let mesa: Mesa | null = null;
let sala: ConvolverNode | null = null, soplo: AudioBuffer | null = null;

function abrirMesa(c: AudioContext, salida: AudioNode): Mesa {
  if (!sala) sala = crearSala(c, 1.8);
  const g = (v: number) => { const n = c.createGain(); n.gain.value = v; return n; };
  const todo = g(1), bombeo = g(1), eco = g(0.32), vuelta = g(0.34), retardo = c.createDelay(1);
  retardo.delayTime.value = 45 / tempo; // corchea con puntillo
  bombeo.connect(todo); eco.connect(sala); sala.connect(todo);
  retardo.connect(vuelta).connect(retardo); vuelta.connect(todo); vuelta.connect(eco);
  todo.connect(salida);
  return { todo, bombeo, eco, retardo };
}
function cerrarMesa(dura: number) {
  const c = motor.ctx, m = mesa;
  mesa = null;
  if (!m) return;
  const cortar = () => { m.todo.disconnect(); m.eco.disconnect(); sala?.disconnect(m.todo); };
  if (!c) { cortar(); return; }
  m.todo.gain.setTargetAtTime(0, c.currentTime, dura / 4);
  window.setTimeout(cortar, dura * 1000 + 100);
}

// ---------- Instrumentos ----------
interface Voz { tipo?: OscillatorType; f: number; t: number; dur: number; vol: number; entra?: number; corte?: number; hasta?: number; q?: number; desafina?: number; a: AudioNode[] }
function voz(c: AudioContext, v: Voz) {
  const g = c.createGain(), fin = v.t + v.dur;
  g.gain.setValueAtTime(0.0001, v.t);
  g.gain.exponentialRampToValueAtTime(v.vol, v.t + (v.entra ?? 0.005));
  g.gain.exponentialRampToValueAtTime(0.0004, fin);
  let destino: AudioNode = g;
  if (v.corte) {
    const q = c.createBiquadFilter();
    q.type = 'lowpass'; q.Q.value = v.q ?? 1; q.frequency.setValueAtTime(v.corte, v.t);
    if (v.hasta) q.frequency.exponentialRampToValueAtTime(v.hasta, v.t + v.dur * 0.7);
    q.connect(g); destino = q;
  }
  for (const d of v.desafina ? [-v.desafina, v.desafina] : [0]) {
    const o = c.createOscillator();
    o.type = v.tipo ?? 'sine'; o.frequency.value = v.f; o.detune.value = d;
    o.connect(destino); o.start(v.t); o.stop(fin);
  }
  for (const n of v.a) g.connect(n);
}

function golpeRuido(c: AudioContext, t: number, dur: number, vol: number, tipo: BiquadFilterType, corte: number, a: AudioNode[], q = 0.8) {
  if (!soplo) {
    soplo = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = soplo.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = soplo; f.type = tipo; f.frequency.value = corte; f.Q.value = q;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
  s.connect(f).connect(g); for (const n of a) g.connect(n);
  s.start(t, Math.random() * 0.4, dur);
}

function instrumentos(c: AudioContext, m: Mesa) {
  return {
    // El bombo aparta un instante a los demás: ese "respirar" de la música de baile
    bombo(t: number, vol: number, hondo = 0.75) {
      const o = c.createOscillator(), g = c.createGain();
      o.frequency.setValueAtTime(165, t); o.frequency.exponentialRampToValueAtTime(46, t + 0.11);
      g.gain.setValueAtTime(vol, t); g.gain.setValueAtTime(vol, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.3);
      o.connect(g).connect(m.todo); o.start(t); o.stop(t + 0.3);
      golpeRuido(c, t, 0.012, vol * 0.3, 'highpass', 2500, [m.todo]);
      const b = m.bombeo.gain;
      b.setValueAtTime(1 - hondo * 0.8, t); b.linearRampToValueAtTime(1, t + 0.22);
    },
    palmada(t: number, vol: number) { for (const d of [0, 0.011, 0.023]) golpeRuido(c, t + d, d > 0.02 ? 0.16 : 0.02, vol, 'bandpass', 1500, [m.todo, m.eco], 0.9); },
    caja(t: number, vol: number) { golpeRuido(c, t, 0.15, vol, 'highpass', 1500, [m.todo, m.eco]); voz(c, { f: 190, t, dur: 0.12, vol: vol * 0.9, a: [m.todo] }); },
    aro(t: number, vol: number) { voz(c, { tipo: 'triangle', f: 1650, t, dur: 0.035, vol, entra: 0.001, a: [m.todo, m.eco] }); },
    plato(t: number, vol: number, abierto = false) { golpeRuido(c, t, abierto ? 0.16 : 0.04, vol, 'highpass', 8200, [m.todo]); },
    bajo(n: number, t: number, dur: number, vol: number, brillo = 650) {
      voz(c, { f: hz(n), t, dur, vol, a: [m.bombeo] });
      voz(c, { tipo: 'sawtooth', f: hz(n), t, dur: dur * 0.9, vol: vol * 0.42, corte: brillo, hasta: 160, q: 3, a: [m.bombeo] });
    },
    // Piano eléctrico: seno cálido con un ataque de campana
    piano(n: number, t: number, dur: number, vol: number) {
      voz(c, { f: hz(n), t, dur, vol, desafina: 4, a: [m.bombeo, m.eco] });
      voz(c, { tipo: 'triangle', f: hz(n + 12), t, dur: dur * 0.4, vol: vol * 0.22, a: [m.bombeo] });
    },
    colchon(n: number, t: number, dur: number, vol: number, corte: number) { voz(c, { tipo: 'sawtooth', f: hz(n), t, dur, vol, entra: dur * 0.3, corte, desafina: 9, a: [m.bombeo, m.eco] }); },
    // Pulsación de sintetizador
    punteo(n: number, t: number, dur: number, vol: number, corte = 3000) { voz(c, { tipo: 'sawtooth', f: hz(n), t, dur, vol, corte, hasta: 350, q: 2, desafina: 7, a: [m.bombeo, m.eco, m.retardo] }); },
    // Voz principal: redonda, con marimba en el ataque
    solo(n: number, t: number, dur: number, vol: number) {
      voz(c, { tipo: 'triangle', f: hz(n), t, dur: dur + 0.12, vol, desafina: 5, corte: 3600, a: [m.todo, m.eco, m.retardo] });
      voz(c, { f: hz(n + 24), t, dur: 0.07, vol: vol * 0.35, entra: 0.002, a: [m.todo] });
    },
    marimba(n: number, t: number, vol: number) { voz(c, { f: hz(n), t, dur: 0.32, vol, entra: 0.002, a: [m.todo, m.eco, m.retardo] }); voz(c, { f: hz(n + 24), t, dur: 0.07, vol: vol * 0.3, entra: 0.002, a: [m.todo] }); },
  };
}

// ---------- Arreglos: qué suena en cada semicorchea ----------
function tocar(c: AudioContext, m: Mesa, p: number, t: number) {
  const i = instrumentos(c, m), tema = TEMAS[modo], s = p % 16, total = Math.floor(p / 16), n = tema.bajos.length;
  const k = total % n, vuelta = Math.floor(total / n), bajo = tema.bajos[k], acorde = tema.acordes[k], pulso = 15 / tempo;
  const melodia = (f: (nota: number, dur: number) => void) => { for (const [cuando, nota, dura] of tema.melodia[k]) if (cuando === s) f(nota, dura * pulso); };
  const en = (...pasos: number[]) => pasos.includes(s);

  if (modo === 'calma') {
    const lento = t + (s % 2 ? pulso * 0.24 : 0); // con balanceo
    if (en(0, 10)) i.bombo(lento, 0.42, 0.35);
    if (en(4, 12)) i.caja(lento, 0.1);
    if (s % 2 === 0 || en(7, 15)) i.plato(lento, s % 4 === 2 ? 0.05 : 0.025);
    if (en(0)) acorde.forEach((a, j) => i.piano(a, lento + j * 0.012, pulso * 9, 0.075));
    if (en(7, 10)) acorde.slice(1).forEach(a => i.piano(a, lento, pulso * 4, 0.045));
    if (en(0)) i.bajo(bajo, lento, pulso * 6, 0.26, 380);
    if (en(7, 10)) i.bajo(s === 7 ? bajo + 12 : bajo + 7, lento, pulso * 2.5, 0.17, 380);
    if (vuelta % 3 !== 2) melodia((q, d) => i.piano(q, lento, d + 0.35, 0.085));
    return;
  }

  if (modo === 'combate') {
    // Cuatro vueltas: estribillo, estribillo con segunda voz, respiro con arpegio y vuelta arriba
    const parte = vuelta % 4, respiro = parte === 2, aire = respiro && k < 4;
    if (s % 4 === 0 && !aire) i.bombo(t, 0.62);
    if (en(4, 12) && !aire) i.palmada(t, 0.2);
    if (s % 4 === 2) i.plato(t, aire ? 0.05 : 0.09, !aire);
    if (s % 2 === 1) i.plato(t, 0.03);
    if (en(3, 6, 10, 13)) i.aro(t, 0.055); // clave
    if (en(0, 3, 6, 10, 14)) i.bajo(en(6, 14) ? bajo + 12 : bajo, t, pulso * 1.7, aire ? 0.2 : 0.3, aire ? 400 : 800);
    if (en(2, 5, 8, 11)) acorde.forEach(a => i.punteo(a, t, pulso * 1.8, 0.024, 2200));
    if (s === 0) acorde.slice(0, 3).forEach(a => i.colchon(a, t, pulso * 17, respiro ? 0.03 : 0.016, respiro ? 1500 : 900));
    if (respiro) { if (s % 2 === 0) i.marimba(acorde[(s / 2) % acorde.length] + (s >= 8 ? 24 : 12), t, 0.075); }
    else melodia((q, d) => { i.solo(q, t, d, 0.085); if (parte !== 0) i.marimba(q - 12, t, 0.06); });
    if (k === n - 1 && s >= 12) i.palmada(t, 0.06 + (s - 12) * 0.04);
    return;
  }

  if (modo === 'evento') { // ritmo roto y arpegio que no para
    if (en(0, 6, 10)) i.bombo(t, 0.6);
    if (en(4, 12)) i.caja(t, 0.24);
    if (en(7, 9, 15)) i.caja(t, 0.06);
    i.plato(t, s % 2 ? 0.03 : 0.065);
    if (en(0, 6, 10)) i.bajo(bajo, t, pulso * (s === 0 ? 5 : 3), 0.32, 900);
    i.punteo(acorde[[0, 2, 1, 3, 2, 1, 3, 2][s % 8]] + (s >= 8 ? 12 : 0), t, pulso * 1.3, 0.04, 1500 + 1300 * Math.sin((p / 64) * Math.PI) ** 2);
    if (vuelta % 2) melodia((q, d) => i.solo(q, t, d, 0.08));
    return;
  }

  // Jefe: bajo en corcheas, bombo a negras y melodía tensa
  if (s % 4 === 0) i.bombo(t, 0.66, 0.85);
  if (en(4, 12)) { i.palmada(t, 0.17); i.caja(t, 0.12); }
  if (s % 2 === 0) i.plato(t, s % 4 === 2 ? 0.08 : 0.035);
  if (s % 2 === 0 || en(7, 15)) i.bajo(bajo + (en(6, 14) ? 12 : 0), t, pulso * 1.5, 0.3, 500 + (total % 4) * 250);
  if (en(0, 3, 6)) acorde.forEach(a => i.punteo(a, t, pulso * 2.2, 0.036, 1800));
  if (s === 0 && k % 2 === 0) acorde.forEach(a => i.colchon(a - 12, t, pulso * 33, 0.022, 700));
  if (vuelta % 3 !== 2) melodia((q, d) => { i.solo(q, t, d, 0.09); i.punteo(q - 12, t, d, 0.03, 2600); });
  else if (s % 2 === 0) i.punteo(acorde[(s / 2) % 3] + 12, t, pulso * 1.6, 0.045, 2600);
  if (k === n - 1 && s >= 8) i.caja(t, 0.05 + (s - 8) * 0.018);
}

export const musica = {
  iniciar(m: Modo, bpm = 92) {
    if (m !== modo) { paso = 0; cerrarMesa(0.5); } // cada tema empieza por el principio
    modo = m; tempo = bpm;
    if (mesa) mesa.retardo.delayTime.value = 45 / tempo;
    if (reloj !== undefined) return;
    siguiente = 0;
    reloj = window.setInterval(() => {
      const c = motor.ctx, salida = motor.salida;
      if (!c || !salida) return;
      if (musicaArchivo.poner(modo)) { if (mesa) cerrarMesa(0.3); return; }
      mesa ??= abrirMesa(c, salida);
      if (siguiente < c.currentTime) siguiente = c.currentTime + 0.05;
      while (siguiente < c.currentTime + 0.2) { tocar(c, mesa, paso++, siguiente); siguiente += 15 / tempo; }
    }, 60);
  },
  parar() { window.clearInterval(reloj); reloj = undefined; paso = 0; cerrarMesa(0.3); musicaArchivo.quitar(); },
};
