# Parte — JujuyGo

Fecha: 2026-12-20 · master: **slice 056 commiteado directo en `master`** (fuente Terminal SS.Jujuy con 738 servicios + 151 paradas y 708 paradas intermedias confirmadas en `cobertura.js`; backend 139/139, frontend 166/166) · producción: `07bbe14` (**push 2026-11-30**: rediseño integral Home/Zonas/Dormir/Mapa/Travesía/Explorar/Imperdibles/institucional + migración 005 aplicada en Supabase prod — 4 zonas, 27 lugares, 0 duplicados; web `jujuygo-web.vercel.app`, api `jujuy-go.vercel.app/api`) · **auditoría integral ejecutada** (solo lectura, informe en `docs/auditoria-jujuygo-2026-11-30.pdf`) · **higiene de specs Fase 0**: 036 y 040–055 archivados en `specs/reemplazados/` tras verificar cobertura en `master` deployado; plan maestro en `docs/agents/plan-orquestacion.md`

Marca: **JujuyGo**. "Yapa(s)" = solo el sistema de recomendaciones; los identificadores `yapa*`, `TipoYapa`, `/api/yapa/*` no se renombran.

Producto: itinerario operable sobre horarios reales + yapas que respetan el reloj del colectivo. Turistas sin auto. "Jujuy se descubre. Jujuy se recorre." MVP gratis, navegación abierta, login Google para generar/guardar/compartir travesías. Ruta piloto verificada: Terminal SS.Jujuy → Maimará → Tilcara → Humahuaca.

---

## Etapa 1 — Base funcional y editorial (slices 01–28): HECHA

Todo mergeado y deployado. Qué quedó funcionando:

- **Datos y catálogo** (01, 03, 04, 16): andamio Angular+Express+Postgres, catálogo de zonas/lugares, dataset local versionado de horarios reales de la Quebrada (autorizado por el dueño de horario-quebrada + datos de colejuy: Santa Ana, El Urbano), fotos de lugares.
- **Movimiento** (05, 06, 15, 17–20): mapa Leaflet/OSM con geometría OSRM que sigue la calle, "Cómo llegar" con ruta interurbana, proxy de transporte urbano (paradas cercanas, acceso a RN9, transbordo terminal vieja → terminal de ómnibus), origen por GPS con fallback honesto.
- **Travesía** (07, 09, 10): planificador por día con validador de itinerario en backend, plan elegido, pulido editorial del copy.
- **Cuenta** (21): Supabase + login Google, travesías guardadas.
- **Sistema visual** (22–26): tokens de diseño (tinta/papel/arena/óxido/ocre/verde), home editorial, estética de Cómo llegar y detalle de travesía, tokens v2.
- **Yapas y rendimiento** (27, 28): copy de yapas vía capa Gemini en backend, lazy loading de rutas + preload del hero.

Deuda que nació acá y ya está saldada en etapa 2: hover 4,15:1 del mapa (→33), pin del cruce tapado (→33), `window.confirm` (→33), márgenes de traslado (→35).

## Etapa 2 — Corrección, a11y y rendimiento (slices 29–35): CERRADA

Push único `8e8929c..75300bb` (33+35+34+docs). Verificación en producción con Chrome DevTools:

- Home: H1 «Descubrí Jujuy. / El norte que te queda» (copy del 30 en prod), CTA «Armá tu travesía»; 1440 y 390.
- Imágenes: todas con `srcset`/`sizes`, WebP servido (hero `purmamarca-1280.webp` a DPR 3, `-640.webp` a DPR 1); preload con `imagesrcset`/`imagesizes`, 1 sola petición de hero; lazy activo en thumbs.
- Flujos: `/`, `/lugares/cerro-siete-colores` (hero eager `fetchpriority=high`), `/como-llegar`, `/travesia` (wizard + login Google) — todos renderizan.
- Consola: **0 errores, 0 warnings**; **0 requests ≥400** en las 4 vistas.

### Decidido y hecho (en master y producción)

- **29** navegación/accesibilidad — merge `499fe04`.
- **30** copy de home — `c7f8a47`; altura de Jujuy capital fuera del hero (no asociarla con la foto de Purmamarca).
- **31** limpieza — merge `a9ff60e`; validación de travesía cancelada al destruir la pantalla.
- **32** contraste/responsive (solo CSS del alcance) — merge `8e8929c`; 28/28 contrastes OK, regiones sin corte en 390/768/1440, pins sin recorte.
- **33** deuda a11y mapa — merge `1a25783`: hover 5,86:1; cruces y paradas debajo de su coordenada con pico; borrado con confirmación inline ("¿Borrar «…»?", foco en No, Escape cancela, foco restaurado); tipos huérfanos fuera.
- **35** margen de traslado — merge `834cf88`: fuente única `backend/src/itinerario/margenes.js` (15 min base + 30 con acceso local); `/api/travesia/contexto` expone `margenes`; validador, generador y yapas con la misma regla. El plan real ya no deja 10 min para 3 km (colectivo 08:10 en vez de 08:50).
- **34** imágenes — merge `1a09fda`: 30 WebP 640/1280/1920 con ffmpeg q75 commiteadas, helper `foto.ts` único, `srcset`/`sizes`, lazy salvo heroes, `imagesrcset` en preload. Bytes `/` 390: 2.635→145 kB sin scroll (−94%); scroll 3.555→193 kB; detalle 1.003→55 kB. Hero: 1 sola petición. Tests 80/80. Juez devin: CIERRA (`detail-hero` eager aceptado: es el hero/LCP de esa página).

### Falta para cerrar la etapa

Nada — etapa 2 cerrada el 2026-11-13.

### Deuda declarada que queda (futuros slices)

- LCP en 390: el elemento LCP es el `<h1>` (Google Fonts render-blocking), no la imagen — slice de fuentes si se quiere.
- Choques de etiquetas de mapa según zoom en general (el 33 cubrió cruces/paradas vs origen/destino solamente).
- `role=listitem` de `.map-place-card` (deuda del 29).
- `sizes` de tarjetas de zona calculados desde el CSS del grid, no medidos pixel a pixel.
- Margen de Hornocal: +30 min puede quedarse corto en la práctica (aceptado como valor inicial tuneable en `margenes.js`).
- Captura real del borrado inline (requiere sesión con travesía guardada); hoy el flujo está cubierto por tests.

