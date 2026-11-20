# Slice 039 — Fuente de horarios: dataset autorizado, procedencia por registro

**Depende de:** nada

**Bloquea:** 040, 041, 043, 044, 046 y el merge de 036.

**Estado:** corregido el 2026-11-15 (Ola 0). No lanzar hasta que Franco
apruebe la Ola 0.

## Por qué

Hoy `/api/travesia/contexto`, `/api/travesia/validar`,
`/api/transporte/proximos` y `/api/transporte/como-llegar` leen la tabla
`horario`, cargada por `backend/src/seed.js` (slice 04, commit `bf8c5d3`,
2026-11-06). Esa carga se armó con una salida en la cabecera más deltas
fijos (+95 min hasta Tilcara, etc.) y marca como `publicado` horas que son
**sumas**: por ejemplo, la llegada 07:05 a Tilcara de `rn9-ida-0530`.

El dataset autorizado (`backend/src/data/horario-quebrada.js`, 896
registros, `meta.generado_en` 2026-11-10, licencia expresa del titular) solo
se expone en `/api/hq/*`, y `hq.salidas()` mezcla sentidos y no filtra por
día.

Lo que dispone Franco (2026-11-15):
- Los datos manuales que verificó él se **conservan** y se muestran con su
  procedencia.
- Ningún registro se borra.
- Lo que no tiene procedencia demostrable queda **pendiente de
  conciliación**, visible como tal y nunca presentado como si viniera del
  dataset.

## Vocabulario (contrato)

- **Registro**: una fila de `horario-quebrada.js`. Es una salida a una
  `hora` desde `origen_id`, con una `frecuencia`. Todos los conteos de este
  spec son de registros.
- **Servicio** (respuesta de API): un registro, o una entrada manual, o una
  entrada del seed, proyectado sobre un tramo A → B en una fecha.

Cada servicio que devuelve el backend lleva estos campos (se suman a los
actuales; ninguno se quita):

```js
{
  id,                        // 'hq-0023' | 'man-…' | 'rn9-ida-0530'
  procedencia,               // 'dataset' | 'manual-verificado' | 'seed-sin-conciliar'
  salida: { hora, estado },  // estado: 'publicado' | 'manual-verificado' | 'pendiente-verificacion'
  llegada: { hora, estado }, // estado: 'estimada' | null   (hora null si no hay dato)
  cobertura,                 // 'confirmada' | 'pendiente'
  pendiente: null | { motivo, pregunta },  // motivo: ver R3; pregunta: 'Q3'…'Q7' | null
  frecuencia: { codigo, texto },
  empresa, tipo_servicio, destino_final,
  // compatibilidad: `confianza` se mantiene = salida.estado mapeado
  // ('publicado' | 'estimado' | 'manual-verificado'); `fuente` se mantiene.
}
```

Las cuatro clases que pidió Franco salen de esos campos:

1. Publicado respaldado por el dataset: `procedencia: 'dataset'` y
   `salida.estado: 'publicado'`.
2. Dato manual verificado: `procedencia: 'manual-verificado'`.
3. Llegada estimada: `llegada.estado: 'estimada'`. **Nunca** hay llegada
   "publicada".
4. Pendiente de verificación: `cobertura: 'pendiente'` o
   `salida.estado: 'pendiente-verificacion'`.

## Reglas (cada una con test)

- **R1 — Salida publicada.** Cada registro del dataset es una salida
  publicada **solo** en su `origen_id`.
- **R2 — Referencia y destino final.** `destino_id` es la ciudad de
  referencia y `ciudad_destino` es el destino final. **Sin alias por
  nombre**: los 12 registros con `ciudad_destino: "Purmamarca"` no se
  igualan a Pueblo (19) ni a Cruce (18). Quedan pendientes con motivo
  `destino-final-ambiguo` y pregunta Q6.
- **R3 — Cobertura de un tramo A → B.**
  - **Confirmada** solo si se cumplen las tres condiciones: A = `origen_id`;
    B = `destino_id`; `ciudad_destino` es exactamente el nombre de B.
  - **Pendiente** en cualquier otro caso donde el registro pase por B, con
    estos motivos:
    - `destino-final-distinto` (Q4): la referencia es B pero el destino
      final es otro.
    - `parada-intermedia` (Q3/Q5): B queda entre origen y referencia según
      el orden sur→norte `[10..26]`.
    - `destino-final-ambiguo` (Q6).
    - `sentido-ambiguo` (Q7): el orden `origen_id`→`destino_id` y el destino
      final apuntan a sentidos opuestos. Ver "Hallazgo 18→19".
  - **Iruya (27) queda fuera.**
  - La cobertura nunca se infiere del nombre del servicio, de
    `rapid_stops` (Q2) ni del diccionario de tiempos.
