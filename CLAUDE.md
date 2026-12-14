# CLAUDE.md — R8T (Repricer con IA para Real Trends)

> Guía para el próximo Claude (o dev) que trabaje en este repo. Leé esto **antes** de tocar código.

## Qué es R8T

R8T es **"el n8n de Real Trends"**: un editor visual de estrategias de *repricing* (ajuste
automático de precios) para vendedores de Mercado Libre. El usuario arma su propia
estrategia arrastrando **bloques** sobre un lienzo con cuadrícula, los conecta y ajusta
los números de cada uno. Es una **funcionalidad extra dentro de Real Trends**, no un
producto separado — por eso el diseño clona el de Real Trends.

Inspirado en **Zentor, TheFoxie y MargenFull** (repricers de ML), pero mucho más
personalizable y "ludificado" (gamificado).

## Estado actual (Fase 1 — COMPLETA, rework v2)

> ⚠ El modelo cambió de **grafo de nodos (n8n)** a **programa apilable en árbol
> (estilo Scratch/pilasbloques)**. Layout híbrido: el flujo va **vertical** y las
> condiciones abren **ramas horizontales SÍ / SI NO** que contienen bloques adentro.

✅ Editor apilable vanilla JS: flujo vertical, condicionales que **anidan** bloques,
   arrastrar para reordenar/insertar, agregar por botón "＋", zoom (CSS `zoom`) y pan.
✅ Edición de números **en línea, dentro de cada bloque** (steppers, selects, toggles).
   Ya NO hay panel inspector aparte (`inspector.js` eliminado).
✅ **Barra de explicación** arriba del editor: genera en lenguaje natural "Cuando pasa X,
   hago Y…" a partir del árbol (`describeProgram` en `strategies.js` + `narrate` por bloque).
✅ ~25 bloques cubriendo todas las variables (ver `docs/BLOCKS.md`).
✅ 6 estrategias pre-armadas (Crecimiento, Rentabilidad, Ganar BuyBox, Liquidación,
   Equilibrado, Blindaje Fiscal).
✅ **Aplicar a un producto o a un grupo** de productos (SAMPLE_PRODUCTS / SAMPLE_GROUPS).
✅ Panel **Resultado** (serio, SIN gamificación): precio sugerido, margen neto, ganancia,
   diagnóstico (Óptima/Aceptable/Poco competitivo/No rentable) y **proyección a 8 semanas**
   con modelo de demanda (precio vs competidor → unidades).
✅ Creación de **bloques propios** + guardado en `localStorage` + exportar JSON.

> Sacado a propósito en v2: "salud %", XP y niveles (el usuario los pidió fuera; querían
> algo serio pero claro).

## Lo que sigue (ver `docs/ROADMAP.md`)

- **Fase 2 — Chatbot IA (Groq): IMPLEMENTADA (v1).** `api/assistant.js` (serverless de
  Vercel) llama a Groq (Llama 3.3 70B) con la `GROQ_API_KEY` del entorno y devuelve
  `{reply, name, program}`. El front (`initChat` en `app.js`) sanitiza el `program` con
  `sanitizeProgram()` y lo carga en el editor con `RE.loadProgram` → **arma la estrategia
  directamente**. Si no hay backend (ej. en el Artifact de Claude), cae a una sugerencia
  local. Pendiente: acciones incrementales (editar bloque puntual), streaming, memoria.
- **Fase 3 — Backend real:** persistencia por usuario, conexión a la API de Mercado
  Libre (precios, comisiones por categoría, buybox, stock reales), ejecución programada
  del repricer.
- **Fase 4 — Integración en la app de Real Trends** como módulo/microfrontend.

## Arquitectura (sin framework, sin build)

Es un sitio **100% estático**: se abre `index.html` directamente, sin Node ni bundler.
Esta decisión fue a propósito (la máquina de desarrollo no tenía toolchain y así se
puede previsualizar como Artifact al instante). Migrar a React/Vite es opcional (ver
ROADMAP); si se hace, conservar `blocks.js`/`strategies.js`/`simulate.js` casi tal cual.