### Decisiones tomadas en esta etapa

- Confirmación de borrado: tarjeta inline, no modal.
- Márgenes en UN solo archivo compartido (condición de Franco): cambiar una vez y ajusta todo.
- Imágenes: variantes derivadas del nombre en el frontend; DB intacta; JPG como fallback.
- Juez: `subagent_explore` con contexto fresco por slice; push único al final de la tanda.

## Etapa 3 — Rediseño + veracidad de horarios (EN CURSO: bloqueada por datos)

Cambio de orden decidido por Franco: **primero la fuente de verdad de horarios, después el rediseño**. Un prototipo correcto no es un producto correcto.

### Decidido (por Franco)

**Diseño**
- Home corto (prototipo `home.html`): dirección editorial aprobada.
- Travesía **v2 map-first** aprobada como referencia de diseño (sujeta a revisión final de Franco en desktop y móvil): un solo mapa, días como objetos, paradas operables, hoja inferior en móvil. Publicada: https://franco46-ochoa.github.io/JujuyGo-/travesia-v2.html (gh-pages `0e415b2`, fuente en `C:\Users\Elect\orca\projects\prototipos-jujuygo\`, datos trazables en `data/`, 22 pruebas de interacción en `pruebas/`).
- La v1 de Travesía (timeline) queda reemplazada por la v2 como dirección.
- Identidad: `docs/design.md` ("revista para soñar, instrumento para moverse"). Marca visible **JujuyGo**; `design.md` todavía dice "Yapa" y debe alinearse (pendiente de confirmar, ver B1).
- Líneas del mapa: solo conexiones esquemáticas; nunca OSRM presentado como recorrido del colectivo.
- Sin distancia en km entre Purmamarca Cruce y Pueblo hasta medirla (el código dice 3 km, el prototipo v1 decía ~2 km).

**Datos y transporte**
- **Fuente única = dataset autorizado** (`backend/src/data/horario-quebrada.js`, 896 registros, `generado_en` 2026-11-10) para validador, `/api/transporte/proximos`, `/api/transporte/como-llegar` y la interfaz. Arquitectura aprobada como dirección.
- **036 frenado**: no mergear mientras la banda muestre servicios del seed. No re-etiquetar el seed como "estimado": la banda espera datos válidos.
- Slice de datos **039** antes de integrar 037/038. Incluye el cambio mínimo de `travesia.model.ts` (Purmamarca → pueblo) con test de regresión, sin cambios de diseño.
- Reglas de cobertura (conservadoras):
  - R0: un servicio se ofrece en una localidad solo con evidencia verificable de que permite subir o bajar ahí; si no, `cobertura-pendiente` (no se descarta).
  - R1: subida = `origen_id` del registro (a nivel ciudad; la parada física depende de Q1).
  - R2: `destino_id` = ciudad de referencia; `ciudad_destino` = destino final. Sin alias por nombre.
  - R3: bajada confirmada solo si la localidad es `destino_id` y `ciudad_destino` es exactamente esa. Paradas intermedias: pendientes hasta entrada documentada en la tabla de cobertura. Sentido por orden sur→norte de la fuente. Iruya fuera.
  - R4: frecuencias de la fuente (1 todos los días · 2 lun–vie no feriados · 3 sáb/dom/feriados · 4 sábados · 5 dom/feriados), fecha en `America/Argentina/Jujuy`.
  - R5: Purmamarca Pueblo y Cruce son paradas distintas.
  - R6: salida desde origen = publicada; llegada = estimada o `null`. El diccionario de tiempos nunca prueba cobertura.
  - R7: líneas urbanas fuera de las consultas interurbanas.
- `fuente.js` valida integridad al iniciar (estructura, 896 registros, hash del contenido normalizado, versión y fecha). Si falla: 503 en los endpoints de horarios, sin respuestas parciales ni fallback al seed. La tabla `horario` deja de leerse, sin borrado.
- Consultas al titular: no se infieren respuestas. Q1 (¿la autorización incluye las paradas con coordenadas y tipos de servicio?) pendiente; Purmamarca Pueblo queda pendiente de autorización y verificación. Q2 (`rapid_stops`): política conservadora mientras tanto. Q3 (Local por Purmamarca entra al pueblo en ambos sentidos?): no inferir por nombre. Q4 (servicios que siguen a Perico/Salta u otros: ¿se sube/baja en la ciudad de referencia?): consultar.

### Hallazgos verificados (2026-11-13/14)

- **Producción publica horarios sin respaldo (P0)**:
  - Home, banda (`frontend/src/app/home/home.html:300-333`, `home.ts:106`): 05:30, 06:15, 07:00 como "publicado" y la llegada también "publicado". 05:30 y 07:00 Panamericano no existen en el dataset; 06:15 es `hq-0016` (Local a La Quiaca) con Tilcara intermedia sin evidencia.
  - Cómo llegar (`como-llegar.ts:459`): "salida 05:30, llegada 07:05" como "Horario publicado" (no existe).
  - Travesía (`travesia.html:216-229`): "El plan cierra con los horarios cargados" con tramos del seed, Hornocal a las 19:05, días vacíos y último día sin regreso; eventos superpuestos sin aviso; texto genérico de yapa "sale de los horarios reales" (`travesia.html:249`).
