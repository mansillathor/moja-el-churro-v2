import Phaser from 'phaser';
import { ALTO, ANCHO } from './config';

// La plaza de fondo y, por delante, azúcar cayendo en tres capas: da la sensación de avanzar
const CAPAS = [
  { n: 22, vel: 14, tam: 3, alfa: 0.45 },
  { n: 14, vel: 38, tam: 4, alfa: 0.6 },
  { n: 7, vel: 90, tam: 5.5, alfa: 0.75 },
];

export class Estrellas {
  velocidad = 1;
  private puntos: { o: Phaser.GameObjects.Rectangle; vel: number }[] = [];
  private plaza: Phaser.GameObjects.Image;

  constructor(s: Phaser.Scene) {
    // "fondo" es opcional, ver imagenes.ts
    this.plaza = s.add.image(0, 0, s.textures.exists('fondo') ? 'fondo' : 'plaza0').setOrigin(0).setDepth(-20);
    for (const c of CAPAS) {
      for (let i = 0; i < c.n; i++) {
        const o = s.add.rectangle(Math.random() * ANCHO, Math.random() * ALTO, c.tam, c.tam, 0xffffff, c.alfa).setRounded(c.tam / 2).setDepth(-10);
        this.puntos.push({ o, vel: c.vel });
      }
    }
  }

  lugar(n: number) { if (this.plaza.texture.key !== 'fondo') this.plaza.setTexture('plaza' + n); }

  update(dt: number) {
    for (const p of this.puntos) {
      p.o.y += p.vel * this.velocidad * dt;
      // A mucha velocidad los granos se estiran en líneas
      p.o.setScale(1, Math.max(1, (p.vel * (this.velocidad - 1)) / 60));
      if (p.o.y > ALTO + 20) { p.o.y = -20; p.o.x = Math.random() * ANCHO; }
    }
  }
}
