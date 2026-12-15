# Brújula de Marca

App web estática en español que convierte las respuestas de un emprendedor en un kit de identidad de marca.
El brief completo está en `BRIEF.md`; este archivo resume cómo está hecho el código y qué se decidió.

**Estado:** Fases 1 (cuestionario y diagnóstico), 2 (color, tipografía, voz, kit y exportaciones) y 3 (biblioteca, enlace para el cliente, calibración e IA opcional) terminadas.
Pendiente fuera del código: que un abogado revise el texto de autorización del cliente (Ley 1581 de 2012).

## Comandos

| Comando | Qué hace |
|---|---|
| `npm install` | Instala dependencias (versiones fijas en `package.json`). |
| `npm run dev` | Servidor de desarrollo en http://localhost:5173 |
| `npm test` | Pruebas unitarias con Vitest (motores, datos, textos y contraste). |
| `npm run typecheck` | TypeScript estricto sin emitir. |
| `npm run build` | Typecheck + build de producción en `dist/` (incluye `sw.js` para uso sin conexión). |
| `npm run preview` | Sirve `dist/` en http://localhost:4173 |
| `npm run e2e` | Recorrido Exprés completo en Chromium con Playwright: cuestionario, diagnóstico, laboratorio de color, tipografía y voz (con el cambio a vos), kit y todas las descargas de Exportar (revisa el PNG, las páginas y secciones del manual, los tokens y el JSON), y después la parte sin conexión, que vuelve a exportar el manual y recorre la biblioteca (buscar, duplicar, etiquetar, archivar, comparar, respaldar y restaurar). Antes de apagar el servidor prueba el enlace para el cliente: un segundo navegador con pantalla de celular abre la invitación, autoriza, responde y devuelve el enlace, y el consultor lo recibe y resuelve el conflicto. Antes de apagarlo prueba también la IA con clave contra la API de Anthropic simulada en el navegador (`page.route`): aviso del primer pedido, error de clave, propuestas revisadas y lo que manda el SDK. Al final recorre la calibración: un valor fuera de rango, uno válido con la vista previa marcando el cambio, exportar, volver, importar desde Proyectos, recargar y volver todo; y la IA sin red: con clave avisa que no hay conexión, copiar y pegar revisa la respuesta pegada y las ideas de nombre marcan el parecido con la competencia. Requiere `npm run build` antes. `-- --movil` usa pantalla de celular. Capturas en `tests/e2e/capturas/`. |
| `npm run efectos` | Regenera `docs/efectos-calibrables.md` desde `questions.json`. |
| `node scripts/generarCargadores.mjs` | Regenera `src/features/typography/cargadores.ts` (CSS de cada fuente) y `src/features/export/pdf/archivosWoff.ts` (WOFF para el PDF) desde `src/data/fonts.json`. Correrlo al agregar una fuente o un peso; falla si falta un archivo. |

## Pila

Vite 8, React 19, TypeScript 7 estricto, Tailwind CSS 4 (tokens en CSS), Zustand 5 con `persist` en IndexedDB (localStorage de respaldo),
React Router 8 con `HashRouter`, culori 4 (color en OKLab/OKLCH y contraste WCAG), Inter y las 26 fuentes de marca por Fontsource
(paquetes estáticos, licencia OFL), html-to-image (PNG del brand board), @react-pdf/renderer (manual, brief y board en PDF), uqr 0.1.3 (código QR en SVG, MIT, sin dependencias),
@anthropic-ai/sdk 1.21.0 (SDK oficial de Anthropic, Apache-2.0; solo para la IA opcional, se carga al primer pedido),
Vitest 5 y Playwright.
Solo para pruebas: pdfjs-dist (lee el texto de los PDF generados) y @terrazzo/parser (valida los tokens DTCG).
Sin servicios pagos ni cuentas. Todo corre en el navegador. La única excepción es opcional y está apagada por defecto: la IA con la clave de Anthropic de la persona, que paga ella.

Nota de TS 7: para revisar un archivo suelto con `tsc` hace falta `--ignoreConfig`.

## Estructura