```
index.html            Shell de la app COMPLETA (editor de bloques como pantalla principal).
v2.html               ★ Shell de la app SIMPLIFICADA "asistente-first" (ver más abajo).
v3.html / v5.html     v3 = wizard Lite de repricing · v5 = Competencia: grupos + publicación de prueba.
v6.html               Competencia v6: v5 + datos de "Seguir publicaciones", puesto explicado, ¿y si…?, top 3 con margen.
r8t-app.html          Copia SIN <html>/<head>/<body> para publicar como Artifact de Claude.
                      ⚠ Mantener su <body> sincronizado con index.html (o consolidar).
assets/
  logo-realtrends.svg Logo REAL de Real Trends (usado en rail y topbar)
styles/
  theme.css           Tokens de diseño Real Trends (colores, tipografía, botones)
  app.css             Chrome (rail, topbar, paleta, panel Resultado, presets, chat, modales)
  editor.css          Canvas: cuadrícula, bloques apilables, contenedores condicionales, zoom
  v2.css              Layout "asistente-first" de v2.html (chat, panel, tarjetas, overlays)
js/
  icons.js            Set de íconos SVG inline → icon("nombre")
  blocks.js           ★ Registro de bloques + helpers de cálculo (variablePct, priceForMargin…)
  strategies.js       Estrategias (árbol) + SAMPLE_PRODUCTS/SAMPLE_GROUPS + describeProgram()
  editor.js           ★ Motor apilable (objeto RE): árbol, render, inline edit, drag, zoom/pan
  simulate.js         ★ Recorre el árbol y calcula precio/margen + proyección a futuro
  app.js              ★ Bootstrap de index.html: paleta, tabs, destino, explicación, resultado, chat
  v2.js               ★ Bootstrap de v2.html (app propia, NO carga app.js): chat-first, "Mis
                      estrategias", presets recomendados, vista "pasada" simplificada y el editor
                      de bloques en overlay (reutiliza el motor RE + simulate + describeProgram).
api/
  assistant.js        Función serverless (Vercel) → proxy a Groq. Devuelve {reply, name, program}
                      y el front construye esa estrategia en el editor. Requiere env GROQ_API_KEY.
                      ⚠ Tiene su propio catálogo de bloques embebido: si agregás/cambiás bloques
                      en blocks.js, actualizá el prompt de assistant.js.
docs/                 DESIGN.md · BLOCKS.md · ROADMAP.md · MEJORAS.md
```

Orden de carga de scripts (importa, hay dependencias globales): icons → blocks →
strategies → editor → simulate → app.

### Conceptos clave (v2)

- **Bloque (block type):** definición en `BLOCKS` (o `window.CUSTOM_BLOCKS`). Tiene
  `cat`, `name`, `icon`, `desc`, `params[]`, `narrate(p)` (frase en lenguaje natural) y
  `apply(ctx,p)`. Los **contenedores** (ej. `condicion`) llevan `container:true` +
  `branch(ctx,p)` que devuelve `'si'|'no'`. Ver `docs/BLOCKS.md`.
- **Programa (árbol):** `{ target:{mode:'product'|'group', id}, root:[step,…] }`.
  `step = { id, type, params, branches?:{si:[…], no:[…]} }`. Reemplaza al viejo grafo.
- **ctx (contexto de precio):** objeto que se transforma al recorrer el árbol en orden;
  cada bloque lo muta (precio, costos, impuestos, piso/techo, notas…). Ver `simulate.js`.
- **RE:** objeto del editor (`editor.js`). API: `RE.loadProgram`, `RE.getProgram`,
  `RE.addBlock(type,path)`, `RE.setTarget/getTarget`, `RE.zoomBy/fitView`,
  `RE.mergedParams(step)`, `RE.getState`. Un `path` de pila es `'root'` o `'<stepId>.si'` / `'<stepId>.no'`.
- **Destino:** producto individual o grupo. `resolveTarget()` (strategies.js) devuelve el
  producto representativo + `scale` (nº de productos) para la proyección.

## v2.html — versión simplificada "asistente-first"

