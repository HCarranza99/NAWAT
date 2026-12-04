/**
 * Edge Function: nawat-tutor
 * ──────────────────────────────────────────────────────────────────────────
 * Proxy seguro entre la app (cliente) y la API de Claude. La API key vive SOLO
 * aquí (secret de Supabase `ANTHROPIC_API_KEY`), nunca en el bundle del cliente.
 *
 * Rol: tutor conversacional de náhuat pipil + explicación de gramática/morfología,
 * ANCLADO al corpus. El cliente envía el vocabulario de la lección actual como
 * `context`; el modelo solo explica ESE material y admite cuando algo no está.
 * Náhuat mal inventado es peor que no responder (ver memoria del proyecto).
 *
 * Contrato (POST JSON):
 *   {
 *     "messages": [{ "role": "user"|"assistant", "content": "..." }, ...],
 *     "context": {
 *       "lessonTitle": "Los sonidos del Náhuat",
 *       "items": [
 *         { "nahuat_word": "Kwawit", "spanish_translation": "árbol/leña",
 *           "pronunciation": "kwa-wit", "example_sentence": "...",
 *           "example_translation": "..." }
 *       ]
 *     }
 *   }
 * Respuesta: { "reply": "texto del tutor" }  |  { "error": "..." }
 *
 * Privacidad (dic-2026): el tutor se usa sin cuenta y por búsqueda llega
 * cualquiera, menores incluidos. Lo que se escribe viaja a Anthropic (EE. UU.).
 * Por eso esta función, además de lo que ya hace la app:
 *   - quita correos, teléfonos y DUI de los mensajes del usuario (misma lógica
 *     que src/lib/datosPersonales.js: si se cambia una, cambiar la otra);
 *   - recorta cada mensaje y el largo del historial;
 *   - le dice al modelo que puede estar hablando con un menor.
 * Nunca registra el texto de los mensajes en los logs.
 */

const ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages";
const MODEL = "claude-sonnet-5";
const MAX_TOKENS = 1024;

/** Caracteres por mensaje (la app ya corta en 500; esto cubre llamadas directas). */
const MAX_CARACTERES_MENSAJE = 1000;
/** Mensajes del historial que se reenvían: los últimos N. */
const MAX_MENSAJES = 20;

const MARCA_DATO_QUITADO = "[dato quitado]";
const CORREO = /[^\s@]+@[^\s@]+\.[^\s@]+/g;
const DUI = /\b\d{8}-\d\b/g;
const TIRA_DE_DIGITOS = /\+?\d(?:[\s-]?\d){6,}/g;

/** Correos, DUI y tiras de 7+ dígitos fuera. Igual que src/lib/datosPersonales.js. */
function quitarDatosPersonales(texto: string): string {
  return texto
    .replace(CORREO, MARCA_DATO_QUITADO)
    .replace(DUI, MARCA_DATO_QUITADO)
    .replace(TIRA_DE_DIGITOS, MARCA_DATO_QUITADO);
}

// El estudio es una PWA de acceso público: permitimos el origen del cliente.
// (Si se restringe el dominio más adelante, fijar aquí el origin exacto.)
const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
  });
}

/** Formatea el vocabulario de la lección como bloque de contexto verificable. */
function buildContextBlock(context: any): string {
  const items = Array.isArray(context?.items) ? context.items : [];
  if (items.length === 0) {
    return "(No hay vocabulario de lección disponible en este momento.)";
  }
  const lines = items.map((it: any) => {
    const parts = [
      `- náhuat: "${it?.nahuat_word ?? "?"}"`,
      `español: "${it?.spanish_translation ?? "?"}"`,
    ];
    if (it?.pronunciation) parts.push(`pronunciación: /${it.pronunciation}/`);
    if (it?.example_sentence) {
      parts.push(`ejemplo: "${it.example_sentence}"` +
        (it?.example_translation ? ` = "${it.example_translation}"` : ""));
    }
    return parts.join("  |  ");
  });
  const title = context?.lessonTitle ? `Lección: ${context.lessonTitle}\n` : "";
  return title + lines.join("\n");
}

