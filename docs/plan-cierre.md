# Plan de cierre y entrega — JujuyGo

> Ola 0, preparada el 2026-11-15 para que la revise Franco. **No se lanzó
> ningún slice.** Master `7bc370b`.
> Complementa `PARTE.md` (estado) y `docs/estado.md` (histórico).

## 1. Entregables de la Ola 0

| Entregable | Archivo | Estado |
|---|---|---|
| Spec 039 corregido | `specs/039-fuente-horarios.spec.md` | listo para revisión |
| Spec 036 reescrito según la maqueta | `specs/036-home-rediseno.spec.md` | listo para revisión |
| Specs 040–046 | `specs/040-…` a `specs/046-…` | listos para revisión |
| `design.md` alineado a la maqueta | `docs/design.md` | editado (ver §6) |
| Inventario de imágenes | `docs/inventario-imagenes.md` | listo para revisión (verificación visual agregada) |
| Tabla de servicios del seed pendientes | `docs/servicios-seed-pendientes.md` | lista para que Franco complete 2 columnas |
| Specs 037 y 038 reemplazados | `specs/reemplazados/` (`git mv`, reversible) | movidos para que `./slices auto` no los lance |

## 2. Decisiones de Franco que aplica este plan (2026-11-15)

1. **A0** queda dentro del **040**, después del 039. No hay un puente de
   texto aparte.
2. **Tests con DB:** base descartable por worktree. Prohibido escribir en
   `jujuygo_test`, Supabase o producción. Si no se puede aislar, no se
   corren. Ver el bloqueo **B-01**.
3. **Coordenadas:** solo Terminal SSJ (-24.2218, -65.2718) y Tilcara
   (-23.5761, -65.3986), en el **041**.
4. **Datos manuales:** se conservan, con la procedencia distinguida. Hay
   cuatro clases: publicado en el dataset, dato manual verificado, llegada
   estimada y pendiente de verificación. Contrato en el 039.
5. **El Home sigue la maqueta.** `design.md` se corrigió solo donde había
   conflicto.
6. **Imperdibles y Guías se conservan.** La banda de horarios no se duplica
   con el buscador (D-08).
7. Foto del hero: **la consigue Franco**. Sin lupa ni «Yapas» en el nav
   mientras no tengan función o destino. **El footer queda sin redes
   sociales**: no hay cuentas oficiales de JujuyGo identificadas en el
   proyecto (confirmado en la segunda revisión).
8. **OpenStreetMap**, sin otro proveedor y sin simular terreno. Pueblo y
   Cruce de Purmamarca separados.
9. **Travesía v2 aprobada** como 044, con las siete condiciones escritas en
   su spec.
10. **Sección 6.1:** no existe en `docs/design.md`. Revisé los dos PDF
    «Análisis visual JujuyGo» de `Downloads` (con `pdftotext`) y no tienen
    una sección 6.1. No se le atribuye contenido.

### Segunda revisión (2026-11-15, «Cierre puntual de Ola 0»)

11. **DAG confirmado tal cual está en §4**: Ola 1 (039+042), Ola 2
    (040+046, después 041+043), Ola 3 (036+044 en paralelo), Ola 4 (045),
    Ola 5 (P2). Sin `./slices auto`; cada slice se lanza por id y solo con
    autorización.
12. **D-01:** los 18 servicios del seed sin equivalencia exacta quedaron
    tabulados en `docs/servicios-seed-pendientes.md` con las dos columnas
    para que Franco marque cuáles cargó/verificó manualmente y con qué
    evidencia. Los 5 con respaldo del dataset van identificados aparte.
    Nada se reclasificó como falso ni se modificó dato alguno.
13. **Verificación de imágenes:** las 10 fotos de `public/img/` se
    contrastaron con su página en Wikimedia Commons y con un clasificador
    visual local. `calilegua.jpg` **sí sirve para las Yungas** (selva con
    camino, 84%). `tilcara.jpg` y `salinas.jpg` quedan como «sujeto
    confirmado por Commons, requiere validación visual». El resto,
    confirmadas. Detalle en `docs/inventario-imagenes.md`.
14. **Hospedajes:** los seis tienen «No existe en el proyecto» en dirección,
    contacto y sitio web (la tabla no tiene columna de dirección y
    `contacto_url` está vacío). No se inventó ningún dato. Ver tabla en el
    inventario.

