# Kármán

Juego de aviones y cohetes para el teléfono: se juega de costado, con física real y todo en 3D. Se arma por etapas.

**Etapa 1 (esta): un P-51D Mustang que despega, vuela y aterriza.** Faltan los demás aviones, los cohetes, los combates y el bombardero.

## Jugar en la computadora

`npm run servir` y abrir la dirección que muestra. No hay nada que compilar.
Teclas: W/S motor, flechas arriba/abajo palanca, G tren, F/V flaps, espacio freno, R medio tonel, T media vuelta, C cámara, P pausa, M medidor de fluidez.

## Cómo está armado

- `js/fisica/`: el vuelo (240 pasos por segundo), la ficha del avión, el viento y la media vuelta automática. No sabe nada de gráficos.
- `js/mundo/`: cielo, terreno, nubes, pistas y humo. `relieve.js` es la única fuente de alturas y la usan los gráficos y la física.
- `js/modelos/`: el avión, hecho con código.
- `js/principal.js` une todo; `escena.js` dibuja; `controles.js`, `instrumentos.js`, `guia.js` y `sonido.js` hacen lo que dice su nombre.
- `recursos/`: imágenes generadas por `herramientas/hornear.py` (Python con numpy, scipy y pillow).
- `vendor/`: Three.js 0.187.0 (licencia MIT). Letras B612 y Sofia Sans (licencia OFL).

## Pruebas

`npm run prueba` compara la física con datos del avión real: pérdida, subida, velocidad máxima a dos alturas, planeo, techo, carrera de despegue y aterrizaje.
