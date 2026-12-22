import { createServer } from "node:http";
import { readFile, realpath, stat } from "node:fs/promises";
import { dirname, extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = dirname(fileURLToPath(import.meta.url));
const puerto = Number(process.env.PORT || 3000);
const modelo = process.env.OPENAI_MODEL || "gpt-6.1-terra";

const botanicos = new Map([
  ["pio-font-quer", ["Pío Font Quer", "flora mediterránea, recolección y herbarios"]],
  ["carlos-pau", ["Carlos Pau Español", "taxonomía de la flora ibérica"]],
  ["frere-sennen", ["Frère Sennen", "exploración botánica y herbarios"]],
  ["joan-cadevall", ["Joan Cadevall", "flora catalana"]],
  ["jose-cuatrecasas", ["José Cuatrecasas", "taxonomía y diversidad de plantas"]],
  ["heinrich-willkomm", ["Heinrich M. Willkomm", "flora ibérica y distribución de especies"]],
]);

const tipos = new Map([
  [".html", "text/html; charset=utf-8"],
  [".css", "text/css; charset=utf-8"],
  [".js", "text/javascript; charset=utf-8"],
  [".png", "image/png"],
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
  [".webp", "image/webp"],
  [".svg", "image/svg+xml"],
  [".ttf", "font/ttf"],
  [".woff2", "font/woff2"],
]);

const responder = (res, codigo, datos) => {
  res.writeHead(codigo, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  res.end(JSON.stringify(datos));
};

const leerJSON = async (peticion) => {
  let longitud = 0;
  const bloques = [];
  for await (const bloque of peticion) {
    longitud += bloque.length;
    if (longitud > 100000) throw new Error("Solicitud demasiado extensa.");
    bloques.push(bloque);
  }
  return JSON.parse(Buffer.concat(bloques).toString("utf8"));
};

export const validarConsulta = (datos) => {
  if (!datos || !botanicos.has(datos.botanico) ||
      !Array.isArray(datos.mensajes) ||
      datos.mensajes.length < 1 || datos.mensajes.length > 13) return false;

  return datos.mensajes.every((mensaje, i) =>
    mensaje && mensaje.role === (i % 2 === 0 ? "user" : "assistant") &&
    typeof mensaje.content === "string" && mensaje.content.trim().length > 0 &&
    mensaje.content.length <= (mensaje.role === "user" ? 2000 : 12000)
  ) && datos.mensajes.at(-1).role === "user";
};

export const consultarBotanico = async (datos, apiKey, obtener = fetch) => {
  const [nombre, especialidad] = botanicos.get(datos.botanico);
  const instrucciones = [
    `Eres el asistente de IA de El Herbarium, inspirado en ${nombre} y su ámbito de estudio: ${especialidad}.`,
    "Responde en español claro, con un tono de naturalista amable y una ligera evocación del gabinete botánico histórico.",
    "Eres una IA, no la persona histórica. No inventes citas, experiencias personales, especímenes, documentos ni referencias bibliográficas.",
    "Ayuda con botánica, identificación orientativa, taxonomía, hábitat, conservación, fenología y cultivo. Distingue hipótesis y datos comprobables.",
    "Si falta información, pide los detalles necesarios. No confirmes que una planta silvestre es comestible o medicinal por una descripción; no recomiendes ingestión, dosis ni tratamientos. Si hay una posible intoxicación, indica consultar a profesionales.",
    "Si la pregunta es ajena a la botánica, redirígela con amabilidad. No solicites datos personales.",
    "Escribe texto plano, sin Markdown, en un máximo aproximado de 250 palabras.",
  ].join("\n");

  const respuesta = await obtener("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: modelo,
      instructions: instrucciones,
      input: datos.mensajes.map(({ role, content }) => ({ role, content })),
      max_output_tokens: 1200,
      store: false,
    }),
    signal: AbortSignal.timeout(55000),
  });

  if (!respuesta.ok) {
    const error = new Error("La API de IA no está disponible en este momento.");
    error.status = respuesta.status;
    throw error;
  }

  const resultado = await respuesta.json();
  const texto = (resultado.output || []).flatMap((elemento) =>
    (elemento.content || []).filter((contenido) =>
      contenido.type === "output_text" || contenido.type === "refusal"
    ).map((contenido) => contenido.text || contenido.refusal || "")
  ).join("\n").trim();

  if (!texto) throw new Error("La IA no devolvió texto.");
  return texto;
};