- **R4 — Día.** La fecha se calcula en `America/Argentina/Jujuy`.
  - Tipos de día: feriado (fijos `MM-DD` y específicos del dataset) o
    domingo → 5; sábado → 4; resto → 2.
  - Frecuencias admitidas: día 2 → {1,2}; día 4 → {1,3,4}; día 5 → {1,3,5}.
  - Textos: 1 «Todos los días», 2 «Lunes a viernes (no feriados)»,
    3 «Sábados, domingos y feriados», 4 «Solo sábados», 5 «Domingos y
    feriados».
- **R5 — Purmamarca.** Pueblo (19, slug `purmamarca-pueblo`, nuevo) y Cruce
  (18, `purmamarca-cruce`) son paradas distintas en todas las respuestas.
- **R6 — Llegada.** La llegada es estimada con `tiempos_viaje` de la fuente
  (réplica existente `duracionEstimadaMinutos`, incluido el −10 min
  LOCAL_PURMA al cruce). Si no hay duración, `llegada.hora: null`. El
  diccionario **no** prueba cobertura.
- **R7 — Urbanos fuera.** Los 283 registros `Urbano` (líneas 35, 36 y 39 de
  Santa Ana) no entran en consultas interurbanas. No se borran: quedan para
  un slice futuro.
- **R8 — Datos manuales.** Nuevo `backend/src/transporte/manuales.js`: un
  registro de salidas cargadas y verificadas por Franco. Cada entrada exige
  `id: 'man-…'`, origen, destino, hora, empresa, frecuencia,
  `verificado_por`, `fecha_verificacion` y `evidencia`.
  - **Arranca vacío**: hoy no hay en el código ninguna entrada que se pueda
    probar como manual. Lo completa Franco (decisión D-01 del plan).
  - Una entrada manual tiene `procedencia: 'manual-verificado'`, cobertura
    confirmada para el tramo que declara y llegada `null` salvo que declare
    una.
  - Gana sobre el dataset solo si Franco lo indica en la propia entrada
    (`reemplaza: 'hq-…'`). Si no, se muestran las dos.
- **R9 — Seed sin conciliar.** Nuevo
  `backend/src/transporte/conciliacion-seed.js`, con valores fijados en este
  spec (tabla de abajo).
  - Una entrada del seed con equivalente exacto no se duplica: se muestra
    el registro del dataset.
  - Las demás salen como `procedencia: 'seed-sin-conciliar'`,
    `salida.estado: 'pendiente-verificacion'`, **solo con la salida en su
    cabecera** y sin horas intermedias (los deltas no son datos) y
    `llegada: { hora: null, estado: null }`.
  - Nunca hacen que un plan "cierre".
  - No se borra nada de `seed.js` ni de la tabla `horario`.

## Conciliación seed ↔ dataset (fijada; verificada el 2026-11-15)

Criterio de equivalencia exacta: misma cabecera, misma `hora`, misma
`empresa` y misma ciudad de referencia final.

- **Ida (14 entradas): 5 con equivalente.**
  - `rn9-ida-0615` → `hq-0016`
  - `rn9-ida-0705` → `hq-0025` (f2) y `hq-0026` (f3)
  - `rn9-ida-0915` → `hq-0052`
  - `rn9-ida-0930` → `hq-0057`
  - `rn9-ida-1600` → `hq-0139`
- **Ida sin conciliar (9):** `0530`, `0700`, `0745`, `1100`, `1230`,
  `1400`, `1730`, `1900`, `2030`.
- **Vuelta (9 entradas, no 7): 0 con equivalente.**
- Si el criterio no exige el destino, empresa + hora coinciden en 7 de 14
  idas (se suman `0745`→`hq-0036` y `1100`→`hq-0076`, que van a La
  Quiaca). Esos dos **no** son equivalentes.

Casos que pidió Franco, registro por registro:

