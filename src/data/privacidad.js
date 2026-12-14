/**
 * privacidad.js
 *
 * El aviso de privacidad como dato, no como JSX suelto. Está acá por dos
 * razones: la cláusula corta del registro y la pantalla completa /privacidad
 * tienen que decir lo MISMO — si se escriben por separado se separan —, y
 * porque los plazos deben poder cambiarse en un solo lugar.
 *
 * Qué se recoge hoy (14-dic-2026), para que esta lista no se desactualice sin
 * que nadie lo note:
 *   - el avance: localStorage, y `user_profiles` si hay cuenta;
 *   - el correo de quien crea cuenta (Supabase Auth) y, si entra con Google, el
 *     nombre y la foto que Google entrega (auth.users.raw_user_meta_data);
 *   - de cada sesión de quien tiene cuenta, la IP y el navegador (user agent)
 *     que guarda Supabase Auth;
 *   - en el navegador, el token de sesión de Supabase (localStorage, clave
 *     sb-…-auth-token), que trae correo, nombre y foto de Google. supabase.auth
 *     .signOut() lo borra solo si llega al servidor: sin conexión devuelve
 *     error, el token se queda, y signOutLocal no lo toca;
 *   - el uso (sesiones, intentos y respuestas) y la encuesta de entrada de
 *     los 20 participantes enlazados a una cuenta, hasta el 14-dic-2026, cuando
 *     se dejó de registrar. TELEMETRIA_ACTIVA se apagó en el código el
 *     4-dic-2026, pero producción siguió con el build del 1-nov hasta el
 *     14-dic-2026 (hubo registros hasta el 11-dic-2026). El 14-dic-2026 se
 *     borraron de producción los 160 participantes de la tesis y los 111 de la
 *     cohorte libre sin cuenta, con todo su uso, cuestionarios, consentimientos
 *     y fases; antes se guardó una exportación anonimizada (seudónimos sin
 *     tabla de correspondencia, fechas por día, edad y sexo agrupados);
 *   - `error_log`: ámbito, versión, ruta y navegador, sin participante;
 *   - visitas en agregado con Vercel Web Analytics (ver lib/medicion.js);
 *   - nada al tutor de IA: está apagado desde el 14-dic-2026 (TUTOR_ACTIVO en
 *     data/funciones.js). Antes de encenderlo, volver a contar acá y en el
 *     aviso que lo escrito pasa por Supabase hacia Anthropic.
 * Nombre, edad y lugar ya no se piden (ver data/funciones.js) y se borraron de
 * `participants` y `user_profiles`.
 * La fuente (Outfit) se sirve desde el propio sitio (styles/fuentes.css), así
 * que Google ya no recibe la IP de cada visita. Antes del 14-dic-2026 se
 * cargaba de Google Fonts.
 *
 * Aviso INTERINO: dice la verdad y nombra al responsable con su domicilio y
 * NIT, pero faltan un correo de la empresa y la revisión de un abogado.
 *
 * CLAUSULA_CORTA describe el registro, que hoy está apagado: solo se muestra si
 * se vuelve a encender REGISTRO_ACTIVO.
 *
 * ⚠️ Si cambia lo que se recoge, cambiar TAMBIÉN este archivo. Es lo que se le
 * promete a la persona, y es lo único que ella llega a leer.
 */

/** Quién responde por los datos (art. 24: identificar al responsable). */
export const RESPONSABLE = 'D Studio, S.A.S. de C.V.'

/** Razón social y NIT, tal como están en la tarjeta de registro de Hacienda. */
export const RAZON_SOCIAL = 'D STUDIO, SOCIEDAD POR ACCIONES SIMPLIFICADA DE CAPITAL VARIABLE'
export const NIT_RESPONSABLE = '0434-290926-102-6'

/**
 * Domicilio del responsable, según la tarjeta de registro de Hacienda. Si
 * vuelve a ser null, el aviso dice solo "constituida en El Salvador".
 */
export const DOMICILIO_RESPONSABLE =
  'km 82 de la Carretera Troncal del Norte, caserío Vista Hermosa, cantón El Gramal, ' +
  '200 m antes de la PNC, distrito de La Palma, municipio de Chalatenango'

/**
 * A dónde escribe quien quiere ejercer sus derechos.
 * D Studio todavía no tiene correo propio (14-dic-2026): sigue este, que es el
 * que se atiende. Cambiarlo acá cuando exista uno de la empresa.
 */
