# Slice 056 — Cobertura interior: fuente del Terminal de Ómnibus

**Depende de:** 039 (fuente única de horarios).
**Mergeado:** 2026-12-20 — commit directo en `master` autorizado por Franco (tests backend 139/139 + frontend 166/166 verdes; recibo en `recibos/056-cobertura-interior/`; sin merge-commit porque el trabajo se hizo en el checkout principal).

**Por qué:** la auditoría 2026-11-30 (F1+F2) marcó que solo ~5 ciudades
tienen servicios confirmados y 13/27 lugares del catálogo quedan sin
parada RN9 (todo Valles no urbano, Puna e Yungas). La extracción
autorizada del sitio del terminal (`docs/investigacion/terminal-horarios/`,
2026-11-30) dejó 802 servicios transcritos con recorridos parada por
parada y 708 candidatos de parada intermedia para el dataset de
Quebrada. Este slice carga esa evidencia como **segunda fuente** de
horarios, sin tocar el dataset autorizado.

## Fuente y honestidad

- **Fuente nueva**: `terminaldeomnibusdejujuy.com.ar` (sitio público del
  terminal, extracción autorizada por el dueño declarada por Franco el
  2026-11-19/30). Procedencia de cada servicio: `'terminal'`; `fuente`:
  «Terminal de Ómnibus SS.Jujuy (sitio público)».
- **Las paradas son confiables; las horas, no todas.** ~50% de los
  servicios tiene horas corruptas del PDF→HTML del sitio (grilla de 72
  min: 7:12, 9:36, 10:48…). Regla de calidad por servicio
  (`frac_grilla72` de `_calidad.json`):
  - `frac < 0.5` → horas `estado: 'publicado'`.
  - `0.5 ≤ frac` o sin evaluación → horas `estado: 'estimada'` (el
    recorrido y los días sí se muestran; la hora no se afirma).
  - `hora` `null`, `00:00` en contexto imposible o formato inválido →
    `hora: null` en la proyección.
- **Días**: se parsea el texto de `dias`/`observaciones` a una regla
  (`dias_semana`, feriados, período lectivo). Lo que no se puede parsear
  queda `pendiente` con motivo `dias-no-verificados` — nunca se asume
  "todos los días".
- **Cobertura**: un servicio confirma parada A→B solo si su recorrido
  lista ambas paradas en orden, con rol distinto de `llega` en A (se
  puede subir) y cualquier rol en B (se puede bajar). Sin inferencias
  por nombre ni por cercanía.
- **Nada se inventa**: paradas sin coordenada quedan `lat/lng: null`;
  líneas sin anexo de paradas no aparecen (solo llegadas a terminal no
  alcanzan para armar un recorrido).

## Reglas

- **T1 — Datos generados, no editados a mano.** `backend/src/data/
  terminal-horarios.json` lo genera
  `docs/investigacion/terminal-horarios/normalizar-servicios.py` desde
  `extractos/*.json` + `paradas-geocodificadas.json` + `_calidad.json`.
  El JSON lleva `meta.generado_en`, `meta.sha256` (hash canónico del
  contenido sin el propio hash) y contadores. `terminal.js` valida
  estructura e integridad al cargar; si falla → la fuente terminal no
  sirve (los endpoints responden con `fuente_terminal.ok: false`) y la
  fuente del dataset sigue igual.
- **T2 — Paradas canónicas.** Cada localidad de los extractos se
  normaliza (sin tildes, mayúsculas, alias declarados en el script) a un
  id estable `term-<slug>`. Coordenadas solo de
  `paradas-geocodificadas.json` con `ok: true`; si no, `null`.
  `terminal-jjs` resuelve a la parada «San Salvador de Jujuy» del
  terminal (coordenadas de la terminal RN9 ya usada: -24.2128,-65.2891
  solo si la geocodificada no da una mejor — se documenta cuál se usó).
- **T3 — Sentidos.** Cada servicio es una corrida en un sentido (el
  orden del recorrido es el de marcha). Para consultar B→A hace falta
  otro servicio del sentido contrario; no se invierte un recorrido.
- **T4 — Merge en `fuente.servicios`.** La resolución de refs prueba
  primero el espacio RN9/dataset (sin cambios) y después el terminal:
  - Ambos lados RN9/dataset → comportamiento actual intacto.
  - Ambos lados resolubles en terminal (incluido `terminal-jjs`) →
    servicios del terminal. El resolver del terminal acepta además los
    slugs de ciudad del dataset (`purmamarcapueblo`, `laquiaca`, …) y
    los slugs de parada RN9 como alias de la misma localidad.
  - Mixto RN9-only ↔ terminal-only → `servicios: []` con nota
    `sin-servicio-directo` (conexión por la Terminal queda como mejora
    futura, declarada en el recibo).
