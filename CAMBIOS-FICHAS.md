# Actualización de fichas — El Herbarium

Base de trabajo: proyecto pec06-lupa-mejorada, versión disponible en la conversación.

## Implementación
- 15 fichas HTML semánticas con la estructura BEM del proyecto: identificación, registro etnobotánico, descripción, hábitat, fitoquímica, fenología, cultura y consulta.
- Imágenes originales del index: no se han generado ni sustituido fotografías botánicas.
- Referencias botánicas consultables al final de las fichas. Para especies sin datos cuantitativos no se inventan porcentajes ni citas históricas. Los textos son divulgativos; no son recomendaciones medicinales. El tomillo conserva el refrán del diseño como referencia cultural y presenta su composición de manera cualitativa.
- Textura de pergamino extraída directamente del PDF de escritorio aportado por el usuario, utilizada únicamente en las fichas.
- Adaptaciones según la referencia: escritorio con cuatro columnas y cinco especies relacionadas; tablet con una columna de contenidos y tres relacionadas; móvil con imagen, identificación y contenidos en una columna, buscador al final y sin relacionadas (como el diseño).
- Buscador accesible de resultados enlazados a las fichas, sin filtrar ni reordenar el índice. Admite tildes, mayúsculas, nombres científicos, flechas, Tab, Enter y Escape.
- Se conserva la lupa de la versión mejorada. El desplazamiento se normaliza al intervalo (-dimensión, 0] para el mosaico de nueve rejillas, evitando el umbral del 50 % en el cálculo original.
- La consulta mantiene su implementación existente (demostración local); no se integra ningún servicio remoto de IA en esta actualización.

## Validación
- Sintaxis JS: node --check.
- Pruebas unitarias simuladas del buscador: nombres, tildes, alias, rutas, teclado, Escape y cierre externo.
- Comprobación matemática de la normalización del mosaico.
- Validación estática de las 15 fichas, 75 enlaces relacionados, rutas de recursos, identificadores únicos y existencia de un h1.
- Pendiente: inspección visual real y prueba de interacción en Live Server a tamaños de escritorio, tablet y móvil. No se pudo ejecutar un navegador local en este entorno.

Si ya has aplicado otros cambios en Copilot sobre el proyecto, compara los archivos actualizados antes de sustituirlos: no forman parte de la versión base disponible aquí.