## 3. Correcciones pedidas (A–D)

**A. Números del piloto.** Recontados del dataset. Cada número es un
**registro** del dataset (una salida programada), en día hábil (martes
2026-11-17, frecuencias 1 y 2).
- Pueblo→Humahuaca: **19 registros** en total. 16 corren en día hábil, de
  los cuales **14 están confirmados** y **2 pendientes** (`hq-0527` y
  `hq-0551`, destino final Hipólito Irigoyen).
- El error anterior: los 3 que se contaban como «pendientes» eran en
  realidad los **excluidos por día** (f3: `hq-0513`, `hq-0530`,
  `hq-0545`).
- El juego completo y único de cifras está en el 039.
- Conciliación seed↔dataset: **5 de 14** idas con equivalente exacto
  (empresa + hora + destino). La cifra «7/14» salía de no exigir el destino.
  **0 de 9** vueltas: el seed tiene 9 vueltas, no 7.

**B. Las dos salidas de las 07:00.** El 07:00 que muestra el Home es
`rn9-ida-0700`: Panamericano →Humahuaca, en el seed, sin equivalente en el
dataset. `hq-0023` es **otro registro**: Evelia →Tilcara, «Local por
Purmamarca», lunes a viernes. El 039 los trata como dos entradas distintas
(test 9).

**C. Pendientes.** `hq-0595` sigue pendiente de Q3 y `hq-0761` de Q4;
`hq-0758` está confirmado. La tabla de 80 paradas (F4) es evidencia de
auditoría: no entra al catálogo ni completa recorridos.

**D. Dependencias.** Ver §4.
- El **046** sigue dependiendo del 039. Se adelanta a la Ola 2 (corre junto
  al 040) porque es solo backend y el 040 es solo frontend: no comparten
  archivos.
- El **043** mantiene la dependencia del 039, por el contrato de Pueblo con
  coordenadas `null`.
- El **036** pasó a depender de 040, 042 y 043. El 040 le da el `?origen=`
  de Cómo llegar; el 042, el header; el 043, el mapa.
- Ningún slice arranca sin que todas sus dependencias tengan CIERRA y estén
  mergeadas.

## 4. DAG definitivo

`./slices dag` ya lo verificó así:

```
Ola 1   039-fuente-horarios        ← nada
        042-header-marca-movil     ← nada   (sin archivos compartidos con 039; ver B-01)
Ola 2   040-transporte-honesto     ← 039, 042   (comparte travesia.html y como-llegar.html con 042)
        046-validador-cierre       ← 039        (solo backend: validar.js)
        041-coordenadas            ← 039        (seed.js y transporte.js, que también toca 039)
        043-mapa-home              ← 039        (contrato de Pueblo con coordenadas null)
        → MAX_PARALELO=2: primero 040 + 046, después 041 + 043
Ola 3   036-home-rediseno          ← 040, 042, 043   (+ el inventario aprobado)
        044-travesia-v2            ← 040, 046        (sin archivos compartidos con 036)
Ola 4   045-yapas-inline           ← 044
Ola 5   P2 (sin spec todavía): criterio de Imperdibles (C2), fotos de relleno
        (D-11), incorporar las fotos que lleguen, favicon y OG, fuentes y LCP,
        etiquetas del mapa (C4), role=listitem (deuda del 29)
Cierre  code-review-en-loop → kero-audit (1440/768/390/360) → qa-con-video
        → PARTE.md y estado.md → push único (lo autoriza Franco) → deploy
```

Archivos compartidos, todos en cadena y ninguno en paralelo:
- `home.html`: 042 → 040 (solo la banda) → 036
- `travesia.*`: 039 (solo el modelo) → 042 (header) → 040 → 044 → 045
- `como-llegar.*`: 042 → 040
- `seed.js` y `transporte.js`: 039 → 041

Flujo de cada slice: spec → worker aislado → recibo → `./slices verificar
<id>` → juez Devin (subagente con contexto fresco, `juez.txt`) → **revisión
del diff por Franco** → merge solo con su autorización.

**No usar `./slices auto`** hasta resolver D-10, porque el 036 viejo figura
como «nocerro» y `auto` relanzaría sobre ese worktree. Se lanza por id:
`./slices lanzar <id>`.