export const CONTACTO_DATOS = 'chugo9974@gmail.com'

/** Plazo para responder una solicitud sobre los datos, en días hábiles. */
export const DIAS_HABILES_RESPUESTA = 20

/**
 * Meses de inactividad tras los cuales se borra todo lo de una persona.
 *
 * PENDIENTE DE CONFIRMAR — 24 meses es un plazo razonable y defendible, pero
 * lo eligió el desarrollo, no el responsable del proyecto. Cambiar acá si se
 * decide otro; el texto de la pantalla se ajusta solo.
 *
 * Y ojo: hoy este borrado NO está automatizado. Mientras no exista la tarea
 * que lo ejecute, esto es una promesa a mano. La cuenta más vieja es de
 * abril de 2026, así que la primera vence en abril de 2028.
 */
export const MESES_INACTIVIDAD_PARA_BORRADO = 24

/** Versión del aviso. Subirla cuando cambie algo de fondo, no una coma. */
export const VERSION_AVISO = '2026-12-14'

const DOMICILIO = DOMICILIO_RESPONSABLE ? `, con domicilio en ${DOMICILIO_RESPONSABLE}` : ''

/** El párrafo de entrada de la pantalla /privacidad. */
export const INTRO =
  `Sin letra chiquita. AprendeNawat es de ${RESPONSABLE}, una empresa salvadoreña. ` +
  'Acá te contamos qué datos tuyos se guardan, quién más los ve y para qué.'

/**
 * La cláusula corta: lo que se muestra DENTRO del registro, junto a los campos.
 * Tiene que caber en pantalla sin hacer scroll y decir la verdad completa.
 */
export const CLAUSULA_CORTA =
  'Guardamos tu nombre, tu edad y dónde vives para saber quién está aprendiendo ' +
  'náhuat, junto con tu avance en la app. No pedimos correo ni teléfono, no ' +
  'compartimos ni vendemos nada, y podés pedir que borremos todo cuando querás. '  +
  'Tu nombre de pila puede aparecer en la tabla de clasificación de la app; se '  +
  'apaga desde Perfil.'