| Lo que muestra hoy la UI | Origen en el código | Registro del dataset | Clasificación |
|---|---|---|---|
| 05:30 Panamericano, Terminal→Tilcara, llegada 07:05 «publicado» | `seed.js:163` `rn9-ida-0530` (→La Quiaca) + delta +95 | No hay ningún Panamericano 05:30. `hq-0010` es Evelia 05:30 **→Humahuaca**: **no es equivalente y no lo reemplaza** | `seed-sin-conciliar`, salida pendiente de verificación, sin llegada. Se conserva |
| 06:15 Panamericano | `rn9-ida-0615` | `hq-0016` Local →La Quiaca, f1 | Salida publicada en SSJ. **Bajada en Tilcara: pendiente** (`parada-intermedia`, Q5). Llegada estimada |
| 07:00 Panamericano →Humahuaca | `rn9-ida-0700` | No hay ningún Panamericano 07:00. `hq-0023` es **otro registro** (Evelia, →Tilcara, «Local por Purmamarca», lun–vie) | `rn9-ida-0700`: seed sin conciliar. `hq-0023`: publicado, cobertura SSJ→Tilcara confirmada, f2 |
| Tilcara→Pueblo (prototipo v2) | — | `hq-0595` Tilcara→SSJ 08:40 | Pendiente Q3 |
| 15:30 Humahuaca→SSJ | `rn9-vta-1530` (Evelia) | `hq-0761` Panamericano, destino final Perico | `rn9-vta-1530`: seed sin conciliar. `hq-0761`: pendiente Q4 |
| 15:10 Humahuaca→SSJ | — | `hq-0758` Evelia Rápido | Publicado, confirmado. `rapid_stops: [22,23]` no habilita Huacalera ni Uquía (Q2) |

## Números del piloto (único juego válido; registros; martes 2026-11-17)

| Tramo | Registros A→B (todas las frecuencias) | Día hábil (f1, f2) | Confirmados | Pendientes con referencia B (no se cuentan acá los que pasan por B como parada intermedia) |
|---|---|---|---|---|
| SSJ(10) → Tilcara(21) | 6 | 6 | **6** | 0 |
| Tilcara(21) → Pueblo(19) | 0 | 0 | **0** | 0 |
| Pueblo(19) → Humahuaca(24) | 19 | 16 | **14** | 2: `hq-0527`, `hq-0551` (destino final Hipólito Irigoyen, Q4) |
| Humahuaca(24) → SSJ(10) | 62 | 57 | **47** | 10: destino final Perico o Salta (`hq-0691`, `0695`, `0736`, `0749`, `0753`, `0761`, `0770`, `0779`, `0780`, `0799`), Q4 |
| SSJ(10) → Pueblo(19) | 10 | 10 | **0** | 10: destino final La Ciénaga ×7, Chalala, Puerta de Lipán, «Purmamarca» (`hq-0137`, Q6) |
| Maimará(20) | 0 como origen o referencia | — | 0 | — |

En Pueblo→Humahuaca, 19 − 16 = 3 registros quedan **fuera por día**
(f3: `hq-0513`, `hq-0530`, `hq-0545`). Las cifras anteriores («16 = 14 + 3
pendientes» y «7/14, 0/7») estaban mal y quedan reemplazadas por estas.

**Consecuencia que hay que mostrar, no ocultar.** Para SSJ→Purmamarca
Pueblo no hay ningún registro confirmado: los 10 son pendientes. La UI
(040) los muestra etiquetados y el validador nunca dice "cierra".

## Hallazgo 18→19 (va a Q7; no se interpreta)

Hay 65 registros con `origen_id` 18 (Cruce) y `destino_id` 19 (Pueblo),
todos «Local por Purmamarca». Sus destinos finales van en los dos sentidos:
SSJ ×23, Humahuaca ×17, Tilcara ×6, La Ciénaga ×7, «Purmamarca» ×6 y otros.
Esto sugiere que `destino_id` no siempre es la "referencia en el sentido de
marcha". Quedan pendientes con motivo `sentido-ambiguo` y se suman como
evidencia a Q3 y Q7.

## Qué tiene que pasar

1. **`backend/src/transporte/fuente.js` (nuevo)**: el único lector del
   dataset, de `manuales.js` y de `conciliacion-seed.js`.
   - Expone `servicios({ origen, destino, fecha, desde, limite })`, que
     devuelve `{ servicios, pendientes, excluidos: { por_dia, por_urbano } }`.
     `servicios` = cobertura confirmada, ordenados por hora. `pendientes` =
     el resto, con su motivo.
   - Expone también `paradas()` y `estado()`.
