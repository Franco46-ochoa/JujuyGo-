# Plan de orquestación — JujuyGo

Fecha: 2026-12-20 · Estado: **aprobado por Franco con las 4 decisiones cerradas** (sección 2). La Fase 0 queda como checklist ejecutable para el agente que siga; las Fases 1–4 son el destino.

Este documento es autocontenido: quien lo ejecute no necesita la conversación que lo originó. Contexto mínimo: el repo ya tiene un orquestador completo — el script `slices` (SPEC → worktree → worker → verificación externa → juez → merge → `auto`), Orca para workers supervisados (`orca orchestration worker-start/send/check/reply/release`), y un ecosistema de skills en `~/.agents/skills/` (`start`, `orquestar-slices`, `orchestration`, `orca-cli`, `grilling`, `to-tickets`, `kero-orchestrate`, etc.). El plan **no reescribe el orquestador**: corrige la operación y cubre los huecos.

## 1. Diagnóstico (por qué este plan)

Lo que está bien y se conserva: SPEC como contrato, worktree por slice, checks re-corridos por fuera, "listo sin recibo verde no es listo", DAG por `**Depende de:**`, `auto` re-entrante con reintentos por motivo y escalado, Orca con buzón y heartbeats.

Los problemas reales (todos operativos):

1. **056 hecho pero sin commitear**: +929 líneas en `master` (`backend/src/transporte/terminal.js`, `cobertura.js` con 708 entradas, `data/terminal-horarios.json`, tests), recibo escrito, tests reportados verdes (backend 139/139, frontend 166/166) — nunca pasó por `verificar`/`mergear`. `./slices estado` lo muestra "sin lanzar".
2. **Specs podridos**: ~15 specs "sin lanzar" (036, 040–055) pero el rediseño de maquetas ya se implementó directo en `master` y está deployado (`07bbe14`). El DAG no refleja la realidad.
3. **El juez es manual**: `JUEZ="devin"` exige que el coordinador spawnee un subagente, escriba `juez.txt` y re-corra `verificar` en cada slice. Es el cuello de botella.
4. **Sin failover de agentes ni config a la realidad**: `AGENTE_ORCA="copilot"` pero Copilot está sin cuota desde 2026-11-14; `MAX_PARALELO=2` quedó chico.
5. **Windows**: `LANZADOR=local` corre en foreground (no hay `setsid`); `LANZADOR=orca` no tiene tope propio más que `MAX_PARALELO` dentro de `auto`.
6. **Docs desactualizados**: `orquestacion.md` no refleja que Devin CLI es hoy el ejecutor local real (`scripts/ejecutor-devin.sh`) ni el estado real de cuotas.

## 2. Decisiones cerradas (Franco, 2026-12-20)

1. **056 → commit directo en `master`.** Ya tiene tests verdes y recibo; no se reconstruye en worktree.
2. **Specs 036 y 040–055 → `specs/reemplazados/`** una vez verificado que ningún requisito suelto quede fuera del rediseño deployado. Lo que quede suelto y accionable se convierte en spec nuevo; lo que depende de Franco queda en `PARTE.md`.
3. **Juez → `JUEZ_CMD` como cadena con fallback cross-vendor**: base inmediata `devin --print` headless (contexto fresco con SPEC + diff + recibo), diseñada para encadenar `claude -p` / `agent -p` (Cursor/Grok) → `devin --print`. Independencia de modelo sin bloquearse esperando `agy`.
4. **`MAX_PARALELO=3`**: tope en 3 para no saturar disco/RAM en Windows al correr tests en paralelo, aprovechando cuotas activas en Devin Pro, Cursor/Grok, Claude y Antigravity.

## 3. Mapa de agentes (verificado en máquina el 2026-12-20)