## 5. Bloqueos y decisiones que necesitan a Franco

### Bloqueos

- **B-01 — DB aislada, sin `CREATEDB` (revisado el 2026-11-15; no se
  ejecutó nada).**

  **Estado verificado** (solo lectura sobre `pg_roles` y `pg_database`):
  - Roles: `jujuygo` (sin superusuario, sin `CREATEDB`, sin `CREATEROLE`) y
    `postgres` (superusuario).
  - Bases: `jujuygo` y `jujuygo_test`, las dos del rol `jujuygo`.

  **Riesgos encontrados:**
  1. `backend/src/db.js` y tres tests (`como-llegar`, `hospedaje`,
     `transporte`) tienen un fallback fijo a
     `postgres://jujuygo:jujuygo@localhost:5432/jujuygo_test`. El worktree
     del 036 no tenía `backend/.env` y su recibo informa 61/61 tests de
     backend en verde: **esa verificación escribió en `jujuygo_test` por el
     fallback.**
  2. `.worktreeinclude` copia `backend/.env` a los worktrees. Ese archivo
     tiene `DATABASE_URL` (dev), `DATABASE_URL_TEST` (compartida) y
     **`DATABASE_URL_PROD` (Supabase)**.

  **Alternativa propuesta: pool fijo creado una sola vez por un
  administrador, SIN tocar las bases compartidas** (corregido tras la
  revisión de Franco del 2026-11-15: se eliminó el `REVOKE CONNECT`).
  - **Por qué no hay REVOKE.** Inspección de solo lectura:
    - Roles con login: solo `jujuygo` y `postgres`. `jujuygo_wt` todavía
      no existe.
    - `datacl` es NULL en `jujuygo`, `jujuygo_test` y `postgres` (default:
      CONNECT de PUBLIC).
    - `jujuygo` es dueño de ambas bases (CONNECT+CREATE implícitos) y
      `postgres` es superusuario: revocar CONNECT a PUBLIC no los afecta,
      pero **tampoco protege de la amenaza real**: el fallback histórico
      de `db.js` autentica como `jujuygo` (el dueño), así que ninguna
    - restricción de ACL sobre PUBLIC lo frena. La protección efectiva es:
      `.env` mínimo por worktree + guard de `CHECKS` + el guard del 039
      que elimina los fallbacks. Revocar sería un cambio global sobre
      bases compartidas sin beneficio demostrable.
  - **Setup.** Lo corre Franco en su terminal, como `postgres`. La
    contraseña la tipea él y no pasa por ningún agente. SQL listo en
    `C:\Users\Elect\Downloads\setup-pool-tests.sql` (password rotada el
    2026-11-15; vive también en `backend/.env` raíz como
    `JUJUYGO_WT_PASSWORD`, archivo ignorado por git):

    ```sql
    -- rol de pruebas nuevo, sin capacidades extra
    CREATE ROLE jujuygo_wt LOGIN PASSWORD '…' NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
    -- pool: 4 bases (MAX_PARALELO=2, más margen)
    CREATE DATABASE jujuygo_test_wt_01 OWNER jujuygo_wt;   -- … _02, _03, _04
    -- en cada base del pool, la marca que exige el guard (dueño postgres: los tests no la pueden borrar)
    \c jujuygo_test_wt_01
    CREATE SCHEMA descartable AUTHORIZATION postgres;
    CREATE TABLE descartable.marca (ok boolean PRIMARY KEY);
    INSERT INTO descartable.marca VALUES (true);
    GRANT USAGE ON SCHEMA descartable TO jujuygo_wt;
    GRANT SELECT ON descartable.marca TO jujuygo_wt;
    -- (repetir el bloque \c + schema en _02, _03 y _04)
    ```
  - **Qué puede hacer `jujuygo_wt`:** es dueño de su base, así que puede
    vaciarla (`DROP SCHEMA public CASCADE; CREATE SCHEMA public;`) y migrar.
    No puede crear bases ni roles. Sobre las compartidas: no tiene
    credenciales (el `.env` del worktree solo lleva la del pool) y el guard
    de `CHECKS` impide correr tests con otra URL; la marca `descartable`
    no la puede borrar (el schema es de `postgres`).
  - **Por worktree** (`PREPARAR` en `slices.conf` y `orca.yaml`, a aprobar):
    1. Asignar el primer número libre del pool con un lock
       `.slices/db-pool/NN.lock` que contiene el id del slice.
    2. Vaciar esa base.
    3. **Escribir un `backend/.env` mínimo**, con solo `PORT` y
       `DATABASE_URL_TEST=postgres://jujuygo_wt:…@localhost:5432/jujuygo_test_wt_NN`.
       La contraseña sale de una variable del `.env` raíz que carga Franco.
    4. Sacar `backend/.env` de `.worktreeinclude`, para que ningún worktree
       reciba `DATABASE_URL` ni `DATABASE_URL_PROD`.
    5. El lock se libera al mergear o descartar el slice (paso manual,
       documentado).
  - **Pre-chequeo en `CHECKS`** (a aprobar). Protege también el código de
    antes del 039, que todavía tiene los fallbacks:

    ```
    "tests-back::test ! -d backend || (grep -Eq '^DATABASE_URL_TEST=postgres://jujuygo_wt:[^@]+@(localhost|127\.0\.0\.1)(:5432)?/jujuygo_test_wt_[0-9]{2}$' backend/.env && ! grep -Eq '^DATABASE_URL(_PROD)?=' backend/.env && cd backend && npm test)"
    ```

    Si el `.env` del worktree no apunta al pool, o trae `DATABASE_URL` o
    `DATABASE_URL_PROD`, **el check falla y los tests no corren.**
  - **Guard del 039** (lista de permitidas: usuario, host, patrón de nombre
    y `descartable.marca`). Si no se cumple, lanza un error; no saltea en
    silencio.
  - **Tres capas:**
    - el pre-chequeo frena antes de correr;
    - el `.env` mínimo hace que ningún test reciba credenciales de las
      bases compartidas ni de producción;
    - el guard del 039 exige rol, host, nombre de base y la marca
      `descartable`, y falla en vez de saltear en silencio.
    - (No hay cuarta capa por ACL: ver «Por qué no hay REVOKE» arriba.)

  **Si no se arma el pool:** no se corre ningún test de backend. El 039 se
  puede implementar, pero **no cierra**, y la Ola 1 no se lanza.
