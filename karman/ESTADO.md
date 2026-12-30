# Kármán: estado

Actualizado el 30 de diciembre de 2026. Rama `claude/sleepy-feynman-hkvyy8`. No se suben al enlace `*.md`, `herramientas/`, `pruebas/` ni `package.json`.

## Hecho

- Sin modo historia. Nueve modos: vuelo libre (14 aviones), combate (11), bombardero (8), trabajos (7 en el tablón, de 9 clases), carreras (9), aterrizajes (15), portaaviones (7), cohetes (9) y escuela (8).
- Menú, controles, tablero, taller, bitácora y ajustes nuevos.
- Repetición con cámaras de cine y modo foto.

## Comprobado

- `npm run prueba`: física contra datos reales y todas las fichas con sus opciones.
- Con piloto automático se ganaron carreras, aterrizajes, bombardero, trabajos, cohetes y casi todo el combate y el portaaviones.
- Toques simulados con dos dedos a la vez en avión, cohete y Luna; menús, taller, ajustes, pausa, foto y repetición, en 844×390, 667×375 y con el teléfono parado.

## Sin comprobar

- Un teléfono real: fluidez, temperatura, sonido por parlante y cómo se sienten los mandos en la mano.
- De punta a punta con piloto automático: las oleadas (no tienen final) y volver a cubierta después de defender el portaaviones.
- El Tero 2 hasta el salar es ganable pero muy exigente.

## Para seguir

- `window.karman`: `med.manual = true` frena el reloj y `simular(dt, dibujar)` avanza a mano.
- Voces grabadas en `recursos/voces/`. Quedan unos 476 créditos de ElevenLabs: antes de gastar, decir cuánto y pedir permiso.
