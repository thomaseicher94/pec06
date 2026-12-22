# El Herbarium

**Archivo interactivo de la biodiversidad vegetal de España**

Proyecto académico de diseño y desarrollo web (PEC 06) que traslada la experiencia de un herbario tradicional a un entorno digital interactivo. La web permite explorar una colección de plantas, consultar sus fichas individuales y conversar con asistentes de inteligencia artificial inspirados en figuras históricas de la botánica.

## Diseño y concepto visual

El diseño parte de un prototipo realizado en Figma con versiones de escritorio, tablet y móvil (1280, 797 y 587 px). La identidad visual se inspira en los archivos botánicos antiguos: texturas de pergamino, tonos beige, marrón y sepia, especímenes prensados y retratos históricos.

- **Special Elite:** títulos y elementos destacados, con estética de máquina de escribir.
- **Space Mono:** textos y contenidos informativos.
- Diseño responsive mediante CSS Grid, Flexbox y media queries (880 y 624 px).

## Estructura y funcionalidades

### Inicio — Herbario infinito

- Catálogo de 15 especies vegetales con desplazamiento continuo bidimensional mediante ratón, trackpad o pantalla táctil.
- Repetición cíclica del mosaico sin añadir nuevos nodos en cada desplazamiento.
- Lupa vintage interactiva con ampliación del contenido a 2× en dispositivos con puntero fino y hover.
- Buscador por nombre común o científico, con navegación por teclado.
- Acceso directo a las fichas individuales de las plantas.

### Fichas individuales

15 páginas con una estructura visual común, imágenes, nombres científicos, información botánica y especies relacionadas: olivo, cantueso, romero, tomillo, encina, jara pringosa, madroño, pino piñonero, adelfa, lentisco, alcornoque, haya, acebo, dedalera y flor de nieve.

### Consulta al botánico

Seis perfiles de asistentes de IA inspirados en Pío Font Quer, Carlos Pau Español, Frère Sennen, Joan Cadevall, José Cuatrecasas y Heinrich Willkomm. La conversación utiliza la API de OpenAI a través de un servidor Node.js. Los perfiles se identifican como IA y no representan a las personas históricas reales.

### Sobre nosotros

Página informativa sobre el instituto botánico, sus colecciones, cifras, ubicación y contacto. Incluye un formulario de demostración local, sin servicio de envío configurado.

## Tecnologías y metodología

| Tecnología | Aplicación |
| --- | --- |
| HTML5 | Estructura semántica, navegación y contenido |
| CSS3 | Metodología BEM (Block, Element, Modifier), custom properties y diseño responsive |
| JavaScript vanilla | Interactividad, modo estricto, IIFE y funciones arrow |
| Node.js | Servidor local y gestión de las peticiones del chat |
| OpenAI Responses API | Generación de respuestas de los asistentes botánicos |
| Figma | Diseño y prototipado responsive |
| Visual Studio Code | Desarrollo y revisión del código |
| GitHub Copilot y ChatGPT | Desarrollo asistido por inteligencia artificial |

No se utilizan frameworks ni dependencias npm externas.

## Interactividad JavaScript

El archivo `scripts.js` organiza la interactividad en las siguientes funciones principales:

| Función | Descripción |
| --- | --- |
| `iniciarHerbarioInfinito()` | Desplazamiento, repetición del mosaico y comportamiento de la lupa |
| `iniciarBuscadorPlantas()` | Búsqueda y navegación entre resultados |
| `iniciarChatBotanico()` | Envío de preguntas y gestión de respuestas y errores |
| `iniciarContactoLocal()` | Comportamiento del formulario de contacto de demostración |

## Proceso de desarrollo con IA

### 1. Diseño y planificación

Se elaboró el prototipo en Figma, detallando las versiones responsive. A partir de este diseño se inició el desarrollo en Visual Studio Code con GitHub Copilot, configurando cinco agentes especializados para distribuir las tareas.

| Agente | Responsabilidad |
| --- | --- |
| Joan | Análisis de las referencias visuales y transmisión de especificaciones |
| Pío | Creación de HTML semántico y accesible con BEM |
| Carlos | Desarrollo y adaptación del CSS a partir del HTML y del análisis visual |
| Heinrich | Desarrollo de JavaScript estricto mediante IIFE y funciones arrow |
| Jose | Revisión de calidad según la rúbrica y delegación de correcciones |

El flujo de trabajo se documentó mediante `PLAN.md` y `TASK.md`. Las definiciones de los agentes se encuentran en `.github/agents/`.

### 2. Implementación e iteración

