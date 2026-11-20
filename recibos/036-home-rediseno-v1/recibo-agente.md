===RECIBO===
hecho: Home reordenado según el prototipo aprobado: hero → zonas (collage) → banda
operativa → imperdibles → pausa fotográfica → footer. Eliminadas las secciones que
quedaban entre zonas y el cierre (movimientos, mapa interactivo + directorio,
hospedajes, guías). Antes: hero + 8 bloques en <main> (zonas, movements, mapa,
imperdibles, photo-quote, stays, guides, transport-band); después: hero + 4
bloques (zonas, transport-band, imperdibles, photo-quote). home.html: 379 → 203
líneas; home.css: 708 → 493 líneas (dead CSS de esas secciones removido).
La banda operativa (`section.transport-band`, fondo var(--verde), texto papel)
quedó cableada al endpoint real GET /api/transporte/proximos vía un
`getProximos(origen, destino, hora?)` NUEVO en `transporte.service.ts` (el home ya
no usa `TravesiaService` para esto; ese método sigue intacto para la página
/travesia). Cada servicio muestra hora de salida, línea, llegada estimada, fuente
y badge de confianza real (`confianza` del payload). Estado de error con copy
honesto literal ("No pudimos traer los próximos servicios — consultá vigencia en
la terminal") + botón Reintentar; estado vacío sin salidas honesto; nota de
vigencia literal bajo la lista. Copy literal del SPEC/prototipo verificado: "El
plan que respeta el reloj del colectivo", "Cada tramo se apoya en horarios
publicados...", "Próximos servicios · Terminal a Tilcara", CTA "Armá tu travesía
→" a /travesia, cita de la pausa fotográfica y nota de vigencia. Pillnav actualizado
al prototipo (Explorar | Zonas | Imperdibles | Travesía): se fueron los anchors
#mapa y #hospedajes que ya no existen.
Badges: set canónico definido en `frontend/src/styles.css` (global, para que lo
reuse el slice 037): `.badge` base + `.badge-publicado` (default), `.badge-estimado`,
`.badge-tiempo-real`, `.badge-local` — small-caps Archivo, borde fino
currentColor, sin relleno pesado; heredan color del contexto (sirven sobre papel
y sobre la banda verde). `etiquetaConfianza()` en home.ts mapea el valor del
payload a la etiqueta legible.
archivos: frontend/src/app/home/home.html, frontend/src/app/home/home.ts,
frontend/src/app/home/home.css, frontend/src/app/home/home.spec.ts,
frontend/src/app/transporte.service.ts,
frontend/src/app/transporte.service.spec.ts (nuevo), frontend/src/styles.css
(solo bloque de badges nuevas). `RespuestaProximos` se dejó en
`travesia/travesia.types.ts` (no se movió; transporte.service.ts lo importa de
ahí — moverlo hubiera obligado a tocar travesia.service.ts/travesia.ts fuera de
alcance sin ganancia). `travesia.types.ts` NO se tocó.
chequeos: `cd frontend && npm test -- --watch=false` → 14 archivos / 83 tests
VERDES (incluye home.spec.ts con 8 tests: orden DOM zonas<banda<imperdibles<pausa
vía compareDocumentPosition, banda con servicios mockeados + badge .badge-publicado
+ nota de vigencia, error honesto sin horarios inventados; y
transporte.service.spec.ts nuevo: URL con origen+destino, parsea servicios, hora
opcional). `npm run build` → OK (home chunk 34.30 kB). `git diff --check` → limpio.
`git diff --stat` → solo los 6 archivos del alcance (+ spec nuevo). Backend
`npm test` → 61/61 verdes en segunda corrida (primer run tuvo 1 fallo flaky en
health.test.js que pasa aislado y en el re-run; no toqué backend).
Endpoint real verificado con curl contra producción
(https://jujuy-go.vercel.app/api/transporte/proximos): `origen=terminal-jjs
&destino=tilcara` devuelve servicios reales con confianza 'publicado' y fuente
'horario-quebrada.netlify.app (...)'. El home llama con `hora=HH:MM` adicional
(hora actual America/Argentina/Jujuy) para que "próximos" sea verdad — el
endpoint la soporta como filtro opcional.
gaps: (1) DESVIACIÓN DEL SPEC A DECLARAR: el SPEC pide literal
`origen=sansalvadordejujuy`, pero ese slug NO existe en la API real — verificado
contra producción: responde 404 "Parada de origen no encontrada". El slug real de
la Terminal de Ómnibus SS.Jujuy en el dataset RN9 (backend/src/seed.js y
Supabase) es `terminal-jjs`. Usé `terminal-jjs` para que la banda muestre
servicios reales (condición de aprobación) en vez de quedar permanentemente en
estado de error. Si el juez exige el slug literal, la banda queda siempre en
error honesto. (2) Capturas 390×844 y 1440×900 NO generadas (sin tooling de
screenshots verificado en este entorno); el orden DOM sí está verificado por
test. (3) Backend local no se levantó para E2E (sin .env/DB en el worktree); la
verificación del endpoint se hizo contra producción con curl (documentada
arriba). (4) El footer ya era el del prototipo (vive en home.html, no es un
componente compartido) — no hizo falta tocarlo. (5) El componente yapa-mapa salió
del home pero sigue existiendo (lo usa lugar-detalle); la pillnav ya no lleva al
mapa. (6) git status muestra `specs/036-home-rediseno.spec.md` como modificado:
diff vacío (normalización EOL preexistente, no es cambio mío).
===FIN===