```
src/
  types.ts              Tipos del brief (copiados tal cual) + sección AGREGADO con los tipos nuevos
  data/                 Todo el contenido en JSON (fuente de verdad) e index.ts con exportaciones tipadas
    questions.json      41 preguntas (20 ★ Exprés), textos tú/usted, ayudas, ejemplos por nicho, efectos, supuestos por nicho
    palettes.json       14 familias semilla (HEX exactos del brief)
    emotions.json · archetypes.json · dimensions.json · niches.json · colorNames.json
    fonts.json          Fuentes de marca con sus pesos y los pares de cada familia
    voice.json · conjugaciones.json  Plantillas de voz (plataforma, eslóganes, textos) y verbos por trato
    kit.json            Nueve ideales de Wheeler, umbrales del tipo de logo, prompts, indicadores por señal de éxito, enlace de la SIC
    calibracion.json    Los 41 valores calibrables (valor inicial, rango, paso, origen brief/app) y qué preguntas tienen efectos calibrables
    ia.json             IA opcional: modelos, esfuerzo, textos que se pueden pedir y sus largos, instrucciones del sistema, palabras de cada trato y promesas vigiladas
    knowledge/marcos.json  Marcos teóricos citados y principios
  engine/               Lógica pura, sin React, con pruebas
    personality.ts      Motor de personalidad (Aaker + pasión) y arquetipos (Mark y Pearson)
    contradictions.ts   Las seis reglas de contradicción
    explain.ts          Razones en lenguaje humano ("porque eligió…")
    recorrido.ts        Qué preguntas tocan según duración/etapa, avance y validación
    defaults.ts         Supuestos del modo Exprés por nicho (respuestasEfectivas)
    colorUtil.ts · extraerColores.ts
    oklch.ts            Operaciones en OKLCH (siempre dentro del gamut) y formatos HEX, RGB, HSL, OKLCH, CMYK aproximado
    colorTarget.ts      Posición objetivo T en el mapa (E, P, A, N) y sus razones
    palette.ts          Puntaje de las 14 familias, cuatro propuestas y adaptación a la marca
    contrast.ts         Contraste WCAG, matriz de pares y tono "para letras"
    cvd.ts              Simulación de daltonismo y escala de grises
    typography.ts       Tres pares tipográficos, escala modular 1.25 y frase de prueba
    voice.ts            Perfil de voz, conjugación por trato, plataforma verbal, eslóganes y textos de ejemplo
    calibracion.ts      Catálogo calibrable (valores, coordenadas del mapa y efectos), validación y resolver(): lo que leen los motores
    ia.ts               IA opcional: arma el pedido de un texto, lee la respuesta y revisa cada propuesta (trato, largo, cifras, promesas)
    kit.ts              Índice de solidez, próximos pasos, indicadores, brief de logo, prompts y tokens (CSS, Tailwind 4 y 3, DTCG, Canva)
  i18n/es.json          Todos los textos de la interfaz; los que hablan a la persona llevan { tu, usted }
  store/                Zustand (proyectos, ajustes), almacenamiento (IndexedDB con migración desde localStorage), importar/exportar
                        JSON de un proyecto o del respaldo completo, useAnalisis
  app/                  App (rutas), Layout, ProyectoLayout (pasos), Ajustes (incluye el logo del consultor)
  features/
    projects/           Inicio (la biblioteca), biblioteca.ts (lógica pura: filtros, estado, tamaño, paletas parecidas, datos para comparar),
                        Comparar y RadarComparado (2 o 3 marcas lado a lado), Configuración
    questionnaire/      Cuestionario, entradas por tipo de pregunta, pares visuales SVG, selector de color, vista previa
    studio/             Panel de puntajes en vivo (modo Estudio), con el enlace a la calibración
    calibracion/        Pantalla de calibración (/calibracion) y calibrar.ts (lógica pura: leer números, formato, cambios por grupo, antes/después)
    ia/                 IA opcional: clave.ts (la clave, aparte del store), cliente.ts (llamada con el SDK), PanelIA (propuestas junto a la plantilla), AjustesIA
    diagnosis/          Radar SVG, personaje de fondo, prisma de Kapferer (datos puros en prismaDatos.ts, también los usa el manual), tensiones, pendientes
    color-lab/          Laboratorio de color: mapa, propuestas, detalle editable, contraste, daltonismo, bocetos SVG y comparador
    typography/         Tipografía y voz: pares con vista previa, escala, reglas, perfil de voz, textos editables; cargadores de fuentes
    kit/                Pantalla Kit: brand board (BrandBoard), plataforma, índice de solidez (Solidez), próximos pasos e indicadores (Pasos)
    cliente/            Enlace para el cliente: enlace.ts (lógica pura: comprimir, invitación, devolución, mezcla), Cliente (lo que ve el cliente),
                        Consultor (enlace con QR y recepción de respuestas), CodigoQr
    export/             Pantalla Exportar; descargar.ts (archivos), png.ts (html-to-image), manual.ts (datos puros del manual y del brief)
      pdf/              Documentos de react-pdf (ManualPdf, BriefPdf, BoardPdf, comunes), generar.ts (fuentes y Blob),
                        texto.ts (limpia lo que la fuente no trae), fuentesNavegador.ts (WOFF y precarga), archivosWoff.ts (generado)
  ui/                   Componentes base e íconos SVG
scripts/sinConexion.ts  Plugin de Vite que genera sw.js con la lista de archivos del build
scripts/tablaEfectos.mjs  Genera docs/efectos-calibrables.md
scripts/generarCargadores.mjs  Genera los import() de cada fuente y peso, en CSS y en WOFF (Vite necesita rutas literales)
tests/                  Vitest (*.test.ts) y tests/e2e/expres.mjs (Playwright); golden/analisis-brief.json (huellas de 120 análisis con los valores del brief)
docs/efectos-calibrables.md  Tabla de efectos redactados para revisión
```

## Convenciones