| Agente | Rol posible | Binario verificado (2026-12-20) | Estado operativo |
|---|---|---|---|
| Devin CLI | Ejecutor local (`ejecutor-devin.sh`, `swe-2-high`), coordinador, juez base (`devin --print`) | `/c/Users/Elect/AppData/Local/devin/cli/bin/devin` (`3000.11.234`) | Operativo · cuota Devin Pro activa |
| Antigravity (`--agent antigravity`, CLI `agy`) | Worker Orca; modelos `gemini-3.8-flash-*`, `claude-sonnet-4-6`, `claude-opus-4-6-thinking`, `gpt-oss-120b-medium` | `/c/Users/Elect/AppData/Local/agy/bin/agy` (`1.5.6`) | Operativo · cuota activa |
| Cursor (`--agent cursor` → `cursor-agent` / `agent`) | Worker Orca y juez cross-vendor (`agent -p` / `cursor-agent --print`, incluye modelos Grok) | `C:/Users/Elect/AppData/Local/cursor-agent/agent.cmd` y `cursor-agent.cmd` (`2026.12.15-99da7c2`, fuera de `PATH` de Git Bash: invocar con ruta completa o agregar al `PATH`) | Operativo · cuota activa |
| Claude (`claude -p`) | Juez primario en `JUEZ_CMD` / worker | `/c/Users/Elect/.local/bin/claude` (`2.1.172`) | Binario operativo · cuota activa (print mode primero en cadena con fallback a `agent -p` → `devin --print`) |
| Grok CLI standalone (`grok`) | — | No instalado como binario suelto (`grok: NO INSTALADO`) | Se consume vía Cursor (`cursor-agent` / `agent`) |
| Copilot (`--agent copilot`, `copilot -p`) | Worker Orca de reserva | `/c/Users/Elect/AppData/Roaming/npm/copilot` (`1.0.112`) | Instalado · reserva sujeta a cuota |
| Kimi (`kimi`) | Tareas mínimas | `/c/Users/Elect/.kimi-code/bin/kimi` (`2.5.1`) | Instalado · pausado (sin Kimi Code) |
| Orca (`orca`) | Supervisor de workers/worktrees | `/c/Users/Elect/AppData/Local/Programs/orca/resources/bin/orca` (`1.4.314`) | Operativo |
| Gemini CLI | — | — | Muerto (OAuth individual cerrado) |

Regla de la casa (ya vigente en la skill): **si un ejecutor se queda sin cuota, se cambia de modelo solo ante error de cuota; cualquier otro error se reporta.**

## 4. Flujo objetivo

```
pedido → start (ruta: directo u orquestar; grill si difuso)
  ├─ directo → trabajo en master + tests verdes + PARTE.md + commit limpio
  └─ orquestar → grilling/to-tickets → specs con alcance+deps+tests
       → ./slices dag → Franco aprueba el DAG
       → ./slices auto (background, re-entrante)
            workers: cadena de agentes con failover por cuota
              (antigravity → cursor → copilot → devin-local)
            worker_done → ./slices verificar
              checks (npm test back/front) + JUEZ_CMD (cadena cross-vendor)
            CIERRA → mergear (auto) · NO CIERRA → reintento con motivo ×3
              → ESCALADO → humano
       → todo mergeado → code-review-en-loop → qa-con-video → push (Franco)
```

## 5. Fases

### Fase 0 — Realidad primero (EJECUTADA el 2026-12-20)

Resultado de la auditoría cruzada (`036` y `040–055` contra `master`) y cierre de `056`:

- **056 (`056-cobertura-interior.spec.md`)**: commiteado directo en `master` (`feat:` código+tests + `docs:` estado/evidencia) con backend **139/139** y frontend **166/166** en verde, marcado `**Mergeado:**` al inicio de línea.
- **Specs movidos a `specs/reemplazados/` con encabezado `> **REEMPLAZADO por ...**`**:
  - `036-home-rediseno`: reemplazado por `049-home-maqueta` y Home R5 deployado (`07bbe14`).
  - `040-transporte-honesto`: absorbido en `transporte-presentacion.ts` (4 clases + `terminal` en 056), `como-llegar` y `travesia`.
  - `041-coordenadas-terminal-tilcara`: archivado en `reemplazados/`; las dos coordenadas propuestas (`terminal-jjs` `-24.2218, -65.2718` y `tilcara` `-23.5761, -65.3986`) **no** se aplicaron en `seed.js` porque `PARTE.md` (§«Lo que no se toca») congela coordenadas de paradas hasta respuesta de Q1 del titular, y la numeración de migración `005` fue ocupada por `005-valles-ampliacion.sql`. Queda rescatado dentro del **Gap vivo #4** (coordenadas de paradas).
  - `043-mapa-home`: absorbido en `yapa-mapa` (`paradas`, `conexion`, `paradasParaMapa`, `ordenConexion`, leyenda y atribución OSM) y `/mapas`.
  - `044-travesia-v2`: absorbido en `travesia.v2.ts`, `travesia.html` y `travesia-v2.css` (consolidado con `055`; en móvil usa layout apilado día/timeline → mapa según `055`).
  - `045-yapas-inline`: absorbido en `travesia.yapas.ts` (sin frase genérica «sale de los horarios reales», justificación por servicio/margen y tarjeta dentro del día activo en `travesia.html:247-258`). Nota menor: mantiene `<aside class="yapa-card">` al inicio del día en lugar de intercalarse por `hora_sugerida` entre eventos.
  - `046-validador-cierre`: absorbido completo en `backend/src/itinerario/validar.js` (`sin-regreso`, `dia-vacio`, `condicional`, `fuente-no-disponible`, `eventos-superpuestos` sin avanzar `paradaActual`, `termina_en`).
  - `047-fotos-actividades`: absorbido completo (`scripts/preparar-fotos-actividades.py`, `frontend/public/img/actividades/*`, `fotos-actividades/*` en `/explorar#fotos`).
  - `048-maquetas-siete-pantallas` y `049`–`055` (`home`, `explorar`, `zonas`, `mapas`, `imperdibles`, `dormir`, `travesia`): absorbidos por la arquitectura `docs/maquetas-2026-11/fase-1/` y el rediseño integral de las 7 pantallas deployado en `07bbe14`.
- **Los 5 gaps vivos que quedan tras `056` y la auditoría `040–055`**:
  1. **`T4` — Conexión mixta RN9↔terminal**: hoy devuelve `sin-servicio-directo` cuando un extremo es RN9-only y el otro terminal-only (falta itinerario con transbordo en Terminal SS.Jujuy).
  2. **`T7` — Travesía/validador con fuente terminal**: `validar.js` resuelve solo paradas RN9; los servicios del terminal aún no cierran tramos del plan.
  3. **`paradas_tramo` vacío en `/como-llegar`**: para destinos resueltos por la fuente terminal, los puntos intermedios del recorrido aún no se proyectan al mapa.
  4. **37 paradas del terminal sin coordenadas (`lat/lng: null`) + coordenadas RN9 de Terminal/Tilcara (`041`, sujetas a Q1)**: geocodificación pendiente de las 37 localidades y aplicación de coordenadas RN9 cuando se destrabe Q1 (migración `006+`).
  5. **Colisión «La Ciénaga»**: dos localidades homónimas a ~60 km en los anexos del terminal; revisar y desambiguar en la próxima pasada de geocodificación.

#### Registro del checklist ejecutado (referencia)

#### 0.1 Commitear el slice 056 (decisión 1)

El trabajo está en el working tree de `master`, sin commitear. Es la excepción autorizada por Franco al "no commitear" de las reglas de slices: este slice se hizo directo en el checkout por decisión previa y Franco aprobó el commit directo el 2026-12-20.

```bash
cd C:/Users/Elect/orca/projects/JujuyGo

# a) Verificar tests ANTES de commitear (esperado: backend 139/139, frontend 166/166)
cd backend && npm test && cd ..
cd frontend && npm test -- --watch=false && cd ..

# b) Borrar el artefacto "nul" (archivo de 0 bytes, residuo de Windows; NO commitear)
rm -f nul
```

c) Marcar el spec como mergeado — `estado_de` en `slices` detecta mergeado por `git log --grep="merge slice <id>"` **o** por una línea que empiece con `**Mergeado:**` en el spec. Agregar en `specs/056-cobertura-interior.spec.md`, después de la línea `**Depende de:**`:

