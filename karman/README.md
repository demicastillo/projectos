# Kármán

Juego de aviones y cohetes para el teléfono: se juega de costado, con física real y todo en 3D. Se arma por etapas.

Hoy: el hangar, un P-51D Mustang, dos pistas, cinco horas del día, lluvia y nieve. Qué está hecho y qué sigue: `ESTADO.md`. Cómo se decide el aspecto: `DISENO.md`. (`GUION.md` cuenta la trama completa: no abrir si se va a jugar.)

## Jugar en la computadora

`npm run servir` y abrir la dirección que muestra. No hay nada que compilar.
Teclas: W/S motor, flechas arriba/abajo palanca, G tren, F/V flaps, espacio freno, R medio tonel, T media vuelta, C cámara, P pausa, M medidor de fluidez.

## Cómo está armado

- `js/fisica/`: el vuelo (240 pasos por segundo), la ficha del avión, el viento y la media vuelta automática. No sabe nada de gráficos.
- `js/mundo/`: cielo, terreno, nubes, pistas y humo. `relieve.js` es la única fuente de alturas y la usan los gráficos y la física.
- `js/modelos/`: el avión, hecho con código.
- `js/hangar.js` dibuja el hangar, `papeles.js` las hojas que se tocan, `bitacora.js` guarda los vuelos y `radio.js` maneja voces y estaciones.
- `js/principal.js` une todo; `escena.js` dibuja; `controles.js`, `instrumentos.js`, `guia.js` y `sonido.js` hacen lo que dice su nombre.
- `recursos/`: imágenes generadas por lo que hay en `herramientas/` (Python con numpy, scipy, pillow y, para el hangar, bpy) y voces.
- `vendor/`: Three.js 0.187.0 (licencia MIT). Letras en `recursos/fuentes/`, con sus licencias al lado.

## Pruebas

`npm run prueba` compara la física con datos del avión real: pérdida, subida, velocidad máxima a dos alturas, planeo, techo, carrera de despegue y aterrizaje.
