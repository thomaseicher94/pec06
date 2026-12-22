(() => {
  "use strict";

  if (document.documentElement.hasAttribute("data-herbario-scripts-inicializados")) {
    return;
  }
  document.documentElement.setAttribute("data-herbario-scripts-inicializados", "");

  const normalizarTexto = (texto) =>
    texto
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase("es")
      .trim();

  // Catálogo único: las rutas coinciden con las fichas y no con las copias del mosaico.
  const catalogoPlantas = [
    { nombre: "Olivo", cientifico: "Olea europaea", url: "ficha-olivo.html" },
    { nombre: "Cantueso", cientifico: "Lavandula stoechas", url: "ficha-cantueso.html" },
    { nombre: "Romero", cientifico: "Salvia rosmarinus", url: "ficha-romero.html", alias: "Rosmarinus officinalis" },
    { nombre: "Tomillo", cientifico: "Thymus vulgaris", url: "ficha-tomillo.html" },
    { nombre: "Encina", cientifico: "Quercus ilex", url: "ficha-encina.html" },
    { nombre: "Jara pringosa", cientifico: "Cistus ladanifer", url: "ficha-jara-pringosa.html" },
    { nombre: "Madroño", cientifico: "Arbutus unedo", url: "ficha-madrono.html" },
    { nombre: "Pino piñonero", cientifico: "Pinus pinea", url: "ficha-pino-pinonero.html" },
    { nombre: "Adelfa", cientifico: "Nerium oleander", url: "ficha-adelfa.html" },
    { nombre: "Lentisco", cientifico: "Pistacia lentiscus", url: "ficha-lentisco.html" },
    { nombre: "Alcornoque", cientifico: "Quercus suber", url: "ficha-alcornoque.html" },
    { nombre: "Haya", cientifico: "Fagus sylvatica", url: "ficha-haya.html" },
    { nombre: "Acebo", cientifico: "Ilex aquifolium", url: "ficha-acebo.html" },
    { nombre: "Dedalera", cientifico: "Digitalis purpurea", url: "ficha-dedalera.html" },
    { nombre: "Flor de nieve", cientifico: "Leontopodium alpinum", url: "ficha-flor-de-nieve.html", alias: "Leontopodium nivale subsp. alpinum Edelweiss" },
  ];

  const eliminarReferenciasDuplicadas = (raiz) => {
    raiz.removeAttribute("id");
    raiz.removeAttribute("aria-labelledby");
    raiz.removeAttribute("aria-describedby");

    raiz.querySelectorAll("[id]").forEach((elemento) => {
      elemento.removeAttribute("id");
      elemento.removeAttribute("aria-labelledby");
      elemento.removeAttribute("aria-describedby");
      elemento.removeAttribute("for");
    });
  };

  const crearRepeticion = (rejilla, indice) => {
    const repeticion = rejilla.cloneNode(true);
    eliminarReferenciasDuplicadas(repeticion);
    repeticion.removeAttribute("data-herbario-rejilla-fuente");
    repeticion.dataset.herbarioRepeticion = String(indice);
    repeticion.setAttribute("aria-label", `Repetición ${indice} del catálogo de plantas`);
    return repeticion;
  };

  const iniciarHerbarioInfinito = () => {
    const viewport = document.querySelector(
      ".herbario-infinito__viewport[data-herbario-viewport]",
    );
    const superficie = document.querySelector(
      ".herbario-infinito__superficie[data-herbario-superficie]",
    );
    const rejillaFuente = document.querySelector(
      ".coleccion-plantas__rejilla[data-herbario-rejilla-fuente]",
    );
    const coleccion = rejillaFuente?.closest(".coleccion-plantas");

    if (!viewport || !superficie || !rejillaFuente || !coleccion) {
      return null;
    }

    const decodificarImagenes = (raiz) =>
      Promise.allSettled(
        Array.from(
          raiz.querySelectorAll(".coleccion-plantas__imagen"),
          (imagen) => {
            if (typeof imagen.decode !== "function") {
              return Promise.resolve();
            }

            return imagen.decode().catch((error) => {
              throw new Error(
                `No se pudo decodificar ${imagen.currentSrc || imagen.src}: ${error.message}`,
              );
            });
          },
        ),
      ).then((resultados) => {
        const errores = resultados
          .filter((resultado) => resultado.status === "rejected")
          .map((resultado) => resultado.reason.message);

        if (errores.length > 0) {
          throw new Error(errores.join("\n"));
        }
      });

    const rejillas = [rejillaFuente];
    const seccion = coleccion;
    const gridsClonados = [];
    const posicionesClon = [
      [-1, -1],
      [0, -1],
      [1, -1],
      [-1, 0],
      [1, 0],
      [-1, 1],
      [0, 1],
      [1, 1],
    ];
    let anchoBaldosa = 0;
    let altoBaldosa = 0;
    let desplazamientoX = 0;
    let desplazamientoY = 0;
    let movimientoPendienteX = 0;
    let movimientoPendienteY = 0;
    let solicitudMovimiento = 0;
    let solicitudGeometria = 0;
    let observadorRedimensionado = null;
    let lupa = null;
    let lente = null;
    let contenidoLente = null;
    let mosaicoLente = null;
    let mediaHoverFino = null;
    let lupaLista = false;
    let mosaicoListo = false;
    let falloLupaReportado = false;
    let posicionPuntero = null;
    let solicitudLupa = 0;
    const enlacesLente = new WeakMap();
    let enlaceLenteActivo = null;

    const estadoArrastre = {
      idPuntero: null,
      inicioX: 0,
      inicioY: 0,
      anteriorX: 0,
      anteriorY: 0,
      arrastrando: false,
    };
    let cancelarClickDeArrastre = false;

    const normalizarDesplazamiento = (valor, dimension) => {
      if (dimension <= 0) {
        return 0;
      }

      // El desplazamiento queda en (-dimension, 0]. La primera copia
      // siempre comienza antes del borde visible y no queda media pantalla vacía.
      return valor - Math.ceil(valor / dimension) * dimension;
    };

    const sincronizarEstilosDelMosaico = () => {
      if (!mosaicoLente) {
        return;
      }

      const transformacionLente = mosaicoLente.style.transform;
      mosaicoLente.style.cssText = superficie.style.cssText;
      mosaicoLente.style.transformOrigin = "0 0";
      mosaicoLente.style.transform = transformacionLente;
      const seccionClonada = mosaicoLente.querySelector(".coleccion-plantas");
      if (seccionClonada) {
        seccionClonada.style.cssText = seccion.style.cssText;
      }

      const rejillasReales = [rejillaFuente, ...gridsClonados];
      const rejillasDeLupa = Array.from(
        mosaicoLente.querySelectorAll(".coleccion-plantas__rejilla"),
      );

      rejillasReales.forEach((rejilla, indice) => {
        const rejillaClonada = rejillasDeLupa[indice];
        if (!rejillaClonada) {
          return;
        }

        rejillaClonada.style.cssText = rejilla.style.cssText;
        const plantasReales = Array.from(
          rejilla.querySelectorAll(".coleccion-plantas__pieza[data-planta-id]"),
        );
        const plantasClonadas = Array.from(
          rejillaClonada.querySelectorAll(".coleccion-plantas__pieza[data-planta-id]"),
        );

        plantasReales.forEach((planta, indicePlanta) => {
          if (plantasClonadas[indicePlanta]) {
            plantasClonadas[indicePlanta].hidden = planta.hidden;
          }
        });
      });
    };

    const sincronizarPanLupa = () => {
      if (!lupaLista || !posicionPuntero || !mosaicoLente || lupa.hidden) {
        return;
      }

      const rectanguloViewport = viewport.getBoundingClientRect();
      // Usar medidas subpíxel y un único sistema de coordenadas (viewport).
      const rectanguloLente = lente.getBoundingClientRect();
      const rectanguloLupa = lupa.getBoundingClientRect();
      const radioX = rectanguloLente.width / 2;
      const radioY = rectanguloLente.height / 2;
      const offsetLenteX = rectanguloLente.left - rectanguloLupa.left;
      const offsetLenteY = rectanguloLente.top - rectanguloLupa.top;
      const xLocal = posicionPuntero.x - rectanguloViewport.left;
      const yLocal = posicionPuntero.y - rectanguloViewport.top;

      mosaicoLente.style.transform =
        `translate3d(${radioX - xLocal * 2}px, ${radioY - yLocal * 2}px, 0) scale(2)`;
      lupa.style.transform =
        `translate3d(${xLocal - radioX - offsetLenteX}px, ${yLocal - radioY - offsetLenteY}px, 0)`;
      viewport.dataset.lupaInicializada = "";

      // La copia no recibe eventos: reproduce el estado visual del enlace real.
      const enlaceReal = document.elementFromPoint(posicionPuntero.x, posicionPuntero.y)
        ?.closest(".coleccion-plantas__enlace[data-planta-enlace]");
      const enlaceAmpliado = enlacesLente.get(enlaceReal);
      if (enlaceLenteActivo !== enlaceAmpliado) {
        enlaceLenteActivo?.classList.remove("coleccion-plantas__enlace--bajo-lupa");
        enlaceAmpliado?.classList.add("coleccion-plantas__enlace--bajo-lupa");
        enlaceLenteActivo = enlaceAmpliado;
      }
    };

    const programarPosicionLupa = () => {
      if (solicitudLupa || !lupaLista) {
        return;
      }

      solicitudLupa = window.requestAnimationFrame(() => {
        solicitudLupa = 0;
        sincronizarPanLupa();
      });
    };

    const actualizarPosicionSuperficie = () => {
      seccion.style.left = `${anchoBaldosa + desplazamientoX}px`;
      seccion.style.top = `${altoBaldosa + desplazamientoY}px`;
      const seccionClonada = mosaicoLente?.querySelector(".coleccion-plantas");
      if (seccionClonada) {
        seccionClonada.style.left = seccion.style.left;
        seccionClonada.style.top = seccion.style.top;
      }
      programarPosicionLupa();
    };

    const aplicarMovimientoPendiente = () => {
      solicitudMovimiento = 0;
      if (!mosaicoListo) {
        return;
      }

      if (anchoBaldosa <= 0 || altoBaldosa <= 0) {
        movimientoPendienteX = 0;
        movimientoPendienteY = 0;
        return;
      }

      desplazamientoX = normalizarDesplazamiento(
        desplazamientoX + movimientoPendienteX,
        anchoBaldosa,
      );
      desplazamientoY = normalizarDesplazamiento(
        desplazamientoY + movimientoPendienteY,
        altoBaldosa,
      );
      movimientoPendienteX = 0;
      movimientoPendienteY = 0;
      actualizarPosicionSuperficie();
    };

    const programarMovimiento = () => {
      if (!solicitudMovimiento) {
        solicitudMovimiento = window.requestAnimationFrame(aplicarMovimientoPendiente);
      }
    };

    const sumarMovimiento = (deltaX, deltaY) => {
      movimientoPendienteX += deltaX;
      movimientoPendienteY += deltaY;
      programarMovimiento();
    };

    const alturaViewportDisponible = () => {
      // El pie ocupa su propia fila del viewport, sin una altura fija supuesta.
      const principal = document.querySelector("main");
      return Math.max(1, principal?.clientHeight || viewport.clientHeight);
    };

    const actualizarGeometria = () => {
      solicitudGeometria = 0;
      const ancho = viewport.getBoundingClientRect().width;
      if (ancho <= 0) {
        return;
      }

      viewport.style.position = "relative";
      viewport.style.overflow = "hidden";
      viewport.style.overscrollBehavior = "contain";
      viewport.style.touchAction = "none";
      viewport.style.width = "100%";
      viewport.style.height = `${alturaViewportDisponible()}px`;
      superficie.style.position = "absolute";
      superficie.style.left = "0";
      superficie.style.top = "0";

      anchoBaldosa = ancho;
      rejillaFuente.style.position = "absolute";
      rejillaFuente.style.left = "0";
      rejillaFuente.style.top = "0";
      rejillaFuente.style.width = `${anchoBaldosa}px`;
      rejillaFuente.style.margin = "0";
      seccion.style.position = "absolute";
      seccion.style.width = `${anchoBaldosa}px`;
      seccion.style.left = `${anchoBaldosa + desplazamientoX}px`;
      seccion.style.top = `${altoBaldosa + desplazamientoY}px`;
      seccion.style.margin = "0";

      altoBaldosa = Math.max(1, rejillaFuente.getBoundingClientRect().height);
      seccion.style.height = `${altoBaldosa}px`;
      superficie.style.width = `${anchoBaldosa * 3}px`;
      superficie.style.height = `${altoBaldosa * 3}px`;
      desplazamientoX = normalizarDesplazamiento(desplazamientoX, anchoBaldosa);
      desplazamientoY = normalizarDesplazamiento(desplazamientoY, altoBaldosa);

      gridsClonados.forEach((rejilla, indice) => {
        const [columna, fila] = posicionesClon[indice];
        rejilla.style.position = "absolute";
        rejilla.style.left = `${columna * anchoBaldosa}px`;
        rejilla.style.top = `${fila * altoBaldosa}px`;
        rejilla.style.width = `${anchoBaldosa}px`;
        rejilla.style.margin = "0";
      });

      actualizarPosicionSuperficie();
      sincronizarEstilosDelMosaico();
    };

    function programarGeometria() {
      if (!solicitudGeometria) {
        solicitudGeometria = window.requestAnimationFrame(actualizarGeometria);
      }
    }

    for (let indice = 1; indice <= 8; indice += 1) {
      const repeticion = crearRepeticion(rejillaFuente, indice);
      gridsClonados.push(repeticion);
      rejillas.push(repeticion);
      seccion.append(repeticion);
    }

    const marcarMosaicoListo = () => {
      mosaicoListo = true;
      programarMovimiento();
    };

    decodificarImagenes(superficie)
      .then(marcarMosaicoListo)
      .catch((error) => {
        console.error(
          "No se pudieron preparar todas las imágenes del herbario infinito.",
          error,
        );
        marcarMosaicoListo();
      });

    rejillaFuente.style.position = "absolute";
    rejillaFuente.style.left = "0";
    rejillaFuente.style.top = "0";
    seccion.style.position = "absolute";
    superficie.style.position = "absolute";
    viewport.style.touchAction = "none";
    viewport.style.overscrollBehavior = "contain";

    const ocultarLupa = () => {
      if (lupa) {
        lupa.hidden = true;
      }
      posicionPuntero = null;
      enlaceLenteActivo?.classList.remove("coleccion-plantas__enlace--bajo-lupa");
      enlaceLenteActivo = null;
      viewport.removeAttribute("data-lupa-inicializada");
    };

    const fallarLupa = (error) => {
      if (falloLupaReportado) {
        return;
      }

      falloLupaReportado = true;
      console.error("No se pudo inicializar la lupa vintage; se conserva el cursor normal.", error);
      ocultarLupa();
    };

    const prepararClonLupa = (imagenAsset) => {
      if (!imagenAsset.complete || imagenAsset.naturalWidth <= 0) {
        fallarLupa(new Error("No se cargó assets/lupa-vintage.png."));
        return;
      }

      try {
        mosaicoLente = superficie.cloneNode(true);
        eliminarReferenciasDuplicadas(mosaicoLente);
        mosaicoLente.removeAttribute("data-herbario-superficie");
        mosaicoLente
          .querySelectorAll("[data-herbario-rejilla-fuente], [data-herbario-repeticion]")
          .forEach((rejilla) => {
            rejilla.removeAttribute("data-herbario-rejilla-fuente");
            rejilla.removeAttribute("data-herbario-repeticion");
          });
        mosaicoLente.setAttribute("aria-hidden", "true");
        mosaicoLente.setAttribute("inert", "");
        mosaicoLente.inert = true;
        mosaicoLente.style.pointerEvents = "none";

        const enlacesReales = superficie.querySelectorAll(".coleccion-plantas__enlace");
        mosaicoLente.querySelectorAll(".coleccion-plantas__enlace").forEach((enlace, indice) => {
          enlacesLente.set(enlacesReales[indice], enlace);
          enlace.removeAttribute("href");
          enlace.setAttribute("tabindex", "-1");
          enlace.setAttribute("aria-hidden", "true");
        });

        contenidoLente.replaceChildren(mosaicoLente);
        sincronizarEstilosDelMosaico();

        lupa.hidden = true;
        lupa.style.pointerEvents = "none";
        contenidoLente.style.pointerEvents = "none";

        decodificarImagenes(mosaicoLente)
          .then(() => {
            lupaLista = true;
            sincronizarEstilosDelMosaico();
            programarPosicionLupa();
          })
          .catch((error) =>
            fallarLupa(
              new Error(`No se pudieron preparar las imágenes de la lupa: ${error.message}`),
            ),
          );
      } catch (error) {
        fallarLupa(error);
      }
    };

    const iniciarLupa = () => {
      if (!window.matchMedia) {
        return;
      }

      mediaHoverFino = window.matchMedia("(hover: hover) and (pointer: fine)");
      if (!mediaHoverFino.matches) {
        return;
      }

      lupa = viewport.querySelector(".lupa-vintage[data-lupa]");
      lente = lupa?.querySelector(".lupa-vintage__lente[data-lupa-lente]");
      contenidoLente = lupa?.querySelector(".lupa-vintage__contenido[data-lupa-contenido]");
      const montura = lupa?.querySelector(".lupa-vintage__montura");
      const mango = lupa?.querySelector(".lupa-vintage__mango");

      if (
        !lupa ||
        !lente ||
        !contenidoLente ||
        contenidoLente.parentElement !== lente ||
        !montura ||
        !mango ||
        montura.parentElement !== lupa ||
        mango.parentElement !== lupa
      ) {
        fallarLupa(
          new Error(
            "Falta el contrato DOM de la lupa vintage y sus hermanos de montura/mango.",
          ),
        );
        return;
      }

      const imagenAsset = new window.Image();
      imagenAsset.addEventListener(
        "load",
        () => {
          const decodificacion =
            typeof imagenAsset.decode === "function"
              ? imagenAsset.decode()
              : Promise.resolve();
          decodificacion
            .then(() => prepararClonLupa(imagenAsset))
            .catch((error) =>
              fallarLupa(
                new Error(`No se pudo decodificar assets/lupa-vintage.png: ${error.message}`),
              ),
            );
        },
        { once: true },
      );
      imagenAsset.addEventListener(
        "error",
        () => fallarLupa(new Error("Falló la carga local de assets/lupa-vintage.png.")),
        { once: true },
      );
      imagenAsset.src = new URL("assets/lupa-vintage.png", document.baseURI).href;

      const actualizarDisponibilidadLupa = (evento) => {
        if (!evento.matches) {
          ocultarLupa();
        }
      };

      if (mediaHoverFino.addEventListener) {
        mediaHoverFino.addEventListener("change", actualizarDisponibilidadLupa);
      } else if (mediaHoverFino.addListener) {
        mediaHoverFino.addListener(actualizarDisponibilidadLupa);
      }
    };

    viewport.addEventListener(
      "pointerdown",
      (evento) => {
        if (
          evento.isPrimary === false ||
          (evento.pointerType === "mouse" && evento.button !== 0)
        ) {
          return;
        }

        if (evento.pointerType === "touch") {
          ocultarLupa();
        }

        estadoArrastre.idPuntero = evento.pointerId;
        estadoArrastre.inicioX = evento.clientX;
        estadoArrastre.inicioY = evento.clientY;
        estadoArrastre.anteriorX = evento.clientX;
        estadoArrastre.anteriorY = evento.clientY;
        estadoArrastre.arrastrando = false;
      },
      { passive: true },
    );

    const manejarMovimientoPuntero = (evento) => {
      const rectangulo = viewport.getBoundingClientRect();
      const punteroEnViewport =
        (evento.target === viewport || viewport.contains(evento.target)) &&
        evento.clientX >= rectangulo.left && evento.clientX < rectangulo.right &&
        evento.clientY >= rectangulo.top && evento.clientY < rectangulo.bottom;

      if (!punteroEnViewport || evento.pointerType === "touch") {
        ocultarLupa();
      }
      if (
        punteroEnViewport &&
        evento.pointerType !== "touch" &&
        mediaHoverFino?.matches &&
        lupaLista
      ) {
        posicionPuntero = { x: evento.clientX, y: evento.clientY };
        if (!lupa.hidden) {
          programarPosicionLupa();
        } else {
          lupa.hidden = false;
          programarPosicionLupa();
        }
      }

      if (evento.pointerId !== estadoArrastre.idPuntero) {
        return;
      }

      const deltaDesdeInicioX = evento.clientX - estadoArrastre.inicioX;
      const deltaDesdeInicioY = evento.clientY - estadoArrastre.inicioY;
      if (
        !estadoArrastre.arrastrando &&
        Math.hypot(deltaDesdeInicioX, deltaDesdeInicioY) >= 5
      ) {
        estadoArrastre.arrastrando = true;
        sumarMovimiento(deltaDesdeInicioX, deltaDesdeInicioY);
        estadoArrastre.anteriorX = evento.clientX;
        estadoArrastre.anteriorY = evento.clientY;
        evento.preventDefault();
        return;
      }

      if (estadoArrastre.arrastrando) {
        sumarMovimiento(
          evento.clientX - estadoArrastre.anteriorX,
          evento.clientY - estadoArrastre.anteriorY,
        );
        evento.preventDefault();
      }

      estadoArrastre.anteriorX = evento.clientX;
      estadoArrastre.anteriorY = evento.clientY;
    };

    window.addEventListener("pointermove", manejarMovimientoPuntero, {
      passive: false,
    });

    const finalizarArrastre = (evento, fueCancelado = false) => {
      if (evento.pointerId !== estadoArrastre.idPuntero) {
        return;
      }

      if (estadoArrastre.arrastrando) {
        if (!fueCancelado) {
          sumarMovimiento(
            evento.clientX - estadoArrastre.anteriorX,
            evento.clientY - estadoArrastre.anteriorY,
          );
        }
        cancelarClickDeArrastre = true;
        window.setTimeout(() => {
          cancelarClickDeArrastre = false;
        }, 0);
      }

      estadoArrastre.idPuntero = null;
      estadoArrastre.arrastrando = false;

      const rectangulo = viewport.getBoundingClientRect();
      const sigueDentro =
        evento.clientX >= rectangulo.left &&
        evento.clientX <= rectangulo.right &&
        evento.clientY >= rectangulo.top &&
        evento.clientY <= rectangulo.bottom;

      if (!sigueDentro) {
        ocultarLupa();
      }
    };

    window.addEventListener("pointerup", (evento) => finalizarArrastre(evento));
    window.addEventListener("pointercancel", (evento) =>
      finalizarArrastre(evento, true),
    );
    viewport.addEventListener("pointerleave", (evento) => {
      if (evento.pointerType !== "touch") {
        ocultarLupa();
      }
    });
    window.addEventListener("blur", ocultarLupa);

    viewport.addEventListener("dragstart", (evento) => {
      if (estadoArrastre.idPuntero !== null) {
        evento.preventDefault();
      }
    });

    viewport.addEventListener(
      "click",
      (evento) => {
        if (evento.detail === 0 || !cancelarClickDeArrastre) {
          return;
        }

        const enlace = evento.target.closest?.(
          ".coleccion-plantas__enlace[data-planta-enlace]",
        );
        if (!enlace) {
          return;
        }

        cancelarClickDeArrastre = false;
        evento.preventDefault();
        evento.stopImmediatePropagation();
      },
      true,
    );

    viewport.addEventListener(
      "wheel",
      (evento) => {
        if (evento.deltaX === 0 && evento.deltaY === 0) {
          return;
        }

        evento.preventDefault();
        sumarMovimiento(-evento.deltaX, -evento.deltaY);
      },
      { passive: false },
    );

    const iniciarObservadores = () => {
      if (window.ResizeObserver) {
        observadorRedimensionado = new ResizeObserver(programarGeometria);
        observadorRedimensionado.observe(viewport);
        observadorRedimensionado.observe(rejillaFuente);
        const principal = document.querySelector("main");
        if (principal) observadorRedimensionado.observe(principal);
      }
      window.addEventListener("resize", programarGeometria, { passive: true });
      window.addEventListener("orientationchange", programarGeometria, {
        passive: true,
      });
    };

    actualizarGeometria();
    iniciarObservadores();
    iniciarLupa();

  };

  const iniciarBuscadorPlantas = () => {
    const buscador = document.querySelector(".buscador-plantas");
    const campo = buscador?.querySelector(".buscador-plantas__campo");
    const resultados = buscador?.querySelector(".buscador-plantas__resultados");
    const estado = buscador?.querySelector(".buscador-plantas__estado");

    if (!campo || !resultados || !estado) {
      return;
    }

    const cerrarResultados = () => {
      resultados.hidden = true;
      estado.textContent = "";
    };

    const crearResultado = (planta) => {
      const elemento = document.createElement("li");
      elemento.classList.add("buscador-plantas__resultado");
      const enlace = document.createElement("a");
      enlace.classList.add("buscador-plantas__enlace");
      enlace.href = planta.url;
      enlace.title = `Ver ficha de ${planta.nombre}`;

      const nombre = document.createElement("strong");
      nombre.textContent = planta.nombre;
      const cientifico = document.createElement("span");
      cientifico.textContent = planta.cientifico;

      enlace.append(nombre, cientifico);
      elemento.append(enlace);
      return elemento;
    };

    const mostrarResultados = () => {
      const consulta = normalizarTexto(campo.value);
      resultados.replaceChildren();

      if (!consulta) {
        cerrarResultados();
        return;
      }

      const coincidencias = catalogoPlantas.filter((planta) =>
        normalizarTexto(`${planta.nombre} ${planta.cientifico} ${planta.alias || ""}`).includes(consulta),
      );

      coincidencias.forEach((planta) => resultados.append(crearResultado(planta)));

      if (!coincidencias.length) {
        const aviso = document.createElement("li");
        aviso.classList.add("buscador-plantas__sin-resultados");
        aviso.textContent = "No se encontraron plantas.";
        resultados.append(aviso);
      }

      resultados.hidden = false;
      estado.textContent = coincidencias.length
        ? `${coincidencias.length} resultado(s). Usa las flechas o Tab para seleccionar.`
        : "No se encontraron plantas.";
    };

    const navegarResultados = (evento) => {
      if (evento.key === "Escape") {
        evento.preventDefault();
        campo.focus();
        cerrarResultados();
        return;
      }

      if (!["ArrowDown", "ArrowUp", "Enter"].includes(evento.key) || resultados.hidden) {
        return;
      }

      const enlaces = Array.from(resultados.querySelectorAll("a"));
      if (!enlaces.length) {
        return;
      }

      // Los resultados son enlaces reales: Enter activa el enlace enfocado.
      if (evento.key === "Enter") {
        if (document.activeElement === campo) {
          evento.preventDefault();
          const exacto = catalogoPlantas.find((planta) =>
            [planta.nombre, planta.cientifico].some((nombre) =>
              normalizarTexto(nombre) === normalizarTexto(campo.value),
            ),
          );
          if (exacto || enlaces.length === 1) {
            window.location.href = exacto?.url || enlaces[0].href;
          } else {
            enlaces[0].focus();
          }
        }
        return;
      }

      evento.preventDefault();
      const indice = enlaces.indexOf(document.activeElement);
      if (evento.key === "ArrowDown") {
        enlaces[(indice + 1) % enlaces.length].focus();
      } else {
        enlaces[indice <= 0 ? enlaces.length - 1 : indice - 1].focus();
      }
    };

    campo.addEventListener("input", mostrarResultados);
    campo.addEventListener("focus", mostrarResultados);
    buscador.addEventListener("keydown", navegarResultados);
    buscador.addEventListener("focusout", (evento) => {
      if (!buscador.contains(evento.relatedTarget)) {
        cerrarResultados();
      }
    });
    document.addEventListener("pointerdown", (evento) => {
      if (!buscador.contains(evento.target)) {
        cerrarResultados();
      }
    });
  };

  const iniciarChatBotanico = () => {
    const consulta = document.querySelector(".consulta-botanica[data-botanico]");
    const formulario = consulta?.querySelector(".conversacion-botanica__formulario");
    const entrada = consulta?.querySelector(".conversacion-botanica__entrada");
    const mensajes = consulta?.querySelector(".conversacion-botanica__mensajes");
    const estado = consulta?.querySelector(".conversacion-botanica__estado");
    const boton = formulario?.querySelector("button");
    const nombre = consulta?.querySelector(".perfil-botanico__nombre")?.textContent;

    if (!consulta || !formulario || !entrada || !mensajes || !estado || !boton || !nombre) {
      return;
    }

    const historial = [];
    let enviando = false;

    const agregarMensaje = (rol, texto) => {
      const mensaje = document.createElement("li");
      const metadatos = document.createElement("div");
      const autor = document.createElement("p");
      const hora = document.createElement("time");
      const contenido = document.createElement("p");
      const esBotanico = rol === "assistant";

      mensaje.classList.add("conversacion-botanica__mensaje",
        esBotanico ? "conversacion-botanica__mensaje--botanico" :
          "conversacion-botanica__mensaje--investigador");
      metadatos.classList.add("conversacion-botanica__metadatos");
      autor.classList.add("conversacion-botanica__autor");
      contenido.classList.add("conversacion-botanica__texto");
      autor.textContent = esBotanico ? nombre.toUpperCase() + " · IA" : "Tú · Investigador";
      const ahora = new Date();
      hora.dateTime = ahora.toISOString();
      hora.textContent = ahora.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
      contenido.textContent = texto;
      metadatos.append(autor, hora);
      mensaje.append(metadatos, contenido);
      mensajes.append(mensaje);
      mensajes.scrollTop = mensajes.scrollHeight;
      return mensaje;
    };

    entrada.addEventListener("input", () => entrada.setCustomValidity(""));

    entrada.addEventListener("keydown", (evento) => {
      if (evento.key === "Enter" && !evento.shiftKey && !evento.isComposing) {
        evento.preventDefault();
        if (!enviando) formulario.requestSubmit();
      }
    });

    formulario.addEventListener("submit", async (evento) => {
      evento.preventDefault();
      if (enviando) return;

      const texto = entrada.value.trim();
      if (!texto) {
        entrada.setCustomValidity("Escribe una pregunta antes de enviar.");
        entrada.reportValidity();
        return;
      }

      enviando = true;
      boton.disabled = true;
      entrada.readOnly = true;
      entrada.value = "";
      estado.textContent = "El botánico está preparando su respuesta…";
      const mensajeUsuario = agregarMensaje("user", texto);

      try {
        const recientes = [...historial.slice(-12), { role: "user", content: texto }];
        const respuesta = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ botanico: consulta.dataset.botanico, mensajes: recientes }),
          signal: AbortSignal.timeout(65000),
        });

        if (!respuesta.headers.get("content-type")?.includes("application/json")) {
          throw new Error("Abre el proyecto con el servidor Node (npm start), no con Live Server.");
        }

        const datos = await respuesta.json();
        if (!respuesta.ok || typeof datos.respuesta !== "string" || !datos.respuesta.trim()) {
          throw new Error(datos.error || "No se recibió una respuesta de la IA.");
        }

        historial.push({ role: "user", content: texto }, { role: "assistant", content: datos.respuesta });
        if (historial.length > 12) historial.splice(0, historial.length - 12);
        agregarMensaje("assistant", datos.respuesta);
        estado.textContent = "";
      } catch (error) {
        mensajeUsuario.remove();
        entrada.value = texto;
        estado.textContent = error.name === "TimeoutError" ?
          "La consulta ha tardado demasiado. Vuelve a enviarla." :
          "No se pudo enviar la consulta. " + (error.message || "Inténtalo de nuevo.");
      } finally {
        enviando = false;
        boton.disabled = false;
        entrada.readOnly = false;
        entrada.focus();
      }
    });
  };

  const iniciarContactoLocal = () => {
    const formulario = document.querySelector(".formulario-contacto");
    const estado = document.querySelector(".formulario-contacto__estado");

    if (!formulario || !estado) {
      return;
    }

    formulario.addEventListener("submit", (evento) => {
      evento.preventDefault();
      estado.textContent =
        "Demostración local: el formulario es válido, pero no se envía ni se guarda ningún dato.";
      estado.hidden = false;
      estado.focus();
    });
  };

  iniciarHerbarioInfinito();
  iniciarBuscadorPlantas();
  iniciarChatBotanico();
  iniciarContactoLocal();
})();
