# Recibo — slice 056 cobertura-interior

Ejecutor: Devin (SWE-2 Flash Max). Sin commits ni cambios de rama
(los maneja `./slices`). Spec: `specs/056-cobertura-interior.spec.md`.

## Qué se hizo

Se cargó la extracción autorizada del Terminal de Ómnibus de SS.Jujuy
(802 servicios transcritos, `docs/investigacion/terminal-horarios/`) como
**segunda fuente de horarios** del backend, y los 708 candidatos de
parada intermedia como **cobertura confirmada** del dataset de Quebrada.

### Piezas nuevas

- `backend/src/data/terminal-horarios.json` — generado por
  `docs/investigacion/terminal-horarios/normalizar-servicios.py` desde
  `extractos/*.json` + `paradas-geocodificadas.json` + `_calidad.json`.
  **738 servicios** (no 802: se excluyó `linea-60-jujuy-la-mendieta`,
  duplicado verificado de `san-jose-s-a-15-60`), **151 paradas**
  (114 con coordenadas), `meta.sha256` del archivo serializado.
- `backend/src/transporte/terminal.js` — `createFuenteTerminal()`:
  `resolver` (slug `term-`, sin prefijo, nombre, alias, slugs RN9 y de
  ciudad del dataset), `servicios` (A→B por orden de recorrido, rol
  `llega` no se puede subir; filtro por regla de días; `publicado` vs
  `estimada` según `frac_grilla72`; pendientes `dias-no-verificados` /
  `horario-no-disponible`), `paradas`, `estado`. Validación de
  estructura + sha256 al cargar; si falla, la fuente no sirve y el
  dataset sigue igual.
- `backend/src/transporte/cobertura.js` — 708 entradas
  `{ horario: 'hq-XXXX', parada: <ciudad_id> }` generadas desde
  `candidatos-intermedias-v2.json` (matching terminal↔dataset a nivel
  leg, tolerancia ±10 min).
- `backend/test/terminal.test.js` — 16 tests nuevos.

### Integración

- `fuente.js`: `servicios()` resuelve en dos espacios — ambos RN9 →
  dataset intacto; ambos terminal → fuente terminal
  (`fuente.terminal: true`); mixto → `nota: 'sin-servicio-directo'`.
  `estado()` expone `terminal: { ok, version, generado_en, servicios,
  paradas, con_coordenadas }` (visible en `/transporte/fuente`).
- `routes/transporte.js`: `/proximos` acepta paradas `term-*` (404 si
  no existe en ningún espacio; `direccion: null` cuando no hay orden
  RN9). `/como-llegar`: tabla `TERMINAL_PARADAS_POR_LOCALIDAD`
  (localidad normalizada sin tildes → parada terminal, solo
  correspondencias verificadas) resuelve destinos interiores;
  Calilegua→`term-libertador-general-san-martin`, Caimancito→
  `term-caimancito`, Pozuelos→`term-rinconada`, etc. Origen también
  admite paradas terminal.
- Frontend: `procedencia: 'terminal'` en `como-llegar.types.ts`;
  badge «Publicado por el terminal» / «Horario estimado» en
  `transporte-presentacion.ts`; textos de motivo para
  `dias-no-verificados` y `horario-no-disponible`.

## Verificación con agente + ajustes aplicados

Agente verificador (web, 2026-11-30): ~38/46 empresas/páginas
confirmadas por fuentes independientes; líneas no verificables
(El Humahuqueño L87, López L80, Zoe L40, San José L3-A, Figueroa L50-A,
San Cayetano L9) quedan cubiertas por la honestidad del modelo
(horas `estimada`, días pendientes) — no se afirmaron como certeras.
Ajustes incorporados: dedupe línea 60, alias de slugs de ciudad del
dataset, normalización de tildes en localidades, hash reproducible
CRLF/LF.

## Tests corridos y resultado

- `cd backend && npm test` → **139/139 verde** (antes 9 fallos por
  expectativas de cobertura vacía; actualizadas a la nueva realidad:
  SSJ→Tilcara 6→23 confirmados, SSJ→Pueblo 0→17, Tilcara→Pueblo 0→19).
- `cd frontend && npx ng test --watch=false` → **166/166 verde**.
- Chequeos de `slices.conf` cubiertos por ambas suites.

## Qué NO quedó (gaps declarados)

- **Conexión mixta RN9↔terminal**: `sin-servicio-directo` — no hay
  itinerario por la Terminal todavía (T4).
- **Travesía/validador**: resuelve solo paradas RN9; los servicios
  terminal no cierran tramos del plan (T7, por diseño del spec).
- **37 paradas sin coordenadas** (`lat/lng: null`) — geocodificación
  pendiente; la UI debe tolerar paradas sin coords.
- **Colisión «La Ciénaga»**: dos localidades homónimas ~60 km aparte;
  quedó con coordenada de una de ellas y `coordenada_fuente` marcada —
  revisar en la próxima pasada de geocodificación.
- **Telemetría**: no existe GPS público para líneas interurbanas de
  Yungas/Puna (solo arbus.ar Valles, ya extraído aparte; Travil declara
  tracking pero no publica endpoint).
- **`paradas_tramo` vacío** en `/como-llegar` para destinos terminal
  (los puntos intermedios del recorrido terminal aún no se proyectan
  al mapa).
- Líneas no verificables del agente siguen cargadas con su calidad
  honesta; si se confirma que alguna no existe, se depura en
  `extractos/` y se regenera.
