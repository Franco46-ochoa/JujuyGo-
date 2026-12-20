# Slice 041 — Coordenadas de Terminal SSJ y Tilcara (evidencia ColeJuy)

> **REEMPLAZADO por el rediseño deployado (`07bbe14`) y rescatado en el gap vivo de coordenadas de paradas (`docs/agents/plan-orquestacion.md` §5 Fase 0.2, sujeto a Q1 en `PARTE.md`)** (Franco, 2026-12-20).
> No lanzar este slice.

**Depende de:** 039 (los dos tocan `seed.js` y `routes/transporte.js`; van
encadenados).

**Autorización:** Franco, 2026-11-15. Alcanza **solo** a estas dos paradas.
No se extiende a otras paradas ni a la tabla de 80 paradas de la fuente.

## Valores (dados por Franco)

| Parada (slug) | Actual | Nuevo |
|---|---|---|
| `terminal-jjs` | -24.2128, -65.2891 | **-24.2218, -65.2718** |
| `tilcara` | -23.5776, -65.3934 | **-23.5761, -65.3986** |

## Qué tiene que pasar

1. **Evidencia antes de editar.**
   - Consultar en modo solo lectura `GET /api/urbano/paradas-cercanas`
     (proxy ColeJuy) alrededor de cada coordenada nueva, y registrar en el
     recibo el id, el nombre y las coordenadas de la parada ColeJuy que la
     respalda, con la distancia en metros.
   - Si ColeJuy no tiene paradas en Tilcara (la red es urbana de SSJ), el
     recibo lo dice y la coordenada de Tilcara se aplica igual, porque es
     un valor dado por Franco, citado como tal.
   - Si para la Terminal la parada ColeJuy más cercana queda a más de
     150 m del valor nuevo, **parar y reportar**. No se edita.
2. **`backend/src/seed.js`, `PARADAS_RN9`:** solo `lat` y `lng` de esas dos
   entradas.
3. **`backend/src/routes/transporte.js`, `BASE_ORIGINS['terminal-jjs']`:**
   las mismas coordenadas.
4. **Migración `backend/migrations/005-coordenadas-terminal-tilcara.sql`**,
   idempotente: `UPDATE parada SET lat=…, lng=… WHERE slug IN (…) AND (lat
   <> … OR lng <> …)`, con un comentario que cita la autorización y la
   evidencia. **Se aplica solo en la base descartable del worktree.** En
   producción, en el paso de publicación y con la autorización de Franco.
5. **Tests que dependen de distancias** (`backend/test/como-llegar.test.js`:
   GPS dentro de 300 m y caminata de 0,5 km): se recalculan las entradas
   **relativas a la coordenada nueva**. No se aflojan las aserciones.
6. **Frontend:** los mocks de `como-llegar.spec.ts` no cambian (son
   fixtures). Se declara en el recibo.

## Alcance de archivos

- `backend/src/seed.js` (solo esas 4 cifras)
- `backend/src/routes/transporte.js` (solo `BASE_ORIGINS`)
- `backend/migrations/005-coordenadas-terminal-tilcara.sql` (nuevo)
- `backend/test/como-llegar.test.js` y `backend/test/transporte.test.js`
  (si alguno fija coordenadas)

**No tocar:**
- Otras paradas
- `horario-quebrada.js`
- Supabase y producción

## Tests exigidos

1. `PARADAS_RN9` tiene los dos valores nuevos y las otras 8 paradas quedan
   idénticas (snapshot).
2. Después de migrar la base descartable, `GET /api/transporte/paradas`
   devuelve las coordenadas nuevas.
3. GPS a 200 m de la Terminal nueva → `traslado_inicial: null`. GPS a
   ~500 m → caminata de 0,5 km.
4. La migración es idempotente: correrla dos veces da 0 filas la segunda
   vez.

## Criterios de aceptación

- [ ] Checks verdes contra una base del pool descartable (B-01). Sin pool,
      el guard del 039 hace fallar los tests 2–4 y el slice **no cierra**.
- [ ] Recibo con la evidencia ColeJuy (punto 1) y `git diff --stat`, que
      tiene que mostrar solo los archivos del alcance.
