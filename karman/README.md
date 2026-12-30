# Kármán

Simulador de vuelo para el teléfono: se juega de costado y con los pulgares, con física real y todo en 3D. Aviones, combate, bombardero, portaaviones, aterrizajes, carreras, trabajos y cohetes. Qué está hecho y qué falta: `ESTADO.md`. Cómo se decide el aspecto: `DISENO.md`.

## Jugar en la computadora

`npm run servir` y abrir la dirección que muestra. No hay nada que compilar.

## Cómo está armado

- `js/fisica/`: el vuelo (240 pasos por segundo), las fichas de los catorce aviones, el viento y los cohetes. No sabe nada de gráficos.
- `js/modos.js`: la lista de todo lo que se puede jugar. Cada modo tiene fichas; cada ficha, opciones y una función `armar` que devuelve la misión.
- Misiones: `libre.js`, `batallas.js`, `bombardero.js`, `ataques.js`, `misiones.js` (trabajos, carreras y escuela), `aterrizajes.js`, `marina.js`, `cohetes.js`, `luna.js`.
- `js/mando.js`: los dedos. `js/tablero.js` y `js/panel.js`: relojes. `js/camara.js`: la cámara.
- `js/menu.js` y `js/taller.js`: el menú con el avión en vivo atrás, el taller y la bitácora.
- `js/mundo/`: cielo, terreno, nubes, pistas, barcos. `relieve.js` es la única fuente de alturas y la usan los gráficos y la física.
- `js/modelos/`: aviones, cohetes y Luna, hechos con código.
- `js/principal.js` une todo; `escena.js` dibuja.
- `recursos/`: texturas, voces y letras. `vendor/`: Three.js 0.187.0 (licencia MIT).

## Pruebas

`npm run prueba` compara la física con datos de los aviones reales, arma todas las misiones con sus opciones y comprueba que lo más difícil (posar la primera etapa, la torre, alunizar) se pueda ganar siguiendo las marcas.