Misma marca y mismo motor, pero **el foco se corre del editor de bloques al chatbot**.
Pensada para el usuario que quiere *decir lo que necesita* y obtener la estrategia lista,
sin pelearse con bloques. Conceptos:

- **Centro = chat.** El asistente (mismo `/api/assistant`, con fallback local a presets)
  arma la estrategia y la muestra como **tarjeta** (qué hace en palabras + precio sugerido +
  acciones: Ver pasada / Guardar / Editar).
- **Panel derecho = "Mis estrategias"** (guardadas en `localStorage` `r8t.v2.strategies`) +
  **"Recomendadas"** (los 6 presets de `strategies.js`).
- **"Pasada"** = vista de correr la estrategia sobre un producto/grupo. **Se sacó a propósito
  la proyección a 8 semanas y el desglose de impuestos** (era el pedido: simplificar). Queda
  precio sugerido + diagnóstico + margen/ganancia por unidad, o tabla de precio por producto.
- **Editor de bloques = overlay "avanzado"** (botón en la topbar o "Editar" en cualquier
  tarjeta). Reutiliza `RE` tal cual; guarda de vuelta en "Mis estrategias".

`index.html` sigue siendo la app completa (editor como pantalla principal); v2 es una capa
de entrada más simple sobre el mismo motor. No comparten bootstrap (v2.js ≠ app.js) pero sí
todo lo demás (blocks/strategies/editor/simulate/icons). Comparten bloques propios
(`r8t.custom.v2`); v2 también sincroniza el autosave `r8t.save.v3` al guardar en el overlay.

## v3.html — versión "Lite" (asistente guiado por 3 pasos)

Respuesta al feedback de Ari (17-sep): armar una **v1 mucho más simple**, sin chat y sin las
estrategias abstractas de "agresividad" (eran subjetivas y difíciles de bajar a tierra). El
foco es **poca carga cognitiva**: el usuario elige con **selectores**, no escribe ni arma bloques.

- **Empty state = "paraguas" de 3 promesas:** (1) creá una estrategia para una publicación o
  un grupo, (2) definí qué querés lograr, (3) vos tenés el control (precio mínimo).
- **Wizard de 3 pasos + resumen:**
  1. **Destino:** una publicación (catálogo o link de MeLi) o un grupo.
  2. **Objetivo (elegís 1):** Ganar Buy Box · Ganarle a un competidor (link de MeLi **o**
     buscar en el **dump** = diferencial de RT) · Cuidar rentabilidad · Liquidar stock.
     **Extras** (toggles): gestionar promociones; subir precio si queda poco stock
     (regla estilo liquidación: "si me queda menos de X, subí X%").
  3. **Piso:** precio mínimo — la única regla que nunca se rompe.
- **Resumen en lenguaje natural** (`buildSentence` en `js/v3.js`): "Dale, vamos a gestionar
  que ganes la Buy Box y ponerte todas las promociones mientras tu precio de venta nunca
  quede por debajo de $14.000". Guarda en `localStorage` `r8t.v3.strategies`.
- **Autónomo:** sólo depende de `icons.js` + `styles/v3.css` (no usa el motor de bloques, a
  propósito: es la capa de entrada simple). La v2/index siguen siendo la versión avanzada
  (link "Versión avanzada" en la topbar de v3 → `v2.html`).

## v5.html — Competencia: onboarding por pasos

Pedido del equipo de RT: **seguir publicaciones** (máx. **10**), **armar 1–2 grupos** y que el
usuario pueda elegir **una publicación propia o una nueva (no publicada)** para compararse con el grupo.

> Historia del feedback: v5 arrancó muy cargada ("volante de avión"), después quedó demasiado
> pelada (una sola pantalla). La versión actual es el punto medio: **mismo wizard que v3**
> (reusa `styles/v3.css`: steps, opt, picker, summary, navbar, empty/promise) y cada paso llega
> **pre-armado** para que el usuario sólo revise. No sumar puntajes, gráficos ni controles extra.