- **Datos en JSON** dentro de `src/data/`, nunca dentro de los componentes. Los JSON se generaron una vez con scripts;
  ahora el JSON es la fuente de verdad y se edita directo.
- **Textos en `src/i18n/es.json`.** Si un texto le habla a la persona, va como `{ "tu": …, "usted": … }`.
  Hay pruebas que fallan si una clave usada con `t('…')` no existe o si un texto suelto tutea.
  Formato compacto: pares tú/usted y listas cortas en una sola línea.
- **Pruebas antes de interfaz** para cada motor. `npm test` y `npm run typecheck` en verde antes de cada commit.
- **Tipos:** los del brief no se cambian; lo nuevo se agrega en la sección AGREGADO de `types.ts`.
- **Accesibilidad:** contraste AA comprobado en `tests/uiContraste.test.ts`; nada de texto bajo 16 px; objetivos táctiles de 44 px;
  el color nunca va solo (cada muestra lleva nombre y HEX; errores con ícono y texto); foco al h1 al cambiar de pantalla.
- **No inventar** estadísticas, estudios ni normas. Si falta un dato, se marca pendiente y se pregunta.
- **Commits pequeños**, uno por tarea, en español.

## Decisiones aprobadas (plan de la Fase 1)

1. Repositorio en GitHub (`brujula-de-marca`) con un commit por tarea; vista previa privada por fase. GitHub Pages más adelante.
2. Deslizadores bipolares: el polo opuesto resta. Las palabras «NUNCA» de E3 restan la mitad. Puntajes recortados a 0–100.
3. E4 pesa 2:1 frente a las señales indirectas. Cada parte se normaliza por separado (principal 1, secundaria 0.5).
4. Los efectos que el brief no traía (40 adjetivos de E3, C2, D6 Similar/Más alto, valores Sostenibilidad y Simplicidad,
   G1, F3, F5) se redactaron como **valor inicial calibrable**: ver `docs/efectos-calibrables.md`.
5. Ejemplos por nicho solo en las ~14 preguntas abiertas. Supuestos Exprés por nicho solo para las preguntas que mueven el motor
   (C2, F3, G2, A4, C5, H1, H2); el resto usa `_general`.
6. Regla 4 («color más común del sector»): el color más repetido de D2; sin D2, el principal de la primera familia afín del nicho.
   «Igual» = ΔE OK < 0.10.

Menores: Pasión visible por defecto con su nota («adaptación cultural, no validada en Colombia») y un interruptor en Ajustes;
las imágenes subidas se guardan como miniatura + colores extraídos; la librería de PDF se decide en el plan de la Fase 2; HashRouter.

## Reglas del recorrido

- **Exprés:** las 20 preguntas ★, más A5 solo si A3 = «renovar». Las no ★ toman el supuesto del nicho (marcado «supuesto»).
- **Completo:** las 41, menos A5 si A3 = «idea».
- A1, A2 y A3 se responden en Configuración; el cuestionario arranca en la primera pendiente.
- «Aún no lo sé» deja la pregunta como tarea pendiente; una respuesta real siempre reemplaza al supuesto.

## Sin conexión

`scripts/sinConexion.ts` genera `dist/sw.js` en cada build con la lista exacta de archivos (versión = huella de esa lista).
Navegación: red primero y, sin red, la página guardada. Archivos: caché primero (con `ignoreVary`, porque algunos servidores
mandan `Vary: Origin`). Solo se registra en producción. El e2e lo comprueba apagando el servidor y recorriendo la app.
Las fuentes de marca no entran en la precarga (serían más de 100 archivos): se descargan al previsualizarlas y el service worker
las guarda en la caché `fuentes-de-marca`, que no se borra al cambiar de versión. Inter, la letra de la app, sí se precarga.
Si una fuente nunca se vio con conexión, la vista previa avisa y usa una letra parecida.
La lista de precarga se arma al final del build (`enforce: 'post'`), después de que Vite borra los `.js` vacíos que deja importar
solo CSS; el build falla si la lista nombra un archivo que no está en `dist/` (`vite preview` respondería con el index.html y lo ocultaría).

## Decisiones aprobadas (plan de la Fase 2)

Respuestas a las dudas del plan:

1. **Publicación:** repositorio público con GitHub Pages (`.github/workflows/pages.yml` prueba, construye y publica en cada push a `main`).
2. **Índice de solidez:** los 9 ideales de Wheeler como cumplido / en camino / pendiente, cada uno con su razón y enlace a la pregunta, y un total «X de 9».
3. **Tercer par tipográfico:** el de la 3.ª familia más cercana. Inter + Source Serif 4 solo si el público tiene 55 años o más (C1 incluye r55_64 o r65)
   o si la marca vive sobre todo en señalética.
4. **Eslóganes:** cinco con plantillas, de menos de 6 palabras, editables y marcados como punto de partida.

Interpretaciones (valores iniciales calibrables; desde el bloque 3 de la Fase 3 sus números están en `src/data/calibracion.json`):

