import test from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { consultarBotanico, crearServidor, validarConsulta } from "./server.mjs";

const consulta = {
  botanico: "pio-font-quer",
  mensajes: [{ role: "user", content: "¿Dónde crece el tomillo?" }],
};

test("los seis perfiles son válidos y admiten preguntas", () => {
  for (const botanico of ["pio-font-quer", "carlos-pau", "frere-sennen", "joan-cadevall", "jose-cuatrecasas", "heinrich-willkomm"]) {
    assert.equal(validarConsulta({ ...consulta, botanico }), true);
  }
  assert.equal(validarConsulta({ ...consulta, botanico: "desconocido" }), false);
  assert.equal(validarConsulta({ ...consulta, mensajes: [{ role: "system", content: "Prueba" }] }), false);
  assert.equal(validarConsulta({ ...consulta, mensajes: [{ role: "user", content: "x".repeat(2001) }] }), false);
});

test("la integración envía contexto a Responses API y extrae el texto", async () => {
  const salida = await consultarBotanico(consulta, "clave-de-prueba", async (url, opciones) => {
    assert.equal(url, "https://api.openai.com/v1/responses");
    assert.equal(opciones.headers.Authorization, "Bearer clave-de-prueba");
    const peticion = JSON.parse(opciones.body);
    assert.ok(peticion.instructions.includes("Pío Font Quer"));
    assert.deepEqual(peticion.input, consulta.mensajes);
    assert.equal(peticion.store, false);
    return Response.json({ output: [{ type: "message", content: [{ type: "output_text", text: "Respuesta simulada de prueba." }] }] });
  });
  assert.equal(salida, "Respuesta simulada de prueba.");
});

test("un fallo de API no genera una respuesta ficticia", async () => {
  await assert.rejects(consultarBotanico(consulta, "clave-de-prueba", async () =>
    new Response("denied", { status: 401 })), (error) => error.status === 401);
});

// Invocar el handler directamente evita requerir un puerto TCP para verificar las rutas.
const peticionLocal = (metodo, url, headers = {}, cuerpo = "") => new Promise((resolve) => {
  const req = Readable.from(cuerpo ? [Buffer.from(cuerpo)] : []);
  req.method = metodo;
  req.url = url;
  req.headers = headers;
  let codigo;
  const res = {
    writeHead: (valor) => { codigo = valor; },
    end: (contenido) => resolve({ codigo, contenido }),
  };
  crearServidor().emit("request", req, res);
});

test("las rutas públicas de las seis consultas y las fichas devuelven 200", async () => {
  for (const ruta of ["/", "/consulta.html", "/consulta-carlos-pau.html", "/consulta-frere-sennen.html", "/consulta-joan-cadevall.html", "/consulta-jose-cuatrecasas.html", "/consulta-heinrich-willkomm.html", "/ficha-tomillo.html", "/assets/pergamino.jpg", "/sobre-nosotros.html"]) {
    assert.equal((await peticionLocal("GET", ruta)).codigo, 200);
  }
});

test("los archivos privados no son públicos", async () => {
  for (const ruta of ["/.env", "/.env.example", "/server.mjs", "/package.json", "/TASK.md", "/assets/../server.mjs"]) {
    assert.equal((await peticionLocal("GET", ruta)).codigo, 404);
  }
});

test("rechaza origen no autorizado y muestra un error explícito sin clave", async () => {
  assert.equal((await peticionLocal("POST", "/api/chat", { origin: "https://otro.example", "content-type": "application/json" })).codigo, 403);
  if (!process.env.OPENAI_API_KEY) {
    assert.equal((await peticionLocal("POST", "/api/chat", { "content-type": "application/json" }, JSON.stringify(consulta))).codigo, 503);
  }
});