- **Inicio:** 3 promesas (seguí · las agrupamos · comparate) + "Mis grupos" una vez guardado.
- **1 · Seguir:** picker con buscador sobre `MARKET` (datos de ejemplo), selección múltiple, tope 10.
- **2 · Grupos:** se arman solos (`buildGroups`): por tipo (in-ear / vincha); si es un solo tipo,
  por precio; si son pocas, uno solo. Se renombra inline y se pasa una publicación al otro grupo
  con la flechita. "Prefiero todas en un solo grupo" alterna.
- **3 · Tu publicación:** "Una que ya tengo" (`MINE`) o "Una nueva". `prefillStep3` elige sola
  la publicación tuya que corresponde, el grupo que le compite y el precio (el tuyo, o el típico).
- **4 · Resultado:** frase + 4 datos (puesto, precio típico, envío gratis, la más barata), un
  consejo con botón para aplicarlo (sumar envío gratis / precio para top 3) y el ranking por precio
  con tu fila resaltada. "Guardar grupos" vuelve al inicio.
- **Archivos:** `v5.html`, `js/v5.js`, `styles/v5.css` (+ `styles/v3.css`). Estado en
  `localStorage` `r8t.v5c`.

## v6.html — Competencia con los datos de "Seguir publicaciones"

La v5 + lo que ya muestra **"Seguir publicaciones" de Real Trends** (`app.real-trends.com/u/0/follow_listings/`),
sin cambiar el formato: **mismo wizard de 4 pasos, pre-armado**, sin puntajes ni gamificación.

> Qué toma de Real Trends: el **Resumen del grupo** (unidades vendidas, facturación, precio promedio,
> conversión + reparto de catálogo, tipo de publicación y tipo de envío) con **filtro de período**, y por
> publicación las etiquetas de la tabla (Clásica/Premium, Full, Envío gratis, Catálogo), vendedor, unidades
> y conversión. Los datos de RT son aproximados y llegan con **2 días de atraso** (se aclara en la UI).
> De **Precios automáticos** toma la regla: hasta 20 rivales de referencia, más barato que el promedio o
> el mínimo, y un rango de precio mínimo / máximo.

- **1 · Seguir:** como v5, pero cada fila muestra ventas, conversión y etiquetas.
- **2 · Grupos:** cada grupo trae su resumen (4 datos + "Envío gratis 4 de 6 · Full 2 de 6…"). Selector
  de período 7 / 30 / 60 días (escala las ventas). Renombrar / mover / un solo grupo: igual que v5.
- **3 · Tu publicación:** como v5 + **costo opcional** (viene cargado si es una tuya). Full y cuotas se
  toman de tu publicación (o arrancan apagados si es nueva) y se prueban en el paso 4.
- **4 · Resultado:**
  - **Puesto según lo que paga el comprador** (`buyerPrice`): precio + envío si no es gratis, menos lo
    que "valen" Full y las cuotas. Ranking ordenado igual.
  - **Qué te deja en ese puesto:** precio vs. promedio, envío gratis, Full y cuotas contra el grupo, cada
    uno con *A favor / En contra / Parejo*.
  - **¿Y si…?:** precio (±$1.000), cuotas, envío gratis y Full recalculan en el momento; "Volver a lo
    original" restaura cómo llegó del paso 3 (`S.base`).
  - **Precio para el top 3** (`top3Price`) y el **margen** que te queda (`margin`). Si no hay costo, lo
    pide ahí mismo. Si perdés plata lo dice claro y sugiere sumar envío gratis/Full antes de bajar.
  - **Activar precio automático contra este grupo:** modal de confirmación (referencia promedio/mínimo,
    piso según tu costo con 10 % de margen, techo = el más caro del grupo, y en cuánto quedaría hoy).
    **Es de prueba**: guarda la regla en el estado y la muestra en "Mis grupos"; no ejecuta nada. Sólo
    para publicaciones propias (una nueva dice "Disponible cuando la publiques").
- **Constantes del modelo** arriba de `js/v6.js` (envío ≈ $5.999, Full 4 %, cuotas, comisión 14 % +
  costo de cuotas). Son valores de ejemplo: reemplazar con la API de ML/RT cuando haya backend.