- **Objetivo T:** P = (0, 0, 0.5) + desplazamientos de E2, D6 y F3 (los pares de F3 también mueven el punto). Cada polo de E2 aplica su
  desplazamiento × |valor − 4| / 3. Si falta un componente (p. ej. sin F1), su peso se reparte entre los demás. «Genérico» en F2 baja N a la mitad.
- **Puntaje:** −d + 0.15 si es afín al nicho + bonos de familia (F5) − 0.25 por cada palabra de F2 que aplica − 0.5 si un color vetado
  se parece al principal de la familia (0.2 si se parece al secundario o al acento).
- **Recomendada:** «Tu diferencia» si D3 ≥ 6 o F2 incluye «genérico»; si no, «Equilibrio».
- **Tu diferencia:** 60° o más de tono frente al color común del sector; un principal casi gris (croma OKLCH < 0.03) también cuenta como distinto.
- **Obligatorio:** el de F4 o, si se renueva y conserva colores (A5), el primero de A5. Reemplaza al principal en las cuatro propuestas;
  secundario y acento giran el mismo ángulo de tono y conservan su L y C. Si el principal de la familia es gris, no giran.
- **Ajustes de E2:** Enérgica/Tranquila multiplica el croma de 0.8 a 1.2; Exclusiva oscurece y Cercana aclara hasta 0.08 de L;
  Delicada aclara secundario y acento. Solo a colores no fijados.
- **Fijos:** obligatorio, favorito (ΔE OK < 0.08) o bloqueado a mano. Editar un color lo bloquea. Nunca se modifican, aunque cambien las respuestas.
  «Otra opción» pasa a la siguiente familia candidata de esa estrategia (`edicionesColor[estrategia].variante`) y conserva los bloqueados.
- **Vetados:** un color libre a ΔE OK < 0.10 de uno vetado gira su tono (±30°, ±60°…) hasta alejarse, con aviso.
- **Criterio 3:** los pares recomendados para texto son neutro oscuro sobre neutro claro y el neutro con más contraste sobre el principal.
  Si no llegan a 4.5:1, se mueve lo mínimo la L de un neutro libre (el oscuro solo baja, el claro solo sube). Si los dos están fijados, aviso.
  Los tonos «para letras» se calculan contra el neutro claro. Una prueba recorre los 15 nichos con 30 juegos de respuestas al azar.
- **Mockups con espacios legales:** alimentos (INVIMA, tabla nutricional y sellos, con aviso de verificar la norma vigente),
  turismo (RNT), cosméticos (NSO), social o público (logos de entidades financiadoras).
- **Ajustes:** logo del consultor para el pie del PDF.
- **Principal y texto:** si los ajustes de E2 dejan el principal sin 4.5:1 con el neutro que la familia le pone encima, el principal
  devuelve lo mínimo de luminosidad (hasta 0.12). Así se conserva el diseño de la familia sin llevar los neutros a negro o blanco.

## Laboratorio de color (pantalla)

- El análisis (`analizar` en `src/store/useAnalisis.ts`) calcula `color.objetivo` y `color.propuestas` en cada cambio; no se guardan.
  Se guarda solo lo que decide la persona: `objetivoManual`, `edicionesColor` y `propuestaElegidaId` (acciones `moverObjetivo`,
  `fijarColor`, `otraOpcion`, `elegirPropuesta` del store). Exportar e importar los conserva y valida.
- El mapa se arrastra con el puntero; tres deslizadores (temperatura, firmeza, intensidad) hacen lo mismo con teclado.
- El detalle muestra la propuesta elegida o, si no hay, la recomendada. «Ver los colores como» simula daltonismo y grises en
  el detalle, la matriz y los bocetos.
- Los bocetos usan el tono «para letras» cuando un color de marca va como texto sobre el neutro claro, y el neutro más legible
  sobre cada fondo. Los espacios legales salen del nicho (`colombia`/`colombiaUsted` en `niches.json`).
- «Ajustar» desde un resultado lleva a la pregunta con `?volver=color` (o diagnostico, tipografia, kit) y regresa allí.
- Los bocetos usan el par tipográfico activo (con su peso de títulos real, para no engrosar de mentira fuentes de un solo peso).

## Tipografía y voz

Valores iniciales calibrables, en `src/engine/typography.ts`, `src/engine/voice.ts` y `src/data/voice.json`:

- **Pares:** 1) el de la familia de la propuesta activa (elegida o recomendada); 2) el de la familia más cercana al punto de la marca,
  con un par distinto; 3) Inter + Source Serif 4 si C1 incluye 55 a 64 o 65+, o si H1 pone la señalética primero; si no, la siguiente familia
  cercana. El par elegido (`tipografiaElegida`) se respeta aunque cambien las respuestas, como un color bloqueado.
- **Escala:** razón 1.25 desde 16 px y 10 pt. Con público de 55+ la base sube un paso (20 px, 12,5 pt). Solo se usan pesos 400 y 700
  (600 en Cormorant y Outfit; 400 en las de un solo peso).