- **T5 — `/proximos` y `/como-llegar`.** Aceptan refs del terminal.
  En `como-llegar`, los lugares del catálogo sin parada RN9 resuelven su
  `localidad` (normalizada sin tildes) contra la tabla explícita
  `TERMINAL_PARADAS_POR_LOCALIDAD` en `routes/transporte.js` (solo
  correspondencias verificadas; sin fuzzy matching). Lugares cuya
  localidad no tiene parada del terminal siguen con
  `tiene_servicio_rn9: false` y su alternativa honesta actual.
- **T6 — Cobertura Quebrada.** `cobertura.js` se carga con los 708
  candidatos `(horario, parada)` de `candidatos-intermedias-v2.json`
  (formato `{ horario, parada }`, `parada` = id de ciudad del dataset).
  Generado por script, no a mano. `linea-60-jujuy-la-mendieta` se excluye
  del JSON por duplicar `san-jose-s-a-linea-15-60` (misma línea 60 y
  anexos, verificado en la revisión web del 2026-11-30): quedan 738
  servicios, no 802.
- **T7 — `/hq/salidas`, travesía y validador no cambian de contrato.**
  El validador de travesías sigue resolviendo solo paradas RN9 (la
  travesía piloto es RN9); servicios terminal no cierran tramos del
  plan. Queda declarado como gap.

## Qué tiene que pasar

1. `GET /api/transporte/fuente` expone además `terminal: { ok, servicios,
   paradas }` del estado de la fuente terminal.
2. `GET /api/transporte/proximos?origen=san-pedro&destino=libertador-
   general-san-martin` devuelve los servicios del terminal que corren ese
   tramo ese día, con `procedencia: 'terminal'`, empresa, línea, hora de
   salida y llegada (o `null`), frecuencia/días en texto y `fuente`
   «Terminal de Ómnibus SS.Jujuy (sitio público)».
3. `GET /api/transporte/como-llegar?destino=parque-nacional-calilegua`
   (localidad Libertador Gral San Martín) devuelve servicios reales en
   vez de «SIN SERVICIO DIRECTO» cuando existen; los que no tienen
   quedan con alternativa honesta.
4. Consultas RN9↔RN9 existentes devuelven exactamente lo mismo que
   antes (regresión).
5. Las horas de servicios con `frac_grilla72 ≥ 0.5` nunca salen como
   `publicado`.

## Alcance de archivos

- **Nuevos:**
  - `specs/056-cobertura-interior.spec.md`
  - `docs/investigacion/terminal-horarios/normalizar-servicios.py`
  - `backend/src/data/terminal-horarios.json` (generado)
  - `backend/src/transporte/terminal.js`
  - `backend/src/transporte/cobertura.js` (contenido generado)
  - `backend/test/terminal.test.js`
  - fixtures de test si hacen falta
- **Modificados:**
  - `backend/src/transporte/fuente.js` (resolución + merge + estado)
  - `backend/src/routes/transporte.js` (`/proximos`, `/como-llegar`)
  - `frontend/src/app/como-llegar/como-llegar.types.ts` (`procedencia`)
  - `frontend/src/app/transporte-presentacion.ts` (badge terminal)
  - `frontend/src/app/como-llegar/como-llegar.ts` solo si hace falta para
    mostrar la nueva fuente
- **No tocar:**
  - `backend/src/data/horario-quebrada.js` ni su manifiesto
  - `seed.js`, migraciones, Supabase
  - `extractos/`, `tsv/`, HTML del terminal (son entrada, no producto)
  - Travesía v2 y validador (T7)

## Tests exigidos

1. **Generador**: corre dos veces → mismo JSON (determinista); el hash
   del manifiesto interno coincide.
2. **terminal.js unitario**: servicio conocido (ej. balut LINEA 1)
   devuelve Salidas L.G. San Martín→SSJ con hora 11:00 y llegada 12:00;
   el sentido inverso no aparece sin su propio servicio; un servicio con
   `frac ≥ 0.5` marca horas `estimada`; `00:00`/null no producen hora.
3. **Días**: un servicio «Lunes a Viernes» no aparece un sábado; uno
   «Sin día indicado» va a `pendientes` con `dias-no-verificados`.
4. **Merge**: consulta RN9 (SSJ→Humahuaca martes) devuelve los mismos
   confirmados que antes del cambio; consulta mista RN9↔terminal →
   `sin-servicio-directo`.
5. **Rutas**: `/proximos` con paradas del terminal responde 200 con
   servicios; `/como-llegar` de un lugar interior (calilegua/caimancito)
   devuelve servicios o la alternativa honesta, nunca 500.
6. **Regresión**: suites backend y frontend verdes; `/transporte/fuente`
   sigue `ok` con el dataset.