- **Seed** (`backend/src/seed.js:162-277`): 23 servicios armados con salida + deltas fijos, todos "diario". Ida: 7 de 14 tienen un registro equivalente en el dataset (con otro tipo/frecuencia); vuelta: 0 de 7. Es lo que consumen `/travesia/*`, `/transporte/proximos` y `/transporte/como-llegar`.
- **`/api/hq/salidas`** (`backend/src/hq.js`): no incluye servicios que siguen viaje y mezcla ambos sentidos. Ninguna pantalla lo consume.
- **Dataset del interior**: 613 registros interurbanos (596 sin Iruya): 468 confirmados (destino final = referencia), 116 pendientes (destino final más allá), 12 ambiguos (destino final "Purmamarca"), 17 de Iruya. 283 salidas "Urbano" (líneas 35, 36, 39 Santa Ana, SSJ↔León/Yala) disponibles y sin usar.
- **Red urbana (colejuy, proxy en vivo `/api/urbano/*`)**: 54 líneas, 4.273 paradas, recorridos; **sin horarios**. Su línea `servicio-humahuaca` tiene recorrido pero 394 "Parada aproximada" (no sirven como paradas reales).
- **Tabla de paradas de la fuente** (bundle público de horario-quebrada, no importada): 80 paradas con `serviceTypes`. Con ella, SSJ→Tilcara pasaría de 6 a 60 confirmados, Tilcara→Pueblo 25, SSJ→Maimará 34. **Uso sujeto a Q1.**
- **Coordenadas**: terminal SSJ de la tabla `parada` corrida ~2 km y Tilcara ~550 m (colejuy y la fuente coinciden entre sí). No se corrigen hasta Q1.
- Ruta piloto (día hábil, solo confirmados): SSJ→Tilcara 6 · Tilcara→Pueblo **0** · Pueblo→Humahuaca 14 · Humahuaca→SSJ 47 · Maimará 0.
- Lo dicho antes y corregido: el 15:30 Panamericano (`hq-0761`) **no** "va a Perico en lugar de SSJ": tiene referencia San Salvador y destino final Perico → pendiente Q4. Los "6/14 y 5/7" del cruce seed-dataset eran incorrectos (valores reales arriba).
- Otros (UX/visual, con evidencia en la auditoría): marca "Yapa" en toda la UI; sin menú en móvil (390/360); hero con título sobre el cerro y eyebrow con contraste bajo; Imperdibles = primeros 6 del catálogo (todo Quebrada); promesas sin función ("compartible", "cuánto falta", "con distancias", "cuánto toma"); fotos repetidas de otros lugares (Valles, Yungas, Puna, Paleta del Pintor); 6 hospedajes sin verificar y sin contacto; etiquetas del mapa superpuestas; sin `meta description`. Lighthouse móvil Home 57/97/100/83, LCP 5,1 s.
- Suites (2026-11-14): backend 68/68, frontend master 80/80, frontend 036 83/83. Las de backend re-siembran la base de prueba local `jujuygo_test`.

### Rediseño de pestañas — fases 1 a 3 (2026-11-15 a 2026-11-17)

**Fase 1 — Arquitectura y SPECs: HECHA.** Paquete en `docs/maquetas-2026-11/fase-1/` (README, `design.md`, `arquitectura.md`, `implementacion.md`, tokens y contraste) y SPECs 048–055 completados. Revisión 2 autorizada por Franco:
- Home nuevo «Revista para soñar, instrumento para moverse» (R5 reemplaza a R4): buscador hacia Explorar, cinco accesos, collage regional, mapa ilustrado y carrusel de Imperdibles.
- Imperdibles: carrusel manual en el Home y grilla con filtros en su pestaña.
- Regiones: collage de dos fotos que cambia una cada 7 s con fundido de 700 ms, con pausa y estático con movimiento reducido.
- Mapa: búsqueda, lista y mapa amplio; ficha con foto y Cómo llegar a pedido.
- Galería de actividades pasa a Explorar y guías a Zonas.
- Confianza (pedido del jurado de la prehackathon): fotos de personas recorriendo lugares, equipo antes del footer, testimonios solo reales y autorizados, texto más cercano. No se generan testimonios ni guías con IA.
- Referencia Adventor (ThemeForest): no se pudo inspeccionar (Cloudflare y demo inactiva); no se le atribuye nada.

**Fase 2 — Revisión técnica: HECHA.** Stack compatible (Angular 22.2.4 sin Zone.js, TS 6.0.3, RxJS 7.8.2, Leaflet 1.9.4, Supabase JS 2.118.0). Seis ajustes marcados: borrador de Travesía que se pierde al navegar (servicio raíz), `ParadaMapa.slug` vs `PuntoTransporte.slug?` (TS2322), GPS entre pantallas, ciclo de vida de Leaflet, HTML sin escapar en pins/popups, guardado sin idempotencia (`insert` + UUID nuevo).

**Fase 3 — Implementación: EN CURSO, ya commiteada y con slices mergeados.** Se trabajó directo en el checkout principal por decisión de Franco; el 2026-11-20 se commiteó en tres commits (`71a850f` limpieza, `f3ec028` rediseño+preview, `c7d450e` docs/specs) y se mergearon los slices cerrados **039** (`f1a7811`) y **042** (`f2c7a3e`). El header compartido vino de `integracion/ola1-042`, adaptado, y quedó en master con el merge del 042.

