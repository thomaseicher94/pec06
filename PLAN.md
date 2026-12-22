# Plan del proyecto

Este documento describe el flujo de trabajo compartido para crear y mantener
el proyecto con los agentes especializados. El seguimiento de tareas
individuales se guarda en [TASK.md](./TASK.md).

## Proyecto actual: El Herbarium

Reconstruir en HTML, CSS y JavaScript el prototipo local `El Herbarium.fig`,
con cuatro páginas responsive: Inicio, fichas individuales, Consulta al
botánico y Sobre nosotros. Los marcos de referencia miden 1280, 797 y 587 px;
son tamaños de diseño, no breakpoints prescritos.

La dirección visual es de archivo botánico: papel pergamino beige, tonos sepia
y marrón, tipografías Special Elite y Space Mono, fotografías y especímenes
prensados. Se reutilizan recursos pertinentes del Figma; no se copia el archivo
`.fig` al proyecto.

### Inicio: herbario infinito

- La superficie del catálogo se explora de forma continua en dos dimensiones,
  con gestos diagonales y sin límites perceptibles.
- Repite cíclicamente las 15 plantas existentes y conserva su distribución,
  proporciones y espacios. Por decisión explícita del usuario, las 15 plantas
  deben seguir accesibles en escritorio, tablet y móvil aunque el Figma muestre
  menos elementos en algunos marcos.
- La repetición debe ser finita en el DOM: no se crean nodos nuevos en cada
  movimiento. El desplazamiento soporta ratón, trackpad y tacto; un arrastre no
  debe activar accidentalmente los enlaces.
- El footer es fijo, siempre visible y está fuera de la superficie desplazable.
- Cada aparición de una planta enlaza a su ficha individual.

### Fichas y lupa

- Crear una página para cada planta y reutilizar el lenguaje visual y la
  estructura común. Presentar los datos existentes (nombre común, nombre
  científico e imagen); completar otros campos solo cuando haya información
  confirmada. La ficha de Tomillo conserva el contenido ya transcrito. No se
  inventan datos botánicos, recursos o servicios.
- En dispositivos con hover, una lupa vintage sigue el puntero y amplía a 2×
  el contenido real bajo su cristal, incluidas imágenes, texto y textura. La
  ampliación queda recortada al círculo y no tapa las interacciones.
- Desactivar la lupa en tacto/sin hover, respetar foco de teclado y
  `prefers-reduced-motion`, y conservar el cursor convencional si la lupa no
  puede inicializarse.

La solución usa HTML5 semántico y BEM, CSS nativo con custom properties y
JavaScript vanilla estricto, sin dependencias externas innecesarias. Los
recursos locales están en `assets/`; las páginas institucionales y de Consulta
no añaden servicios remotos.

## Flujo de trabajo

1. **Joan — análisis visual:** analiza la imagen de referencia, identifica la
   estructura y los detalles observables, registra las dudas y transfiere el
   análisis a Pío.
2. **Pío — HTML:** inspecciona el proyecto y crea o modifica HTML semántico,
   accesible y con clases BEM. Después puede transferir el trabajo a Carlos.
3. **Carlos — CSS:** aplica la especificación visual al HTML existente,
   conservando las clases BEM y las convenciones del proyecto.
4. **Heinrich — JavaScript:** implementa interacciones finitas y accesibles,
   siguiendo las convenciones del proyecto y usando modo estricto, IIFE y
   funciones arrow cuando sean compatibles.
5. **Carlos y Heinrich:** pueden trabajar en paralelo una vez acordado el
   marcado de Pío; CSS y JavaScript deben usar los mismos límites, dimensiones
   y estado de la superficie.
6. **Jose — revisión:** contrasta los cambios aplicables con la rúbrica del
   proyecto, registra hallazgos verificables y delega las correcciones al agente
   correspondiente.
7. **Validación y cierre:** los agentes responsables validan sus cambios,
   actualizan sus tareas y comunican los resultados y las dudas pendientes.

Las fases pueden solaparse cuando sus cambios sean independientes. Si una tarea
depende de otra, registra esa dependencia en la descripción de la tarea de
[TASK.md](./TASK.md).

## Convenciones de seguimiento

- Cada agente es responsable de crear y actualizar únicamente sus tareas en su
  sección de [TASK.md](./TASK.md).
- Registra una tarea cuando empieces trabajo concreto; no inventes tareas para
  fases no solicitadas ni marques como completado trabajo no verificado.
- Usa identificadores consecutivos por agente (`JOAN-001`, `PIO-001`,
  `CARLOS-001`, `HEINRICH-001`, `JOSE-001`) y estados `Pendiente`, `En curso`,
  `Bloqueada` o `Hecha`.
- Actualiza las tareas existentes en lugar de duplicarlas. No borres ni
  reescribas las secciones de otros agentes.
- Si no puedes comprobar un resultado, conserva la tarea abierta y anota qué
  falta validar.
