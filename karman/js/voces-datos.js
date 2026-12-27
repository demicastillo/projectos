// Lo que se repite en vuelo. El audio grabado se busca por el texto exacto.
import AUDIO from './voces-audio.js';
export { AUDIO };
export const FRASES = {
  torre: {
    libre: 'Pampero, torre. Pista libre. Portate bien.', despegar: 'Autorizado a despegar, Pampero. Viento de frente, un lujo.', tren: 'Pampero, el tren. Te lo digo porque sé que no lo ibas a mirar.', lejos: 'Pampero, casi no te veo. Avisá si te vas a vivir para allá.', bajito: '¡Che, eso fue bajito! Se me volaron los papeles.', linda: 'Linda. Ni la sentí.', fuerte: 'Uh. Esa la sintieron en el pueblo.', nafta: 'Pampero, hacé cuentas con la nafta. Yo no bajo a empujar.', final: 'Te veo en final, Pampero. Pista tuya.', reves: 'Pampero, estás al revés. ¿Es a propósito?', mojada: 'Pista mojada, Pampero. Frená temprano.', aire: 'Al aire otra vez, está bien. Acá no te corre nadie.',
    recibido: 'Recibido. Lo anoto.', gracias: 'Llegó entero. Dice que gracias.', puntaje: 'Eso lo vio todo el pueblo.', bandido: '¡Atrás tuyo! ¡Atrás!', suerte: 'Volvé. Nada más te digo.',
  },
  meca: { fondo: 'Motor a fondo. Todo.', tira: 'Ahora. Tirá, suave.', guarda: 'Guardá el tren, que frena.', nivela: 'Nivelá. Escuchá cómo se calma.', minimo: 'Motor al mínimo. Dejalo que venga.', flaps: 'Los flaps, de a uno.', frena: 'Frená de a poco.', bueno: 'Bueno. Mañana, otra vez.' },
  mundo: { moscu: 'Говорит Москва.', rio: 'Rádio Nacional do Rio de Janeiro.', roma: 'Qui Roma.' },
};

// Lo que dicen los de afuera se oye en su idioma y se lee en castellano
export const SUB = {
  'Говорит Москва. Работают все радиостанции Советского Союза.': 'Aquí Moscú. Transmiten todas las radios de la Unión Soviética.',
  'Первый в мире космический корабль «Восток» с человеком на борту.': 'La primera nave espacial del mundo, la Vostok, con un hombre a bordo.',
  'Пилотом-космонавтом является гражданин Союза, лётчик, майор Гагарин Юрий Алексеевич.': 'La pilotea un ciudadano de la Unión, el aviador mayor Yuri Alekséievich Gagarin.',
  'Говорит Москва.': 'Aquí Moscú.', 'Rádio Nacional do Rio de Janeiro.': 'Radio Nacional de Río de Janeiro.', 'Qui Roma.': 'Aquí Roma.',
};