- **Trato de la marca:** G1 (tú, usted o vos); sin G1, el de la interfaz. Es distinto del trato de la interfaz, que solo es tú o usted.
- **Ejes de NN/g (1 a 7):** humor = G2 seria_humor; formalidad = 8 − formal_casual; respeto = 8 − respetuosa_irreverente;
  entusiasmo = sobria_entusiasta. Registro de las plantillas: formal si formalidad ≥ 5, casual si ≤ 3, si no equilibrado.
- **Rasgos:** las tres primeras palabras «sí» de E3, en plural con su límite («Cercanos, pero no confianzudos»). Si faltan, se completan
  con la dimensión de personalidad más alta, sin repetir ni usar palabras «nunca».
- **«Así sí / Así no»:** los tres ejes de G2 más alejados del centro, cada uno con un ejemplo por nivel (alto, medio, bajo).
- **Plantillas:** `{quieres}` se conjuga; `{{marca}}` es un dato. Un segmento con un dato vacío se omite y el texto lista la pregunta que falta.
  El posicionamiento deja el hueco a la vista (`[alternativa]`). Las razones citan solo las respuestas que quedaron en el texto final.
- **Eslóganes:** arquetipo principal, valor de B5, emoción de F1, rasgo, arquetipo secundario… y frases de respaldo para que siempre haya cinco.
  Máximo cinco palabras, sin repetir. El elegido (`esloganElegido`) va en la bio y en la firma.
- **Bio:** máximo 150 caracteres; si no cabe, se quita la línea del medio y luego se corta en una palabra.
- **Textos editados:** `textosEditados[clave]` reemplaza al sugerido; «Volver al texto sugerido» lo borra. Exportar e importar los conserva.
- Una prueba recorre los 15 nichos × 3 tratos con eslóganes y otra revisa que con vos o usted no quede ninguna forma de tú.

## Kit y exportaciones

Valores iniciales calibrables, en `src/engine/kit.ts` y `src/data/kit.json`:

- **Índice de solidez:** cada ideal revisa varias partes; cumplido si están todas, en camino si hay alguna, pendiente si ninguna.
  Solo cuentan respuestas reales (no supuestos ni «Aún no lo sé»). La razón nombra lo hecho y lo que falta, con enlace a la pregunta
  o a la pantalla (color, tipografía, diagnóstico). Diferenciación pide unicidad que ningún competidor de D1 podría decir y un principal
  a ΔE OK ≥ 0.10 de los colores de D2 (sin D2, del color común del sector). Flexibilidad pide H1, H2 y una paleta legible
  (4.5:1 en los dos pares de texto y sin alertas de daltonismo). Coherencia: sin tensiones, o cada tensión decidida («Mantener»).
- **Tipo de logo:** sin nombre, símbolo; hasta 10 letras y 2 palabras (sin contar «de», «la», «y»…), logotipo; 3 palabras o más
  o 15 letras o más, monograma; si no, símbolo con el nombre. Con bordado o serigrafía en H2 se pide evitar degradados.
- **Plataforma:** propósito (B1), misión (plantilla con beneficio y público, o la necesidad de C3), visión (B6), valores (B5),
  posicionamiento, promesa, eslogan y pitch. Los textos y los seis prompts del logo se editan con `textosEditados` (claves `prompt_<herramienta>_<idioma>`).
- **Tokens:** los colores de la propuesta activa con escalas de 50 a 900 y los tonos «para letras», las letras y la escala tipográfica.
  El JSON sigue el formato estable 2025.10 de la DTCG y una prueba lo valida con @terrazzo/parser.
- **Pie del board y de los PDF:** el nombre del consultor (Ajustes) y su logo, que se reduce a 480 × 160 px como máximo y se guarda en PNG.

**Librería de PDF: @react-pdf/renderer** (MIT, sin cuenta, corre en el navegador). Se eligió porque el texto queda como texto
(se puede buscar y copiar, y el manual pesa unos 200 KB), incrusta las letras de la marca en subconjunto y arma las páginas con
componentes de React, igual que el resto de la app. Las alternativas descartadas: imprimir la página o html2pdf convierten la
pantalla en imagen o dependen del diálogo de impresión, que cambia mucho en el celular; jsPDF obliga a ubicar cada línea a mano
y a convertir cada fuente a base64. Se carga solo al exportar (un fragmento aparte de ~1,3 MB, que el service worker sí precarga).

- **Fuentes en el PDF:** react-pdf no lee WOFF2, así que usa los WOFF latinos de Fontsource (53 archivos, uno por familia y peso).
  Al abrir el kit se descargan los WOFF del par activo para que queden en la caché `fuentes-de-marca` y el manual salga igual sin conexión.
  Si un archivo no llega, todo el documento usa Helvetica y la pantalla lo avisa.
- **Texto:** el subconjunto latino no trae emojis ni símbolos como ≥, ↔ o ✓: `limpiar` los cambia por equivalentes o los quita, y los
  estados del índice se dibujan como puntos. Sin guiones automáticos. El espaciado de las etiquetas en mayúscula es 0.6 como máximo,
  porque con más los lectores de PDF separan las letras al copiar.
