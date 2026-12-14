# Brújula de Marca

App web estática en español que convierte las respuestas de un emprendedor en un kit de identidad de marca.
El brief completo está en `BRIEF.md`; este archivo resume cómo está hecho el código y qué se decidió.

**Estado:** Fase 1 (cuestionario y diagnóstico) terminada. Fase 2 (color, tipografía, voz y kit) pendiente de plan.

## Comandos

| Comando | Qué hace |
|---|---|
| `npm install` | Instala dependencias (versiones fijas en `package.json`). |
| `npm run dev` | Servidor de desarrollo en http://localhost:5173 |
| `npm test` | Pruebas unitarias con Vitest (motores, datos, textos y contraste). |
| `npm run typecheck` | TypeScript estricto sin emitir. |
| `npm run build` | Typecheck + build de producción en `dist/` (incluye `sw.js` para uso sin conexión). |
| `npm run preview` | Sirve `dist/` en http://localhost:4173 |
| `npm run e2e` | Recorrido Exprés completo en Chromium con Playwright, incluida la parte sin conexión. Requiere `npm run build` antes. `-- --movil` usa pantalla de celular. Capturas en `tests/e2e/capturas/`. |
| `npm run efectos` | Regenera `docs/efectos-calibrables.md` desde `questions.json`. |

## Pila

Vite 8, React 19, TypeScript 7 estricto, Tailwind CSS 4 (tokens en CSS), Zustand 5 con `persist` en localStorage,
React Router 8 con `HashRouter`, culori 4 (color en OKLab/OKLCH y contraste WCAG), Inter por Fontsource, Vitest 5 y Playwright.
Sin servicios pagos ni cuentas. Todo corre en el navegador.

Nota de TS 7: para revisar un archivo suelto con `tsc` hace falta `--ignoreConfig`.

## Estructura

```
src/
  types.ts              Tipos del brief (copiados tal cual) + sección AGREGADO con los tipos nuevos
  data/                 Todo el contenido en JSON (fuente de verdad) e index.ts con exportaciones tipadas
    questions.json      41 preguntas (20 ★ Exprés), textos tú/usted, ayudas, ejemplos por nicho, efectos, supuestos por nicho
    palettes.json       14 familias semilla (HEX exactos del brief)
    emotions.json · archetypes.json · dimensions.json · niches.json · colorNames.json
    knowledge/marcos.json  Marcos teóricos citados y principios
  engine/               Lógica pura, sin React, con pruebas
    personality.ts      Motor de personalidad (Aaker + pasión) y arquetipos (Mark y Pearson)
    contradictions.ts   Las seis reglas de contradicción
    explain.ts          Razones en lenguaje humano ("porque eligió…")
    recorrido.ts        Qué preguntas tocan según duración/etapa, avance y validación
    defaults.ts         Supuestos del modo Exprés por nicho (respuestasEfectivas)
    colorUtil.ts · extraerColores.ts
  i18n/es.json          Todos los textos de la interfaz; los que hablan a la persona llevan { tu, usted }
  store/                Zustand (proyectos, ajustes), guardado seguro, importar/exportar JSON, useAnalisis
  app/                  App (rutas), Layout, ProyectoLayout (pasos), Ajustes, Fase2 (pantallas pendientes)
  features/
    projects/           Inicio (lista, importar, exportar, eliminar) y Configuración
    questionnaire/      Cuestionario, entradas por tipo de pregunta, pares visuales SVG, selector de color, vista previa
    studio/             Panel de puntajes en vivo (modo Estudio)
    diagnosis/          Radar SVG, personaje de fondo, prisma de Kapferer, tensiones, pendientes
    export/             Descarga de JSON y pantalla Exportar
  ui/                   Componentes base e íconos SVG
scripts/sinConexion.ts  Plugin de Vite que genera sw.js con la lista de archivos del build
scripts/tablaEfectos.mjs  Genera docs/efectos-calibrables.md
tests/                  Vitest (*.test.ts) y tests/e2e/expres.mjs (Playwright)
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