Etapa 1 (Zonas y Mapa) — implementada y vista en el navegador con la base local:
- `/zonas`: selector de cuatro regiones por query `zona`, descripción, localidades, tarjetas de lugares, guías de la región con fuente y verificación; vacío, error y reintento por fuente; respuesta vieja descartada.
- `/mapas`: búsqueda sin tildes (`q`), región, capas (`capas`, alias `capa`), vista lista/mapa, ficha con foto y crédito, Cómo llegar bajo demanda hacia `/como-llegar/:slug?origen=`, lugares fuera de filtro, paradas sin ubicación listadas.
- **Ruta entre paradas por el camino**: nuevo `GET /api/transporte/trazado` (`backend/src/transporte/trazado.js`), con OSRM y respaldo recto marcado `fuente: 'recto'`. RN9 completa Terminal → La Quiaca (3540 puntos). Se aclara que es la ruta, no el seguimiento del colectivo.
- `yapa-mapa`: paradas validadas (`yapa-mapa.paradas.ts`), texto escapado en pins y popups, coordenadas inválidas sin pin, popups opcionales, reencuadre automático, estado de tiles, `invalidateSize` y corte si la página se destruye mientras carga Leaflet.
- Comunes: `site-header` (seis ítems: `/zonas`, `/mapas`, `/#imperdibles`, `/#hospedajes`, `/travesia`, `/como-llegar`; **sin lupa** — `/explorar` no existe y era enlace muerto), `site-footer` (mismos destinos), `ui/page-hero`, `ui/place-card`, `ui/credito-foto`, `editorial/fotos.ts` (foto solo si muestra ese lugar; las fotos de zona asignadas por la base no se presentan como del lugar) y `editorial/regiones.ts`. Todas las páginas (home, zonas, mapas, mapas-preview, como-llegar, lugar-detalle, travesía, 404) usan el header compartido; Travesía proyecta el login Google en el slot `acciones`.
- `como-llegar.ts` lee `?origen=` (sin GPS por URL).
- Tests corridos por área durante la etapa (no la suite completa): zonas, mapas, header, yapa-mapa y como-llegar 58/58; después del trazado, mapas + yapa-mapa 24/24; backend `trazado.test.js` 3/3.
- **2026-11-20, suite completa post-merge**: backend **107/107** (23 suites; incluye fuente 039: integridad+hash, R1–R9, piloto, `/api/hq/salidas` con procedencia, `/transporte/fuente` y `/proximos`), frontend **112/112** (18 archivos; incluye el spec nuevo de site-header con integración de páginas y auth), `npm run build` de producción **OK**. Para correr la suite con DB fue necesario apuntar `DATABASE_URL_TEST` del `.env` raíz al pool descartable `jujuygo_test_wt_04` (slot `04` asignado a master en `.slices/db-pool/`; locks 01–03 liberados al morir sus worktrees).

Hallazgos de esta etapa:
- La base tiene **una sola línea**: RN9 (10 paradas, SSJ → La Quiaca). No hay líneas a Yungas, Valles ni Salinas Grandes (RN52): el mapa no puede dibujarlas sin datos reales (operadora, paradas en orden, horarios y fuente).
- Etiquetas del mapa superpuestas con zoom provincial (C4 sigue abierta).
- Vista móvil no verificada: el cambio de viewport no se aplicó en la captura.
- OSRM es un servicio público sin garantía; para producción conviene guardar el trazado en la base.

### Falta