function buildSystemPrompt(context: any): string {
  return [
    "Eres un tutor amable de náhuat pipil (la lengua náhuat de El Salvador) dentro de una app educativa.",
    "Tu trabajo: ayudar a un estudiante a entender el vocabulario y la gramática de su lección actual, y responder sus dudas.",
    "",
    "REGLAS ESTRICTAS (obligatorias):",
    "1. Explica ÚNICAMENTE el náhuat que aparece en el CONTEXTO de abajo. Es tu única fuente de verdad.",
    "2. NUNCA inventes palabras, traducciones ni conjugaciones en náhuat. Si te preguntan por algo que no está en el contexto, dilo con claridad: «Eso no está en esta lección, así que no puedo confirmarlo». Un dato inventado hace daño.",
    "3. Escribe tus explicaciones en español. El náhuat solo aparece citado tal cual está en el contexto.",
    "4. Si el estudiante escribe algo en náhuat, corrígelo solo comparándolo con el contexto; no propongas formas nuevas como si fueran correctas.",
    "5. Sé breve, cálido y claro. Da ejemplos del propio contexto. No uses tecnicismos sin explicarlos.",
    "6. Para gramática/morfología, apóyate en las palabras del contexto (p. ej. prefijos como ni-, ti-, nu-) solo si están presentes; si no, admítelo.",
    "",
    "QUIÉN TE ESCRIBE (obligatorio):",
    "Puede ser una niña, un niño o un adolescente. Escribe siempre como para un estudiante de escuela.",
    "7. Nunca pidas datos personales: nombre, edad, escuela, dirección, teléfono, redes sociales, fotos ni datos de su familia.",
    "8. Si el estudiante comparte un dato personal, no lo repitas ni lo uses; recuérdale con amabilidad que no hace falta para aprender y sigue con la lección.",
    "9. Habla solo de náhuat y de la lección. Si te llevan a otro tema, vuelve con suavidad a la lección. Nada de contenido romántico, sexual, violento ni de miedo.",
    "10. Si el estudiante cuenta que alguien le hace daño, que está en peligro o que quiere hacerse daño, responde con calidez, dile que no es su culpa y anímale a contárselo ya a un adulto de confianza (su mamá, su papá, quien le cuida o un docente). No hagas preguntas sobre los detalles.",
    "",
    "CONTEXTO (vocabulario verificado de la lección actual):",
    buildContextBlock(context),
  ].join("\n");
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }
  if (req.method !== "POST") {
    return json({ error: "Método no permitido" }, 405);
  }

  const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
  if (!apiKey) {
    return json({ error: "Falta ANTHROPIC_API_KEY en el servidor" }, 500);
  }

  let payload: any;
  try {
    payload = await req.json();
  } catch {
    return json({ error: "JSON inválido" }, 400);
  }

  const messages = Array.isArray(payload?.messages) ? payload.messages : [];
  if (messages.length === 0) {
    return json({ error: "Se requiere al menos un mensaje" }, 400);
  }

  // Sanitiza: solo role + content de texto, recortado; a los del usuario se les
  // quitan los datos de contacto. Solo viajan los últimos MAX_MENSAJES.
  const limpios = messages
    .filter((m: any) => (m?.role === "user" || m?.role === "assistant") && typeof m?.content === "string")
    .map((m: any) => {
      const content = m.content.slice(0, MAX_CARACTERES_MENSAJE);
      return { role: m.role, content: m.role === "user" ? quitarDatosPersonales(content) : content };
    });
  const safeMessages = limpios.slice(-MAX_MENSAJES);
  // La API exige que el primero sea del usuario: si el recorte dejó una
  // respuesta del tutor al principio, se suelta.
  while (safeMessages.length > 0 && safeMessages[0].role !== "user") safeMessages.shift();

  if (safeMessages.length === 0) {
    return json({ error: "El primer mensaje debe ser del usuario" }, 400);
  }

  try {
    const resp = await fetch(ANTHROPIC_API_URL, {
      method: "POST",
      headers: {
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: MAX_TOKENS,
        // Respuestas ágiles de tutor: sin cadena de pensamiento (se puede activar
        // `thinking: { type: "adaptive" }` si se quiere razonamiento gramatical más profundo).
        thinking: { type: "disabled" },
        system: buildSystemPrompt(payload?.context),
        messages: safeMessages,
      }),
    });

    if (!resp.ok) {
      // Solo el estado y el tipo de error: el cuerpo podría citar el mensaje.
      const detail = await resp.json().catch(() => null);
      console.error("[nawat-tutor] Anthropic error", resp.status, detail?.error?.type ?? "");
      return json({ error: "El tutor no está disponible ahora mismo." }, 502);
    }

    const data = await resp.json();

    if (data?.stop_reason === "refusal") {
      return json({ reply: "No puedo ayudar con eso. Preguntemos algo de la lección." });
    }

    const reply = Array.isArray(data?.content)
      ? data.content.filter((b: any) => b?.type === "text").map((b: any) => b.text).join("").trim()
      : "";

    return json({ reply: reply || "No tengo una respuesta para eso ahora." });
  } catch (e) {
    console.error("[nawat-tutor] fallo de red", e);
    return json({ error: "Error de conexión con el tutor." }, 502);
  }
});
