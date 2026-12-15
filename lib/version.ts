// Historial de versiones de la app. Añade una entrada nueva ARRIBA del todo
// cada vez que despliegues una mejora — `APP_VERSION` se calcula siempre a
// partir de la primera entrada, así que no hace falta tocar nada más. El
// pop-up de novedades (components/VersionPopup.tsx) usa este mismo listado
// para mostrar, a cada usuario, lo que ha cambiado desde la última vez que
// entró.
export type Cambio =
  | string
  | {
      texto: string;
      // Se pinta como una etiqueta destacada al lado del texto, p.ej.
      // "Sugerencia de un usuario" — para dar crédito a de dónde vino la idea.
      origen: string;
    };

export type EntradaVersion = {
  version: string;
  fecha: string; // YYYY-MM-DD
  cambios: Cambio[];
  // Marca un hito — /novedades y el pop-up dibujan una línea divisoria justo
  // encima de esta entrada para separarla visualmente de las anteriores.
  hito?: boolean;
};

export const HISTORIAL_VERSIONES: EntradaVersion[] = [
  {
    version: "2.9.7",
    fecha: "2026-12-15",
    cambios: [
      "El resultado de un partido se ve en verde (ganado), rojo (perdido) o gris (empate) en todos los sitios donde sale — antes solo pasaba en Calendario.",
    ],
  },
  {
    version: "2.9.6",
    fecha: "2026-12-14",
    cambios: [
      "Corregida la etiqueta \"Primera versión\" que separaba las versiones grandes en Novedades — salía igual en las cuatro, ahora dice \"Hito\".",
    ],
  },
  {
    version: "2.9.5",
    fecha: "2026-12-14",
    cambios: [
      "Ya no se puede votar a Jugador Essenzal / ¡Vaya día! antes de que empiece el partido.",
      "En Campañas, el admin puede fijar cuántos neceseres y participaciones de lotería hay en total, y se ve cuántos quedan.",
      "Arreglado que, en Campañas, cambiar de pestaña repetidas veces duplicara las etiquetas de precio/cantidad.",
    ],
  },
  {
    version: "2.9.4",
    fecha: "2026-12-09",
    hito: true,
    cambios: [
      "Nueva sección \"Campañas\", con dos pestañas: apadrina a quien se haga socio del equipo (recibe un neceser de regalo), o apunta ventas de participaciones del décimo de lotería de Navidad — en las dos, el comprador/nuevo socio paga en persona a quien lo apadrina o se las vende, y esa persona le hace llegar el dinero al admin; el admin confirma cada paso y la entrega del regalo o la participación.",
      "Las casillas de esas tablas se marcan al instante, sin esperar a que la página se refresque.",
    ],
  },
  {
    version: "2.9.3",
    fecha: "2026-12-09",
    cambios: [
      "Más avances en la campaña en preparación — de momento solo la ve el admin.",
    ],
  },
  {
    version: "2.9.2",
    fecha: "2026-12-09",
    cambios: [
      "Más avances en la campaña en preparación — de momento solo la ve el admin.",
    ],
  },
  {
    version: "2.9.1",
    fecha: "2026-12-01",
    cambios: [
      "Mejoras para el admin en la campaña en preparación — de momento solo la ve el admin.",
    ],
  },
  {
    version: "2.9.0",
    fecha: "2026-11-30",
    cambios: [
      "Se está preparando una campaña nueva del equipo — de momento solo la ve el admin.",
      "En Calendario, los partidos jugados se agrupan por competición (Liga, Copa, Amistoso...) en vez de ir todos en una sola lista.",
      "En Calendario, el resultado y la flechita de cada partido quedan alineados en columna, en vez de moverse según lo largo que sea el nombre del rival.",
    ],
  },
  {
    version: "2.8.2",
    fecha: "2026-11-30",
    cambios: [
      "Un jugador que ha dicho \"No voy\" (sanción, lesión...) puede declarar que viene a ver el partido igual que un socio, y si el admin lo confirma, vota Jugador Essenzal y ¡Vaya día! aunque no haya sido convocado.",
      "Al cerrar la jornada, se ve quién vino a verlo (socios y jugadores no convocados confirmados como asistentes).",
      "El registro de actividad del partido (solo admin) también anota cuando alguien vota, sin decir a quién.",
    ],
  },
  {
    version: "2.8.1",
    fecha: "2026-11-28",
    cambios: [
      "El botón de WhatsApp para preparar el mensaje ya funciona bien en móvil, también con la web añadida a la pantalla de inicio (antes abría WhatsApp pero sin el texto).",
      "En Calendario, los botones de Voy/Duda/No voy y la pizzería (con sus −/+) van más compactos, en la misma línea.",
    ],
  },
  {
    version: "2.8.0",
    fecha: "2026-11-28",
    cambios: [
      "El detalle de un partido se divide en dos pestañas: \"General\" (lo de siempre) y \"Zona admin\" (editar datos, resultado, premios, convocatoria y cerrar jornada), que solo ve el admin.",
      "El admin puede preparar un mensaje de WhatsApp con el enlace al partido y quién falta por responder, para mandarlo al grupo del equipo — desde el propio partido (junto a quién falta por responder) y desde la home.",
      "El admin tiene un registro de actividad del partido (quién responde, cambia de opinión, se apunta a la pizzería...), que se vacía solo al cerrar la jornada.",
      "En la home y en Calendario, una flechita amarilla señala qué se puede tocar para ver el detalle de un partido.",
      "En la home, un desplegable en \"Próximo partido\" muestra quién va, duda, no va, no ha respondido y va a la pizzería.",
      "Quién va a la pizzería de después se ve en el detalle del partido para todo el mundo, no solo para el admin.",
    ],
  },
  {
    version: "2.7.1",
    fecha: "2026-11-23",
    cambios: [
      "Al apuntarte a la pizzería, los acompañantes se cuentan con botones −/+ en vez de escribir el número a mano — en móvil, borrar el \"0\" para escribir otro número hacía perder el cursor del campo.",
    ],
  },
  {
    version: "2.7.0",
    fecha: "2026-11-17",
    cambios: [
      "Si para el próximo partido todavía no has dicho si vas, llega un recordatorio por email los miércoles a las 12:30 (solo si el partido es esa misma semana); el admin ve en el detalle del partido cuándo se envió y a cuántos.",
      "Apuntarse a la pizzería de después ya no desaparece al decir \"No voy\" al partido — puede que no juegues pero vayas a verlo y te apetezca igual.",
      "En el detalle de un partido, si ya hemos jugado antes contra ese rival se ve cómo nos fue (fecha, resultado y enlace a cada partido anterior).",
      "En la home, \"Partidos por responder\" ya no tiene botones propios de disponibilidad/pizzería — al responder desde ahí, el partido desaparecía de la lista y se llevaba por delante la pizzería recién aparecida; ahora manda a Calendario, donde se responde sin ese problema.",
    ],
  },
  {
    version: "2.6.1",
    fecha: "2026-11-15",
    cambios: [
      "Al tocar un jugador en Plantilla/Estadísticas, un partido en Calendario o un tema del Foro, el enlace se atenúa mientras carga — antes no había ningún indicio de que el toque hubiera funcionado, e invitaba a tocar otra vez.",
    ],
  },
  {
    version: "2.6.0",
    fecha: "2026-11-15",
    cambios: [
      "Previsión del tiempo para el próximo partido en la home.",
      "En Calendario, cada partido jugado se ve en verde, gris o naranja según si fue victoria, empate o derrota.",
      "La tabla de Estadísticas se puede ordenar por cualquier columna, tocando su cabecera.",
      "Para votar los premios hace falta confirmar, no vale con elegir en el desplegable; y no puedes votarte a ti mismo a Jugador Essenzal (a ¡Vaya día! sí).",
      "Un socio puede decir que va a ver el partido (desde la home o el detalle) y el admin lo confirma en una pestaña nueva de Convocatoria — solo un socio confirmado puede votar los premios.",
      "Como nuestro patrocinador es una pizzería, al decir que vas a un partido (o que vas a verlo, si eres socio) puedes apuntarte también a la pizzería de después, con acompañantes; el admin ve quién se ha apuntado.",
    ],
  },
  {
    version: "2.5.0",
    fecha: "2026-11-14",
    hito: true,
    cambios: [
      "Icono propio al guardar la web como app en el iPhone.",
      "Quien entra por primera vez ya no puede autoasignarse Jugador — entra como \"no jugador\" hasta que el admin lo clasifique a mano desde Plantilla.",
      "Un \"no jugador\" sin clasificar no ve fichas de jugador, el detalle de ningún partido ni Estadísticas; solo la home, la plantilla y el calendario en modo lista.",
      "Plantilla y Calendario ya piden entrar con Google, como el resto de la app — antes se podían ver sin ninguna cuenta.",
    ],
  },
  {
    version: "2.4.0",
    fecha: "2026-11-06",
    cambios: [
      "Premio \"Jugador Essenzal\" (patrocinado por Essenza) y su contrario, \"¡Vaya día!\", con un motivo opcional; se ven en el detalle del partido y cuentan en Estadísticas (global e individual).",
      "Los dos premios se deciden ahora por votación de los convocados (cada uno puede cambiar su voto hasta que se cierre la jornada) — si hay empate o nadie vota, el admin lo decide a mano.",
      "En Estadísticas y en la ficha del jugador, pasar el ratón por encima de cada icono de columna dice qué es.",
      "En Estadísticas, los goles y asistencias se muestran con los mismos iconos (⚽🥾) que en el resto de la app, para que la tabla quepa mejor en móvil.",
    ],
  },
  {
    version: "2.3.0",
    fecha: "2026-11-01",
    cambios: [
      "El email de partido nuevo ya solo llega a los jugadores (activos y ayuda), no a socios ni a \"no jugador\".",
      "Enlace a la clasificación de la liga en la home.",
      "Si pasas de \"Voy\" a \"Duda\", ya no te quedas convocado sin más — \"Duda\" también desconvoca, igual que \"No voy\".",
      "El admin ve email, teléfono, DNI y fecha de nacimiento también en la ficha del jugador (antes solo en Plantilla).",
      "Cuando un jugador de ayuda dice \"No puedo ir\" también sale reflejado en Calendario y en el detalle del partido, igual que cuando dice que podría ir.",
      "La ficha de un jugador muestra todas las jornadas cerradas de la temporada, marcando \"Jugó\" o \"No jugó\" en las que no fue convocado.",
      "El admin puede subir una foto del partido al cerrar la jornada; se ve en el detalle para todo el mundo.",
    ],
  },
  {
    version: "2.2.0",
    fecha: "2026-09-30",
    cambios: [
      "En el editor de convocatoria, goles, asistencias y goles encajados se cuentan con botones \"+\"/\"-\" en vez de escribir el número a mano.",
    ],
  },
  {
    version: "2.1.0",
    fecha: "2026-09-29",
    cambios: [
      "Corregido el huso horario: las horas (partidos, foro...) se mostraban hasta 2h antes de la hora real según la época del año — ahora siempre en hora de Madrid.",
      "El apodo ya no se corta en móvil si es largo.",
      "Camiseta negra para el portero en Plantilla; se puede anotar cuántos goles encaja cada partido (a cualquier convocado, no solo al portero habitual), visible en su ficha y en Estadísticas.",
      "En el Foro, los temas y mensajes que todavía no has visto se marcan de forma distinta.",
      "Se muestra la hora de convocatoria (media hora antes del partido) en el próximo partido, en Calendario y en el detalle de cada jornada.",
      "En Calendario y en cada jornada se ve también cuántos jugadores de ayuda todavía no han respondido si van.",
      "Cuando un jugador de ayuda dice \"Podría ir\" ya no cuenta como \"Van\" — sale aparte, y es el admin quien decide si cuenta con él al convocar.",
      "Al crear un partido nuevo, el lugar viene ya puesto por defecto en \"IDB Madrid Río\".",
      "El admin ve el email de cada jugador en Plantilla.",
      "Corregido el editor de un jugador en móvil, que se veía apretujado.",
      "Corregido el título de un tema del Foro en móvil, que se salía de la tarjeta si era largo.",
    ],
  },
  {
    version: "2.0.0",
    fecha: "2026-09-28",
    hito: true,
    cambios: [
      "Nuevo perfil de Socio (paga cuota) y un estado intermedio de \"No jugador\" (contestó que no juega, todavía sin pagar) — los dos ven la plantilla, el calendario y las estadísticas, sin convocatorias ni disponibilidad, con su propia cuota en Pagos.",
      "Al entrar por primera vez se pregunta si eres jugador para clasificarte tú mismo (el admin siempre puede corregirlo desde Plantilla); mientras no contestes, no puedes responder disponibilidad ni entrar en el Foro, y se te sigue llevando a Ajustes cada vez que entras.",
      "Un \"no jugador\" pasa a Socio solo en cuanto el admin le registra el pago de su cuota — nadie puede autoasignarse Socio.",
      "Anuncio fijable en la home, gestionado por el admin.",
      "El admin puede borrar del todo a un jugador o socio, con confirmación.",
      "Foro: se abren temas (con título) y se comenta dentro de cada uno, ordenados por última actividad. Participan los jugadores y los socios al día de cuota; un \"no jugador\" sin pagar ve el Foro igual que quien no ha entrado con Google.",
      "Vista previa local (solo admin, solo fuera de producción) para ver la app como jugador activo, de ayuda, no jugador o socio.",
      "Plantilla y Pagos: las secciones se pliegan y despliegan; en Plantilla, el admin ve avisos de \"Sin clasificar\" y una sección aparte para quien no ha pagado la cuota de socio.",
      "En Plantilla y en Estadísticas, al pinchar en un jugador se abre su ficha con sus estadísticas y el partido a partido.",
      "En la home, el próximo partido y el aviso de \"responde si vas\" están unidos en una sola sección. \"Ver detalle\" (también del último resultado), las estadísticas (globales y de cada jugador) y el detalle de una jornada todavía abierta ahora piden haber entrado con Google.",
      "En el Foro, se puede borrar un tema directamente desde la lista, sin entrar en él; quien abre un tema puede editarlo (título y mensaje) cuando quiera, y borrarlo él mismo solo mientras nadie le haya respondido.",
      "Con la jornada cerrada ya no sale \"¿Vas?\" (deja de ser relevante); en su lugar, junto a la convocatoria se ven los \"No convocados\".",
      "Un jugador de ayuda ve \"Podría ir\" / \"Duda\" / \"No puedo ir\" en vez de \"Voy\" / \"Duda\" / \"No voy\".",
      "En Calendario, cada próximo partido enseña ya los botones de disponibilidad sin tener que entrar en el detalle, y \"Próximos\"/\"Jugados\" pasan a ser desplegables (Próximos abierto, Jugados plegado).",
    ],
  },
  {
    version: "1.1.0",
    fecha: "2026-09-25",
    cambios: [
      "Quitado \"titular\" de la convocatoria; en calendario ahora se ve Competición + Jornada, y el escudo va sin fondo.",
      "Gestión de goles en propia puerta y aviso por email cuando se crea un partido nuevo.",
      "El admin ve la jornada cerrada como un jugador más, con opción de seguir editando cada sección.",
      "Indicador de carga al navegar en móvil, para evitar toques repetidos mientras carga la página.",
      "El admin puede crear nuevas secciones de pago (ya no son solo Inscripción, Equipación y Material).",
      "Botón para refrescar la página actual en la barra de arriba, en móvil.",
      "Camisetas de la plantilla más cuidadas (mangas y cuello redondeados, degradado) y con vista previa en vivo al editar apodo/dorsal.",
    ],
  },
  {
    version: "1.0.0",
    fecha: "2026-09-17",
    hito: true,
    cambios: [
      "🎉 Primera versión de Tarados Malibú: plantilla, calendario con convocatorias/goles/asistencias, estadísticas y pagos.",
    ],
  },
];

export const APP_VERSION = HISTORIAL_VERSIONES[0].version;
