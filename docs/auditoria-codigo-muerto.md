# Auditoría de código muerto — JujuyGo

Fecha: 2026-11-19 · Alcance: `frontend/`, `backend/`, raíz, `scripts/`, `pitch/`, `docs/`, `specs/`.

Se verificaron imports, rutas, endpoints consumidos y exports símbolo por símbolo.
Contexto: el checkout tiene trabajo sin commitear del rediseño (fase 3) y las reglas
del repo prohíben commits/cambios de rama; los borrados quedan como cambios sin
commitear para que `./slices` o el usuario los cierre.

## Hallazgos seguros (casi cero riesgo)

| Qué | Ruta | Motivo |
|---|---|---|
| Archivo vacío accidental | `nul` (raíz, untracked) | Creado por un redirect `2>nul` en Git Bash; 0 bytes, nadie lo referencia |
| Scaffold de slice 001 | `saluda.js`, `saluda.test.js` (raíz, trackeados) | Del slice de prueba inicial; el `package.json` raíz que el spec pedía ya no existe → el test ni siquiera corre. Solo los mencionan `specs/001` y `recibos/001` (historia, se conservan) |
| Función muerta | `tarifaGenerica` en `backend/src/hq.js` | Exportada pero nunca llamada: ni dentro de `hq.js`, ni en `routes/hq.js`, ni en tests (`hq.test.js` usa `tarifaPar` y `duracionEstimadaMinutos`, no esta) |
| Dependencia sin uso | `@angular/forms` en `frontend/package.json` | Cero imports de `@angular/forms`, `FormsModule`, `ReactiveFormsModule`, `ngModel`, `formGroup` en todo `src/`. La app usa signals + HttpClient |
| PNGs sueltos del pitch | `pitch/shots-{desktop,desktop-full,mobile,mobile-full}.png` (~6 MB, trackeados) | `index.html` y `guion-demo.md` solo usan `pitch/img/*`; `docs/estado.md` ya los marca como "pendientes de limpiar" |
| Auditorías repetidas | `pitch/audit/`, `pitch/audit2/`, `pitch/audit3/` (~22 MB, trackeados) | Tres corridas del mismo audit (home-1440/390 + report.json), sin referencias en ningún lado |
| Directorio vacío | `pitch/shots/` | Vacío; git ni lo trackea |
| Boilerplate | `frontend/README.md` | README genérico del Angular CLI, sin info del proyecto |

## Hallazgos que requieren decisión (no se tocan sin OK)

- **`frontend/audit-fase0/`** (14 MB, trackeado): screenshots + `report.json` de la
  auditoría fase 0. `estado.md` ya hizo limpieza parcial de artefactos de audit.
  ¿Evidencia a conservar o peso muerto?
- **`docs/mockups/`** (101 MB, untracked): materiales de trabajo del 047/selección
  de fotos — activo, no muerto. Si el volumen molesta, candidato a `.gitignore`
  más adelante, no a borrar.
- **Endpoints sin consumidor frontend**: `/api/hq/*` (4 endpoints: ciudades,
  empresas, salidas, meta) y `/api/urbano/paradas-cercanas`. Tienen tests y
  `PARTE.md` ya documenta que `/api/hq/salidas` no lo consume ninguna pantalla.
  Son superficie de API, no código muerto — ¿se quedan?
- **`pitch/img/home-1440.png`** (7,8 MB): sí se usa en `index.html`, pero es el
  asset más pesado del pitch. Se puede comprimir, no borrar.

## Verificado como NO muerto (para que conste)

- Todo `frontend/src/app/**`: cada componente/servicio/tipo tiene consumidor
  (rutas, imports o specs). Los exports "sin referencias externas" resultaron
  usados dentro de su archivo o solo por su spec (`leerCapas`,
  `haversineDistanceKm`, `fotoFallbackZona`, etc.) — exports innecesarios como
  mucho, no código muerto.
- Todo `backend/src/**` es alcanzable desde `index.js`/`migrate.js`/`seed.js`/tests.
  `llm.js` lo usa `routes/yapa-llm.js` (montado y consumido por
  `travesia.service.ts`).
- Dependencias: `express`, `pg`, `supertest`, `leaflet` + `@types/leaflet`,
  `@supabase/supabase-js`, `rxjs`, `tslib`, `jsdom` (lo requiere vitest),
  `prettier` (hay `.prettierrc`), `vitest`. Backend no tiene deps huérfanas.
- `scripts/` (untracked pero activo: `slices.conf` llama a `ejecutor-devin.sh` y
  `wt-db.sh`; `preparar-fotos-actividades.py` genera
  `fotos-actividades.data.ts`).
- `specs/reemplazados/`, `recibos/`, `docs/`, `supabase/migrations/`,
  `docker-compose.yml`, `db-setup.sql`, `backend/api/index.js` + `vercel.json` —
  infraestructura y registro del flujo de slices.

## Observaciones menores (no accionables como "muerto")

- `@types/leaflet` está en `dependencies` y debería estar en `devDependencies`
  (funciona igual, es orden).
- `transporteRouter` se monta dos veces en `index.js` (`/api` y raíz) — duplica
  paths `/transporte/x` y `/x`; parece intencional para dev local, no se tocó.
- `docs/adr/` está vacío y no existe `GLOSSARY.md` aunque `AGENTS.md` los
  referencia — inconsistencia de docs, no de código.

## Estado de aplicación (post-auditoría)

Aplicado el 2026-11-19, sin commitear:

- Borrados: `nul`, `saluda.js`, `saluda.test.js`, `pitch/shots-*.png` (4),
  `pitch/audit/`, `pitch/audit2/`, `pitch/audit3/`, `pitch/shots/` (vacío),
  `frontend/README.md`.
- Borrado también `frontend/audit-fase0/` (línea base de los slices 22–25, ya
  cerrados; queda en el historial de git).
- Editado: `backend/src/hq.js` — removida `tarifaGenerica`.
- Dependencia: `@angular/forms` desinstalada (`package.json` + `package-lock.json`).
- Se conservan a propósito: `docs/mockups/` (en uso), endpoints `/api/hq/*` y
  `/api/urbano/paradas-cercanas` (con tests; la fuente de horarios 039 sigue
  abierta) y `pitch/img/home-1440.png` (lo usa el pitch; se puede comprimir).

Verificación: backend `npm test` 71/71 · frontend `ng test` 106/106 (18 archivos)
· `ng build` OK (initial 293 kB).