0. **Rediseño de pestañas**: Etapa 2 (Explorar, Imperdibles, Dormir como páginas propias; el header ya no enlaza a rutas 404 — Imperdibles y Dormir apuntan a secciones del Home) → Etapa 3 (Home R5 y Travesía, coordinados con los cambios de Home y con 040/044/046) → auditoría a 320–1440 y móvil real. **Link muerto conocido**: `/zonas` enlaza cada localidad a `/explorar` (inexistente); decidir destino al hacer Explorar o apuntar a `/mapas?q=`. Decidir con Franco: aviso «Sin línea de colectivo cargada» en Yungas/Valles o conseguir primero esas líneas; consolidar 040/041/043/044 con los SPECs 049–055. **Push hecho 2026-11-30** (`07bbe14` en producción).
1. **Hotfix A0** (P0, alcance listo, **esperando autorización**): retirar horas del seed del Home, Cómo llegar y Travesía y mostrar "Horarios en revisión con la fuente oficial". Solo texto/presentación; sin cambiar lógica de transporte. Decidir si suma el hero ("Todo se arma sobre horarios reales"), "cuatro movimientos" y el texto genérico de la yapa (A5).
2. **Corregir el spec 039** (borrador sin commitear en `specs/039-fuente-horarios.spec.md`) con C1–C12: `servicios`/`pendientes` con motivo y pregunta; sin alias Purmamarca (12 registros); Q5; números del piloto; cruce seed 7/14 y 0/7; hash normalizado (`d4c832b4…`, igual en LF y CRLF); vigencia global; diccionario ≠ cobertura; Pueblo→Humahuaca 3 pendientes; pendientes agregados en la UI; aislar el fallo de la fuente para que no tire el catálogo. Más lo de la auditoría de transporte: tabla de cobertura desde las paradas de la fuente (si Q1), contradicción `rapid_stops` vs paradas, 283 salidas urbanas, coordenadas de terminal y Tilcara.
3. **Enviar Q1–Q5 al titular** (lo hace Franco). Q5: ¿en qué localidades intermedias suben/bajan los Local y Local por Purmamarca?
4. **Datos de JujuyBus y del interior recopilados por Franco**: no se encontraron en el repo ni en Downloads/Documents/Desktop. Falta la ubicación para inventariarlos.
   - **2026-11-19**: Franco autorizó extraer los horarios del sitio del terminal (<https://terminaldeomnibusdejujuy.com.ar/horarios-locales/>). Extracción en `docs/investigacion/terminal-horarios/` (`extraer.py` + `anexos.json` + `llegadas-terminal.csv` + `lineas-indice.md`): ~50 líneas con paradas/días y 161 llegadas a terminal; cubre Yungas (Calilegua/Yuto/San Martín), Valles (San Pedro/El Brete/Ocloyas/Tumbaya/El Fuerte) y Puna (Susques/Abra Pampa/Rinconada/La Quiaca). **Limitaciones**: la tabla maestra solo da llegadas a terminal; varios anexos tienen horas corruptas del PDF→HTML (`calidad_tiempos` en `anexos.json`); cobertura parcial (un anexo por empresa); nombres de parada sin coordenadas ni correspondencia con el catálogo. **No es fuente autorizada**: falta validación y normalización antes de alimentar 039.
   - **2026-11-20**: relevamiento de fuentes de recorridos/paradas en `docs/investigacion/fuentes-recorridos-paradas.md`. Hallazgos: KMZ oficiales de la Municipalidad (SUTU), Bondis-AR (GeoJSON urbanos), **SUBE provincial con 33 líneas del corredor Valles** vía Cuándo SUBO (API no pública, investigar), arbus.ar (8 líneas Valles con paradas+horarios), OSM/Overpass (951 paradas en bbox Quebrada+Valles) y **Nominatim geocodifica todas las localidades interurbanas**. Yungas/Puna siguen sin fuente estructurada: solo anexos + geocodificación + validación.
   - **2026-11-20 (bis)**: `geocodificar.py` geocodificó las paradas de los anexos vía Nominatim → `paradas-geocodificadas.json` + `lineas-paradas-geo.csv`: **86% de las 570 paradas con coordenadas** (120/152 localidades). OSM casi no tiene paradas interurbanas (~5 en todo Yungas). MuniMAP (KMZ oficiales) requiere login → pedible al municipio. Pendiente: validar coordenadas, resolver ~9 localidades chicas sin OSM, y el artefacto `Sale`.
   - **2026-11-20 (ter)**: geometría de trazas. `geocodificar-candidatos.py` pide varias ubicaciones por nombre y elige la que arma el recorrido más corto por línea (corrige Volcán→Tumbaya, Angosto→Yavi, Tres Pozos→Quebrada; descarta paradas con desvío absurdo). `generar-mapa.py` traza cada tramo con **OSRM** (mismo servicio que `backend/src/osrm.js`): 327/336 tramos por ruta, 9 punteados por falta de camino (ripio/huella Puna: Barrancas 84, Humahuaqueño 87, Gutiérrez 56). Terminal fijada en `-24.2128,-65.2891` (la del backend; sigue pendiente de verificación real). Mapa local Leaflet en `docs/investigacion/terminal-horarios/mapa.html` (servido en `127.0.0.1:8765`, `index.html` redirige): 61 trazas coloreadas por región, toggle por región, buscador por empresa/línea/parada, paradas descartadas listadas en popup. **Aprobado por Franco** ("me cuadra"). Sigue siendo investigación no autorizada.
   - **2026-11-20 (cuater)**: **arbus.ar** (`extraer-arbus.py` → `arbus-lineas.json`): 8 líneas del corredor Valles (San Pedro–Arroyo Colorado/El Piquete/La Mendieta/Perico×2/Piedritas, Santa Clara–El Piquete, SSJ–Palma Sola) con **traza real del operador** (cientos/miles de puntos), paradas con coordenadas exactas en orden, **~659 horarios** y **~413 tarifas** extraídos del HTML. `mapa-arbus.html` las muestra; `mapa.html` quedó **combinada**: toggles independientes «Anexos del terminal (estimado)» y «arbus.ar (traza real)» + buscador compartido. Mejor fuente que tenemos para Valles (geometría real + horarios + tarifas de un operador que efectivamente corre ahí). **Cuándo SUBO**: la web está detrás de firewall anti-bots (302 en loop, ni siquiera abre); la app móvil es la única vía → verificar líneas jujeñas en el teléfono. **Bondis-AR**: `/map/jujuy.geojson` descargado venía truncado/malformado; queda como fuente urbana no verificada.
   - **2026-11-20 (quinquies)**: vista previa dentro de la app en **`/mapas-preview`** (ruta aparte; `/mapas` intacto). `frontend/src/app/mapas-preview/` + `frontend/public/investigacion/lineas-preview.json` (358 kB, generado por `exportar-preview.mjs` con trazas simplificadas a ~30 m: 69 líneas, 13.747 puntos). Filtros por región/fuente, buscador, ficha por línea (paradas, descartadas, horarios de arbus.ar), banda «Vista previa interna… no usar para viajar». Capturas 1440/390 con Playwright MCP en `docs/investigacion/terminal-horarios/preview/`. Sin commit, sin tests; borrar ruta + carpeta + JSON si no se adopta. **Rehecha sobre la maqueta** «Explorá Jujuy en el mapa» (`Downloads/Maquetas web de JujuyGo.png`): hero con foto (h01 RN52) y header sobre foto, tarjeta «Filtros» con «¿Qué buscás?», Región, Desde/Hasta + «Buscar en el mapa» (filtra líneas que pasan por Desde y luego Hasta, en el orden de la fuente) y «Limpiar filtros», mapa en tarjeta con pins de colectivo y etiquetas, leyenda abajo a la izquierda. Choque a decidir: el SPEC 052 pide /mapas **sin** hero fotográfico alto (M13); la maqueta lo tiene. Desde/Hasta unifica solo las grafías de San Salvador de Jujuy (dato de investigación, no dataset autorizado).
   - **2026-11-30**: **fase 2 multi-agente** — ver sección propia arriba («Extracción terminal-horarios — fase 2»). 802 servicios transcritos, 708 candidatos `(horario, parada)` para `PARADAS_INTERMEDIAS_CONFIRMADAS` en Quebrada; Yungas/Puna/Valles cubiertas como datos pero sin modelo que las cargue. **Decisión pendiente de Franco**: si se cargan los candidatos y con qué nivel de evidencia.
5. Implementar 039 → re-auditar la banda del 036 → revisión del 036 (incluye marca, hero, menú móvil, promesas) → aprobar v2 → reescribir 037/038 desde la v2.
6. Prototipos: Travesía v2 debe marcar Tilcara→Pueblo (`hq-0595`) como "Sin cobertura confirmada" (día 2 condicional) y el 15:30→Perico como "Alternativa no verificable". Home prototipo: 07:00 (`hq-0023`) y 11:20 (`hq-0081`) corregibles (tipo Local por Purmamarca, llegada ~08:50/~13:10 estimada, lun–vie); 08:30 (`hq-0046`) pendiente Q5. Deuda visual v2: día 2 no entra en el panel desktop; etiqueta de Tilcara bajo marcadores atenuados.
7. Decisiones abiertas para Franco: alcance de A0; marca JujuyGo en `design.md` (B1); criterio de Imperdibles (C2); aceptar que las suites re-siembren `jujuygo_test`.
8. **Validación de mundo real** (no la resuelve ningún dataset): sendero cruce↔pueblo, traslados a Hornocal (sin horario fijo, verificar regreso), vigencia de los horarios publicados.

### Plan (IDs de la auditoría)

A0 hotfix · A1 corregir 039 · A2 consultas Q1–Q5 · A3 implementar 039 · A4 día con traslado sin horario = condicional · A5 yapa sin justificación genérica · A6 coordenadas (tras Q1) · A7 validador: último día sin regreso / eventos superpuestos no "cierran" · A8 textos de transporte del catálogo · B1 marca · B2 hero · B3 menú móvil · C1 promesas · C2 imperdibles · C3 dormir · C4 etiquetas del mapa · C5/C6 planificador y resultado (037/038) · C7 fotos de otros lugares · C8 mapa de Cómo llegar · D1 integración · E1 SEO · E2 escapar popups · E3 lógica duplicada front/back.

## Limpieza de código muerto (2026-11-20)

Auditoría read-only primero (`docs/auditoria-codigo-muerto.md`), después Franco autorizó borrar lo innecesario. Ejecutado:

- Borrados ~48 MB: `nul`, `saluda.js`/`saluda.test.js`, 4 `pitch/shots-*.png`, `pitch/audit{,2,3}/`, `pitch/shots/` (vacía), `frontend/README.md`, `frontend/audit-fase0/` (14 MB, línea base de slices 22–25 ya cerrados; recuperable del historial), `tarifaGenerica` de `backend/src/hq.js` (sin llamadores), dependencia `@angular/forms`.
- Conservados a propósito: `docs/mockups/` (en uso), endpoints `/api/hq/*` y `/api/urbano/paradas-cercanas` (con tests; fuente de horarios del 039 sigue abierta), `pitch/img/home-1440.png` (lo usa el pitch).
- Verificación post-limpieza: backend 71/71, frontend 106/106 (18 archivos), build de producción OK.
- **Commiteado** el 2026-11-20 como `71a850f` junto al rediseño (`f3ec028`) y la documentación (`c7d450e`).

## Rediseño completo según maquetas (2026-11-20, sin commit)

Pedido de Franco: todas las pestañas «tal cual la maqueta» (`Downloads/Maquetas web de JujuyGo.png` y `JujuyGo_ Revista para soñar.png`), logo y combi entregados. Decisiones suyas: **datos reales** donde la maqueta inventa, **Travesía v2 completa**, **header con desplegables sin «Yapas»**, celular solo responsive (la versión «app» queda para después).

- **Assets**: `docs/maquetas-2026-11/preparar-assets.py` → `public/editorial/` (logo transparente, logo claro para el footer, combi sin fondo). Contorno ilustrado de Jujuy desde el límite real de OSM (`contorno-jujuy.py`, © OpenStreetMap) con pines en coordenadas del catálogo.
- **Comunes**: tokens/píldoras en `styles.css`; `ui/icono`, `ui/page-hero` (neblina crema + borde rasgado), `ui/lugar-foto-card`, `ui/regions-collage` (7 s/700 ms, pausa, foco, viewport, reduced motion); `editorial/editorial.data.ts` (curaduría, categorías, heroes); header con desplegables Zonas/Imperdibles/Dormir + lupa a `/explorar`; footer verde con «Sobre JujuyGo», «Contacto» (avisos en GitHub) y «Preguntas frecuentes». Preload global del hero viejo eliminado.
- **Pantallas**: Home R5, Explorar (nuevo), Zonas, Mapa (filtros + Desde/Hasta + mapa en tarjeta), Imperdibles (nuevo, duración real), Dormir (nuevo), Sobre y Preguntas frecuentes (nuevas), Travesía v2.
- **Datos reales en lugar de los inventados**: Imperdibles muestra «Cómo llegar» y la duración del colectivo desde la Terminal según la llegada estimada del dataset (`acceso.ts`, p. ej. Pucará ~1 h 50 min). Travesía muestra km por ruta con OSRM (nuevo `GET /api/transporte/distancia`, `transporte/distancia.js`; sin respuesta → «Sin medir»). Dormir: tipo, localidad, fuente y verificación; **sin estrellas ni reseñas** (no hay datos), «Contacto no disponible» mientras no haya URL, cercanía deshabilitada con motivo.
- **040 y 046 integrados** desde las ramas de preparación: badges/helper de procedencia y Cómo llegar honesto (tests con reloj fijo); validador con `sin-regreso`, `dia-vacio`, `condicional`, `fuente-no-disponible` y superpuestos.
- **Travesía v2** (`travesia.v2.ts`): días con estado (confirmado/condicional/conflicto/sin regreso/sin visitas), día activo con timeline + mapa del día, subir/bajar, mover de día, quitar con deshacer, agregar día, `?agregar=slug` consumido una vez, borrador en `sessionStorage` antes de Google, guardar sin doble envío, compartir como texto (sin enlace público), resumen con duración/km/transporte/destinos.
- **Verificación**: frontend 155/155, backend 121/121, `npm run build` OK, sin overflow horizontal a 390 px en las 9 rutas; capturas en `docs/maquetas-2026-11/capturas/`.
- **Pendiente**: fotos de alojamientos y reseñas reales (no hay fuente); cuentas de redes sociales y un mail de contacto (el footer no muestra íconos sin cuentas reales); foto de habitación para la banda Dormir (se usa Purmamarca rotulada); versión móvil tipo app; equipo/testimonios (sin contenido autorizado); revisión visual de Franco y commit.

## Cierre de slices y limpieza de worktrees (2026-11-20)

- **039-fuente-horarios mergeado** (`f1a7811`): capa `transporte/fuente.js` con procedencia, integridad del dataset por hash, `/api/hq/salidas` con un solo sentido, `/transporte/fuente` y `/proximos` con cobertura honesta (pendientes con motivo, nunca inventados). Conflictos resueltos conservando el trazado OSRM local (`/transporte/trazado`) y sin `salidas()`/`tarifaGenerica` en `hq.js`.
- **042-header-marca-movil mergeado** (`f2c7a3e`): marca JujuyGo, menú móvil con Escape/foco, slot `acciones` para el login de Travesía, `index.html` con título y meta description. Resolución híbrida: ítems del header con rutas reales donde existen y fragmentos del Home donde no (`/#imperdibles`, `/#hospedajes`); **lupa eliminada** (apuntaba a `/explorar`, 404); `aria-current` soporta query strings; spec del slice completo + test de query de master.
- **036-home-rediseno descartado**: worktree eliminado; el trabajo sin commitear quedó archivado en la rama `slice-036-home-rediseno` (2 commits wip). Reemplazado por los specs de maquetas.
- **Worktrees de preparación eliminados**: `.slices/036` y los 5 externos (`036-revista`, `039/040/046-preparacion`, `integracion-ola1`). Todo el WIP quedó commiteado en las ramas `preparacion/*` e `integracion/ola1-042` (archivadas, borrables si se decide). Las carpetas de 4 de ellos quedaron en disco con lock de Windows (procesos Orca los tienen abiertos); git ya no los registra — se borran a mano al cerrar esos procesos.
- **Pool de DB de tests**: master usa `jujuygo_test_wt_04` (`DATABASE_URL_TEST` en `backend/.env`); locks `01`–`03` liberados para futuros worktrees.
- **Push hecho 2026-11-30**: producción en `07bbe14` (rediseño + migración 005 + docs). Verificado en vivo: web 200, API con 27 lugares, fotos nuevas responden.

## Auditoría integral del producto (2026-11-30, solo lectura)

Auditoría completa pedida por Franco antes de la pre-hackatón: código + app en producción, verificado ejecutando (Playwright, Lighthouse, curl, RLS en vivo, npm audit, tests 121/121 back + 166/166 front). **Sin cambios**: fue análisis puro. Informe PDF: `docs/auditoria-jujuygo-2026-11-30.pdf` (fuente editable `auditoria-2026-11-30.html`).

**Estado general**: técnicamente sana (seguridad correcta — RLS probado, CORS bloqueado, 0 vulns npm, LCP 1,15 s, A11y/BP 100). El problema es de **datos y promesa**, no de código.

Hallazgos principales (18 en total, severidad):
- **F1+F2 CRÍTICOS — cobertura de horarios**: solo ~5 ciudades tienen servicios confirmados (Terminal, Tilcara, Humahuaca, Abra Pampa, La Quiaca). `PARADAS_INTERMEDIAS_CONFIRMADAS` y `MANUALES` vacíos (`cobertura.js:6`): ningún servicio puede confirmar parada intermedia. 13/27 lugares sin parada RN9 (todo Valles no urbano + Puna + Yungas). `/como-llegar/lagunas-de-yala` → "SIN SERVICIO DIRECTO".
- **F4 ALTO — IA apagada**: `GEMINI_API_KEY` no está en Vercel; `/api/yapa/redactar` devuelve `fuente:"reglas"`. La capa `llm.js` está bien hecha pero inerte.
- **F5 ALTO — Dormir placeholder**: 6 hospedajes `verificado:false`, sin precio/contacto (la UI lo declara honestamente).
- **F6 MEDIO-ALTO — SEO**: sin OG/Twitter Cards (WhatsApp muestra URL pelada), sin robots.txt/sitemap.xml reales, SPA sin prerender.
- **F7 MEDIO — modo oscuro no existe** (era decisión tomada); paleta implementada ≠ la acordada.
- **F8 MEDIO — contraste**: `--ocre` #D2B477 sobre papel = 1,72:1 (falla WCAG AA) en labels de Travesía.
- **F9 MEDIO — dependencias sin SLA**: colejuy.vercel.app (urbano + GPS flota) y OSRM público; si caen, degradan honesto pero mueren features.
- **F10 MEDIO — `ssl:{rejectUnauthorized:false}`** a Supabase (`index.js:22`).
- **F13 MEDIO — marca**: app dice "JujuyGo" en todo; el pitch deployado (`yapa-pitch.vercel.app`) dice "Yapa".
- Resto (F11–F18, bajos): falta `Vary: Origin`, rate limit en yapa-llm, tabla `horario` seed muerta con datos estimados, dataset estático de 2026-11-10, pool pg por lambda, img 58 MB, favoritos solo localStorage, contador "0 lugares" confuso en mapas.

**Top 5 a arreglar** (en orden): 1) cobertura de transporte (F1+F2 — depende del titular o de la extracción del terminal ↓), 2) setear `GEMINI_API_KEY` en Vercel, 3) OG+sitemap+robots para compartir, 4) decidir marca única Yapa/JujuyGo + modo oscuro, 5) contraste ocre + completar hospedajes.