2. **Integridad al arrancar.** Se valida:
   - Estructura: `meta`, `ciudades`, `empresas`, `horarios`,
     `tiempos_viaje` y feriados.
   - Por registro: `id` único, `hora` HH:MM, `frecuencia` ∈ 1..5, ciudades
     existentes, empresa y servicio no vacíos.
   - Contra `backend/src/data/horario-quebrada.manifest.json`: 896
     registros, `generado_en` y `sha256`.
   - **Hash canónico** (es el mismo `d4c832b4…` del `PARTE.md`;
     reproducido el 2026-11-15):

     | | |
     |---|---|
     | Archivo | `backend/src/data/horario-quebrada.js`, sin cambios desde el commit `7d5c48f` (2026-11-09) |
     | Entrada | el `default export` completo, ya importado: `meta`, `ciudades`, `empresas`, `feriados_fijos`, `feriados_especificos`, `horarios`, `tarifas`, `tiempos_viaje` |
     | Normalización | claves de objeto ordenadas alfabéticamente, de forma recursiva. El orden de los arrays se conserva. Después, `JSON.stringify` sin espacios y codificado en UTF-8 |
     | Valor | `d4c832b499cdb55ccbdb7d4871197cbd8632ce3ac84d5c132c3566cb9a7c40c9` |
     | Comando | `node backend/scripts/hash-dataset.mjs backend/src/data/horario-quebrada.js` (script nuevo de este slice; imprime el hash y lo recalcula sobre copias LF y CRLF del archivo) |
     | Fin de línea | probado: el mismo valor con copias LF y CRLF |

     Por qué no coincidían los otros valores:
     - `fc0d9518…` es el SHA-256 de los **bytes del archivo**. Cambia con el
       fin de línea, los comentarios y el formato.
     - `bfbfb7a2…` es `JSON.stringify` **sin ordenar las claves**. Depende
       del orden en que el importador escribió las propiedades.
     - El canónico no depende de ninguno de los dos: es el que va en el
       manifiesto.
   - Nuevo `GET /api/transporte/fuente` → `{ ok, version, generado_en,
     registros, manuales, seed_sin_conciliar, error? }`.
3. **Si la fuente falla.** `fuente.js` deja de servir registros del
   dataset. Esos registros no se reemplazan por el seed y no hay respuestas
   parciales "como si" fueran del dataset. Los endpoints de horarios
   responden **200** con:
   - `fuente: { ok: false, error }`;
   - `servicios` con solo las entradas manuales verificadas (que no dependen
     del dataset);
   - los `pendientes` del seed.

   Así se cumple "mantener la información disponible si falla la fuente" sin
   mezclar procedencias. Catálogo, hospedajes, urbano y travesías guardadas
   no se ven afectados (test).
4. **Consumidores migrados** (los campos se suman; no se quita nada):
   - `/travesia/contexto`: `paradas` (con `purmamarca-pueblo`, coordenadas
     `null` y `coordenadas: 'pendiente-autorizacion'`), `horarios` desde
     `fuente.js` y `fuente.generado_en`.
   - `/travesia/validar`: usa la `fecha` de cada día.
     - Tramo sin servicio confirmado y con pendientes →
       `cobertura-pendiente` («No hay un servicio confirmado de X a Y; hay N
       pendientes de verificación»).
     - Sin servicio confirmado ni pendientes → `tramo-sin-transporte`.
     - Los pendientes y el seed sin conciliar nunca resuelven un tramo.
   - `/transporte/proximos` y `/transporte/como-llegar`: `servicios` +
     `pendientes` + `fecha` opcional.
   - `/hq/salidas`: delega en `fuente.js`, en un solo sentido.
5. **Lecturas de la tabla `horario`.** Se retiran las lecturas de horarios
   de esa tabla. La tabla y `seed.js` siguen intactos. `seed.js` solo
   **exporta** las listas `salidasIda` y `salidasVuelta` como constantes,
   sin cambiar valores, para que la conciliación no las duplique.
6. **Purmamarca → Pueblo** en `resolverParadaLugar` (backend) y
   `PARADAS_POR_LOCALIDAD` (`frontend/src/app/travesia/travesia.model.ts`).
   En `margenes.js`, el texto del cruce pierde la cifra «3 km».