- **Archivos:** `v6.html`, `js/v6.js`, `styles/v6.css` (+ `styles/v3.css` y `styles/v5.css`). Estado en
  `localStorage` `r8t.v6c`. Ojo: `app.css` también define `.modal`; v6.css lo resetea para `#autoModal`.

## v7.html — "Seguir publicaciones" con la apariencia de Real Trends + "Compararme"

Pedido de Ari: "poca información a la hora de compararse"; mirar lo que Real Trends ya muestra en
**Competencia** y **Seguir publicaciones** y sumar valor con data masticada. Feedback de Theo: la v7 inicial no
dejaba claro cómo entrar a los grupos → se rehízo **como la web real**: lista → "Ver grupo" → detalle.

- **Autónoma:** `v7.html` + `js/v7.js` + `styles/v7.css` (+ `icons.js`). NO carga theme/app/v3/v5/v6. Estado en `localStorage` `r8t.v7c`.
- **Lista (Mis grupos):** 3 pasos explicados arriba (armá un grupo · entrá con «Ver grupo» · compará), grupos con sus números y
  botón **Ver grupo**, **Crear/Editar grupo** (modal con buscador, tope 10 y sugerencia «Separar por tipo»), buscador con
  «Agregar a un grupo», y **Competidores en seguimiento** (vendedores con termómetro de reputación).
- **Detalle · Resumen del grupo:** igual que RT (KPIs, Catálogo / Tipo de publicación / Tipo de envío con barras) +
  variación ▲/▼ vs. período anterior, **Comparación de ventas** por día (unidades o facturación, tildes de la tabla
  controlan el gráfico), tabla (Unidades, % Un. Vend., Facturación, % Fact., Precio promedio, Visitas, Conversión),
  menú ⋮ (pasar de grupo / dejar de seguir) y **Exportar** CSV.
- **Detalle · Compararme (NUEVO):** panel con tu publicación (una que ya tenés o una nueva, precio, costo, cuotas,
  envío gratis, Full — todo editable y recalcula en vivo) + resultados: *Así quedarías*, *Qué te deja en ese puesto*,
  *Cuánto te tocaría vender* (`estimate`: reparte las ventas del grupo según el puesto, peso 1/puesto^1.1; ventas,
  facturación y ganancia por mes con tu precio vs. el del top 3), *Precio para el top 3* (+ precio automático de prueba),
  *Quién se lleva las ventas* y *Ranking*.
- Datos de ejemplo (`MARKET`, `MINE`, `PREV`) y constantes del modelo arriba de `js/v7.js`.

## Diseño = Real Trends (NO cambiar sin motivo)

Colores extraídos del sitio real (`real-trends.com`). Están en `styles/theme.css`:
azul `#0065F3`, teal `#71D8BF`, navy `#171E43`, tinta `#292828`, lima `#CBF44F`.
Botones tipo píldora (radius 36px). Tipografía: Proxima Nova (marca) → fallback **Mulish**
(Google Fonts). Es una marca **light-only**: no hay tema oscuro a propósito.
Detalle completo en `docs/DESIGN.md`.

## Cómo previsualizar

- **Local:** abrir `index.html` en el navegador (doble clic). No necesita servidor.
- **Como Artifact de Claude:** publicar `r8t-app.html` con los archivos de `styles/` y
  `js/` como supporting files.

## Convenciones

- UI 100% en **español (Argentina)**. Términos: margen, comisión, IIBB, buybox, cuotas.
- Sin dependencias externas salvo la fuente de Google. Mantenerlo así en Fase 1.
- Los cálculos de la simulación son **aproximaciones didácticas**, no contabilidad exacta.
  Cuando haya backend + API de ML, reemplazar por datos y fórmulas reales.
- Al agregar un bloque nuevo: definirlo en `blocks.js` y listo (la paleta y el inspector
  se generan solos). Guía paso a paso en `docs/BLOCKS.md`.

## Repo

GitHub: https://github.com/theotrosman/R8T
```

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>
```