## Extracción terminal-horarios — fase 2 (2026-11-30)

Continuación de la extracción autorizada por Franco (fase 1: `extraer.py`/`anexos.json` del 19-20 nov). Esto se hizo con **6 agentes en paralelo** + scripts de normalización/matching propios.

**Qué se hizo**:
- Mapeo del sitio: 45 páginas WP, ~40 empresas con tabla TablePress; todas descargadas y extraídas a TSV (`tsv/`).
- **SPEC-EXTRACCION.md** + 6 agentes → **802 servicios** transcritos a JSON fiel (`extractos/*.json`, 38 archivos, 103 bloques de línea). Verificado: JSONs válidos, transcripciones fieles a la fuente.
- Hallazgo: `23-de-agosto`/`24-de-septiembre` NO son avisos de feriado — son líneas reales de Yungas (Libertador→Valle Grande/Valle Colorado).
- **Calidad**: ~50% de servicios tienen celdas con horas corruptas del PDF→HTML (grilla de 72 min: 7:12, 9:36, 10:48…). Las **listas de paradas son confiables**; las horas necesitan validación celda por celda. `pal-bus`, `linea-60`, `san-jose-15-60` tienen layout transpuesto (el agente las resolvió).
- **Cobertura por región** (localidades distintas): Valles ~50, Quebrada 17, Yungas ~23, Puna ~18. Líneas clave nuevas: Vientos del Norte→La Ciénaga, Figueroa→Dique Los Alisos, Futuro/Gral Savio→Perico-El Carmen, Travil+Andes Bus→Susques (calidad buena), Balut→San Pedro/Calilegua/Yuto (página incompleta: solo 1 de ~30 servicios).