- **Manual:** carta, portada más 12 secciones (13 si hay supuestos o pendientes, que se listan al final); de 13 a 14 páginas.
  Cada dato que viene de un supuesto del modo Exprés lleva la marca SUPUESTO y cada respuesta que falta, PENDIENTE.
  Las aplicaciones son los bocetos del laboratorio rasterizados a 2×. Pie con logo, «Página n de N» y la marca.
- **Brief de logo:** una página con aviso y enlace a la ruta de registro de marcas de la SIC. **Board en PDF:** una página de 960 × 540 pt.
- **Descargas:** la URL temporal del archivo se libera a los 40 s, porque Safari en iPhone pregunta antes de descargar.
- **Pruebas:** `tests/pdf.test.ts` genera los PDF en Node y revisa páginas, secciones, marcas, pie y el respaldo a Helvetica;
  el e2e repite las descargas en el navegador, con y sin conexión. Los PDF también se revisaron con PDFium y qpdf.

## Decisiones aprobadas (plan de la Fase 3)

Cuatro bloques, en este orden: 1) biblioteca y respaldo, 2) enlace para el cliente, 3) calibración, 4) IA. Respuestas a las dudas del plan:

1. **IA:** clave propia de Anthropic (llamada directa desde el navegador; la clave queda solo en ese navegador y nunca va en el JSON;
   Claude Opus 5.5 por defecto y Claude Haiku 5.5 a elección en Ajustes) **y**, sin clave, la ruta de copiar el pedido y pegar la respuesta.
   Apagada por defecto, con aviso antes del primer uso. Siempre muestra al lado la versión de plantilla y solo guarda lo que la persona acepta.
   Antes de mostrar un texto revisa el trato, los largos (eslogan de 5 palabras o menos, bio de 150 caracteres) y que no invente cifras ni promesas.
2. **Enlace del cliente:** sin servidor. Los datos viajan después del # (no llegan al servidor). El cliente devuelve sus respuestas con un enlace
   comprimido por WhatsApp; si queda muy largo, como archivo. Las fotos viajan solo como sus colores. Al final el cliente ve un agradecimiento,
   no el diagnóstico. Al abrir el enlace, las respuestas entran al proyecto marcadas como del cliente y se pregunta antes de reemplazar.
3. **Calibración:** global para toda la biblioteca, exportable e importable en JSON, con «volver al valor del brief» por cada valor.
   No se calibran el 4.5:1 de WCAG ni los HEX de las 14 familias. Con los valores del brief, los resultados deben ser idénticos a los de hoy.
4. **Biblioteca:** búsqueda, filtros, duplicar, archivar, respaldo completo, comparación de 2 o 3 marcas y alerta si dos marcas del mismo
   sector quedan con paletas casi iguales (ΔE OK < 0.10).

## Biblioteca y respaldo (bloque 1 de la Fase 3)

- **Almacenamiento:** IndexedDB (base `brujula-de-marca`, almacén `estado`), porque un proyecto con fotos llega a ~55 KB y localStorage
  se llena con pocas decenas. Al leer, lo que haya en localStorage se pasa a IndexedDB y se borra de localStorage; si IndexedDB falla,
  se guarda en localStorage y, si los dos fallan, aparece el aviso de guardado no disponible. localStorage, si tiene algo, siempre es
  lo más reciente. Nada se escribe antes de terminar la lectura, y `Layout` no muestra pantallas hasta entonces (`useHidratado`).
- **Etiqueta** (`etiqueta`, máx. 60 caracteres): solo para la biblioteca, nunca en el kit ni en los PDF. Duplicar e importar un proyecto
  que ya existe ya no cambian el nombre de la marca (antes quedaba «X (importado)» en el board y el manual): ponen una etiqueta
  («Copia», «Copia 2»…, «Copia importada»).
- **Archivar** (`archivado: true`): sale de la lista y de la alerta de parecidos; no se borra y va en el respaldo.
- **Estado:** «Cuestionario completo» cuando el avance llega al total (cuenta «Aún no lo sé», como en el cuestionario); si no, «En curso».
- **Buscar:** sin tildes ni mayúsculas, en nombre, etiqueta y nombre del sector; cada palabra tiene que aparecer. Orden por última edición,
  creación o nombre (reglas del español: Árbol, Nube, Ñapa).
- **Paletas parecidas:** principal de la propuesta activa a ΔE OK < 0.10, mismo sector, nombres distintos (las copias de una marca son
  la misma marca y cuentan una vez). La comparación repite el aviso con la misma regla de nombres, sin pedir el mismo sector.
- **Respaldo:** un JSON (`tipo: "respaldo"`) con todos los proyectos y los ajustes. Se restaura por el mismo «Importar»: agrega los que
  faltan, reemplaza solo si el del archivo es más nuevo (`actualizado`), nunca borra; los ajustes entran solo si los actuales no tienen
  nombre ni logo de consultor. Un proyecto dañado se descarta y se cuenta. Se guarda la fecha del último respaldo.