7. **Guard de base descartable** en `backend/test/helpers/db.js` (nuevo).
   Es una **lista de permitidas**, no de prohibidas.
   - Los tests con DB obtienen la URL **solo** con `urlDescartable()`. Se
     sacan los fallbacks escritos a mano a `jujuygo_test` en `como-llegar`,
     `hospedaje` y `transporte`, y el fallback de `src/db.js` cuando
     `NODE_ENV=test`.
   - `urlDescartable()` acepta únicamente:
     - host `localhost`, `127.0.0.1` o `::1`;
     - usuario `jujuygo_wt`;
     - base que cumpla `^jujuygo_test_wt_\d{2}$`;
     - además, la base tiene que tener la marca de descartable:
       `SELECT ok FROM descartable.marca` tiene que devolver `true`. El
       schema `descartable` lo crea el administrador al armar el pool y es
       de `postgres`, así que los tests no pueden borrarlo ni falsificarlo
       (B-01, `docs/plan-cierre.md`).
   - Ante cualquier otra cosa (`jujuygo`, `jujuygo_test`, Supabase, falta de
     URL o falta de la marca), **lanza un error**: la suite con DB falla con
     el motivo y el check queda rojo. **No se saltea en silencio.** Los
     tests sin DB siguen corriendo.
   - Se agrega `backend/scripts/hash-dataset.mjs`, que reproduce el hash.

## Alcance de archivos

- **Nuevos:**
  - `backend/src/transporte/fuente.js`
  - `backend/src/transporte/cobertura.js` (tabla vacía de paradas
    intermedias confirmadas)
  - `backend/src/transporte/manuales.js` (vacío)
  - `backend/src/transporte/conciliacion-seed.js`
  - `backend/src/data/horario-quebrada.manifest.json`
  - `backend/test/fuente.test.js`
  - `backend/test/helpers/db.js`
  - `backend/test/fixtures/*`
  - `backend/scripts/hash-dataset.mjs`
- **Modificados:**
  - `backend/src/hq.js`
  - `backend/src/routes/hq.js`
  - `backend/src/routes/transporte.js`
  - `backend/src/routes/travesia.js`
  - `backend/src/itinerario/validar.js`
  - `backend/src/itinerario/margenes.js`
  - `backend/src/index.js`
  - `backend/src/db.js` (sacar el fallback a `jujuygo_test`)
  - `backend/src/seed.js` (solo `export` de las dos listas)
  - los tests de backend afectados
  - `frontend/src/app/travesia/travesia.model.ts` y `travesia.model.spec.ts`
  - `frontend/src/app/travesia/travesia.types.ts` y
    `como-llegar/como-llegar.types.ts` (solo los campos nuevos, opcionales)
  - `frontend/src/app/travesia/travesia.yapas.ts` y su spec (solo la
    adyacencia de paradas: `purmamarca-pueblo` ocupa el orden 3.5, así que
    `!== 1` excluye pares válidos cruce↔pueblo; pasa a `>= 2`)

**No tocar:**
- `horario-quebrada.js`
- valores de `seed.js` (horas, empresas, coordenadas: las coordenadas van
  en 041)
- `migrations/`
- Supabase
- HTML/CSS
- 036–038

## Tests exigidos (`node --test` + Vitest; trabajá con `tdd`)

1. **Integridad.** Dataset válido → `estado().ok`, 896, hash canónico
   `d4c832b4…`. Fixtures (ausente, roto, hora inválida, id duplicado, hash
   distinto) → `fuente.ok: false`. Ninguna respuesta trae registros `hq-*`;
   las entradas manuales de un fixture siguen apareciendo; `/api/lugares`
   responde 200.
2. **Sentido.** Humahuaca→SSJ no incluye salidas desde SSJ ni desde
   Tilcara.
3. **SSJ→Tilcara**, martes 2026-11-17: exactamente 6 servicios confirmados,
   incluido `hq-0023`. `hq-0016` (→La Quiaca) aparece en `pendientes` con
   motivo `parada-intermedia`.
4. **Destino final.** Humahuaca→SSJ desde 15:00: `servicios` incluye
   `hq-0758`; `pendientes` incluye `hq-0761` con `destino-final-distinto`
   y Q4.
5. **Pueblo→Humahuaca, martes.**
   - 14 servicios confirmados.
   - Los pendientes con motivo `destino-final-distinto` y referencia 24 son
     exactamente `hq-0527` y `hq-0551`.
   - Entre los registros 19→24, `excluidos.por_dia` = 3.
6. **Frecuencias.** Sábado 2026-11-21 excluye f2; el feriado 2026-11-23 se
   comporta como día 5; martes excluye f3, f4 y f5.
