# Kármán: estado

Sin spoilers. Actualizado el 27 de diciembre de 2026. Para retomar en un chat nuevo: leer `karman-diseno/PROMPT.md` y `HISTORIA-SECRETA.md` (rama `claude/sleepy-feynman-hkvyy8`), después `DISENO.md`, `GUION.md` (cuenta la trama) y este archivo.

- Rama: `claude/peaceful-bell-6zlnva`. Link único: https://claude.ai/artifact/P4eBnwCNvLEPdRNYv9AQZD (se actualiza siempre el mismo; no se publican `GUION.md`, `herramientas/` ni `pruebas/`).

## Hecho

**Etapa 1: nitidez, paisaje, controles y hangar.** Terminada, a la espera de la opinión del dueño.

- Hangar en 3D como menú, con pizarra, libreta, mapa, banco de pintura y radio.
- Paisaje: árboles modelados, nubes con volumen, piso con detalle, lluvia, nieve, cinco horas del día, aeródromo con gente y vehículos, segunda pista de pasto a 24 km.
- Controles nuevos: dos zonas invisibles, relojes chicos, botones que aparecen cuando sirven.
- Nitidez hasta la nativa del teléfono, con opción.
- Voces de la torre (12 frases), del mecánico (8) y tres estaciones extranjeras.
- Choque: el vuelo vuelve atrás entre 7 y 40 segundos.
- Primer vuelo: unos cuatro minutos, probado con piloto prolijo, novato y uno que se pasa de la pista (el instructor da otra vuelta). Sin un aterrizaje hecho, "Volar" sale directo a ese vuelo.
- Después de aterrizar, el primer botón propone el sello que falta (`RETOS` en `js/principal.js`).
- El medidor de fluidez se prende con la tecla M (solo con teclado).
- Libreta: una hoja por vuelo (últimos 40), nueve sellos, totales.
- El **primer vuelo terminado** se guarda entero en el teléfono (`karman-primero`) y no se pisa nunca. No tocar esa clave. Si el instructor dio otra vuelta, `saltos` dice en qué muestra cambió de lugar.

## Voces y créditos (ElevenLabs)

- Gastados en total: 569 de los 600 aprobados. Antes de gastar más hay que decir cuánto y pedir permiso.
- Los cortes están en `js/voces-datos.js` (segundo donde empieza, cuánto dura, subtítulo) y el sonido en `recursos/voces/`.

## Cómo se prueba

- `npm run prueba`: 18 comprobaciones de física contra datos del P-51D real.
- En el navegador, `window.karman` deja manejar todo desde afuera (`med.manual = true` frena el reloj y `simular(dt)` avanza a mano). Sirve para pilotos automáticos y capturas.
- `herramientas/hangar.py` (necesita `bpy`) arma el hangar y calcula su luz; `herramientas/mapa.mjs` + `mapa.py` dibujan el mapa a partir del relieve: **si cambia `relieve.js`, hay que volver a correrlos.**

## Datos con fuente

- P-51D: ficha y pruebas en `js/fisica/p51d.js`.
- Freno en pista mojada y nevada: FAA AC 150/5200-30D y tabla de coeficientes de frenado de la AC 25-32 (0,16 a 0,20 con nieve apretada).

## Sigue

Etapa 2: capítulo 1 completo. Antes de grabar: costo de las voces, permiso y muestra corta por personaje sin arruinar nada.

## Pendiente o sin comprobar

- El sonido se midió (volumen, sin saturación) pero no lo escuchó nadie en un teléfono.
- Los cuadros por segundo en un teléfono real no se midieron acá: se mide el tiempo de cálculo con el procesador cuatro veces más lento.
