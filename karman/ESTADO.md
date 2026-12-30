# Kármán: estado

Sin spoilers. Actualizado el 27 de diciembre de 2026. Para retomar en un chat nuevo: leer `karman-diseno/PROMPT.md` y `HISTORIA-SECRETA.md` (rama `claude/sleepy-feynman-hkvyy8`), después `DISENO.md`, `GUION.md` (cuenta la trama) y este archivo.

- Rama: `claude/peaceful-bell-6zlnva`. Link único: https://claude.ai/artifact/P4eBnwCNvLEPdRNYv9AQZD (se actualiza siempre el mismo; no se suben `*.md`, `herramientas/` ni `pruebas/`).

## Hecho

- **Historia:** prólogo y siete capítulos, con sus escenas en tierra y sus Reconstrucciones (`js/historia/`).
- **Modos:** escuela, vuelo libre, encargos del pueblo sin fin, encargo del día, carreras con fantasma, combate, bombardero, cohetes y armador de etapas.
- **Flota** en `js/modelos/` y `js/fisica/`, cada avión probado contra sus números.
- **Alrededor del vuelo:** decisión con costo, parte por radio, revisión con siete fallas que se pagan en el aire, taller con desgaste, pinturas, dibujos y parches, libreta, medallas, récords, repetición con cámaras, fotos, dial con ocho señales raras.
- **Controles** siempre a la vista, con opción de panel limpio. Fluidez: tecla M u opciones.

## Voces y créditos (ElevenLabs)

- 417 frases en `recursos/voces/*.mp3`, índice en `js/voces-audio.js`. Las que no están grabadas salen escritas.
- Gastados en total 8.957; quedan unos 476. Antes de gastar: decir cuánto y pedir permiso.

## Cómo se prueba

- `npm run prueba`: 46 comprobaciones de física contra datos reales (no usar `node --test pruebas/`).
- `window.karman`: `med.manual = true` frena el reloj y `simular(dt, dibujar)` avanza a mano. En ese modo `simular(…, true)` es lo que dibuja. `volar()` y `hangar()` tardan un momento de reloj real: esperar antes de la acción siguiente.
- `herramientas/mapa.mjs | mapa.py` (numpy, scipy, Pillow, fonttools): el mapa de pared cubre solo la zona de los cuatro puntos de salida, a propósito.

## Comprobado

- Las escenas se recorrieron con las voces puestas; saltar y salir vuelven al hangar; el paso entre capítulos funciona.
- Estrellarse en cada misión vuelve atrás o termina como corresponde.
- Con piloto automático se ganan las carreras, los cohetes y casi todo lo demás.

## Sin comprobar

- Un teléfono real: fluidez, temperatura y sonido por parlante. Acá se midió el cálculo con el procesador cuatro veces más lento: 5,4 ms de promedio, 11 ms en el 95 % de los cuadros, sin contar la placa gráfica.
- El piloto automático no ganó: escuela sin motor, combate de reactores, escolta y oleadas (no tienen final). El correo largo y el aterrizaje de noche se ganaron saliendo ya en la aproximación, no de punta a punta. Falta que las gane una persona.
- Escenas de la historia: no se probaron todas las formas de perder.

## Última pasada (informe de un jugador nuevo)

- Consejos de aterrizaje según el avión; llegar con el tren o la hélice rotos no vale en escuela ni encargos.
- Botón ×4 para tramos largos en vuelo libre y encargos; se corta solo cerca del objetivo, del piso o con una alarma.
- Visor hacia abajo en las fotos aéreas, salidas más cercanas, "qué sigue" al terminar, mejoras para comprar (solo vuelo libre y encargos).
- La cámara queda cerca en vuelo rasante, aviso de loma adelante, horizonte y terreno sin puntos ni manchas desde gran altura.