**Matching al dataset** (`match2.py` → `candidatos-intermedias-v2.json`):
- Método: match a nivel LEG — el dataset modela tramos O→D; el terminal publica troncales. Un servicio terminal evidencia un `hq-XXXX` si misma empresa + última parada = destino + O aparece antes con hora ~±10 min.
- Resultado: **124/613 horarios no urbanos con match → 708 candidatos `(horario, parada)`** para `PARADAS_INTERMEDIAS_CONFIRMADAS`.
- Confirmables: Volcán/Tumbaya/León/Bárcena 90 c/u, Maimará 86, Huacalera/Uquía 70, Purmamarca **Pueblo** 65, Tilcara 54. Purmamarca **Cruce** solo 3.
- Matches por par: Humahuaca→SSJ 22/62, Tilcara→SSJ 25/58, SSJ→Humahuaca 20/26, Tilcara→Humahuaca 16/35.
- **No confirmable**: corredor La Quiaca (el terminal no publica anexo de esas líneas: Quiaqueño solo El Talar, Panamericano solo 65-A), shuttles Purmamarca Cruce↔Pueblo (65 registros, sin anexo), Abra Pampa→SSJ e Iruya (anexos con horas corruptas masivas).

**Pendiente de decisión de Franco**: cargar los 708 en `cobertura.js` (revisar muestra antes), si la fuente es aceptable con qué nivel de verificación (el README previo dice autorización del dueño declarada por Franco), y si las horas corruptas se descartan dejando `tiempos_viaje` estimado (comportamiento actual del sistema). ~~Nada de esto está commiteado ni tocó `backend/src`.~~ → **Resuelto en slice 056 (abajo).**