- **B-02 — Q1–Q7 al titular** (las envía Franco). Mientras no lleguen
  respuestas:
  - SSJ→Purmamarca Pueblo tiene **0 servicios confirmados** (10 pendientes).
    Cómo llegar al Cerro de los Siete Colores, el lugar más conocido, va a
    mostrar «No hay un servicio confirmado» con sus pendientes.
  - Tilcara→Pueblo tiene 0 confirmados: el día 2 del piloto no cierra.
  - Es el comportamiento correcto según las reglas, pero **afecta el
    producto**. Q4 y Q6 son las más urgentes.

### Decisiones

| # | Qué decidir | Recomendación |
|---|---|---|
| D-01 | **Cuáles son los datos manuales verificados.** No encontré en el código ninguna entrada que se pueda probar como manual. Que un worker haya cargado el 05:30 en el slice 04 solo muestra que su procedencia actual es el seed; **no** prueba que sea un dato verificado (precisión del revisor). Se conserva como `seed-sin-conciliar` y no se presenta como horario respaldado. Si hay una verificación externa de ese servicio u otro (horario, empresa, origen, destino, frecuencia y evidencia), se documenta y entra en `manuales.js` | Listarlos antes del 040 |
| D-02 | Los servicios del seed sin conciliar (18) se muestran en el bloque plegado «pendientes de verificación», solo con la salida en cabecera | Sí (así está escrito el 039) |
| D-03 | B-01: **sin `ALTER ROLE` y sin `REVOKE`**. Pool `jujuygo_test_wt_01..04` creado por `postgres`, rol `jujuygo_wt`, `.env` mínimo por worktree y pre-chequeo en `CHECKS` (ver B-01). SQL corregido en `Downloads/setup-pool-tests.sql`, pendiente de ejecución por Franco | Aprobar el SQL y los cambios de `slices.conf` y `.worktreeinclude` |
| D-04 | **Hash: se mantiene `d4c832b4…`.** Es reproducible: SHA-256 de `JSON.stringify` con claves ordenadas de forma recursiva, sobre el `default export` completo. Da el mismo valor con LF y con CRLF. Mi «no reproducible» anterior estaba mal: había probado sin ordenar las claves (`bfbfb7a2…`) y sobre los bytes del archivo (`fc0d9518…`). Detalle y comando en el 039 | Aceptar `d4c832b4…` |
| D-05 | Enviar Q1–Q7 (están en el 039) | Ya; Q4 y Q6 primero |
| D-06 | Texto de `<title>` y `meta description` (en el 042) | Revisar el copy |
| D-07 | Yapa destacada: **Pucará de Tilcara**. La ficha está **completa**; lo verifiqué con un GET de solo lectura a la API pública: nombre, zona, localidad, coordenadas, altitud 2500 m, descripción, cómo llegar, mejor época y nota. La foto `tilcara.jpg` es del Pucará (CREDITS: «Pucará de Tilcara, Argentina 01») y el WebP responde 200. Rotación propuesta: una constante editorial `{ slug, desde, hasta }` que cambia Franco a mano. «De la semana» solo si se compromete a rotarla; sin selección automática | Aprobar el lugar; la rotación, después |
| D-08 | La banda «Próximos servicios» sale del Home: el buscador lleva a Cómo llegar, que muestra los servicios con su clase. **Para no perder información**, el 040 (en Cómo llegar) tiene que cubrir lo que hoy da la banda: próximas salidas del tramo desde la hora actual, con su clase. Va como condición en el 036 y el 040 | Sí, con esa condición |
| D-09 | Copiar la maqueta a `docs/mockups/maqueta-descubri-jujuy.png` | Sí |
| D-10 | **No se borra** el worktree del 036 viejo. Revisión hecha:<br>• rama `slice-036-home-rediseno`, **0 commits** propios; todo el trabajo está *staged* y sin commit en el worktree;<br>• 7 archivos de frontend (+233 / −600) y, sin trackear, dos capturas (1440 y 390, 18 MB) y el recibo;<br>• **copia de rescate** en `recibos/036-home-rediseno-v1/` (`cambios-frontend.patch`, 1088 líneas, que aplica limpio sobre master con `git apply --check`, y `recibo-agente.md`). Las capturas siguen solo en el worktree;<br>• para el 040 se rescatan `getProximos()` con su spec de 70 líneas, el bloque de badges y el patrón de test de orden con `compareDocumentPosition`. El resto (reestructura de `home.*`) se descarta | Mantenerlo hasta que el 040 y el 036 nuevo estén mergeados |
| D-17 | «Cómo llegar» en el nav en lugar de «Yapas» | **Aprobado** por el revisor |
| D-18 | Si falla la fuente: 200 con datos manuales y pendientes, nunca convertidos en confirmados | **Aprobado** por el revisor. El 039 (test 1) y el 046 (test 6) lo cubren |
| D-11 | En 9 detalles de lugar se ve una foto de otro sitio (relleno de la migración 004). ¿Pie «Foto ilustrativa de la región» o sin hero hasta tener la foto? | Pie, en un slice P1 |
| D-12 | Aprobar los cambios de `design.md` (marca JujuyGo y patrones del Home) | Revisar el diff |
| D-15 | Migración `005` de coordenadas en producción: se aplica en el paso de publicación | Con autorización en ese paso |
| D-16 | Recursos gráficos G-01 a G-07 (SVG en código) del inventario | Aprobar junto con el inventario |

