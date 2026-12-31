import Phaser from 'phaser';
import '@fontsource/fredoka/latin-600.css';
import '@fontsource/fredoka/latin-700.css';
import { FUENTE } from './config';
import { cargarImagenes, ponerImagenes } from './imagenes';
import { T } from './textos';
import { PANTALLA, prepararPantalla, prepararTextos } from './alta';
import { cargarDibujos, ponerDibujos } from './dibujos';
import { crearTexturas } from './textures';
import { IntroScene } from './scenes/IntroScene';
import { GameScene } from './scenes/GameScene';
import { LogrosScene } from './scenes/LogrosScene';
import { RecordScene } from './scenes/RecordScene';
import { RetoScene } from './scenes/RetoScene';

// Genera los gráficos por código, pone encima los de "personalizar" y pasa a la intro
class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }
  create() {
    crearTexturas(this);
    ponerDibujos(this);
    ponerImagenes(this);
    this.scene.start('Intro');
  }
}

async function arrancar() {
  document.title = T('juego.nombre');
  await Promise.all([cargarImagenes(), cargarDibujos()]);
  prepararTextos();
  // Si la fuente no carga, el juego arranca igual con la de reserva
  try { await Promise.all([600, 700].map(p => document.fonts.load(`${p} 16px ${FUENTE}`, 'Añ9'))); } catch { /* fuente de reserva */ }

  const juego = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'juego',
    ...PANTALLA,
    backgroundColor: '#ffeed8',
    antialias: true,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: [BootScene, IntroScene, GameScene, RecordScene, LogrosScene, RetoScene],
  });
  juego.events.once('ready', () => prepararPantalla(juego));
  // Solo en desarrollo: acceso desde la consola para depurar
  if (import.meta.env.DEV) (window as unknown as { juego: Phaser.Game }).juego = juego;
}

void arrancar();
