# Efectos calibrables (borrador para revisión)

Generado con `npm run efectos` desde `src/data/questions.json`. No editar a mano: se cambia el JSON y se regenera.

El brief no definía estos efectos. Se redactaron como **valor inicial calibrable** (decisión 4 del plan de la Fase 1)
siguiendo la lógica de los que sí trae el brief. Revísalos y corrige los pesos en el JSON; las pruebas de
`tests/personality.test.ts` dicen si un cambio rompe un comportamiento esperado.

Reglas del motor que aplican a todos:
- Deslizadores bipolares: efecto = (derecha − izquierda) × (valor − 4) / 3, así el polo opuesto resta.
- E3: las palabras marcadas «NUNCA» restan la mitad de su efecto.
- Puntaje de dimensión = 50 + 50 × suma / máximo posible de lo respondido, recortado a 0–100.
- Arquetipos: E4 pesa el doble que las señales indirectas, (2 × E4 + indirectas) / 3, cada parte normalizada aparte.

## E3 · Palabras sí y nunca

| Opción | Efecto |
|---|---|
| cercana | Sinceridad +1, Persona común +1 |
| confiable | Competencia +1, Cuidador +1, Sabio +1 |
| divertida | Emoción +1, Bufón +1 |
| elegante | Sofisticación +1, Amante +1, Gobernante +1 |
| atrevida | Emoción +1, Rebelde +1, Explorador +1 |
| tranquila | Sinceridad +0.5, Inocente +1 |
| experta | Competencia +1, Sabio +1 |
| cálida | Sinceridad +1, Cuidador +1 |
| moderna | Emoción +1, Creador +1 |
| clásica | Sofisticación +0.5, Competencia +0.5, Gobernante +1 |
| auténtica | Sinceridad +1, Persona común +1 |
| sencilla | Sinceridad +1, Inocente +1, Persona común +1 |
| lujosa | Sofisticación +1, Gobernante +1, Amante +1 |
| juvenil | Emoción +1, Bufón +1, Explorador +1 |
| madura | Competencia +1, Sabio +1, Gobernante +1 |
| natural | Sinceridad +0.5, Rudeza +0.5, Inocente +1, Explorador +1 |
| tecnológica | Competencia +1, Mago +1, Creador +1 |
| artesanal | Sinceridad +1, Creador +1 |
| rebelde | Emoción +1, Rudeza +0.5, Rebelde +1 |
| protectora | Competencia +0.5, Sinceridad +0.5, Cuidador +1 |
| optimista | Sinceridad +0.5, Emoción +0.5, Inocente +1 |
| sofisticada | Sofisticación +1, Amante +1, Gobernante +1 |
| práctica | Competencia +1, Persona común +1 |
| apasionada | Pasión +1, Emoción +0.5, Amante +1, Héroe +1 |
| curiosa | Emoción +1, Explorador +1, Sabio +1 |
| serena | Sinceridad +0.5, Sofisticación +0.5, Inocente +1, Sabio +1 |
| enérgica | Emoción +1, Héroe +1 |
| honesta | Sinceridad +1, Inocente +1 |
| creativa | Emoción +1, Creador +1 |
| local | Pasión +1, Sinceridad +0.5, Persona común +1 |
| global | Competencia +0.5, Sofisticación +0.5, Explorador +1 |
| segura | Competencia +1, Gobernante +1, Héroe +1 |
| inclusiva | Sinceridad +1, Persona común +1, Cuidador +1 |
| sobria | Sofisticación +0.5, Competencia +0.5, Sabio +1 |
| alegre | Emoción +0.5, Sinceridad +0.5, Bufón +1, Inocente +1 |
| valiente | Rudeza +1, Emoción +0.5, Héroe +1 |
| minimalista | Sofisticación +0.5, Competencia +0.5, Sabio +1 |
| colorida | Emoción +1, Bufón +1, Creador +1 |
| seria | Competencia +1, Sabio +1, Gobernante +1 |
| irreverente | Emoción +1, Rebelde +1, Bufón +1 |

## C2 · Lo que le importa

| Opción | Efecto |
|---|---|
| Familia | Sinceridad +0.5, Cuidador +1 |
| Ahorro | Sinceridad +0.5, Persona común +1 |
| Estatus | Sofisticación +0.5, Gobernante +1 |
| Salud | Cuidador +1, Inocente +1 |
| Aventura | Rudeza +0.5, Emoción +0.5, Explorador +1 |
| Comodidad | Inocente +1 |
| Aprender | Competencia +0.5, Sabio +1 |
| Comunidad | Pasión +0.5, Persona común +1 |
| Belleza | Sofisticación +0.5, Amante +1 |
| Rapidez | Competencia +0.5, Héroe +1 |
| Tradición | Sinceridad +0.5, Gobernante +1 |
| Medio ambiente | Sinceridad +0.5, Inocente +1, Explorador +1 |

## D6 · Precio

| Opción | Efecto |
|---|---|
| Similar | (sin efecto) |
| Más alto | Sofisticación +1, Competencia +1, Gobernante +1, mapa y +0.15, mapa croma −0.1 |

## B5 · Valores

| Opción | Efecto |
|---|---|
| Sostenibilidad | Sinceridad +1, Cuidador +1 |
| Simplicidad | Sinceridad +1, Inocente +1 |

## G1 · Trato

| Opción | Efecto |
|---|---|
| tú | Sinceridad +0.5, Persona común +1 |
| usted | Competencia +0.5, Sabio +1 |
| vos | Sinceridad +0.5, Pasión +0.5, Persona común +1 |

## F3 · Esto o aquello

| Opción | Efecto |
|---|---|
| Madera (polo izquierdo) | mapa x −0.08 |
| Metal (polo derecho) | mapa x +0.08, mapa y +0.03 |
| Papel kraft (polo izquierdo) | mapa x −0.04, mapa croma −0.04 |
| Papel brillante (polo derecho) | mapa x +0.02, mapa croma +0.04 |
| Luz de vela (polo izquierdo) | mapa x −0.08, mapa y −0.03 |
| Luz de oficina (polo derecho) | mapa x +0.08, mapa y +0.02 |
| Trazo a mano (polo izquierdo) | mapa x −0.03, mapa y −0.04 |
| Línea geométrica (polo derecho) | mapa x +0.03, mapa y +0.04 |
| Selva (polo izquierdo) | mapa x −0.04, mapa croma +0.04 |
| Ciudad (polo derecho) | mapa x +0.04, mapa croma −0.03 |
| Mate (polo izquierdo) | mapa croma −0.06 |
| Brillante (polo derecho) | mapa croma +0.06 |
| Redondeado (polo izquierdo) | mapa y −0.06 |
| Anguloso (polo derecho) | mapa y +0.06 |
| Mucho espacio (polo izquierdo) | mapa croma −0.03 |
| Lleno de detalles (polo derecho) | mapa croma +0.03 |

## F5 · Raíces

| Opción | Efecto |
|---|---|
| Pacífico | Pasión +0.5, familia Raíz tropical +0.1 |
| Valle del Cauca | Pasión +0.5, familia Raíz tropical +0.1 |
| salsa | Pasión +0.5, Emoción +0.5, familia Raíz tropical +0.1 |
| café | familia Naturaleza y origen +0.1, familia Raíz tropical +0.05 |
| campo | Rudeza +0.5, familia Naturaleza y origen +0.1 |
| ciudad | (sin efecto) |
| ancestral | Pasión +0.5, familia Raíz tropical +0.05, familia Naturaleza y origen +0.05 |
| urbano | familia Creatividad expresiva +0.05 |