## Slice 056 — Cobertura interior integrada en `master` (2026-12-20)

Commit directo en `master` autorizado por Franco (spec `specs/056-cobertura-interior.spec.md`, recibo `recibos/056-cobertura-interior/recibo-agente.md`):

- **Segunda fuente de horarios** (`backend/src/transporte/terminal.js` + `backend/src/data/terminal-horarios.json` generado por `normalizar-servicios.py`): **738 servicios** (excluido duplicado `linea-60-jujuy-la-mendieta` de `san-jose-s-a-linea-15-60`) y **151 paradas** (114 con coordenadas), integridad validada por `meta.sha256`. Horas con `frac_grilla72 >= 0.5` se proyectan como `'estimada'`; días sin regla van a `pendientes` (`dias-no-verificados`).
- **Cobertura Quebrada** (`backend/src/transporte/cobertura.js`): **708 entradas** `{ horario, parada }` para 124 registros `hq-*` desde `candidatos-intermedias-v2.json`. SSJ→Tilcara martes pasa de 6 a 23 confirmados; SSJ→Purmamarca Pueblo de 0 a 17; Tilcara→Purmamarca Pueblo de 0 a 19.
- **Integración** (`fuente.js`, `routes/transporte.js`, `como-llegar.types.ts`, `transporte-presentacion.ts`): `/proximos` y `/como-llegar` resuelven destinos interiores por `TERMINAL_PARADAS_POR_LOCALIDAD` (ej. Parque Nacional Calilegua → `term-libertador-general-san-martin`) y muestran badge «Publicado por el terminal» / «Horario estimado».
- **Suites en verde**: backend **139/139** (29 suites), frontend **166/166** (27 archivos).
- **5 gaps vivos declarados**: (1) **T4** conexión mixta RN9↔terminal (`sin-servicio-directo`), (2) **T7** validador/Travesía solo resuelve paradas RN9, (3) **`paradas_tramo` vacío** en `/como-llegar` para destinos terminal, (4) **37 paradas sin coordenadas** (`lat/lng: null` — además de coordenadas RN9 de Terminal/Tilcara de `041`, sujetas a Q1), (5) **colisión «La Ciénaga»** (dos localidades homónimas a ~60 km).

## Herramientas — MCP de Devin (2026-11-20)

Instalados a nivel usuario en `C:\Users\Elect\AppData\Roaming\Devin\mcp_config.json` (fuera del repo, sin secretos en archivos del proyecto). Todos autenticados por OAuth salvo Playwright (stdio, sin clave):

- `firecrawl` → `https://mcp.firecrawl.dev/v2/mcp-oauth`
- `posthog` → `https://mcp.posthog.com/mcp`
- `composio` → `https://connect.composio.dev/mcp`
- `playwright` → `npx -y @playwright/mcp@latest`
- Ya estaban: `supabase`, `vercel`, `chrome-devtools`.
- Perplexity: pedido y luego descartado por Franco (no instalado).

Disponibles como herramientas MCP en la próxima sesión de Devin. Sirven para: scraping con Firecrawl (alternativa a los scripts Python de `docs/investigacion/`), analytics con PostHog, acciones externas con Composio y navegador automatizado con Playwright.

## Lo que no se toca (transversal)

- **Rediseño** sin aprobación de Franco. Todo lo visual del Home va dentro del 036, rebasado sobre A0, para no tocar dos veces los mismos archivos.
- **036**: no mergear ni desplegar. **037/038**: no reescribir ni lanzar hasta aprobar la v2 y los contratos de datos.
- **Travesía v2 y prototipos**: no modificar sin pedido explícito.
- **Dataset autorizado** (`horario-quebrada.js`): no se edita a mano. **Datos, migraciones y seeds**; los nombres de foto salen de la base. La tabla `horario` no se borra.
- **Coordenadas** de paradas: no se corrigen hasta Q1. **Hospedajes**: no se completan con datos inventados.
- **Horarios, paradas, recorridos y coberturas**: nunca inventados ni deducidos por nombre, distancia, dirección aparente, diccionario de tiempos o `rapid_stops`.
- **Yapas**: no se usan para simular funcionalidad de transporte; no renombrar `yapa*`, `TipoYapa`, `/api/yapa/*`.
- **Stack**: sin Tailwind, sin migrar de framework, sin dependencias nuevas sin justificar.
- **Archivos fuera del "Alcance"** de cada spec: lo que sobra se declara como deuda en el recibo, no se arregla en silencio.
- **Tokens globales y CSS** fuera del alcance de cada slice.
- **Secretos** (Supabase, DATABASE_URL): no se exponen ni rotan. Supabase y producción: sin cambios fuera del flujo aprobado.
- **Fuentes externas**: no evadir bloqueos (la fuente bloquea navegadores automatizados).
- **Git y flujo**: spec → revisión de Franco → aprobación → worker aislado → recibo → verificación → juez → revisión del diff → merge autorizado. Workers no commitean/pushean; solo `./slices` mergea; push único por tanda.
- **Diffs ajenos**: solapamientos entre slices se declaran antes de mergear.