### Contradicciones encontradas (resueltas o declaradas)

- **Cifras del piloto y del seed:** corregidas (§3 A).
- **Hash `d4c832b4`:** reproducido y documentado. Se mantiene (D-04).
- **Registros 18→19 (65):** origen Cruce y referencia Pueblo, con destinos
  finales en los dos sentidos. Quedan como Q7; no se interpretan.
- **«Rápido por Maimará» (3 registros):** el nombre sugiere una parada en
  Maimará. No se infiere nada (Q5).
- **`design.md` dice «sin login en MVP»** y la app tiene login con Google.
  No choca con la maqueta, así que no se tocó. Queda anotado.
- **Llegadas «publicadas» del seed:** por ejemplo Tilcara 07:05 =
  05:30 + 95 min. Es una suma etiquetada como publicada. Es una
  inconsistencia demostrable: el 039 deja de presentarla. El dato no se
  borra.

## 6. Cambios en `docs/design.md` (solo los que chocaban con la maqueta)

- Título e identidad: marca **JujuyGo**. Las yapas son un feature, no la
  identidad. Los identificadores `yapa*` no se renombran.
- Para la composición del Home manda la maqueta.
- Excepción a «cards iguales en grilla»: las cuatro regiones del Home.
- Patrones del Home: hero alineado a la izquierda con buscador; regiones de
  cuatro tarjetas; mapa OSM con leyenda; ornamentos SVG; footer con destinos
  reales y créditos.
