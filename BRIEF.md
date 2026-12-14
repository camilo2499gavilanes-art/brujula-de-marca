# Prompt para Claude Code: Brújula de Marca, app de branding guiado

Dec 13, 2026 · @Manuel Camilo Gavilanes

## Cómo usar este prompt en Claude Code

Este documento es el brief completo de la app: Claude Code lo lee y la construye por fases, empezando por un MVP que funciona sin internet y sin costos.

1. Crea una carpeta vacía, por ejemplo `brujula-de-marca`.
2. Descarga este documento como Markdown y guárdalo dentro de esa carpeta con el nombre `BRIEF.md`.
3. Abre Claude Code en esa carpeta y pega este mensaje:

```
Lee BRIEF.md completo: es el brief de producto de la app que vamos a construir.
Antes de escribir código: 1) resume en 10 líneas lo que entendiste, 2) propón el plan de la Fase 1 con la estructura de carpetas, 3) lista tus dudas.
Cuando yo apruebe el plan, construye solo la Fase 1, ejecútala y dime cómo probarla.
```

4. Revisa cada fase en el navegador antes de pedir la siguiente, por ejemplo: "Construye la Fase 2 de BRIEF.md".
5. Antes de empezar puedes ajustar lo marcado como \[EDITABLE\]: nombre de la app, nichos, ciudad y referencias culturales.

Desde la siguiente sección, el texto le habla directamente a Claude Code.

## Rol, misión y principios del producto

Vas a construir **Brújula de Marca** \[EDITABLE\], una app web en español que convierte las respuestas de un emprendedor en una identidad de marca completa y explicada.

Actúa como un equipo senior: estratega de marca, diseñador de identidad visual, especialista en color y accesibilidad, redactor UX para Latinoamérica y desarrollador full-stack.

La app es la herramienta central de un servicio de branding para pymes y emprendedores en Cali, Colombia \[EDITABLE\]. El resultado debe verse como un entregable profesional, un "kit de identidad", y no como un test de internet.

**Misión:** llevar a una persona sin formación en diseño, o a un consultor con su cliente, desde preguntas sencillas hasta un kit con plataforma de marca, personalidad, paletas de color, tipografía, voz y un brand board exportable.

**Principios que no se negocian:**

- **Estrategia antes que estética.** Cada color, fuente o frase sale de respuestas concretas, y la app muestra cuáles: "Elegimos este azul porque buscas confianza y tu sector valora la seriedad".
- **Todo es ajustable.** Ninguna propuesta es definitiva: se puede editar, bloquear o regenerar, y la explicación se actualiza.
- **Coherente con el nicho, no clonada.** La app muestra los códigos visuales del sector y deja elegir entre encajar o destacar.
- **Accesible por defecto.** Todo par de texto y fondo cumple WCAG AA; si un color de marca no alcanza, la app crea una variante para texto.
- **Honesta con la evidencia.** El color no garantiza emociones: la app habla de asociaciones probables y de ajuste con el sector. Nunca inventa cifras ni estudios.
- **Cero costo para empezar.** El MVP funciona sin internet, sin cuentas y sin APIs pagas; la IA es un complemento opcional.
- **Cercana y clara.** Español latinoamericano sin jerga, que respeta el trato que elija la marca: tú, usted o vos.

## Usuarios, modos de uso y alcance

La app atiende a dos personas con un mismo flujo: el consultor que guía la sesión y entrega el kit, y el emprendedor que responde sobre su negocio.

| Usuario | Qué necesita | Cómo lo atiende la app |
| --- | --- | --- |
| Consultor de marca (dueño de la app) | Diagnóstico rápido, propuestas que pueda defender ante el cliente y un entregable con su propia marca | **Modo Estudio**: ve puntajes y razones, ajusta pesos, compara propuestas lado a lado y exporta el kit |
| Emprendedor o pyme | Preguntas claras, ejemplos de su sector, cero jerga y sentir que la marca sigue siendo suya | **Modo Guiado**: una pregunta por pantalla, ejemplos por nicho y la ayuda "¿Para qué te pregunto esto?" |

**Dos duraciones:**

- **Exprés:** las 20 preguntas marcadas con ★ en el banco, unos 12 minutos. Sirve para una primera reunión.
- **Completo:** las 41 preguntas, entre 30 y 40 minutos. Sirve para el kit final.

**Casos de uso que deben funcionar:**

1. Marca nueva desde cero, incluso sin nombre.
2. Renovación de una marca que conserva activos: logo, un color o el nombre.
3. Comparar dos o tres direcciones creativas antes de decidir.
4. Preparar la presentación al cliente con el brand board y las razones de cada decisión.
5. Exportar colores y tipografías para Canva, la web y las redes.

**Fuera del alcance del MVP:** cuentas de usuario, base de datos en la nube, pagos y generación de logos o imágenes con IA. La app sí produce el brief del logo y prompts listos para herramientas de generación (ver Entregables).

## Base de conocimiento: qué construye la identidad de una marca

Una identidad fuerte nace de la coherencia entre lo que la marca es, lo que promete y cómo se ve y suena en cada contacto; la app trabaja esas tres capas y mide su coherencia.

Guarda este conocimiento en `src/data/knowledge/` y úsalo en tres lugares: para puntuar respuestas, para redactar las explicaciones y para las ayudas "¿Para qué te pregunto esto?".