```markdown
**Mergeado:** 2026-12-20 — commit directo en master autorizado por Franco
(tests backend 139/139 + frontend 166/166 verdes; recibo en
`recibos/056-cobertura-interior/`; sin merge-commit porque el trabajo se
hizo en el checkout principal).
```

d) Dos commits, siguiendo el estilo del repo (`feat:` / `docs:`):

```bash
# Commit 1 — el slice
git add backend/src/data/terminal-horarios.json \
        backend/src/transporte/terminal.js \
        backend/src/transporte/cobertura.js \
        backend/src/transporte/fuente.js \
        backend/src/routes/transporte.js \
        backend/test/terminal.test.js \
        backend/test/como-llegar.test.js \
        backend/test/fuente.test.js \
        backend/test/hq.test.js \
        backend/test/transporte.test.js \
        frontend/src/app/como-llegar/como-llegar.types.ts \
        frontend/src/app/transporte-presentacion.ts \
        specs/056-cobertura-interior.spec.md \
        recibos/056-cobertura-interior/
git commit -m "feat: slice 056 — cobertura interior (fuente Terminal SS.Jujuy + 708 paradas intermedias)"

# Commit 2 — la evidencia y bitácora
git add PARTE.md docs/auditoria-2026-11-30.html docs/auditoria-jujuygo-2026-11-30.pdf \
        docs/investigacion/terminal-horarios/
git commit -m "docs: extracción terminal-horarios fase 2 (802 servicios), auditoría integral y PARTE"
```

Notas:
- `docs/investigacion/terminal-horarios/` tiene ~40 HTML, `tsv/`, `extractos/` (38 JSON), scripts `.py`/`.mjs` y JSONs de matching — es evidencia de investigación, el repo ya commitea este tipo de artefactos (fase 1 ya está trackeada). Si el tamaño preocupa, revisar con `git status` antes; no excluir sin avisar.
- `backend/.env` debe tener `DATABASE_URL_TEST` con el patrón `jujuygo_test_wt_[0-9]{2}` (master usa `jujuygo_test_wt_04`, ver `PARTE.md`). Está gitignored; verificar que exista antes de correr tests de backend.
- **Verificación de cierre del paso**: `git status` limpio salvo lo estrictamente ajeno; `./slices estado` muestra `056-cobertura-interior` como `mergeado`; `cd backend && npm test` verde post-commit.

#### 0.2 Auditoría y movimiento de specs (decisión 2)

Specs a auditar: **036** (ya declarado descartado en `PARTE.md` — confirmar que no queda requisito vivo), **040, 041, 043, 044, 045, 046, 047, 048, 049, 050, 051, 052, 053, 054, 055**. (039 y 042 ya mergeados; 037/038 ya están en `specs/reemplazados/`.)

Método por spec:

1. Leer el spec y extraer **Criterios de aceptación** y **Qué tiene que pasar**.
2. Verificar cada requisito contra `master` actual (grep de rutas/componentes, `curl` a endpoints, lectura de archivos). Pistas conocidas del `PARTE.md`:
   - 040 y 046: "integrados desde las ramas de preparación" (línea ~181) — probablemente absorbidos.
   - 044/055 (travesía v2): `frontend/src/app/travesia.v2.ts` existe y está deployado.
   - 047 (fotos actividades): producción tiene "27 lugares todos con foto".
   - 036: descartado explícitamente; su rama `slice-036-home-rediseno` quedó archivada.
3. **Todo absorbido** → mover a `specs/reemplazados/` y agregar arriba del spec, como primer bloque:

   ```markdown
   > **REEMPLAZADO — absorbido por el rediseño deployado (`07bbe14`, 2026-11-30).**
   > No lanzar. Requisitos sueltos (si los hubo) listados en
   > `docs/agents/plan-orquestacion.md` §5 Fase 0.2 o en specs nuevos.
   ```

