export type NewsItem = {
  id: number;
  category: string;
  title: string;
  summary: string;
  body: string;
  source: string;
  tone: string;
  icon: string;
};

export const categories = ['Todas', 'Actualidad', 'Cultura', 'Sociedad', 'Deporte', 'Entretenimiento'];

export const news: NewsItem[] = [
  { id: 1, category: 'Actualidad', title: 'La generación que ha aprendido a informarse en 10 minutos', summary: 'Nuevos hábitos, más preguntas y una forma distinta de entender lo que pasa.', body: 'Cada vez más jóvenes combinan titulares rápidos con formatos explicativos para hacerse una idea completa. No es solo velocidad: también es querer entender el porqué.', source: 'Redacción De Qué Va', tone: 'orange', icon: '✦' },
  { id: 2, category: 'Cultura', title: 'El regreso de las salas pequeñas que lo cambian todo', summary: 'Cine, música y teatro vuelven a encontrarse cerca de casa.', body: 'Las salas independientes están recuperando su sitio como puntos de encuentro. Programaciones valientes y entradas accesibles son parte de la fórmula.', source: 'Redacción De Qué Va', tone: 'pink', icon: '◒' },
  { id: 3, category: 'Sociedad', title: 'Compartir piso, compartir reglas: así conviven hoy', summary: 'Del excel de gastos a la nevera con nombre: la convivencia se reinventa.', body: 'La vida compartida ya no se organiza como antes. Nuevas herramientas y conversaciones más claras ayudan a repartir lo cotidiano.', source: 'Redacción De Qué Va', tone: 'blue', icon: '☻' },
  { id: 4, category: 'Deporte', title: 'Jugar por jugar vuelve a estar de moda', summary: 'Los clubes de barrio recuperan la diversión por encima del resultado.', body: 'En pistas y parques se extiende una idea sencilla: moverse, conocer gente y pasarlo bien también es competir.', source: 'Redacción De Qué Va', tone: 'purple', icon: '↗' },
  { id: 5, category: 'Entretenimiento', title: 'La playlist colectiva que une a toda una generación', summary: 'Cuando nadie elige solo una canción, aparecen historias inesperadas.', body: 'Las listas colaborativas se han convertido en diarios compartidos: cada canción cuenta dónde estabas y con quién.', source: 'Redacción De Qué Va', tone: 'lavender', icon: '♫' },
  { id: 6, category: 'Actualidad', title: 'Preguntar mejor para decidir mejor', summary: 'Cinco pistas para no quedarse solo con el primer titular.', body: 'Parar, comparar y preguntar. Tres gestos sencillos que mejoran nuestra relación con la información de cada día.', source: 'Redacción De Qué Va', tone: 'cream', icon: '?' },
];

export const episodes = [
  { title: 'Lo que tienes que saber hoy', description: 'La selección de temas para empezar el día con contexto.', date: 'Hoy · 08:30', duration: '18:24' },
  { title: '¿Por qué hablamos tanto de vivienda?', description: 'Una conversación cercana para entender un tema que nos toca a todos.', date: 'Ayer · 08:30', duration: '21:05' },
  { title: 'Cultura para salir de la burbuja', description: 'Ideas, planes y voces distintas para mirar más allá de lo de siempre.', date: 'Lun, 20 oct', duration: '16:42' },
];

export const forumTopics = [
  { title: '¿Qué noticia te gustaría que explicáramos?', author: 'Lucía M.', comments: 18, likes: 42 },
  { title: 'El mejor plan cultural low cost de tu ciudad', author: 'Adrián G.', comments: 9, likes: 31 },
  { title: '¿El deporte debería ocupar más espacio en clase?', author: 'Sara R.', comments: 24, likes: 57 },
];

export const teamPhotos: [string, string][] = [
  ['Amparo', '/images/team/Foto_Maria_del_Amparo.png'],
  ['Jorge', '/images/team/Foto_Jorge.jpeg'],
  ['José', '/images/team/Foto_Jose_Benito_%282%29.jpeg'],
  ['Nisamar', '/images/team/Foto_Nisamar.png'],
  ['Claudia', '/images/team/Foto_Claudia_%282%29.png'],
  ['Egea', '/images/team/Foto_Maria_Egea%20copy%202.jpeg'],
];

export const team = [
  ['Nisamar Rodríguez González', 'Actualidad'], ['Claudia Apolo Ruiz', 'Cultura'], ['José Benito González Cubo', 'Podcast'],
  ['María Egea Aguirre', 'Sociedad'], ['María del Amparo López González', 'Comunidad'], ['Jorge Marrero Martín', 'Deporte'],
];