- Sin cambios en tokens, tipografía, IA, la capa de verdad ni el modelo de
  interacción.

## 7. Revisión del worktree del 036 viejo (`.slices/036-home-rediseno`)

- Checks verdes, **sin juez**: no está aprobado.
- **Se descarta** la reestructura de `home.*`: seguía el prototipo viejo,
  sacaba el mapa, los hospedajes y las guías, y la banda salía del seed.
- **Queda como referencia para el 040:** `getProximos()` con su spec y el
  bloque de badges, que hay que rehacer para cuatro clases.
- El borrado necesita autorización (D-10).

## 8. Asignación propuesta

- Workers: Copilot vía Orca (`MAX_PARALELO=2`).
- Juez: subagente Devin con contexto fresco.
- Devin coordina y verifica; no juzga su propio trabajo.
- Por la cuota, no se corren dos slices de UI pesados en paralelo (036 y
  044 pueden ir en serie si hace falta).

## 9. Pasos para integrar y publicar (después de las olas)

1. Todos los slices de P0 y P1 con CIERRA, diff revisado y merge autorizado.
2. `code-review-en-loop` sobre el diff total.
3. `kero-audit` en las 5 rutas, en 4 anchos.
4. `qa-con-video` del buscador, Cómo llegar, la travesía piloto y el menú
   móvil.
5. Suites en base descartable.
6. Actualizar `PARTE.md` y `docs/estado.md`.
7. **Push único**, con autorización.
8. Deploy en Vercel del backend y del frontend, y migración 005 en
   Supabase, también con autorización.
9. Verificación en producción: 0 errores de consola, 0 requests ≥400, y
   los cuatro badges vistos en datos reales.

## 10. Estado de la revisión (2026-11-15, segunda vuelta)

Veredicto del revisor: **Ola 0 preparada, no aprobada.**

Mientras no termine la revisión, no se hacen commits, no se conceden
permisos, no se borran worktrees y no se inicia la Ola 1.

Lo que se cambió en esta vuelta:
- El hash quedó documentado y se mantiene `d4c832b4…`.
- B-01 se rehízo sin `ALTER ROLE`, como pool administrado. El guard pasó a
  lista de permitidas y frena en vez de saltear.
- El 036 viejo tiene una copia de rescate y no se borra.
- La ficha del Pucará quedó verificada.
- D-08 lleva su condición.
- D-17 y D-18 quedaron aprobados.

## 11. Confirmaciones

- No se lanzó ningún worker ni slice.
- No hubo merge, push ni deploy.
- No se modificó producción ni Supabase.
- No se escribió en ninguna base: solo consultas de lectura a `pg_roles` y
  `pg_database`. No se ejecutó `ALTER ROLE` ni el SQL del pool.
- Contra producción, solo un GET público de lectura
  (`/api/lugares/pucara-de-tilcara` y un WebP).
- No se borró ningún worktree. Se creó la copia de rescate
  `recibos/036-home-rediseno-v1/`.
- No se descargó, generó ni incorporó ninguna imagen.
- Archivos tocados en la Ola 0 (sin commit):
  - specs 036 y 039, y specs nuevos 040–046
  - 037 y 038 movidos a `specs/reemplazados/` con un aviso de reemplazo
  - `docs/design.md`
  - `docs/inventario-imagenes.md`, `docs/servicios-seed-pendientes.md` y
    este archivo
  - en la segunda revisión (2026-11-15): `docs/inventario-imagenes.md`
    (verificación de las 10 fotos, columnas de hospedajes, totales) y
    `docs/servicios-seed-pendientes.md` (nuevo); este archivo
  - además seguían modificados, de antes: `PARTE.md` y la versión anterior
    del spec 036