4. **Requisito suelto y accionable** (hay datos y no depende de Franco) → NO mover todavía: crear spec nuevo con `./slices nuevo <nombre> "<título>"`, completarlo (alcance, tests exigidos, `**Depende de:** 056` si toca `transporte/`), y commitearlo. Candidatos ya identificados (confirmar antes de crear):
   - Conexión mixta RN9↔terminal (hoy `sin-servicio-directo`, gap T4 del spec 056).
   - `paradas_tramo` vacío para destinos terminal (proyectar puntos intermedios al mapa).
   - Geocodificación de las 37 paradas sin coordenadas + colisión «La Ciénaga».
   - Travesía/validador consumiendo servicios terminal (gap T7 — evaluar si es slice o decisión de alcance).
5. **Requisito que depende de Franco** (Q1–Q5 al titular, dashboard Supabase, `GEMINI_API_KEY` en Vercel, hospedajes, marca del pitch) → ya están en `PARTE.md` «Pendiente»; solo confirmar que sigan listados, no crear specs.
6. Commits: `git mv`/`mv` de los absorbidos + specs nuevos en un commit `docs: specs 036/040-055 a reemplazados tras auditoría contra master deployado` (ajustar mensaje al resultado real).

**Verificación de cierre**: `./slices dag` ya no muestra los specs movidos; ningún spec vivo tiene `**Depende de:**` apuntando a un id movido (si lo hay, corregir la dependencia); `git status` limpio.

#### 0.3 Docs y config a la realidad

- `slices.conf`: `MAX_PARALELO=3` (decisión 4). `AGENTE_ORCA` se define en Fase 1 tras smoke tests; mientras tanto dejar el actual o poner `"antigravity"` si Franco confirma que Copilot sigue sin cuota.
- `docs/agents/orquestacion.md`, tabla «Roles»: actualizar a la realidad —
  - Workers: **Devin CLI local** (`EJECUTOR_CMD=scripts/ejecutor-devin.sh`, `swe-2-high`) + **workers Orca** (agente según smoke test de Fase 1).
  - Juez: `JUEZ="devin"` manual hoy; `JUEZ_CMD` llega en Fase 1.
  - `MAX_PARALELO=3`.
  - Kimi sigue pausado; Gemini CLI muerto; Claude/Copilot: estado "re-verificar" (ver §3).
- `PARTE.md`: mover 056 a la sección que corresponda ("Etapa 3" o nueva entrada fechada) registrando el commit directo y los gaps del recibo (T4, T7, paradas sin coords, La Ciénaga, `paradas_tramo`).
- Commit: `docs: roles de orquestación y MAX_PARALELO=3 según plan-orquestacion`.

**Criterio de Fase 0 completa**: `git log --oneline -5` muestra los commits; `git status` limpio; `./slices estado` sin specs fantasmas; `./slices dag` coherente; backend y frontend tests verdes en `master`.

### Fase 1 — Juez automático + failover de agentes

1. **Smoke test de agentes** (antes de tocar nada): verificar cada vía con timeout ~60 s y anotar resultado en esta tabla:
   - `claude -p "respondé solo: ok"` (¿print mode revivió?)
   - `cursor-agent --print "respondé solo: ok"` / `agent -p` según corresponda
   - `command -v grok` y su equivalente print (¿CLI xAI instalado?)
   - `copilot -p "ok" --allow-all-tools` (¿volvió la cuota?)
   - `orca orchestration worker-start --agent <cursor|claude|codex|grok|copilot|antigravity>` en un worktree descartable o `--dry-run` equivalente
   - `devin --prompt-file <tmp> --print` (ya verificado, reconfirmar)