7. **Purmamarca.** Tilcara→Pueblo, martes:
   - 0 servicios confirmados (no hay registros 21→19);
   - `pendientes` trae `hq-0595` con motivo `parada-intermedia` y Q3, junto
     con el resto de los registros 21→10 del día que pasan por 19.
   - `validar` sobre el tramo Tilcara→Siete Colores → `cobertura-pendiente`,
     nunca `validado: true`.

   SSJ→Pueblo: 0 servicios; los 10 registros 10→19 en `pendientes`, con su
   motivo.
8. **Llegada.** No hay `llegada.estado: 'publicado'` en ninguna respuesta.
   La duración Pueblo→Humahuaca es la del diccionario (75 min).
9. **Seed.**
   - `rn9-ida-0530` aparece solo en `pendientes` como `seed-sin-conciliar`,
     con salida 05:30 en `terminal-jjs`, sin llegada y sin parada Tilcara.
   - `rn9-ida-0615` no aparece (lo representa `hq-0016`).
   - `rn9-ida-0700` y `hq-0023` son dos entradas distintas.
   - Las 23 entradas de `seed.js` siguen exportadas y sin cambios: snapshot
     de horas y empresas.
10. **Manual.** Con un fixture de `manuales.js`, una entrada aparece con
    `procedencia: 'manual-verificado'` y resuelve un tramo del validador.
    Con `manuales.js` vacío, no aparece nada.
11. **Guard de DB** (unitario, sin conectarse):
    - `urlDescartable()` lanza un error con `…/jujuygo_test`, `…/jujuygo`,
      un host `*.supabase.com`, el usuario `jujuygo` y una URL vacía;
    - acepta `postgres://jujuygo_wt@localhost/jujuygo_test_wt_01`.

    Con DB: una base sin `descartable.marca` → error.
12. **Hash.** `hash-dataset.mjs` imprime `d4c832b4…` y el manifiesto
    coincide.
13. **Piloto.** Plan 17–19/11/2026: el día 2 (Tilcara→Pueblo) no queda
    validado y el validador no declara `validado: true` el plan.
14. **Frontend.** `paradaSlugDeLugar` de un lugar de Purmamarca →
    `purmamarca-pueblo`. Los tests existentes siguen verdes.
15. **Regresión.** Los tests de `hq`, `transporte`, `travesia`,
    `itinerario` y `como-llegar` pasan, o se reescriben contra el dataset
    con la justificación en el recibo.

## Criterios de aceptación

- [ ] Pasan los checks de `slices.conf` **contra una base del pool
      descartable** (B-01). Sin pool, las suites con DB fallan por el guard
      y el slice **no cierra**: no hay cierre con tests salteados.
- [ ] Build del frontend OK; `git diff --check` limpio; el diff queda dentro
      del alcance.
- [ ] El recibo trae:
  - una tabla de R1–R9 contra el test que cubre cada regla;
  - salidas reales locales de `/api/transporte/fuente`, de
    `/transporte/proximos?origen=terminal-jjs&destino=tilcara&fecha=2026-11-17`
    y de `/hq/salidas?origen=humahuaca&destino=sansalvadordejujuy&desde=15:00&fecha=2026-11-17`;
  - la prueba con el dataset corrupto;
  - los gaps.
- [ ] Ningún horario, parada o cobertura inventada o inferida por nombre.

## Fuera de alcance

- Las coordenadas (041).
- La UI que muestra pendientes y procedencia (040).
- La tabla de 80 paradas de la fuente (evidencia de auditoría hasta Q1).
- Llenar `cobertura.js` o `manuales.js`.
- Urbanos.
- Borrar la tabla `horario` o el seed.

## Consultas al titular (las envía Franco)

- **Q1.** ¿La autorización incluye las coordenadas y los tipos de servicio
  de las paradas que publica el sitio?
- **Q2.** `rapid_stops: [22, 23]` en 11 Rápidos: ¿son paradas adicionales o
  las únicas intermedias?
- **Q3.** «Local por Purmamarca», ¿entra al pueblo en los dos sentidos?
  (`hq-0595`; evidencia: los 65 registros 18→19)
- **Q4.** En servicios con destino final más allá de la referencia (Perico,
  Salta, La Ciénaga, Chalala, Puerta de Lipán, Hipólito Irigoyen), ¿se
  puede subir o bajar en la ciudad de referencia?
- **Q5.** ¿En qué localidades intermedias suben y bajan los Local y los
  Local por Purmamarca? (ej. `hq-0016` en Tilcara)
- **Q6.** ¿El destino final «Purmamarca» (12 registros) es el Pueblo?
- **Q7.** ¿Qué significa `destino_id` 19 en los registros con origen 18 y
  destino final hacia el sur?