| Marco | Idea central | Cómo lo usa la app |
| --- | --- | --- |
| [Prisma de identidad de Kapferer](https://www.interviewbit.com/varsity/blog/brand-identity-prism/) | Seis facetas: físico, personalidad, cultura, relación, reflejo y autoimagen. Combina lo que emite la marca y lo que percibe quien la recibe. | En resultados arma el prisma con las respuestas; una faceta vacía aparece como tarea pendiente. |
| [Personalidad de marca de Jennifer Aaker (1997)](https://gsb.stanford.edu/faculty-research/publications/dimensions-brand-personality) | Cinco dimensiones: sinceridad, emoción, competencia, sofisticación y rudeza. | Puntaje de 0 a 100 por dimensión y gráfico de radar. |
| [Estudio de Aaker y colegas en Japón y España](https://is.muni.cz/el/econ/jaro2009/PHMAEU/um/culture_and_symbols_Spain.pdf) | En España apareció "pasión" como dimensión propia; competencia y rudeza quedaron como dimensiones solo estadounidenses. | Agrega "pasión" como sexta dimensión opcional, marcada como adaptación cultural no validada en Colombia. |
| [Arquetipos de Mark y Pearson (2001)](https://umbrex.com/resources/frameworks/strategy-frameworks/brand-archetypes-framework/) | Doce arquetipos en cuatro motivaciones: independencia (inocente, explorador, sabio), riesgo y maestría (héroe, rebelde, mago), pertenencia (persona común, bufón, amante) y estabilidad (cuidador, gobernante, creador). | Arquetipo principal y secundario, explicados con lenguaje cotidiano. |
| [Activos distintivos de Jenni Romaniuk](https://marketingscience.info/news-and-insights/brands-of-distinction) | Un activo sirve si es famoso (la gente lo asocia con la marca) y único (no evoca a la competencia); la unicidad pesa más. | Recomienda al menos un activo propio además del color y alerta si la paleta se parece a la de un competidor. |
| [Estudio de unicidad en el sector automotor británico](https://eprints.bournemouth.ac.uk/38862/1/Revised%20Manuscript%20-%20Clean%20Copy.pdf) | El logo resultó el activo más apropiable; fuentes, eslóganes y colores mostraron baja unicidad. | Insiste en un símbolo, forma o patrón propio: el color solo rara vez basta. |
| [Prueba de "onlyness" de Marty Neumeier](https://www.oreilly.com/library/view/zag-the-number-one/0321426770/ch19.html) | Completar "Nuestra marca es la única \_\_\_ que \_\_\_"; si no cabe en una frase corta con "única", no hay diferencia. | Pregunta D4 con validación: si el nombre de un competidor también encaja, la app lo señala. |
| [Ideales de identidad de Alina Wheeler](https://toc.uni.li/FLMF039378.pdf) | Visión, significado, autenticidad, diferenciación, durabilidad o sostenibilidad (según la edición), coherencia, flexibilidad, compromiso y valor. | Lista final "Índice de solidez" con nueve puntos. |
| [Color y personalidad: Labrecque y Milne (2012)](https://link.springer.com/article/10.1007/s11747-010-0245-y) | Mapearon tonos sobre las dimensiones de Aaker y estudiaron cómo la saturación y la luminosidad amplifican rasgos; el título resume dos hallazgos: rojo con emoción, azul con competencia. | El motor de color trabaja con tono, saturación y luminosidad, no solo con el tono. |
| [Congruencia de color: Bottomley y Doyle (2006)](https://searchworks.jioinstitute.edu.in/articles/edb__20382072) | Un color parece más apropiado cuando coincide con el tipo de producto (funcional o sensorial-social) y con el posicionamiento que busca la marca. | Factor "ajuste con el sector" en el puntaje de cada paleta. |
| [Escala de imagen de color de Kobayashi](https://www.artiencegroup.com/en/column/chromatics/basic/004.html) | Tres ejes psicológicos: cálido–frío, suave–firme y vivo–grisáceo. Suave se asocia con colores claros, firme con oscuros, vivo con alta saturación y grisáceo con baja. | Base del mapa de color de la app. |
| [Cuatro dimensiones del tono de voz de NN/g](https://www.nngroup.com/articles/tone-of-voice-dimensions/) | Humor, formalidad, respeto y entusiasmo, cada una como un espectro. | Cuatro deslizadores del perfil de voz. |

**Principios que se desprenden de lo anterior:**

- **Identidad no es imagen.** La identidad es lo que la marca decide proyectar; la imagen es lo que la gente percibe. La app produce identidad y recomienda validarla con clientes reales.
- **El color no es universal.** Un [estudio entre culturas](https://ri.conicet.gov.ar/bitstream/11336/15881/1/CONICET_Digital_Nro.19450.pdf) encontró respuestas coincidentes en cálido–frío, pesado–liviano y activo–pasivo, pero diferencias en el gusto. La app nunca afirma significados universales.
- **Coherencia y repetición.** Los activos se vuelven distintivos cuando se usan igual en todos los puntos de contacto durante años; por eso el manual y los tokens son parte del producto, no un extra.

## Flujo de la app y pantallas

El recorrido tiene ocho pantallas en orden fijo, y cualquier cambio de respuesta recalcula todo lo que depende de ella.

1. **Inicio.** "Nueva marca" o "Abrir proyecto" (lista local con nombre, nicho, fecha y avance). Importar un proyecto desde JSON.
2. **Configuración.** Nombre (o "aún no tiene"), nicho con tarjetas ilustradas, etapa, modo (Guiado o Estudio), duración (Exprés o Completo) y trato de la interfaz (tú o usted).
3. **Cuestionario por bloques.** Nueve bloques, de la A a la I. Barra de progreso por bloque, guardado automático, opción "Aún no lo sé" en todas las preguntas y ejemplos según el nicho elegido.
4. **Diagnóstico.** Radar de personalidad, arquetipo principal y secundario, prisma de Kapferer y alertas de contradicción. Cada resultado tiene un botón "Ajustar" que lleva a la pregunta de origen.
5. **Laboratorio de color.** Mapa, cuatro propuestas, edición, contraste, daltonismo y vista en aplicaciones.
6. **Tipografía y voz.** Tres pares tipográficos con vista previa; perfil de voz, plataforma verbal y textos de ejemplo.
7. **Kit de marca.** Brand board, plataforma completa, índice de solidez y próximos pasos según el nicho.
8. **Exportar.** PNG, PDF, tokens de diseño, brief de logo y proyecto en JSON.

**Reglas de navegación:**

- Cada resultado muestra "Ver de dónde sale", con enlaces a las preguntas que lo originan.
- Cambiar una respuesta en cualquier momento recalcula puntajes, propuestas y textos; los colores bloqueados se respetan.
- En Modo Estudio, un panel lateral muestra los puntajes en vivo mientras el cliente responde.
- En Exprés, las preguntas que no se hacen toman valores por defecto del nicho y quedan marcadas como "supuesto" en el kit.

## Banco de preguntas por bloques

Son 41 preguntas en nueve bloques; las 20 marcadas con ★ forman el modo Exprés. Todas aceptan "Aún no lo sé", que crea una tarea pendiente en el kit.

Cada pregunta vive en `src/data/questions.json` con: `id`, `bloque`, `expres`, `tipo`, texto en tú y en usted, ayuda "¿Para qué te pregunto esto?", ejemplos por nicho, opciones con sus efectos y la lista de resultados que alimenta.

### A. Punto de partida

| ID | Pregunta (como la ve el usuario) | Tipo de respuesta | Alimenta |
| --- | --- | --- | --- |
| A1 ★ | ¿Cómo se llama tu marca? Si aún no tiene nombre, no pasa nada. | Texto + casilla "Todavía no tiene nombre" | Encabezados, mockups y sugerencias de nombre (Fase 3) |
| A2 ★ | ¿A qué se dedica tu negocio? Elige tu sector y cuéntalo en una frase. | Tarjetas de nicho + texto corto | Guía por nicho, ejemplos, pesos del motor de color |
| A3 ★ | ¿En qué momento está tu marca? | Única: Es una idea · Acaba de nacer · Ya existe y quiere renovarse | Activa A5 y el modo renovación |
| A4 | ¿Dónde están tus clientes? | Múltiple: Mi barrio · Mi ciudad · Mi región · Todo el país · Otros países · Solo en línea | Contexto cultural e idioma |
| A5 | Si ya tienes logo, colores o tipografía, ¿qué quieres conservar? | Subir imagen o escribir HEX + casillas | Colores bloqueados y restricciones |

### B. Esencia y propósito

| ID | Pregunta (como la ve el usuario) | Tipo de respuesta | Alimenta |
| --- | --- | --- | --- |
| B1 ★ | Completa la frase "Existimos para…", pensando en algo más que vender. | Texto con ejemplos del nicho | Propósito, faceta cultura, textos |
| B2 | ¿Cómo nació la marca? Cuéntalo en 3 a 5 frases, como se lo contarías a un amigo. | Texto largo | Historia de marca, voz |
| B3 ★ | ¿Qué problema le resuelves a tu cliente? | Texto | Propuesta de valor |
| B4 ★ | Si tu marca desapareciera mañana, ¿qué extrañarían tus clientes? | Texto | Diferenciación, beneficio emocional |
| B5 ★ | Elige de 3 a 5 valores y cuéntanos cómo se nota cada uno en lo que haces. | Tarjetas + una frase por valor | Cultura, personalidad, voz |
| B6 | ¿Cómo imaginas tu marca en 5 años? | Texto | Visión, durabilidad |

Valores disponibles en B5: honestidad, cercanía, calidad, innovación, alegría, sostenibilidad, tradición, excelencia, inclusión, valentía, simplicidad, servicio, creatividad, disciplina, seguridad, comunidad y orgullo local. Un valor sin su frase no se acepta: la app pregunta "¿Cómo se nota?".

### C. Las personas que te eligen

| ID | Pregunta (como la ve el usuario) | Tipo de respuesta | Alimenta |
| --- | --- | --- | --- |
| C1 ★ | ¿Quién es tu cliente ideal? Edad aproximada, dónde vive y a qué se dedica. | Rango de edad + texto | Faceta reflejo, tono, tamaños de letra |
| C2 | ¿Qué le importa en la vida? Elige hasta 5. | Chips: familia, ahorro, estatus, salud, aventura, comodidad, aprender, comunidad, belleza, rapidez, tradición, medio ambiente | Autoimagen, arquetipo |
| C3 ★ | ¿Qué quiere lograr cuando te compra? | Texto | Beneficio funcional y emocional |
| C4 | ¿Qué le preocupa o le hace dudar antes de comprar algo como lo tuyo? | Texto | Mensajes y pruebas de confianza |
| C5 | ¿Dónde te encuentra y dónde pasa su tiempo? | Múltiple: Instagram, TikTok, WhatsApp, Facebook, Google y Maps, LinkedIn, tienda física, ferias, recomendaciones | Puntos de contacto y mockups |
| C6 | ¿Qué marcas admira tu cliente, de cualquier sector? | Texto | Expectativa estética |
| C7 | ¿Quién decide la compra y quién la usa? | Única: La misma persona · Personas distintas (padres e hijos, empresa y empleado) | Doble público, tono |

### D. Mercado y diferencia

| ID | Pregunta (como la ve el usuario) | Tipo de respuesta | Alimenta |
| --- | --- | --- | --- |
| D1 ★ | Nombra hasta 3 competidores. ¿Qué hacen bien y qué hacen mal? | Lista + texto | Mapa competitivo |
| D2 | ¿Qué colores y estilos se repiten en tu sector? Puedes subir capturas. | Selector de colores + imágenes | Códigos del sector y alerta de parecido |
| D3 ★ | ¿Quieres parecerte a tu sector o destacar frente a él? | Deslizador de 1 a 7: Encajar ↔ Destacar | Estrategia de paleta |
| D4 ★ | Completa: "Somos la única marca de \_\_\_ que \_\_\_". | Texto guiado + prueba del competidor | Posicionamiento, eslogan |
| D5 | ¿Por qué deberían creerte? Años, certificaciones, testimonios, ingredientes, método. | Lista | Razones para creer |
| D6 ★ | Frente a tu competencia, tu precio es… | Única: Más económico · Similar · Más alto · Muy exclusivo | Sofisticación y densidad visual |

### E. Personalidad

| ID | Pregunta (como la ve el usuario) | Tipo de respuesta | Alimenta |
| --- | --- | --- | --- |
| E1 | Si tu marca fuera una persona que llega a una reunión, ¿cómo sería? ¿Cómo se viste y cómo habla? | Texto | Faceta personalidad, textos |
| E2 ★ | Ubica tu marca en cada escala. | 8 deslizadores de 1 a 7 | Personalidad, arquetipos, mapa de color, tipografía |
| E3 ★ | Elige 3 palabras que SÍ son tu marca y 3 que NUNCA lo serían. | Dos grupos de chips con 40 adjetivos | Reglas de voz y estilo |
| E4 ★ | ¿Con cuál frase te identificas más? Elige una principal y una secundaria. | 12 tarjetas, una por arquetipo | Arquetipo principal y secundario |

Escalas de E2: Seria ↔ Divertida · Clásica ↔ Moderna · Tranquila ↔ Enérgica · Cercana ↔ Exclusiva · Minimalista ↔ Expresiva · Racional ↔ Emocional · Delicada ↔ Robusta · De raíz local ↔ Global.

Adjetivos de E3: cercana, confiable, divertida, elegante, atrevida, tranquila, experta, cálida, moderna, clásica, auténtica, sencilla, lujosa, juvenil, madura, natural, tecnológica, artesanal, rebelde, protectora, optimista, sofisticada, práctica, apasionada, curiosa, serena, enérgica, honesta, creativa, local, global, segura, inclusiva, sobria, alegre, valiente, minimalista, colorida, seria e irreverente.

Frases de E4. El usuario no ve el nombre del arquetipo hasta el diagnóstico:

| Frase | Arquetipo |
| --- | --- |
| "Hacemos la vida más simple y buena" | Inocente |
| "Te invitamos a descubrir y a vivir con libertad" | Explorador |
| "Te ayudamos a entender y a decidir mejor" | Sabio |
| "Te retamos a superarte" | Héroe |
| "Rompemos las reglas que ya no sirven" | Rebelde |
| "Hacemos posible lo que parecía imposible" | Mago |
| "Somos como tú, sin pretensiones" | Persona común |
| "Despertamos deseo, belleza y conexión" | Amante |
| "Ponemos alegría y humor en tu día" | Bufón |
| "Cuidamos de ti y de los tuyos" | Cuidador |
| "Creamos lo que no existía" | Creador |
| "Lideramos con excelencia y orden" | Gobernante |

### F. Emoción y estética

| ID | Pregunta (como la ve el usuario) | Tipo de respuesta | Alimenta |
| --- | --- | --- | --- |
| F1 ★ | ¿Qué quieres que alguien sienta en los primeros 3 segundos de ver tu marca? Elige hasta 3. | 16 tarjetas de emoción | Posición en el mapa de color |
| F2 ★ | ¿Qué NO quieres transmitir? | Chips: barato, frío, infantil, aburrido, agresivo, anticuado, caótico, pretencioso, genérico | Penalizaciones del motor de color |
| F3 | Esto o aquello: elige en cada par. | 8 pares visuales dibujados por la app | Ajuste fino de temperatura, peso y textura |
| F4 ★ | Colores: ¿alguno que te encante, alguno obligatorio y alguno que no quieras ver? | Tres selectores de color | Colores fijos y vetados |
| F5 | ¿Tu marca tiene raíces culturales o territoriales que quieras mostrar? | Texto + chips \[EDITABLE\]: Pacífico, Valle del Cauca, salsa, café, campo, ciudad, ancestral, urbano | Familia "Raíz tropical", historia de marca |

Emociones de F1: confianza, calma, energía, alegría, calidez, exclusividad, frescura, elegancia, orgullo y raíces, innovación, inspiración, ternura, fuerza, naturalidad, diversión y profesionalismo. Sus coordenadas están en la sección del motor de color.

Pares de F3: madera o metal · papel kraft o papel brillante · luz de vela o luz de oficina · trazo a mano o línea geométrica · selva o ciudad · mate o brillante · redondeado o anguloso · mucho espacio o lleno de detalles. Se dibujan con SVG abstracto, sin fotos.

### G. Voz

| ID | Pregunta (como la ve el usuario) | Tipo de respuesta | Alimenta |
| --- | --- | --- | --- |
| G1 ★ | ¿Cómo le hablas a tu cliente? | Única: Tú · Usted · Vos | Todos los textos generados |
| G2 | Ubica tu forma de hablar. | 4 deslizadores: Seria ↔ Con humor · Formal ↔ Casual · Respetuosa ↔ Irreverente · Sobria ↔ Entusiasta | Perfil de voz |
| G3 | Escribe cómo saludarías por WhatsApp a un cliente nuevo. | Texto | Muestra real de voz |
| G4 | ¿Hay palabras o expresiones que te identifican? ¿Alguna prohibida? | Dos listas | Vocabulario sí y no |

### H. Dónde vivirá la marca

| ID | Pregunta (como la ve el usuario) | Tipo de respuesta | Alimenta |
| --- | --- | --- | --- |
| H1 | ¿Dónde se verá tu marca primero? Ordénalo por importancia. | Ranking: redes, empaque o etiqueta, local o fachada, uniformes, web o tienda en línea, vehículo, papelería, menú, señalética, merchandising | Mockups y restricciones de producción |
| H2 | ¿Cómo vas a producir tus piezas? | Múltiple: Canva, diseñador, imprenta, bordado, serigrafía, impresión digital | Límite de colores y fuentes disponibles |
| H3 | ¿Qué tienes ya? | Casillas: marca registrada ante la SIC, dominio web, redes con el nombre | Próximos pasos |

### I. Éxito

| ID | Pregunta (como la ve el usuario) | Tipo de respuesta | Alimenta |
| --- | --- | --- | --- |
| I1 | En 6 meses, ¿cómo sabrás que tu marca está funcionando? | Múltiple: me reconocen, más clientes nuevos, puedo cobrar mejor, más recomendaciones, comunidad activa, alianzas | Indicadores sugeridos |

## Motor de personalidad y arquetipo

Cada respuesta suma puntos a seis dimensiones de personalidad (las cinco de Aaker más "pasión", opcional) y a doce arquetipos; la app normaliza de 0 a 100 y explica los tres aportes más fuertes de cada resultado.

**Cómo se calcula:**

1. Cada opción y cada extremo de deslizador tiene `efectos` en `questions.json`: puntos por dimensión, puntos por arquetipo y desplazamiento en el mapa de color.
2. Un deslizador de 1 a 7 aplica su efecto multiplicado por `(valor − 4) / 3`: el centro no suma y los extremos suman completo.
3. Puntaje por dimensión = 50 + 50 × (suma obtenida / suma máxima posible de esa dimensión). Queda entre 0 y 100, con 50 como neutro.
4. El arquetipo con más puntos es el principal y el siguiente es el secundario. La elección directa en E4 vale el doble que las señales indirectas.
5. Cada aporte se guarda con su pregunta de origen para poder explicarlo: "Sinceridad alta porque elegiste Cercana, el valor Honestidad y el trato tú".

**Efectos iniciales.** Son valores de partida, calibrables desde Modo Estudio:

| Señal | Personalidad | Arquetipos | Mapa de color (Δx, Δy, Δcroma) |
| --- | --- | --- | --- |
| E2 Divertida | emoción +2, sinceridad +1 | bufón, persona común | −0.15, −0.15, +0.20 |
| E2 Seria | competencia +2 | sabio, gobernante | +0.05, +0.15, −0.10 |
| E2 Moderna | emoción +1, competencia +1 | creador, mago | +0.20, 0, +0.05 |
| E2 Clásica | sofisticación +1, competencia +1 | gobernante, sabio | −0.10, +0.15, −0.10 |
| E2 Enérgica | emoción +2 | héroe, explorador | −0.10, +0.25, +0.30 |
| E2 Tranquila | sinceridad +1 | inocente, cuidador | +0.05, −0.25, −0.25 |
| E2 Exclusiva | sofisticación +2 | gobernante, amante | 0, +0.30, −0.20 |
| E2 Cercana | sinceridad +2 | persona común, cuidador | −0.15, −0.15, +0.05 |
| E2 Expresiva | emoción +2 | creador, bufón | 0, 0, +0.30 |
| E2 Minimalista | competencia +1, sofisticación +1 | sabio | 0, 0, −0.30 |
| E2 Emocional | sinceridad +1, emoción +1 | amante, cuidador | −0.20, 0, +0.10 |
| E2 Racional | competencia +2 | sabio | +0.20, +0.10, −0.10 |
| E2 Robusta | rudeza +2 | héroe, explorador, rebelde | 0, +0.35, 0 |
| E2 Delicada | sofisticación +1, sinceridad +1 | amante, inocente | 0, −0.35, −0.05 |
| E2 De raíz local | sinceridad +1, pasión +1 | persona común | −0.15, 0, +0.10 |
| E2 Global | competencia +1, sofisticación +1 | explorador | +0.10, 0, 0 |
| D6 Más económico | sinceridad +1 | persona común | 0, −0.10, +0.10 |
| D6 Muy exclusivo | sofisticación +3 | gobernante, amante | 0, +0.30, −0.20 |

Valores de B5 hacia dimensiones: honestidad, cercanía, inclusión y servicio suman a sinceridad; calidad, excelencia, seguridad y disciplina, a competencia; innovación, creatividad, alegría y valentía, a emoción; excelencia y tradición, a sofisticación; valentía y disciplina, a rudeza; comunidad y orgullo local, a pasión. Los 40 adjetivos de E3 llevan su propio efecto en el JSON.

**Detector de contradicciones.** Como mínimo, estas seis reglas. Cada alerta muestra las dos respuestas y ofrece "Mantener" o "Ajustar":

1. E2 Exclusiva en 6 o más y D6 "Más económico": "¿Lujo accesible a propósito?".
2. F1 incluye calma y E2 Enérgica está en 6 o más: "¿Calma o energía? Elige cuál manda".
3. F1 incluye diversión y E2 Seria está en 2 o menos.
4. D3 Destacar en 6 o más, pero el color obligatorio de F4 es el más común del sector.
5. G1 "tú" o "vos" con G2 Formal en 2 o menos: trato cercano con tono muy formal.
6. Arquetipos principal y secundario de motivaciones opuestas (estabilidad frente a riesgo y maestría, o pertenencia frente a independencia): "Tensión creativa: decide cuál lidera".

## Motor de color: mapa, familias y reglas

La app ubica la marca en un mapa de dos ejes, elige las familias de paleta más cercanas, las adapta a la marca y entrega cuatro propuestas con contraste verificado y razones.

### El mapa

- **Eje x:** cálido (−1) ↔ frío (+1), ligado al tono.
- **Eje y:** suave (−1) ↔ firme (+1), ligado a la luminosidad: suave es claro y firme es oscuro.
- **Croma, de 0 a 1:** grisáceo ↔ vivo, ligado a la saturación. Es el tercer atributo de cada punto.
- En pantalla, suave va arriba y firme abajo, como en la escala de Kobayashi. Las zonas y sus nombres son propios de la app, inspirados en esa escala; no copian sus palabras ni sus muestras.

Así se ven las 14 familias semilla sobre el mapa. La estrella es un ejemplo: la app ubica la marca y propone las familias dentro de su radio.

&#91;image: Mapa de familias de paleta: las 14 familias ubicadas por temperatura (cálido–frío) y peso visual (suave–firme), con una marca de ejemplo y su radio de búsqueda\]

### Posición objetivo de la marca

```latex
T = 0.40\,E + 0.25\,P + 0.15\,A + 0.20\,N
```

- **E:** promedio de las emociones elegidas en F1.
- **P:** punto de partida (0, 0, 0.5) más los desplazamientos de E2 y D6 (tabla del motor de personalidad).
- **A:** 0.7 × arquetipo principal + 0.3 × secundario.
- **N:** promedio de las familias afines al nicho.
- **D3 ajusta N:** con "Encajar" (1) su peso sube a 0.30; con "Destacar" (7) baja a 0.10 y se activa la regla de diferencia. Los demás pesos se reescalan para sumar 1.

Coordenadas iniciales de las emociones de F1 (calibrables):

```csv
emocion,x,y,croma
confianza,0.50,0.65,0.40
calma,0.30,-0.55,0.25
energia,-0.60,0.45,0.90
alegria,-0.65,-0.35,0.80
calidez,-0.70,-0.15,0.60
exclusividad,-0.40,0.88,0.30
frescura,0.75,-0.55,0.55
elegancia,0.20,-0.10,0.25
orgullo_raices,-0.70,0.25,0.85
innovacion,0.75,0.45,0.85
inspiracion,-0.15,0.55,0.85
ternura,-0.40,-0.80,0.40
fuerza,0.05,0.90,0.45
naturalidad,-0.25,-0.15,0.35
diversion,-0.55,-0.50,0.90
profesionalismo,0.45,0.55,0.30
```

Coordenadas iniciales de los arquetipos (calibrables):

```csv
arquetipo,x,y,croma
inocente,-0.20,-0.60,0.40
explorador,-0.30,0.30,0.60
sabio,0.50,0.40,0.30
heroe,-0.40,0.60,0.80
rebelde,-0.20,0.80,0.80
mago,0.60,0.50,0.80
persona_comun,-0.60,-0.10,0.60
amante,-0.45,-0.20,0.55
bufon,-0.60,-0.40,0.90
cuidador,0.10,-0.50,0.35
creador,-0.10,0.40,0.80
gobernante,-0.10,0.85,0.30
```

### Las 14 familias semilla

Estos datos van tal cual a `src/data/palettes.json`. Contraste verificado: el neutro oscuro sobre el neutro claro supera 10:1 en todas las familias, y el texto sobre el principal supera 4.7:1 usando el neutro indicado en `texto_sobre_principal`.

```csv
id,nombre,x,y,croma,principal,secundario,acento,neutro_oscuro,neutro_claro,texto_sobre_principal,transmite,aaker,arquetipos,nichos,titulos,texto,armonia
confianza_solida,Confianza sólida,0.50,0.72,0.55,#1F3A5F,#3D6E9E,#F2B544,#172033,#F3F5F8,neutro_claro,confianza; seguridad; profesionalismo,competencia,sabio; gobernante; cuidador,salud_bienestar; tecnologia; servicios_profesionales; educacion_infancia; hogar_oficios; social_publico,Libre Franklin,Source Serif 4,análoga fría + acento complementario
energia_movimiento,Energía en movimiento,-0.62,0.45,0.85,#FF5A1F,#1D4ED8,#FACC15,#111827,#F5F5F4,neutro_oscuro,energía; fuerza; motivación,emoción; rudeza,héroe; explorador,restaurantes; deporte_fitness,Barlow Condensed,Barlow,complementaria
calma_bienestar,Calma y bienestar,0.30,-0.55,0.30,#81B3A0,#A8C5DA,#E8B4A0,#24403A,#F7F5F0,neutro_oscuro,calma; cuidado; equilibrio,sinceridad; sofisticación,cuidador; inocente; sabio,salud_bienestar; agro_natural; mascotas,Lora,Nunito Sans,análoga + acento cálido suave
naturaleza_origen,Naturaleza y origen,-0.25,-0.15,0.55,#4F6B2F,#C0643F,#E3B23C,#3B2F2A,#F4EDE1,neutro_claro,naturalidad; autenticidad; origen,sinceridad; rudeza,inocente; explorador; cuidador,restaurantes; alimentos_empacados; servicios_profesionales; turismo_eventos; agro_natural,Fraunces,Work Sans,análoga terrosa
lujo_exclusividad,Lujo y exclusividad,-0.45,0.90,0.30,#121212,#5A1E33,#C9A646,#2A2626,#F5F0E6,neutro_claro,exclusividad; sofisticación; deseo,sofisticación,gobernante; amante; mago,belleza_estetica; moda; arte_cultura,Cormorant Garamond,Montserrat,acromática + joya + metal
cercania_calida,Cercanía cálida,-0.72,-0.18,0.55,#ED7940,#C8453A,#F6C453,#3A2A24,#FFF7EC,neutro_oscuro,calidez; cercanía; antojo,sinceridad,persona común; cuidador; bufón,restaurantes; alimentos_empacados; educacion_infancia; mascotas; social_publico,DM Serif Display,DM Sans,análoga cálida
juego_alegria,Juego y alegría,-0.62,-0.55,0.85,#FFB703,#FF6B6B,#3DA5D9,#2B2D42,#FFFDF7,neutro_oscuro,alegría; diversión; curiosidad,emoción; sinceridad,bufón; inocente; creador,alimentos_empacados; deporte_fitness; educacion_infancia; arte_cultura; mascotas; social_publico,Baloo 2,Nunito,triádica con un dominante
innovacion_digital,Innovación digital,0.78,0.45,0.85,#5B3DF5,#12B5CB,#B8F34A,#0D1021,#EEF1F7,neutro_claro,innovación; futuro; precisión,competencia; emoción,mago; creador; sabio,deporte_fitness; tecnologia,Space Grotesk,Inter,complementaria dividida
creatividad_expresiva,Creatividad expresiva,-0.12,0.60,0.85,#D21966,#FF8A00,#00A6A6,#1A1423,#FAF6F0,neutro_claro,creatividad; audacia; inspiración,emoción,creador; rebelde; bufón,moda; tecnologia; arte_cultura,Syne,Manrope,triádica vibrante
raiz_tropical,Raíz tropical,-0.72,0.22,0.85,#187649,#F4A300,#D7263D,#2B1E16,#F7EBD3,neutro_claro,orgullo y raíces; celebración; calor humano,sinceridad; emoción; pasión,persona común; explorador; amante,restaurantes; arte_cultura; turismo_eventos; agro_natural; social_publico,Bricolage Grotesque,Karla,complementaria + puente cálido
frescura_limpia,Frescura limpia,0.78,-0.55,0.55,#38ADC6,#9ED8EB,#C5E86C,#0F3550,#F8FCFD,neutro_oscuro,frescura; limpieza; claridad,sinceridad; competencia,inocente; cuidador,alimentos_empacados; salud_bienestar; tecnologia; educacion_infancia; turismo_eventos; hogar_oficios; mascotas,Outfit,Nunito Sans,análoga fría + acento
fuerza_robusta,Fuerza robusta,0.10,0.92,0.30,#37474F,#B5452B,#F5B700,#1B1B1B,#ECEAE4,neutro_claro,fuerza; resistencia; confiabilidad práctica,rudeza; competencia,héroe; explorador; rebelde,deporte_fitness; belleza_estetica; hogar_oficios,Archivo Black,Archivo,neutra + acentos de seguridad
romantico_delicado,Romántico delicado,-0.40,-0.80,0.55,#EA8396,#CDB4DB,#F2C1B6,#4A2C3A,#FFF6F3,neutro_oscuro,ternura; romance; delicadeza,sofisticación; sinceridad,amante; inocente,belleza_estetica; moda,Playfair Display,Lato,análoga suave
elegancia_serena,Elegancia serena,0.25,-0.10,0.30,#726455,#9DAA94,#B08D57,#2F2C2A,#EFEBE5,neutro_claro,serenidad; buen gusto; equilibrio,sofisticación,sabio; creador; amante,salud_bienestar; belleza_estetica; moda; servicios_profesionales; turismo_eventos; agro_natural,Marcellus,Mulish,neutra con matices
```

Fichas de las 14 familias, con sus códigos y el color de texto recomendado sobre el principal:

&#91;image: Fichas de las 14 familias semilla con sus cinco colores, códigos HEX y contraste del texto sobre el principal\]

### Cómo elige y adapta

1. **Puntaje por familia** = −distancia(T, familia) + 0.15 si la familia es afín al nicho − penalizaciones de F2 y de colores vetados en F4. La distancia usa x, y y croma:

```latex
d = \sqrt{\Delta x^2 + \Delta y^2 + 0.5\,\Delta c^2}
```

2. **Cuatro propuestas, sin repetir familia:**
   - *Fiel a tu sector:* la mejor familia afín al nicho.
   - *Tu diferencia:* la mejor familia cuyo tono principal quede a 60° o más, en OKLCH, del color dominante de los competidores (D1 y D2). Sin datos de competidores, se compara con la familia más común del nicho.
   - *Equilibrio:* el mejor puntaje global.
   - *Atrevida:* el segundo mejor puntaje, con 20 % más de croma y un acento complementario.
3. **Adaptación a la marca:**
   - Un color obligatorio (F4 o A5) reemplaza al principal; secundario y acento se recalculan con la regla de armonía de la familia, conservando su luminosidad y croma relativos.
   - Un color favorito sustituye al color de la familia que tenga más cerca (ΔE OK menor a 0.08); si ninguno está cerca, se ofrece como acento alternativo.
   - Tranquila ↔ Enérgica multiplica el croma entre 0.8 y 1.2. Cercana ↔ Exclusiva mueve la luminosidad OKLCH hasta 0.08. Delicada aclara secundario y acento.
   - Los neutros se tiñen con el tono del principal (croma OKLCH entre 0.005 y 0.02) para dar cohesión.
   - Cada color de marca genera una escala de 50 a 900 para usarla en interfaces.
   - Proporción sugerida 60-30-10 (neutro claro, principal, acento); 50-30-20 si la marca es expresiva.
4. **Penalizaciones de F2:** barato → croma mayor a 0.8 con y negativa; frío → x mayor a 0.5; infantil → "Juego y alegría" y zonas con y menor a −0.4 y croma alta; aburrido → croma menor a 0.35; agresivo → croma mayor a 0.8 con y mayor a 0.4; anticuado → x menor a −0.2 con y mayor a 0.7; caótico → familias triádicas; pretencioso → y mayor a 0.8 con croma menor a 0.35; genérico → baja el peso de N y prioriza "Tu diferencia".

Todos los umbrales son valores iniciales y se calibran desde Modo Estudio.

### Verificación obligatoria

- **Contraste WCAG 2.2 de todos los pares**, según los umbrales que resume [WebAIM](https://webaim.org/articles/contrast/): texto normal 4.5:1 o más; texto grande (24 px, o 18.66 px en negrita) y componentes de interfaz 3:1 o más; nivel AAA 7:1. Los logotipos están exentos, pero sus textos de apoyo no. Nunca se redondea: 4.49:1 falla.
- **Tono para texto.** Si un color de marca no llega a 4.5:1 como texto, la app crea una variante con el mismo tono y otra luminosidad OKLCH, etiquetada "para letras".
- **Daltonismo.** Simula protanopia, deuteranopia y tritanopia y alerta si principal y acento quedan a ΔE OK menor a 0.08. Según [MedlinePlus](https://medlineplus.gov/genetics/condition/color-vision-deficiency/), la deficiencia rojo-verde afecta a cerca de 1 de cada 12 hombres y 1 de cada 200 mujeres de ascendencia norte-europea.
- **Parecido con la competencia.** Si el principal queda a ΔE OK menor a 0.10 de un color de competidor (D2), la app lo advierte y sugiere la propuesta "Tu diferencia".

### Qué muestra el laboratorio de color

- Mapa interactivo con la marca como punto; arrastrarlo regenera las propuestas.
- Cuatro tarjetas de propuesta con barra de proporción y razones.
- Bloquear, editar (deslizadores OKLCH y campo HEX) y regenerar los colores no bloqueados.
- Aplicaciones en vivo hechas con SVG: tarjeta de presentación, post de 1080 × 1080, historia de 1080 × 1920, encabezado web, etiqueta de producto, fachada, camiseta y botón de interfaz.
- Vista en escala de grises y con simulación de daltonismo.
- Comparador A/B lado a lado.
- Códigos HEX, RGB, HSL, OKLCH y CMYK aproximado, con la nota "pide una prueba de color a tu imprenta". Sin códigos Pantone, que son una biblioteca propietaria: la app sugiere pedir a la imprenta la referencia más cercana.

## Tipografía

Cada familia de paleta trae un par tipográfico de Google Fonts, todas con licencia abierta que permite uso comercial; la app propone tres pares por marca y los prueba con texto en español.

| Familia de paleta | Títulos | Texto | Carácter |
| --- | --- | --- | --- |
| Confianza sólida | Libre Franklin | Source Serif 4 | sólida, editorial |
| Energía en movimiento | Barlow Condensed | Barlow | dinámica, deportiva |
| Calma y bienestar | Lora | Nunito Sans | suave, humana |
| Naturaleza y origen | Fraunces | Work Sans | artesanal, orgánica |
| Lujo y exclusividad | Cormorant Garamond | Montserrat | refinada, con aire |
| Cercanía cálida | DM Serif Display | DM Sans | cálida, apetitosa |
| Juego y alegría | Baloo 2 | Nunito | redonda, amable |
| Innovación digital | Space Grotesk | Inter | técnica, precisa |
| Creatividad expresiva | Syne | Manrope | audaz, experimental |
| Raíz tropical | Bricolage Grotesque | Karla | festiva, con carácter |
| Frescura limpia | Outfit | Nunito Sans | limpia, ligera |
| Fuerza robusta | Archivo Black | Archivo | pesada, resistente |
| Romántico delicado | Playfair Display | Lato | romántica, elegante |
| Elegancia serena | Marcellus | Mulish | serena, clásica |

**Los tres pares propuestos:** el de la familia elegida, el de la segunda familia más cercana y un par de máxima legibilidad (Inter con Source Serif 4) cuando el público tiene 55 años o más, o cuando la marca vive sobre todo en señalética.

**Reglas:**

- Máximo dos familias tipográficas, más una de acento opcional solo para palabras sueltas.
- La fuente debe vestir al producto. Según [Doyle y Bottomley (2006)](https://orca.cardiff.ac.uk/2571), una tipografía parece apropiada cuando su carácter coincide con el del producto en potencia y actividad, y también por su propio significado.
- Prueba obligatoria con la frase "¿Qué pasó, señor Núñez? ¡El pingüino ganó en Cali!", que verifica ñ, tildes, diéresis y signos de apertura.
- Tamaños mínimos: 16 px en interfaz y de 9 a 10 pt en impreso. Si C1 indica un público de 55 años o más, la escala sube un paso y se evitan los pesos finos.
- Escala modular de razón 1.25 para títulos.
- Las fuentes se cargan bajo demanda, solo al previsualizar.
- Antes de exportar, la app recuerda verificar que la fuente esté en Canva o subirla con Canva Pro.

## Voz, tono y mensajes

La app convierte las respuestas en un perfil de voz y en textos listos para usar, conjugados según el trato elegido.

**Perfil de voz:**

- Posición en los cuatro ejes de NN/g: humor, formalidad, respeto y entusiasmo (G2).
- Trato: tú, usted o vos (G1).
- Tres rasgos con su límite, por ejemplo: "Cercanos, pero no confianzudos".
- Tabla "Así sí / Así no" con tres ejemplos.
- Vocabulario sí y no, tomado de E3 y G4.

**Plataforma verbal:**

- Propósito (B1) y promesa (C3 con B4).
- Posicionamiento con la plantilla clásica: "Para \[público\] que \[necesidad\], \[marca\] es \[categoría\] que \[beneficio\]. A diferencia de \[alternativa\], \[diferencia\]".
- Frase de unicidad (D4).
- Cinco opciones de eslogan: menos de seis palabras y sin rimas forzadas.
- Pitch de 30 segundos.

**Textos de ejemplo:** bio de Instagram (máximo 150 caracteres), saludo de WhatsApp, respuesta a una queja, post de lanzamiento y firma de correo.

**Conjugación por trato.** Las plantillas no cambian solo el pronombre: conjugan cada verbo.

| Tú | Usted | Vos |
| --- | --- | --- |
| quieres | quiere | querés |
| tienes | tiene | tenés |
| mira | mire | mirá |
| escríbenos | escríbanos | escribinos |
| ven | venga | vení |

**MVP e IA.** En el MVP todo sale de plantillas con variables. En la Fase 3, la IA opcional reescribe con el perfil de voz y siempre muestra al lado la versión de plantilla como respaldo.

## Guía por nicho

Cada nicho trae lo que valora su cliente, los códigos visuales esperados, cómo destacar, sus familias afines y los errores que más cuestan; la app usa estos datos para ejemplos, pesos del motor y alertas.

Los datos van en `src/data/niches.json`. Las familias afines coinciden con la columna `nichos` del CSV de familias. Las notas de Colombia son avisos para verificar con la entidad, no asesoría legal.

Ids de los nichos, en el mismo orden de esta guía: `restaurantes`, `alimentos_empacados`, `salud_bienestar`, `deporte_fitness`, `belleza_estetica`, `moda`, `tecnologia`, `servicios_profesionales`, `educacion_infancia`, `arte_cultura`, `turismo_eventos`, `agro_natural`, `hogar_oficios`, `mascotas` y `social_publico`.

### 1. Restaurantes y comida preparada

- **Valora:** sabor visible, higiene, precio claro, rapidez y ambiente.
- **Códigos del sector:** rojos, naranjas y amarillos; letras gruesas; foto del plato como protagonista.
- **Cómo destacar:** un activo propio (forma, personaje o patrón) y una paleta que no repita el rojo con amarillo de las cadenas; fotos propias con un mismo estilo.
- **Familias afines:** Cercanía cálida, Raíz tropical, Energía en movimiento, Naturaleza y origen.
- **Puntos de contacto clave:** menú, empaque para domicilio, perfil en apps de domicilios, Instagram y fachada.
- **Errores comunes:** menú ilegible, fotos de banco y colores que cambian en cada pieza.
- **Indicadores:** pedidos por canal, reseñas en Google y recompra.

### 2. Alimentos y bebidas empacados

- **Valora:** confianza en los ingredientes, antojo, precio por porción y que se vea en el estante.
- **Códigos del sector:** un color por sabor o variedad, sellos de calidad, foto o ilustración del producto.
- **Cómo destacar:** un bloque de color de marca visible desde lejos y un sistema ordenado de variedades.
- **Familias afines:** Cercanía cálida, Naturaleza y origen, Juego y alegría, Frescura limpia.
- **Puntos de contacto clave:** etiqueta y empaque, estante, redes y ferias.
- **Errores comunes:** no dejar espacio para la información obligatoria y usar demasiados colores por referencia.
- **Colombia:** reserva espacio para el registro, permiso o notificación sanitaria del INVIMA, la tabla nutricional y los sellos octagonales negros de advertencia cuando apliquen ([Resolución 810 de 2021](https://normograma.invima.gov.co/compilacion/docs/resolucion_minsaludps_0810_2021.htm), modificada por la Resolución 2492 de 2022). En 2026 MinSalud publicó un [proyecto que las reemplazaría](https://www2.minsalud.gov.co/Normatividad_Nuevo/PR%20Etiquetado%20Frontal.pdf): verifica la norma vigente antes de imprimir.
- **Indicadores:** rotación en el punto de venta, reconocimiento en estante y recompra.

### 3. Salud, bienestar y terapias

- **Valora:** confianza, calidez humana, credenciales y privacidad.
- **Códigos del sector:** azules y verdes suaves, mucho blanco, fotos de personas sonrientes.
- **Cómo destacar:** un acento cálido (durazno o terracota suave), fotos reales del equipo y lenguaje sin miedo.
- **Familias afines:** Calma y bienestar, Frescura limpia, Elegancia serena, Confianza sólida.
- **Puntos de contacto clave:** Google Maps y reseñas, WhatsApp, web con agenda y el consultorio.
- **Errores comunes:** estética fría de hospital, promesas de resultados y mostrar datos de pacientes.
- **Indicadores:** citas agendadas, reseñas y retención de pacientes.

### 4. Deporte, fitness y recreación

- **Valora:** resultados, motivación, comunidad y seguridad.
- **Códigos del sector:** alto contraste, negro con un color eléctrico, letras condensadas o itálicas, sensación de movimiento.
- **Cómo destacar:** una comunidad con nombre y rituales propios, y un color usado siempre igual en ropa y redes.
- **Familias afines:** Energía en movimiento, Fuerza robusta, Juego y alegría (recreación infantil), Innovación digital.
- **Puntos de contacto clave:** uniformes y camisetas, video en redes, WhatsApp o app y eventos.
- **Errores comunes:** cuerpos irreales, mensajes de culpa y no adaptar la marca cuando el público son niños o personas mayores.
- **Indicadores:** inscritos, asistencia y retención mensual, participación en eventos.

### 5. Belleza, estética y barbería

- **Valora:** resultado visible, higiene, experiencia y estatus.
- **Códigos del sector:** negro con dorado, rosados empolvados; en barberías, negro, rojo y crema de aire antiguo.
- **Cómo destacar:** una firma visual propia para el antes y después, y un ritual de servicio que se pueda contar.
- **Familias afines:** Romántico delicado, Lujo y exclusividad, Elegancia serena, Fuerza robusta (barbería).
- **Puntos de contacto clave:** Instagram y TikTok, el local, WhatsApp para citas y tarjeta de fidelidad.
- **Errores comunes:** copiar la estética de la competencia y usar filtros que prometen más de lo real.
- **Colombia:** si vendes cosméticos de marca propia, necesitan [Notificación Sanitaria Obligatoria ante el INVIMA](https://www.invima.gov.co/cosmeticos-aseo-plaguicidas/cosmeticos), bajo la Decisión Andina 833 de 2018.
- **Indicadores:** ocupación de la agenda, ticket promedio y clientes recurrentes.

### 6. Moda y accesorios

- **Valora:** estilo, identidad, calidad percibida y novedad.
- **Códigos del sector:** neutros con la fotografía como protagonista, letras de revista y mucho espacio.
- **Cómo destacar:** un punto de vista estético muy definido y una etiqueta y un empaque memorables.
- **Familias afines:** Elegancia serena, Lujo y exclusividad, Creatividad expresiva, Romántico delicado.
- **Puntos de contacto clave:** Instagram y TikTok, etiqueta, bolsa o empaque y tienda en línea.
- **Errores comunes:** cambiar de estética con cada colección y fotos sin un estilo común.
- **Indicadores:** conversión en línea, seguidores que compran y recompra.

### 7. Tecnología y servicios digitales

- **Valora:** claridad, confiabilidad, rapidez y soporte.
- **Códigos del sector:** azules y violetas, degradados, ilustración isométrica y letras geométricas.
- **Cómo destacar:** lenguaje humano, un color fuera del azul y ejemplos concretos en vez de promesas abstractas.
- **Familias afines:** Innovación digital, Confianza sólida, Frescura limpia, Creatividad expresiva.
- **Puntos de contacto clave:** web y app, demostraciones, LinkedIn y WhatsApp Business.
- **Errores comunes:** jerga técnica, "IA" como único mensaje e interfaces con bajo contraste.
- **Indicadores:** demostraciones agendadas, activación y retención.

### 8. Servicios profesionales: legal, contable, consultoría y finanzas

- **Valora:** confianza, experiencia, claridad en los precios y cercanía.
- **Códigos del sector:** azul marino, gris, letras serif clásicas y fotos de oficina.
- **Cómo destacar:** explicaciones sencillas, un acento cálido y casos reales con permiso del cliente.
- **Familias afines:** Confianza sólida, Elegancia serena, Naturaleza y origen.
- **Puntos de contacto clave:** LinkedIn, web, propuestas en PDF, correo y tarjeta de presentación.
- **Errores comunes:** verse igual a todos y textos que el cliente no entiende.
- **Indicadores:** solicitudes de cotización, tasa de cierre y referidos.

### 9. Educación, tutorías y primera infancia

- **Valora:** confianza de los padres, aprendizaje visible, cuidado y juego.
- **Códigos del sector:** colores primarios, ilustración y letras redondeadas.
- **Cómo destacar:** una paleta alegre pero armónica (no todos los primarios a la vez) y un personaje o mascota propia.
- **Familias afines:** Juego y alegría, Frescura limpia, Cercanía cálida, Confianza sólida (formación de adultos).
- **Puntos de contacto clave:** WhatsApp con padres, redes, material impreso y uniformes.
- **Errores comunes:** estética caótica, letras difíciles para quien empieza a leer y fotos de niños sin autorización escrita de sus padres o acudientes.
- **Indicadores:** matrículas, retención y recomendación de los padres.

### 10. Arte, cultura y entretenimiento

- **Valora:** experiencia, identidad, emoción y pertenencia.
- **Códigos del sector:** identidades flexibles, letras expresivas y lenguaje de cartel.
- **Cómo destacar:** un sistema que cambia en cada evento pero conserva dos constantes, por ejemplo la tipografía y una forma.
- **Familias afines:** Creatividad expresiva, Raíz tropical, Lujo y exclusividad, Juego y alegría.
- **Puntos de contacto clave:** carteles y piezas para redes, boletería, escenario y merchandising.
- **Errores comunes:** que cada pieza parezca de una marca distinta.
- **Colombia:** con financiación pública, el manual de imagen de la entidad define qué logos van y dónde; reserva ese espacio desde el diseño.
- **Indicadores:** asistencia, boletas vendidas, alcance y comunidad.

### 11. Turismo, hotelería y eventos

- **Valora:** experiencia, seguridad, autenticidad del lugar y fotos reales.
- **Códigos del sector:** azules y verdes de naturaleza, fotos panorámicas.
- **Cómo destacar:** una paleta tomada del territorio real (tierra, fauna, flora, arquitectura) y una historia local.
- **Familias afines:** Raíz tropical, Naturaleza y origen, Elegancia serena, Frescura limpia.
- **Puntos de contacto clave:** Google Maps, plataformas de reservas, Instagram, señalética y uniformes.
- **Errores comunes:** fotos que no corresponden al lugar y promesas que la experiencia no cumple.
- **Colombia:** el [Registro Nacional de Turismo](https://www.mincit.gov.co/minturismo/analisis-sectorial-y-promocion/registro-nacional-de-turismo/%C2%BFque-es-el-registro-nacional-de-turismo) es obligatorio y su número debe ir en toda la publicidad del prestador; la plantilla de piezas debe tener ese campo.
- **Indicadores:** reservas directas, calificación promedio y ocupación.

### 12. Agro, café y productos naturales

- **Valora:** origen, autenticidad, sostenibilidad y quién lo produce.
- **Códigos del sector:** verdes, cafés, papel kraft, ilustración botánica y sellos.
- **Cómo destacar:** el origen concreto (finca, vereda, productor) como protagonista, en vez del verde genérico.
- **Familias afines:** Naturaleza y origen, Raíz tropical, Elegancia serena (café de especialidad), Calma y bienestar.
- **Puntos de contacto clave:** empaque, ferias, tienda en línea e Instagram.
- **Errores comunes:** decir "sostenible" sin pruebas y usar sellos de certificación que no se tienen.
- **Colombia:** si es alimento empacado, aplican las mismas reglas de etiquetado del nicho 2.
- **Indicadores:** ventas por canal, precio frente al promedio del mercado y clientes recurrentes.

### 13. Hogar, construcción y oficios

- **Valora:** puntualidad, garantía, precio justo y limpieza al trabajar.
- **Códigos del sector:** amarillo y naranja de seguridad, azul, logos con herramientas.
- **Cómo destacar:** confianza visible (garantía escrita, uniformes limpios, vehículo rotulado) y un nombre fácil de recordar.
- **Familias afines:** Fuerza robusta, Confianza sólida, Frescura limpia (aseo).
- **Puntos de contacto clave:** vehículo, uniformes, WhatsApp, volantes y Google Maps.
- **Errores comunes:** logo ilegible a distancia y demasiados colores, que encarecen bordado y vinilo.
- **Indicadores:** solicitudes por WhatsApp, cotizaciones cerradas y reseñas.

### 14. Mascotas

- **Valora:** cariño, salud y seguridad del animal, y confianza.
- **Códigos del sector:** colores alegres, huellas e ilustraciones de perros y gatos.
- **Cómo destacar:** evitar la huella genérica; un personaje propio o un tono de humor.
- **Familias afines:** Juego y alegría, Cercanía cálida, Frescura limpia (veterinaria), Calma y bienestar.
- **Puntos de contacto clave:** Instagram, empaque, local y WhatsApp.
- **Errores comunes:** la huella como único símbolo y un tono infantil en servicios veterinarios.
- **Indicadores:** clientes recurrentes, ticket promedio y comunidad en redes.

### 15. Organizaciones sociales y programas públicos

- **Valora:** transparencia, inclusión, cercanía y resultados visibles.
- **Códigos del sector:** colores institucionales y fotos de comunidad.
- **Cómo destacar:** historias reales con nombre (con autorización), lenguaje sencillo y accesibilidad alta.
- **Familias afines:** Confianza sólida, Cercanía cálida, Juego y alegría (infancia), Raíz tropical.
- **Puntos de contacto clave:** redes, piezas impresas, eventos e informes.
- **Errores comunes:** piezas que compiten con el logo de la entidad, letra pequeña y jerga institucional.
- **Colombia:** el manual de imagen de la entidad financiadora manda sobre logos y colores; la marca del programa debe convivir con él.
- **Indicadores:** participación, alcance y percepción de la comunidad.

## Entregables y exportación

El kit sale en seis piezas: brand board, manual en PDF, tokens de diseño, brief de logo, prompts para generadores de imágenes y el proyecto completo en JSON.

| Entregable | Contenido | Formato |
| --- | --- | --- |
| Brand board | Nombre con la tipografía elegida (logotipo provisional), paleta con proporciones y códigos, par tipográfico con muestra, tres palabras de personalidad, arquetipo y una aplicación de ejemplo | PNG de 1920 × 1080 y PDF de una página |
| Manual básico | Portada; propósito, misión, visión y valores; público; posicionamiento y frase de unicidad; radar y arquetipo; prisma de Kapferer; paleta con códigos, proporciones, contraste y usos correctos e incorrectos; tipografía; voz; aplicaciones; índice de solidez; próximos pasos | PDF de 10 a 14 páginas |
| Tokens de diseño | Colores con escalas de 50 a 900 y tonos para texto, tipografías y tamaños | Variables CSS, configuración de Tailwind, JSON en el [formato estable 2025.10 de la Design Tokens Community Group](https://www.w3.org/community/design-tokens/2025/10/28/design-tokens-specification-reaches-first-stable-version/) y lista de HEX para Canva |
| Brief de logo | Qué debe comunicar, tipo de marca sugerido (símbolo, monograma o logotipo), estilo, colores, tipografía, qué evitar y aplicaciones prioritarias | PDF de una página y texto copiable |
| Prompts para generadores | El brief convertido en prompts en español y en inglés para Ideogram, Recraft y Midjourney \[EDITABLE\] | Texto copiable |
| Proyecto | Respuestas, puntajes, propuestas, elecciones y versión del esquema | JSON importable |

**Reglas de exportación:**

- El PDF lleva en el pie el nombre y el logo del consultor \[EDITABLE\], configurables en Ajustes.
- Los supuestos del modo Exprés y las tareas pendientes aparecen marcados en el manual.
- El brief de logo advierte que un logo generado con IA es un punto de partida: antes de usarlo hay que revisar que no se parezca a marcas existentes y consultar antecedentes en la SIC, cuyo registro protege la marca durante [10 años renovables](https://sedeelectronica.sic.gov.co/sites/default/files/preguntas-frecuentes/rutas%20metodologicas_marcas.pdf).
- Los próximos pasos salen de H3: registro de marca, dominio y usuarios en redes con el mismo nombre.

## Tono y microcopy de la interfaz

La interfaz habla como un buen consultor creativo: sabe del tema, explica sin jerga y deja que el emprendedor sienta que la marca es suya.

**Reglas:**

- Trato "tú" por defecto, cambiable a "usted" en Ajustes.
- Frases de menos de 20 palabras y verbos en activo.
- La jerga siempre llega traducida: "arquetipo" aparece como "tu personaje de fondo".
- Celebra el avance sin infantilizar.
- Sin culpa: "Aún no lo sé" es una respuesta válida.
- Cada recomendación dice "porque" y nombra la respuesta que la origina.
- Todos los textos viven en `src/i18n/es.json`.

| Momento | Texto de ejemplo |
| --- | --- |
| Bienvenida | "Vamos a construir la identidad de tu marca. Tú respondes con tus palabras y nosotros lo convertimos en colores, letras y mensajes. Toma unos 12 minutos." |
| Ayuda de B1 | "¿Para qué te pregunto esto? El propósito es la brújula: cuando dudes entre dos colores o dos frases, gana la que más se acerque a él." |
| Mitad del cuestionario | "Vas por la mitad. Lo que viene es lo más divertido: el color." |
| Diagnóstico | "Así vemos tu marca hasta ahora. Si algo no se parece a ti, ajústalo: la última palabra es tuya." |
| Contradicción | "Ojo: quieres verte exclusivo, pero tu precio es el más bajo del sector. Puede funcionar como lujo accesible; decide si es a propósito." |
| Contraste bajo | "Este coral es precioso para fondos y botones grandes, pero no para letra pequeña. Te propongo un tono más profundo para los textos." |
| Kit listo | "Tu kit está listo. Muéstralo a dos o tres clientes reales: lo que ellos sientan es tu marca." |

## Diseño, accesibilidad y experiencia de la app

La app se ve sobria para que el protagonismo lo tengan las marcas que crea, y cumple WCAG 2.2 AA en toda su interfaz.

- **Identidad propia discreta:** neutros cálidos, un solo acento y una tipografía neutra como Inter. Nunca compite con las paletas que muestra.
- **Primero el móvil:** una pregunta por pantalla en el celular; en escritorio, la pregunta a la izquierda y la vista previa en vivo a la derecha.
- **Guardado:** autoguardado en `localStorage` en cada cambio, con lectura y escritura dentro de `try/catch` y un aviso si el navegador no permite guardar. Exportar el JSON es el respaldo real.
- **Accesibilidad:** navegación completa con teclado, foco visible, deslizadores con etiqueta y valor anunciado, texto mínimo de 16 px, áreas táctiles de 44 × 44 px y respeto a `prefers-reduced-motion`.
- **El color nunca va solo:** cada muestra lleva su nombre y su HEX; los errores usan ícono y texto, además de color.
- **Sin fotos externas:** mockups, pares visuales e ilustraciones se dibujan con SVG.
- **Sin conexión:** las fuentes se sirven con paquetes de Fontsource (Google Fonts autoalojadas) cargados bajo demanda, así la app funciona offline después de la primera carga.
- **Modo oscuro** opcional para la interfaz; las vistas previas de marca respetan siempre los colores elegidos.

## Stack técnico y arquitectura

El MVP es una app web estática en React con TypeScript, sin servidor y sin costos, que se publica gratis.

| Necesidad | Elección | Por qué |
| --- | --- | --- |
| Base | React + Vite + TypeScript, en versiones estables actuales | Rápida, tipada y de despliegue estático |
| Estilos | Tailwind CSS | Los tokens de marca se mapean fácil |
| Estado | Zustand con persistencia en `localStorage` | Simple y sin servidor |
| Rutas | React Router | Ocho pantallas |
| Color | [culori](https://culorijs.org/api/) | OKLCH, contraste WCAG con `wcagContrast` y simulación de daltonismo con `filterDeficiencyProt`, `filterDeficiencyDeuter` y `filterDeficiencyTrit` |
| Radar y mapa | SVG propio | Control total y sin dependencias pesadas |
| PNG | html-to-image | Brand board y mockups |
| PDF | @react-pdf/renderer o jsPDF; Claude Code elige y justifica | Manual y brief |
| Fuentes | Fontsource (Google Fonts autoalojadas), carga bajo demanda | Licencias abiertas y funcionamiento sin conexión |
| Pruebas | Vitest para los motores; Playwright opcional para el recorrido completo | Exactitud de los cálculos |
| Publicación | Netlify, Vercel o GitHub Pages en plan gratuito | Sitio estático |

**Fase 3, opcional y con costo controlado:**

- **IA:** una función serverless (Netlify o Vercel Functions) llama a la API de Claude con la clave guardada como variable de entorno del servidor. El modelo se define en `CLAUDE_MODEL`, por defecto `claude-sonnet-5-5`. La clave nunca llega al navegador.
- **Respuestas del cliente por enlace:** Google Apps Script publicado como aplicación web que guarda en Google Sheets, sin costo, o Supabase en su plan gratuito. Si se guardan datos de clientes, se incluyen aviso de privacidad y autorización de tratamiento de datos conforme a la Ley 1581 de 2012.

**Estructura de carpetas:**

```
src/
  app/                 rutas, layout y ajustes
  features/
    questionnaire/     bloques, preguntas, progreso
    diagnosis/         radar, arquetipos, prisma, contradicciones
    color-lab/         mapa, propuestas, editor, mockups, contraste
    typography/
    voice/
    results/           brand board, plataforma, índice de solidez
    export/            PDF, PNG, tokens, brief, JSON
  engine/
    personality.ts     puntajes y arquetipos
    colorTarget.ts     posición de la marca en el mapa
    palette.ts         ranking, propuestas y adaptación
    contrast.ts        WCAG y tonos para texto
    cvd.ts             simulación de daltonismo
    explain.ts         razones legibles
    templates.ts       textos con conjugación por trato
  data/
    questions.json
    emotions.json
    archetypes.json
    palettes.json
    niches.json
    fonts.json
    knowledge/
  i18n/es.json
  store/
tests/
```

## Modelo de datos

Estos tipos van en `src/types.ts` y ya compilan con TypeScript en modo estricto; los JSON de `src/data/` deben cumplirlos.

```typescript
export type Trato = 'tu' | 'usted' | 'vos';
export type Modo = 'guiado' | 'estudio';
export type Duracion = 'expres' | 'completo';
export type Bloque = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'I';

export type Dimension =
  | 'sinceridad' | 'emocion' | 'competencia' | 'sofisticacion' | 'rudeza' | 'pasion';

export type Arquetipo =
  | 'inocente' | 'explorador' | 'sabio' | 'heroe' | 'rebelde' | 'mago'
  | 'persona_comun' | 'amante' | 'bufon' | 'cuidador' | 'creador' | 'gobernante';

/** x: -1 cálido … +1 frío · y: -1 suave … +1 firme · croma: 0 grisáceo … 1 vivo */
export interface PuntoMapa { x: number; y: number; croma: number }

export interface Efectos {
  personalidad?: Partial<Record<Dimension, number>>;
  arquetipos?: Partial<Record<Arquetipo, number>>;
  mapa?: Partial<PuntoMapa>;                   // desplazamientos Δx, Δy, Δcroma
  bonusFamilias?: Record<string, number>;      // p. ej. { raiz_tropical: 0.1 }
}

export type TipoPregunta =
  | 'texto' | 'textoLargo' | 'unica' | 'multiple' | 'deslizador'
  | 'tarjetas' | 'color' | 'ranking' | 'pares' | 'imagen';

export interface Opcion { id: string; etiqueta: string; efectos?: Efectos }

export interface PreguntaDef {
  id: string;                                  // 'A1' … 'I1'
  bloque: Bloque;
  expres: boolean;
  tipo: TipoPregunta;
  texto: { tu: string; usted: string };
  ayuda: string;                               // "¿Para qué te pregunto esto?"
  ejemplosPorNicho?: Record<string, string>;
  opciones?: Opcion[];
  deslizadores?: { id: string; izquierda: Opcion; derecha: Opcion }[];
  maxSeleccion?: number;
  porDefectoPorNicho?: Record<string, unknown>; // "supuestos" del modo Exprés
  alimenta: string[];
}

export interface Respuesta {
  preguntaId: string;
  valor: unknown;
  noSeAun?: boolean;                           // "Aún no lo sé"
  supuesto?: boolean;                          // valor por defecto del nicho
  actualizada: string;                         // ISO 8601
}

export type Rol = 'principal' | 'secundario' | 'acento' | 'neutro_oscuro' | 'neutro_claro';

export interface FamiliaPaleta {
  id: string;
  nombre: string;
  punto: PuntoMapa;
  colores: Record<Rol, string>;                // HEX
  textoSobrePrincipal: 'neutro_oscuro' | 'neutro_claro';
  transmite: string[];
  personalidad: Dimension[];
  arquetipos: Arquetipo[];
  nichos: string[];
  tipografia: { titulos: string; texto: string };
  armonia: string;
}

export interface Razon { texto: string; preguntas: string[] }

export interface ParContraste {
  par: [Rol, Rol];
  ratio: number;
  nivel: 'AAA' | 'AA' | 'AA_grande' | 'falla';
}

export interface Propuesta {
  id: string;
  estrategia: 'sector' | 'diferencia' | 'equilibrio' | 'atrevida';
  familiaId: string;
  colores: Record<Rol, string>;
  bloqueados: Partial<Record<Rol, boolean>>;
  tonosTexto: Partial<Record<Rol, string>>;
  proporciones: Record<Rol, number>;           // suman 100
  contraste: ParContraste[];
  alertasDaltonismo: string[];
  razones: Razon[];
}

export interface PerfilVoz {
  trato: Trato;
  ejes: { humor: number; formalidad: number; respeto: number; entusiasmo: number }; // 1 a 7
  rasgos: string[];
  palabrasSi: string[];
  palabrasNo: string[];
}

export interface Proyecto {
  id: string;
  versionEsquema: number;
  nombre: string;
  nicho: string;
  modo: Modo;
  duracion: Duracion;
  tratoInterfaz: 'tu' | 'usted';
  respuestas: Record<string, Respuesta>;
  puntajes?: {
    personalidad: Record<Dimension, number>;  // 0 a 100
    arquetipos: Record<Arquetipo, number>;
    principal: Arquetipo;
    secundario: Arquetipo;
  };
  objetivo?: PuntoMapa;
  propuestas: Propuesta[];
  propuestaElegidaId?: string;
  tipografiaElegida?: { titulos: string; texto: string };
  voz?: PerfilVoz;
  creado: string;
  actualizado: string;
}
```

## Plan por fases y criterios de aceptación

La app se construye en tres fases; cada una termina con pruebas en verde, la app corriendo y un reporte de qué se probó.

### Fase 1: cuestionario y diagnóstico

- [ ] Proyecto nuevo con modos Guiado y Estudio, y duraciones Exprés y Completo.
- [ ] Las 41 preguntas cargadas desde `questions.json`, con ayudas y ejemplos por nicho.
- [ ] Autoguardado, lista de proyectos, y exportar e importar JSON.
- [ ] Motor de personalidad con radar, arquetipos y razones.
- [ ] Detector de contradicciones con las seis reglas.
- [ ] Pruebas unitarias del motor de personalidad.

### Fase 2: color, tipografía, voz y kit

- [ ] Mapa de color con las 14 familias y el punto de la marca.
- [ ] Cuatro propuestas con razones, bloqueo, edición OKLCH y regeneración.
- [ ] Matriz de contraste, tonos para texto y simulación de daltonismo.
- [ ] Ocho aplicaciones dibujadas en SVG.
- [ ] Tres pares tipográficos con la prueba de caracteres del español.
- [ ] Perfil de voz, plataforma verbal y textos con conjugación por trato.
- [ ] Brand board en PNG, manual en PDF, tokens, brief de logo y prompts.
- [ ] Pruebas unitarias de los motores de color y contraste.

### Fase 3: opcionales

- [ ] IA opcional para redactar, nombrar y proponer eslóganes.
- [ ] Enlace para que el cliente responda desde su celular.
- [ ] Biblioteca de proyectos del consultor con comparación entre marcas.
- [ ] Calibración de pesos y umbrales desde Modo Estudio.

### Criterios de aceptación

1. Un recorrido Exprés completo, de la bienvenida a la exportación, funciona sin conexión después de la primera carga.
2. Cambiar cualquier respuesta actualiza puntajes, propuestas y textos sin recargar la página.
3. Ningún par recomendado para texto normal queda por debajo de 4.5:1.
4. Cada color, fuente y frase propuesta muestra al menos una razón ligada a una pregunta.
5. Las 14 familias semilla reproducen exactamente los HEX de este brief.
6. Los textos con trato "vos" conjugan bien los verbos de la tabla de voz.
7. El PDF exportado abre en el celular y contiene todas las secciones del manual.

## Reglas de trabajo para Claude Code

Trabaja por fases, con el plan aprobado antes de programar y con pruebas antes de dar algo por terminado.

1. Antes de cada fase, presenta un plan breve y tus dudas; espera la aprobación.
2. Crea un `CLAUDE.md` con la estructura, los comandos y las convenciones del proyecto, y mantenlo al día.
3. Los datos (preguntas, emociones, arquetipos, familias, nichos y fuentes) van en JSON dentro de `src/data/`, nunca escritos dentro de los componentes.
4. Escribe las pruebas de cada motor antes de la interfaz que lo usa.
5. Al cerrar una fase: corre las pruebas, levanta el servidor, recorre el flujo y reporta qué probaste y qué falta.
6. No inventes estadísticas, estudios ni normas. Si un dato no está en este brief, márcalo como pendiente y pregunta.
7. No agregues dependencias pagas ni servicios que pidan cuenta sin preguntar primero.
8. Todos los textos de la interfaz van en `src/i18n/es.json`, con el tono de la sección de microcopy.
9. Si algo de este brief es ambiguo o contradictorio, pregunta en lugar de suponer.
10. Si el proyecto usa git, haz commits pequeños, uno por tarea.

## Fuentes de la investigación

Consultadas para este brief; las normas colombianas deben verificarse de nuevo antes de usarlas con clientes.

- [Prisma de identidad de Kapferer: seis facetas y dos dimensiones](https://www.interviewbit.com/varsity/blog/brand-identity-prism/)
- [Jennifer Aaker, Dimensions of Brand Personality (1997)](https://gsb.stanford.edu/faculty-research/publications/dimensions-brand-personality)
- [Aaker, Benet-Martínez y Garolera: personalidad de marca en Japón y España](https://is.muni.cz/el/econ/jaro2009/PHMAEU/um/culture_and_symbols_Spain.pdf)
- [Arquetipos de Mark y Pearson y sus cuatro motivaciones](https://umbrex.com/resources/frameworks/strategy-frameworks/brand-archetypes-framework/)
- [Jenni Romaniuk, Ehrenberg-Bass: activos distintivos](https://marketingscience.info/news-and-insights/brands-of-distinction)
- [Unicidad de activos distintivos en el sector automotor británico](https://eprints.bournemouth.ac.uk/38862/1/Revised%20Manuscript%20-%20Clean%20Copy.pdf)
- [Marty Neumeier, Zag: la prueba de la unicidad](https://www.oreilly.com/library/view/zag-the-number-one/0321426770/ch19.html)
- [Alina Wheeler, Designing Brand Identity: índice con los ideales de identidad](https://toc.uni.li/FLMF039378.pdf)
- [Labrecque y Milne, Exciting red and competent blue (2012)](https://link.springer.com/article/10.1007/s11747-010-0245-y)
- [Bottomley y Doyle, congruencia entre color y producto (2006)](https://searchworks.jioinstitute.edu.in/articles/edb__20382072)
- [Doyle y Bottomley, congruencia entre fuente y producto (2006)](https://orca.cardiff.ac.uk/2571)
- [Escala de imagen de color de Kobayashi: ejes](https://www.artiencegroup.com/en/column/chromatics/basic/004.html)
- [Emociones del color entre culturas](https://ri.conicet.gov.ar/bitstream/11336/15881/1/CONICET_Digital_Nro.19450.pdf)
- [NN/g: las cuatro dimensiones del tono de voz](https://www.nngroup.com/articles/tone-of-voice-dimensions/)
- [WebAIM: requisitos de contraste WCAG](https://webaim.org/articles/contrast/)
- [MedlinePlus: deficiencia en la visión del color](https://medlineplus.gov/genetics/condition/color-vision-deficiency/)
- [culori: referencia de la API](https://culorijs.org/api/)
- [Design Tokens Community Group: primera versión estable 2025.10](https://www.w3.org/community/design-tokens/2025/10/28/design-tokens-specification-reaches-first-stable-version/)
- [SIC: ruta para el registro de marcas](https://sedeelectronica.sic.gov.co/sites/default/files/preguntas-frecuentes/rutas%20metodologicas_marcas.pdf)
- [Resolución 810 de 2021 en el normograma del INVIMA](https://normograma.invima.gov.co/compilacion/docs/resolucion_minsaludps_0810_2021.htm)
- [MinSalud: proyecto de resolución de etiquetado frontal (2026)](https://www2.minsalud.gov.co/Normatividad_Nuevo/PR%20Etiquetado%20Frontal.pdf)
- [INVIMA: cosméticos y Notificación Sanitaria Obligatoria](https://www.invima.gov.co/cosmeticos-aseo-plaguicidas/cosmeticos)
- [MinCIT: qué es el Registro Nacional de Turismo](https://www.mincit.gov.co/minturismo/analisis-sectorial-y-promocion/registro-nacional-de-turismo/%C2%BFque-es-el-registro-nacional-de-turismo)