2. **`JUEZ_CMD` en `slices`**: nuevo valor `JUEZ="cmd"` que ejecuta `JUEZ_CMD` con env `SLICES_JUEZ_SPEC`, `SLICES_JUEZ_WT`, `SLICES_JUEZ_DESDE`, `SLICES_JUEZ_ID`; el comando debe imprimir primera línea `CIERRA`/`NO CIERRA` + criterios no cubiertos (mismo contrato que `juez.txt` actual). Implementar `scripts/juez-cadena.sh`: arma el prompt de juez (SPEC + `git diff --cached $DESDE` truncado + `recibo-agente.md`) y prueba jueces en orden — `claude -p` → `cursor-agent --print` → `devin --print` — con timeout por intento (~300 s) y fallback solo ante fallo/cuota/auth; un juez que no contesta no cuenta como aprobación. Config: `JUEZ="cmd"`, `JUEZ_CMD='bash scripts/juez-cadena.sh'`.
3. **Failover de agentes Orca**: `AGENTES_ORCA` como lista ordenada en `slices.conf` + archivo `.slices/agentes-muertos` (`agente<TAB>epoch-muerte<TAB>motivo`); `lanzar_en_orca` toma el primero vivo y, ante `worker-start` fallido o `worker_done`/`failed` con firma de cuota (`quota|rate.?limit|429|insufficient|credit|not available|auth`), marca el agente muerto ~6 h y reintenta con el siguiente. Todos muertos → `morir` con mensaje claro. `AGENTE_ORCA` queda como override manual.
4. Actualizar `docs/agents/orquestacion.md` con la cadena de jueces y la de agentes, y los resultados del smoke test.

### Fase 2 — Verificación con dientes + observabilidad

- `verificar`: parsear `**Alcance de archivos:**` del SPEC y registrar en `recibo.json` los archivos tocados fuera de alcance (`fuera_de_alcance: [...]`). Primero warn; si se repite el problema, bloquear.
- `slices stats`: cierre/intento por ejecutor, motivos de NO CIERRA más frecuentes.
- `slices snap`: estado en JSON (una línea por slice: estado, intentos, último motivo) para que el coordinador consulte sin parsear texto.
- Opcional por spec: flag `**Check UI:**` que agregue un paso de screenshot/a11y (Playwright o `kero-audit`) a `verificar` para slices de frontend.

### Fase 3 — Loop desatendido

- Documentar el patrón: `./slices auto` en background desde el inicio de la ola (es re-entrante: todo el estado vive en archivos); el coordinador procesa `worker_done` de Orca → `verificar` → mergear; preguntas de workers con `orca orchestration check/reply`.
- `slices vigía` (opcional): poll cada N min → escribe `recibos/.snap.json` y log; útil si la sesión del coordinador se corta.
- Regla escrita: todo error nuevo → regla en script/`AGENTS.md`/hook (ya es principio de la skill; formalizarlo).

### Fase 4 — Modo directo oficial

Formalizar en `docs/agents/orquestacion.md` los dos carriles:

- **Orquestar**: ≥2 slices independientes o trabajo que no entra en una sesión.
- **Directo**: frente acoplado (rediseños, integración) — mismo criterio que ya se usó para el rediseño y 056. Disciplina igual: tests verdes, `PARTE.md`/`docs/estado.md` actualizado, commits limpios, recibo o nota de verificación.
- Criterio de corte entre carriles: copiar el de la skill `kero-orchestrate`/`start` (delegación siempre opcional; el default es un agente haciéndolo bien).

## 6. Riesgos y notas

- **Specs nuevos antes de mover los viejos**: si un spec absorbido tenía un requisito suelto no detectado, se pierde. Por eso el paso 0.2 exige verificar requisito por requisito, no por título.
- **`JUEZ_CMD` cross-vendor**: el juez ideal es de vendor distinto al ejecutor. Con cadena fija `claude → cursor → devin`, cuando el ejecutor sea Devin el juez sale claude/cursor (bien); cuando el ejecutor sea claude, el primer juez de la cadena es el mismo vendor — aceptable como fallback, anotar en el recibo qué juez respondió.
- **Cuotas**: la tabla §3 mezcla estados verificados (docs) con reportados (Franco). El smoke test de Fase 1 es obligatorio antes de confiar en la cadena; Copilot queda como último recurso hasta que demuestre cuota.
- **`auto` con `LANZADOR=orca`**: Orca no aplica `MAX_PARALELO` al lanzar (solo `auto` lo hace al contar `activos`); si se lanza a mano con `lanzar`, la concurrencia queda a criterio del coordinador.
- **No tocar**: dataset autorizado, `extractos/`/`tsv/` (entrada, no producto), lo listado en `PARTE.md` «Lo que no se toca».