/** Las secciones de la pantalla completa. */
export const SECCIONES = [
  {
    id: 'responsable',
    titulo: 'Quién responde por tus datos',
    parrafos: [
      `${RESPONSABLE} (${RAZON_SOCIAL}, NIT ${NIT_RESPONSABLE}), sociedad constituida en El Salvador${DOMICILIO}, es la responsable de los datos que se tratan en AprendeNawat.`,
      `Para cualquier cosa sobre tus datos, escribí a ${CONTACTO_DATOS}.`,
    ],
  },
  {
    id: 'que',
    titulo: 'Qué guardamos',
    parrafos: [
      'Tu avance en la app —lecciones, XP, racha y repasos— se guarda en este dispositivo. Para usar la app completa no hace falta cuenta.',
      'Si creás una cuenta, también guardamos en la nube tu avance y el correo con el que entrás. Si entrás con Google, Google nos entrega además tu nombre y tu foto de perfil; la app no los usa ni los muestra.',
      'Si tenés cuenta, Supabase, que maneja las cuentas, guarda también la dirección IP y el navegador desde los que iniciaste cada sesión.',
      'Mientras tenés la sesión abierta, este navegador guarda la llave de tu sesión, que lleva tu correo y, si entraste con Google, tu nombre y tu foto. Se borra cuando cerrás sesión desde Perfil con internet. Si cerrás sesión sin conexión, puede quedarse guardada en este dispositivo hasta que limpiés los datos del navegador o desinstalés la app.',
      'Si tenés cuenta y usaste la app antes del 14 de diciembre de 2026, conservamos el registro de cómo la usaste hasta esa fecha —qué lecciones completaste y qué respondiste en los ejercicios—, ligado a un identificador aleatorio que puede estar asociado a tu cuenta. Desde el 14 de diciembre de 2026 ya no registramos cómo usa la app nadie, ni quien llega ni quien ya estaba.',
      'El 14 de diciembre de 2026 borramos el registro de uso de quienes participaron en el estudio de la tesis y de quienes usaron la app sin cuenta. Antes guardamos una copia anonimizada para la investigación: lleva códigos al azar, sin forma de saber de quién es cada dato.',
      'Si respondiste la encuesta de entrada —cuatro preguntas opcionales al terminar la primera lección: cuánto náhuat sabías, si alguien de tu familia lo habla o lo hablaba, por qué querés aprenderlo y cómo llegaste a la app— y tenés cuenta, conservamos tus respuestas ligadas a ese mismo identificador. Las de quienes no tenían cuenta se borraron el 14 de diciembre de 2026; de ellas solo guardamos totales anónimos.',
      'Cuando algo falla, guardamos un aviso técnico: qué parte de la app falló, en qué versión, en qué página y desde qué navegador.',
      'Para saber cuánta gente usa la app contamos las visitas en conjunto: qué páginas se abren, desde qué sitio se llega, el país y el tipo de dispositivo. Para esto no usamos cookies ni un identificador que te siga de un día a otro.',
    ],
  },
  {
    id: 'donde',
    titulo: 'Quién más los trata, y dónde',
    parrafos: [
      'Para funcionar, la app usa servicios de otras empresas, que tratan tus datos por encargo nuestro. Todas están fuera de El Salvador, principalmente en Estados Unidos.',
      'Supabase guarda la base de datos y las cuentas. Vercel aloja la app y cuenta las visitas. Google te deja entrar con tu cuenta de Google, si elegís hacerlo. PayPal procesa las donaciones en su propia página.',
      'Como en cualquier sitio web, estos servicios ven la dirección IP desde la que te conectás.',
    ],
  },
  {
    id: 'que_no',
    titulo: 'Qué NO guardamos',
    parrafos: [
      'Ya no pedimos tu nombre, tu edad ni dónde vivís. Los que se habían dado en el registro los borramos en noviembre de 2026, y también se borran de este dispositivo al abrir la app.',
      'No usamos rastreadores de publicidad ni vendemos datos a nadie.',
      'Si donás, el pago lo maneja PayPal en su propia página: nosotros nunca vemos tu tarjeta ni tus datos bancarios.',
      'El tutor de IA está desactivado por ahora, así que la app no le manda a nadie nada de lo que escribís. Antes de volver a activarlo actualizaremos este aviso.',
    ],
  },
  {
    id: 'para_que',
    titulo: 'Para qué lo usamos',
    parrafos: [
      'Para que puedas seguir tu curso donde lo dejaste, para arreglar lo que falla y para saber cuánta gente usa la app y por dónde la encuentra.',
      'Cuando se publican resultados de investigación, se publican siempre agrupados y anonimizados, nunca de forma que se pueda saber quién sos.',
    ],
  },
  {
    id: 'cuanto',
    titulo: 'Cuánto tiempo',
    parrafos: [
      'Mientras sigas usando la app, tu avance se conserva sin fecha de vencimiento: es lo que sostiene tu progreso y tu racha.',
      `Si dejás de entrar durante ${MESES_INACTIVIDAD_PARA_BORRADO} meses seguidos, borramos todo lo tuyo.`,
      'Y si querés que lo borremos antes, no hace falta explicar por qué: se borra y ya.',
      'Las copias de seguridad automáticas de nuestros proveedores pueden conservar lo borrado unos días más, hasta que caducan.',
    ],
  },
  {
    id: 'derechos',
    titulo: 'Tus derechos y cómo pedirlos',
    parrafos: [
      'Podés pedirnos ver qué datos tuyos tenemos, corregirlos, borrarlos u oponerte a que los usemos, además de los demás derechos que te reconoce la Ley para la Protección de Datos Personales de El Salvador.',
      `Si tenés cuenta, escribí a ${CONTACTO_DATOS} desde el correo con el que entrás. Te respondemos en un plazo máximo de ${DIAS_HABILES_RESPUESTA} días hábiles y te confirmamos cuando esté hecho.`,
      'Si no tenés cuenta, tu avance solo vive en este dispositivo: se borra al limpiar los datos del navegador o desinstalar la app.',
    ],
  },
  {
    id: 'menores',
    titulo: 'Si tenés menos de 18',
    parrafos: [
      'La app no te pide ningún dato personal para aprender. Si querés crear una cuenta con tu correo, contale primero a tu mamá, papá o a quien te cuide.',
      'Si esa persona prefiere que borremos tu cuenta, que nos escriba y lo hacemos sin preguntar nada más.',
    ],
  },
]
