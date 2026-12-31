# Moja el churro v2

Requisito: Node.js 22 o superior.

    npm install      # instalar
    npm run dev      # jugar en local: http://localhost:5173
    npm run build    # compilar en dist/
    npm run preview  # probar la versión compilada

## Cambiar imágenes, textos y sonidos

Todo está en la carpeta `personalizar/`: ver `personalizar/LEEME.txt`. No hace falta tocar código.

## Código

- `src/config.ts`: valores de velocidad, calor, vidas y dificultad
- `src/controls.ts`: teclado, táctil (franja inferior: solo mover) y botón de martillazo
- `src/brasa.ts`: churrero, perol y animación de la espumadera
- `src/boss.ts`: los tres jefes: ataques y fases
- `src/diario.ts`: reto diario (la fecha decide la partida; no usa servidor)
- `src/azar.ts`: azar con semilla, para poder repetir una partida
- `src/logros.ts`: lista de logros (se guardan en cada navegador)
- `src/vibrar.ts`: patrones de vibración del móvil
- `src/eleccion.ts`: mejora permanente a elegir tras cada jefe
- `src/waves.ts`: formaciones de cada oleada
- `src/dibujos.ts`, `src/jefes-dibujos.ts`, `src/svg.ts`: dibujos vectoriales
- `src/alta.ts`, `src/letra.ts`: alta resolución y tamaño de la letra
- `src/textures.ts`: texturas de reserva, por si un dibujo no cargara
- `src/imagenes.ts`, `src/textos.ts`, `src/nombres.json`: leen la carpeta `personalizar`
- `propias.mjs`: detecta qué imágenes ha cambiado el usuario
- `comprobar.mjs`: revisa esa carpeta (`npm run comprobar`)
- `src/music.ts`: música original generada por código
- `src/audio.ts`: efectos de sonido sintetizados
- `src/records.ts`: tabla de mejores marcas con tres letras (se guarda en cada navegador)
- `src/scenes/`: intro, partida y tabla de marcas

Licencias de terceros (permiten uso comercial): Phaser (MIT), fuente Fredoka (SIL OFL 1.1).
Gráficos y sonidos: originales, creados con código.
    npm run unico    # generar moja-el-churro-v2.html, jugable con doble clic

## Licencia

Todos los derechos reservados: ver `LICENSE`. El código es visible, pero no se puede copiar, modificar ni redistribuir sin permiso.
