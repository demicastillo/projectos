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
  'Cinquenta no Pampero!': '¡Cincuenta al Pampero!',
  'Kármán, aqui o correio. Kármán? Lu?': 'Kármán, acá el correo. ¿Kármán? ¿Lu?',
  'Lu, não tô vendo nada. Nada. Nem a asa.': 'Lu, no veo nada. Nada. Ni el ala.',
  'Subindo.': 'Subiendo.',
  'Tá. Subindo. Tô subindo.': 'Sí. Subiendo. Estoy subiendo.',
  'Nivelado. Eu acho.': 'Derecho. Creo.',
  'Reto. Tá.': 'Derecho. Bien.',
  'Descendo. Tem certeza?': 'Bajando. ¿Seguro?',
  'Descendo.': 'Bajando.',
  'Devagarinho. Tá.': 'Despacito. Bien.',
  'Só um pouquinho. Tá.': 'Un poquito nomás. Bien.',
  'Trem embaixo. Três luzinhas verdes. Que coisa linda, luz.': 'Tren abajo. Tres lucecitas verdes. Qué cosa linda, la luz.',
  'Agora? …Tá. "Minha jangada vai sair pro mar…"': '¿Ahora? …Bueno. «Mi jangada va a salir al mar…»',
  '"Vou trabalhar, meu bem querer…"': '«Voy a trabajar, amor mío…»',
  'Meu altímetro parou nos quinhentos. Congelou. Quanto eu tô, Lu?': 'El altímetro se clavó en quinientos. Se congeló. ¿A cuánto estoy, Lu?',
  'Você não é a Lu. Quem é? …Pampero? Ai, meu Deus.': 'Vos no sos Lu. ¿Quién es? …¿Pampero? Ay, Dios mío.',
  'Eu tô com medo. Não conta pra ela.': 'Tengo miedo. No se lo cuentes a ella.',
  'Falta alguma coisa? Eu sinto que falta alguma coisa.': '¿Falta algo? Siento que falta algo.',
  'Árvore! Eu vi uma árvore!': '¡Un árbol! ¡Vi un árbol!',
  'Passei! Eu passei por cima! Ouvi os cachorros!': '¡Pasé! ¡Pasé por arriba! ¡Oí los perros!',
  'Tô no chão. …Tô no chão.': 'Estoy en el piso. …Estoy en el piso.',
  'Que chão feio. Eu amo esse chão.': 'Qué piso feo. Amo este piso.',
  '…Quebrei o avião. O braço também. Mas tô aqui. Tô falando, né?': '…Rompí el avión. El brazo también. Pero acá estoy. Estoy hablando, ¿no?',
  'Ele canta pior que eu.': 'Él canta peor que yo.',
  'Ela canta pior que eu.': 'Ella canta peor que yo.',
  'Foi só o braço. O esquerdo. Eu assino com o outro.': 'Fue solo el brazo. El izquierdo. Firmo con el otro.',
  'Eu não tive medo, tá? Pergunta.': 'Yo no tuve miedo, ¿eh? Preguntale.',
};
