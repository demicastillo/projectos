# Pulpo a la Luna

Juego de acción vertical para el teléfono, de un solo dedo: arrastrás, soltás y el pulpo sale disparado. En el aire el tiempo se frena mientras apuntás. Ramón, un pez abisal, sube detrás.

HTML, CSS y JavaScript sin dependencias ni paso de compilación. Para probarlo:

    python3 -m http.server 8000

| Archivo | Qué tiene |
| --- | --- |
| `js/data.js` | Zonas, mutaciones, misiones, ropero y textos: casi todo el ajuste de contenido se hace acá |
| `js/world.js` | Generador por semilla (tramos armados a mano) y comportamiento de los bichos |
| `js/game.js` | Física, reglas, cámara, bucle principal |
| `js/art.js` | Todo el dibujo en canvas |
| `js/audio.js` | Música con filtro submarino y efectos |
| `js/ui.js` | Portada, marcador, paneles, tienda y misiones |
| `js/save.js` | Guardado en el dispositivo y, si está disponible, en la nube privada del jugador |

Con `#dev` en la URL queda expuesto `window.__g` para pruebas automáticas.

La música y los efectos grabados se generaron con ElevenLabs; el resto de los sonidos se sintetiza en el momento.