Copilot generó la primera base funcional de la web. Durante la revisión se detectaron diferencias respecto al prototipo y dificultades para reproducir interacciones no visibles en las referencias estáticas, especialmente la lupa vintage.

Se recurrió posteriormente a ChatGPT, herramienta utilizada también durante el diseño del prototipo, para perfeccionar estas funcionalidades y ajustar la fidelidad visual. Después se volvió a revisar el código con los agentes especializados.

### 3. Revisión y correcciones manuales

La fase final consistió en revisar personalmente el código generado y realizar ajustes de semántica, accesibilidad, organización y diseño responsive.

**HTML**

- Reestructuración de la navegación del footer mediante `nav`, `ul` y `li`.
- Sustitución de párrafos utilizados como rótulos por elementos `span` cuando correspondía.
- Revisión de secciones sin encabezado y sustitución por contenedores `div` cuando procedía.
- Separación de nombres comunes y científicos mediante `span` y `em`, evitando saltos de línea utilizados con fines visuales.
- Revisión de textos alternativos de las imágenes y estructura de los datos de contacto.
- Ampliación de las metaetiquetas Open Graph con `og:image`, `og:url` y `og:site_name`.

**CSS**

- Ajuste de los breakpoints de las media queries a píxeles.
- Corrección de declaraciones de padding y pesos tipográficos.
- Simplificación de las custom properties redundantes.
- Centrado óptico del placeholder del buscador.
- Ajustes de alineación, separación y distribución responsive del footer.

## Organización de archivos

```text
pec06/
├── index.html
├── ficha-*.html           # 15 fichas individuales
├── consulta.html          # Consulta con Pío Font Quer
├── consulta-*.html        # 5 perfiles adicionales
├── sobre-nosotros.html
├── styles.css
├── scripts.js
├── server.mjs
├── server.test.mjs
├── package.json
├── .env.example
├── .gitignore
├── assets/
│   ├── fonts/
│   └── optimizado/
├── .github/agents/
├── .vscode/
├── PLAN.md
├── TASK.md
├── CAMBIOS-FICHAS.md
└── README.md
```

## Instalación y ejecución

### Visualización local

1. Descomprimir el proyecto y abrir su carpeta en Visual Studio Code.
2. Disponer de Node.js 22.9 o posterior (`node -v`).
3. Ejecutar desde la terminal:

```bash
npm start
```

4. Abrir [http://127.0.0.1:3000/](http://127.0.0.1:3000/).

No es necesario instalar dependencias con `npm install`.

### Activación de la consulta con IA

1. Crear una clave de API en [OpenAI Platform](https://platform.openai.com/api-keys).
2. Copiar `.env.example` como `.env` y configurar `OPENAI_API_KEY` con la clave personal. El modelo se puede configurar mediante `OPENAI_MODEL` y el puerto mediante `PORT`.
3. Reiniciar el servidor con `npm start` y acceder a `consulta.html`.

La clave permanece en el servidor, que gestiona las peticiones mediante `POST /api/chat`. No debe publicarse el archivo `.env`. El consumo de API se factura por separado de ChatGPT. Sin una clave válida, el resto de la web sigue funcionando y el chat muestra un aviso.

## Accesibilidad y optimización

- HTML semántico, textos alternativos y atributos ARIA.
- Navegación por teclado y estados de foco.
- Adaptación a dispositivos táctiles y preferencias de movimiento reducido.
- Recursos gráficos locales optimizados y retratos en WebP.
- Tipografías locales y metadatos descriptivos.

## Pruebas y limitaciones

```bash
npm test
```

Las seis pruebas automatizadas del proyecto se han ejecutado correctamente, incluyendo rutas públicas, perfiles botánicos, integración simulada con la API, gestión de errores y protección de archivos privados.

- No se ha comprobado una consulta real a la API ni realizado una nueva validación visual en navegador durante la elaboración de este README.
- Live Server y GitHub Pages permiten visualizar la parte estática, pero no ejecutar el backend de IA. Para publicar el chat se necesita un servidor compatible, HTTPS, autenticación, límites de consumo y gestión segura de credenciales.
- El formulario de contacto no realiza envíos reales y las conversaciones no tienen persistencia.

## Autoría y documentación

Proyecto desarrollado en el marco de la PEC 06, mediante un proceso de diseño, desarrollo asistido por IA, iteración y revisión manual del código.

Documentación complementaria: [PLAN.md](PLAN.md), [TASK.md](TASK.md) y [CAMBIOS-FICHAS.md](CAMBIOS-FICHAS.md).