- **Comparar** (`/comparar?ids=a,b,c`): todo sale de `analizar`, como el kit. El radar distingue cada marca por color, tipo de línea y forma
  del punto, y los valores van en una tabla.

## Enlace para el cliente (bloque 2 de la Fase 3)

- **Sin servidor:** todo viaja después del `#`, que el navegador no manda al servidor. Formato: JSON → `deflate-raw` (CompressionStream)
  → base64url, con prefijo `z`; si el navegador no tiene CompressionStream, JSON plano en base64url con prefijo `j`. Al leer: entrada de 200 000
  caracteres como máximo y 1 MB descomprimido; se revisa `app`, `tipo` y `v` (`VERSION_ENLACE`), y cada valor pasa por `limpiarValor`
  (textos de 3000 caracteres, listas de 60, objetos de 40 claves, 5 niveles; sin `__proto__`, miniaturas ni `data:`).
- **Invitación** (`/p/:id/cliente` arma `#/cliente/<datos>`): id del proyecto, nombre, sector, etapa, duración, trato de la interfaz y nombre
  del consultor (de Ajustes). No lleva respuestas. Con nombres largos ronda 330 caracteres (QR versión 13; la prueba acepta hasta la 15).
  Si la app está abierta en `localhost`, la pantalla avisa que el enlace solo sirve en ese equipo.
- **Cliente:** ve la bienvenida con el aviso de privacidad y una casilla obligatoria de autorización (Ley 1581 de 2012, que cita el brief).
  **El texto de la autorización es un borrador: falta que el consultor lo revise con un abogado** (y decidir si se guarda la fecha de la
  autorización). Al empezar se crea en su navegador un proyecto con `invitacion` (no aparece en la biblioteca) y responde en `/c/:id/:pid`
  sin A1 a A3 (las responde el consultor), sin modo Estudio, supuestos ni diagnóstico. Volver a abrir la invitación ofrece seguir o enviar.
  Al terminar ve un agradecimiento (`/c/:id/listo`) con WhatsApp, copiar y descargar.
- **Devolución** (`#/respuestas/<datos>`): sus respuestas menos A1 a A3, con «Aún no lo sé» como `noSe`; las fotos viajan solo como sus colores.
  Si el enlace pasa de `MAX_ENLACE_WHATSAPP` (6000 caracteres, calibrable) se ofrece solo el archivo (`tipo: "respuestasCliente"`), que se sube
  por «Importar» en Proyectos y lleva a la misma recepción.
- **Recepción:** muestra cuántas llegaron, cuántas quedaron pendientes y qué preguntas ya tenían otra respuesta. Con conflictos: «Usar las del
  cliente» o «Conservar las mías y agregar solo las nuevas»; un «Aún no lo sé» del cliente nunca borra una respuesta real. Si el proyecto no
  está en ese navegador, se crea con el mismo id. Las respuestas que entran quedan en `deCliente` (marca «Del cliente» en la pregunta) hasta
  que el consultor las cambie, y `clienteRecibido` guarda la fecha de envío. La pantalla usa el trato del proyecto.

## Calibración (bloque 3 de la Fase 3)

- **Qué se calibra:** los 41 valores de `src/data/calibracion.json` (pesos de E4 y de «nunca», pesos del punto objetivo, puntaje de familias,
  reglas de F2 en el mapa, adaptación de colores, cortes de tensión y la distancia «casi igual»), las coordenadas de las 16 emociones y los
  12 arquetipos, y los efectos de B5, C2, D6, E2, E3, F3, F5 y G1 (dimensiones, arquetipos, desplazamiento en el mapa y bonos de familia).
  Cada valor dice si viene del brief o si es un valor inicial propuesto por la app (`origen`).
- **Qué no:** el 4.5:1 de WCAG, los HEX y las coordenadas de las 14 familias, ni los umbrales de tipografía, voz, kit y enlace del cliente,
  que siguen en su código o JSON.
- **Guardado:** `calibracion.valores` en el store guarda solo lo que difiere del inicial (global para la biblioteca, en IndexedDB).
  `resolver()` arma un `Calibrado` (valores, preguntas con los efectos cambiados y puntos del mapa) con caché por objeto; sin cambios
  devuelve `BRIEF`, con los mismos objetos de datos de siempre. Los motores reciben `cal` como último parámetro (por defecto `BRIEF`)
  y `analizar(p, cal)` lo pasa a todos. React usa `useCalibrado()`; las descargas, `calibradoActual()`.
- **Garantía:** `tests/calibracion.test.ts` compara 120 proyectos al azar (15 nichos × 8, semilla fija) con huellas guardadas antes de la
  calibración (`tests/golden/analisis-brief.json`, sin `kit.contexto`): con los valores del brief el análisis es idéntico. También
  comprueba que cada valor cambia algún resultado en su mínimo o su máximo.