const atenderChat = async (req, res) => {
  // Se acepta únicamente el origen local de esta aplicación.
  const origen = req.headers.origin;
  const origenValido = origen === `http://127.0.0.1:${puerto}` || origen === `http://localhost:${puerto}`;
  if (origen && !origenValido) return responder(res, 403, { error: "Origen no autorizado." });
  if (!req.headers["content-type"]?.startsWith("application/json")) {
    return responder(res, 415, { error: "Se requiere una solicitud JSON." });
  }
  if (!process.env.OPENAI_API_KEY) {
    return responder(res, 503, { error: "Configura OPENAI_API_KEY en el servidor para activar el chat." });
  }
  try {
    const datos = await leerJSON(req);
    if (!validarConsulta(datos)) return responder(res, 400, { error: "Consulta no válida." });
    const respuesta = await consultarBotanico(datos, process.env.OPENAI_API_KEY);
    responder(res, 200, { respuesta });
  } catch (error) {
    if (error instanceof SyntaxError) return responder(res, 400, { error: "Solicitud JSON incorrecta." });
    if (error.status === 401 || error.status === 403) {
      return responder(res, 502, { error: "Comprueba la clave y los permisos de la API." });
    }
    if (error.status === 429) return responder(res, 429, { error: "Revisa los límites o el saldo de la API." });
    responder(res, 502, { error: "La IA no pudo responder. Inténtalo más tarde." });
  }
};

const servirArchivo = async (req, res, ruta) => {
  const relativa = ruta === "/" ? "index.html" : ruta.slice(1);
  const extension = extname(relativa).toLowerCase();
  // Solo páginas públicas, hojas de estilo, scripts de cliente y recursos.
  const publico = /^(index|consulta(?:-[a-z-]+)?|sobre-nosotros|ficha-[a-z-]+)\.html$/.test(relativa) ||
    relativa === "styles.css" || relativa === "scripts.js" ||
    (relativa.startsWith("assets/") && tipos.has(extension) && !relativa.split("/").includes(".."));
  if (!publico || !tipos.has(extension) || relativa.split("/").some((parte) => parte.startsWith("."))) {
    return responder(res, 404, { error: "Archivo no encontrado." });
  }
  try {
    const archivo = await realpath(resolve(raiz, relativa));
    if (!archivo.startsWith(raiz + sep) || !(await stat(archivo)).isFile()) {
      return responder(res, 404, { error: "Archivo no encontrado." });
    }
    const contenido = await readFile(archivo);
    res.writeHead(200, {
      "Content-Type": tipos.get(extension),
      "Content-Length": contenido.length,
      "X-Content-Type-Options": "nosniff",
    });
    res.end(req.method === "HEAD" ? undefined : contenido);
  } catch {
    responder(res, 404, { error: "Archivo no encontrado." });
  }
};

export const crearServidor = () => createServer(async (req, res) => {
  try {
    const ruta = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    if (ruta === "/api/chat") {
      if (req.method !== "POST") return responder(res, 405, { error: "Utiliza POST." });
      return atenderChat(req, res);
    }
    if (!["GET", "HEAD"].includes(req.method)) return responder(res, 405, { error: "Método no permitido." });
    return servirArchivo(req, res, ruta);
  } catch {
    responder(res, 400, { error: "Solicitud no válida." });
  }
});

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  crearServidor().listen(puerto, "127.0.0.1", () => {
    console.log(`El Herbarium: http://127.0.0.1:${puerto}`);
    if (!process.env.OPENAI_API_KEY) console.log("Chat desactivado: configura OPENAI_API_KEY.");
  });
}
