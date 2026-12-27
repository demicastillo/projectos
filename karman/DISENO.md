# Kármán: diseño

Sin spoilers: se puede leer antes de jugar. La trama está en `GUION.md` (ese sí cuenta todo).

## Qué es

Juego de vuelo para el teléfono, acostado y con los dos pulgares. Se ve de costado: el avión se mueve en un plano y el mundo es 3D. Física real, Patagonia de ficción, 1961.

## Reglas de la casa

1. **El menú es el hangar.** Nada de formularios. Cada cosa se toca donde está: avión y pizarra (volar), libreta (progreso), mapa (de dónde salgo), banco (pintura y taller), radio (sonido, imagen, palanca).
2. **Todo papel es un papel.** La pizarra, la libreta, el mapa y el dial son lienzos pegados en la escena (`js/papeles.js`). Cada zona que se toca es también un botón escondido para teclado y lector de pantalla.
3. **En vuelo manda el paisaje.** Dos zonas invisibles para los pulgares, dos relojes chicos y botones que aparecen solo cuando sirven (freno en el piso, tren y flaps cuando la velocidad lo permite, maniobras con altura).
4. **Enseñar haciendo.** Frases de una línea, un pulgar fantasma que muestra el gesto y la voz del mecánico. Sin pantallas de instrucciones.
5. **Estrellarse no corta la partida.** El vuelo vuelve unos segundos atrás y aparece un consejo práctico.
6. **Todo vuelo deja algo.** Una hoja en la libreta con la línea del vuelo, los números, una anotación del mecánico y, si toca, un sello.
7. **Nada generado a la vista.** Sin ilustraciones ni retratos. A la gente se la conoce por la voz, la letra y los objetos.

## Cómo se ve

- Colores: verde de interior de avión `#6b7640`, esfera negra `#121817`, crema `#f1e9d3`, cartón `#d9c69a`, rojo Pampero `#b3200e`, ámbar `#f0b23a` solo para avisos.
- Letras: Allerta Stencil (plantilla) para nombres de cosas y botones; Special Elite (máquina de escribir) para datos; Sofia Sans Extra Condensed para avisos en vuelo; B612 para relojes; Architects Daughter para la imprenta del mecánico y la tiza; Homemade Apple para la otra letra. **Las dos letras a mano no se mezclan nunca.** Quién usa cada una está en el guion.
- Luz del hangar calculada de antemano con Blender en tres capas (cielo, sol, lámparas) que se mezclan según la hora: cuesta casi nada en el teléfono.

## Cómo suena

- El motor, el viento, la música y las estaciones se fabrican por código. Solo las voces son grabadas.
- Las voces se guardan limpias; el efecto de radio lo pone `js/radio.js`. Una misma frase no se repite antes de minuto y medio y nunca se encima con otra.
- La radio del hangar se gira a mano. Entre estación y estación hay estática y silbidos.

## Nitidez

La tecla "Imagen" de la radio tiene tres posiciones. **Automática:** arranca en la nitidez que ya andaba fluida y sube de a poco hasta la del teléfono si aguanta 60 cuadros. **Nítida:** la del teléfono desde el principio. **Fluida:** prioriza la velocidad.

## Etapas

1. Nitidez, paisaje, controles y hangar.
2. Capítulo 1 completo, con voces, revisión y primera Reconstrucción.
3. Combate y capítulo 2.
4. Carga y capítulo 3.
5. Reactores, bombardero y capítulo 4.
6. Cohetes y capítulo 5.
7. Capítulos 6 y 7.
8. Encargos sin fin y extras.