- **Pantalla** (`/calibracion`, desde Ajustes y desde los puntajes en vivo del modo Estudio): grupos plegables con el número de valores
  calibrados; cada valor con nombre, explicación, valor inicial y origen, rango, «Calibrado» y «Volver a…». Se escribe con coma o punto;
  fuera de rango no se aplica y lo dice con ícono y texto. Los valores se muestran con coma decimal y signo «−». La vista previa compara
  un proyecto con los valores iniciales y con la calibración (personaje, personalidad, punto, propuesta recomendada, colores y tensiones);
  un punto movido a mano no cambia.
- **Archivo:** «Exportar calibración» baja un JSON (`tipo: "calibracion"`, `version: 1`, solo las diferencias). Se importa desde la pantalla
  o desde «Importar» en Proyectos, que lleva a la pantalla para confirmar; reemplaza la calibración actual. Claves desconocidas o valores
  fuera de rango se descartan y se cuentan. El respaldo completo incluye la calibración si hay una; al restaurar, entra solo si aquí no hay
  ninguna (como los ajustes).

## IA opcional (bloque 4 de la Fase 3)

- **Apagada por defecto** (`ajustes.ia`, en el store y en el respaldo: `activa`, `modo` clave o copiar, `modelo` opus o haiku, `avisoAceptado`).
  Encendida, cada texto de la plataforma, los cinco eslóganes y los textos de ejemplo tienen «Proponer con IA» (los prompts del logo no).
- **Ideas de nombre** (el «nombrar» del brief y las «sugerencias de nombre» de A1): una tarjeta en la plataforma verbal, solo con la IA encendida
  y la marca sin nombre. Seis ideas de hasta 3 palabras y 30 caracteres; la revisión no mira el trato pero sí el parecido con los competidores
  de D1 (sin tildes, mayúsculas ni espacios, uno dentro del otro, desde 3 letras). No hay versión de plantilla: la app no inventa nombres.
  «Usar este nombre» responde A1 (y así cambia el nombre del proyecto), con el enlace a la ruta de registro de la SIC al lado.
- **La clave** vive solo en este navegador, en su propia entrada de localStorage (`brujula-de-marca:clave-anthropic`), fuera del store: nunca va en
  el respaldo, en un proyecto exportado ni en los enlaces del cliente (`tests/ia.test.ts` lo comprueba). En Ajustes se ve solo «termina en …abcd».
- **Llamada:** SDK oficial desde el navegador (`dangerouslyAllowBrowser`, `maxRetries: 1`), `beta.messages.create` con salida estructurada
  (JSON `{ "opciones": [...] }`) y esfuerzo `medium` explícito. Claude Opus 5.5 por defecto, con **respaldo automático en el servidor**
  (`fallbacks: "default"`, beta `server-side-fallback-2026-07-01`): si el modelo declina el pedido, la API lo pasa a otro modelo en la misma llamada.
  Claude Haiku 5.5 no tiene ese respaldo. Los errores se clasifican por la clase del SDK (clave, permiso, saldo, límite, saturado, red, rechazo…).
  El SDK 1.x manda la clave como `Authorization: Bearer`. El fragmento del SDK (~450 KB, ~94 KB comprimido) no entra en la precarga sin
  conexión; el service worker lo guarda en el primer uso. Si no se puede descargar, el pedido termina con el error de red.
- **Sin clave:** «Copiar el pedido» (sistema + datos en un solo texto) y pegar la respuesta. Se acepta JSON, una lista JSON, bloques ```json
  o una opción por línea (sin viñetas ni números); máximo 8.
- **Qué se envía:** nombre, sector, los datos que usan las plantillas de voz, valores de B5 con su frase, las dos dimensiones más altas, los
  arquetipos, trato, registro, rasgos, palabras sí/no, el eslogan elegido y la versión de plantilla. Nada de fotos, colores ni datos de contacto.
  Antes del primer pedido se muestra el aviso (con la nota de revisar que la autorización del cliente cubra compartir con un tercero).
- **Revisión antes de mostrar** (`revisarPropuesta`): largo (eslogan ≤ 5 palabras, bio ≤ 150 caracteres, pitch ≤ 35 s, el resto según `ia.json`),
  trato (palabras de otro trato que no caben en el de la marca; en vos valen «te», «tu» y «leerte»), cifras que no están en las respuestas y
  promesas de la lista (`garantizado`, `el mejor`, `100 %`…) que la persona no escribió. Una prueba pasa las plantillas de la app (15 proyectos
  × 3 tratos × 13 textos) por la misma revisión de trato.
- **Diferencia con el brief, aprobada en el plan:** el brief proponía una función serverless con la clave en el servidor; se eligió la clave propia
  en el navegador más copiar y pegar, para no depender de servidor ni cuenta (ver «Decisiones aprobadas (plan de la Fase 3)»).
- **Pantalla:** la versión de plantilla siempre al lado. «Usar este texto» solo aparece si la propuesta pasa la revisión; «Editar antes de usar»
  abre el editor con ella. Solo se guarda lo que la persona acepta (`textosEditados`), y «Volver al texto sugerido» recupera la plantilla.

