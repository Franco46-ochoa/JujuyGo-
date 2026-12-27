# Slice 057 — Horarios del terminal: no mostrar horas imposibles

**Depende de:** nada
**Agente:** devin
**Fuente:** Franco, 2026-12-25: «dale, hacé el arreglo urgente» (horarios imposibles, fecha de noche, avisos del tramo final). Evidencia: `docs/auditoria/producto-datos.md` y `docs/auditoria/producto-web.md`, en el checkout principal.
**Alcance de archivos:** `backend/src/transporte/terminal.js`, `backend/src/transporte/fuente.js` (solo si hace falta para pasar un campo), `backend/src/routes/transporte.js`, `backend/test/*.test.js`

## Por qué

Producción muestra colectivos a Palpalá que salen 00:05 y llegan 10:48, algunos con el sello «publicado». El sitio del terminal trae horas deformadas (grilla de 72 minutos: 01:12, 02:24, 03:36, 07:12, 09:36, 10:48…) y la regla actual (`calidad_tiempos < 0.5`) da por buenos servicios con hasta la mitad de las horas rotas.

Además, de 21:00 a 24:00 hora de Jujuy la fuente terminal usa la fecha UTC y muestra los servicios de mañana como si fueran de hoy. Y Pozuelos, Calilegua y Caimancito perdieron el aviso del tramo final que ya está escrito en `LUGAR_PARADA_MAPPING`.

## Qué tiene que pasar

1. **Hora confiable por parada.** Al cargar la fuente, recorrer cada servicio en orden y decidir si la hora de cada parada es confiable. NO editar `terminal-horarios.json` (es generado y lleva sha256): se decide en memoria.
   - Una hora de la grilla de 72 min (`minutos del día % 72 === 0`) no es confiable, salvo los múltiplos de 6 h (00:00, 06:00, 12:00, 18:00), que son ambiguos y pasan al control siguiente.
   - Se compara con la última hora confiable anterior del recorrido. La diferencia se calcula **por reloj, módulo 1440**, no con `minutos` (una hora rota en el medio corre ese acumulado un día). Si supera el tope, no es confiable, y la referencia sigue siendo la última confiable.
   - Diferencia 0: válida solo entre registros consecutivos de la **misma** parada (llega/sale). Entre paradas distintas, no confiable.
   - Tope: 240 min por cada paso del recorrido entre las dos paradas, con máximo 480. Topes propios, en una constante comentada, en ambos sentidos: San Salvador↔Palpalá 90 min; San Salvador↔El Carmen 120 min.
2. **Tramo consultado A→B.** Aplicar también el tope entre A y B, incluidos los topes propios. Si no cumple, ninguna de las dos horas se muestra.
3. **Qué se devuelve.**
   - Salida no confiable → el servicio va a `pendientes`, con `hora_salida: null`, `hora_llegada: null` y motivo nuevo `horario-a-confirmar`. Si la fuente no traía hora, sigue el motivo `horario-no-disponible`.
   - Salida confiable y llegada no confiable → sigue en `servicios`, con llegada y duración `null`.
   - `publicado` solo si `calidad_tiempos < 0.5` **y** ninguna hora del servicio fue descartada. Si se descartó alguna, las que quedan son `estimada`.
   - `duracion_minutos` se calcula por reloj entre las dos horas mostradas. Nunca negativa ni 0.
   - El filtro `desde` no debe esconder ni dejar pasar un servicio por una hora no confiable: los pendientes sin hora se incluyen siempre.
   - Nunca reemplazar una hora rota por una calculada.
4. **Fecha por defecto.** Sin `fecha`, la fuente terminal usa el día actual en `America/Argentina/Jujuy`, también entre las 21:00 y las 24:00. El reloj tiene que poder inyectarse para testearlo.
5. **Aviso del tramo final.** En `/como-llegar`, cuando el lugar tiene `alternativa_honesta` en `LUGAR_PARADA_MAPPING` y se usa la parada del terminal, devolver esa `alternativa_honesta` sin quitar los servicios. `tiene_servicio_rn9` y los demás campos quedan como están.

## Tests exigidos

1. `term-pal-bus-1-48`, San Salvador → Palpalá: la llegada 10:48 no aparece y no figura como `publicado`.
2. Con los datos reales, para **todos** los servicios y todos los pares A→B: ninguna duración es ≤ 0 ni supera el tope, y ninguna hora mostrada es de la grilla (salvo múltiplos de 6 h). Este test es el que tiene que frenar una recaída.
3. `term-evelia-0-10`, San Salvador → Humahuaca: conserva 15:15 → 17:40 (145 min) aunque Senador Pérez y Uquía tengan horas rotas, y queda `estimada`.
4. Salida rota → `pendientes` con `horario-a-confirmar` y horas `null`.
5. Reloj en 2026-12-26T01:30:00Z (22:30 del 25 en Jujuy): la fecha usada es 2026-12-25.
6. `/como-llegar` a `parque-nacional-calilegua`, `laguna-de-los-pozuelos` y `termas-de-caimancito` trae `alternativa_honesta` no vacía; Calilegua conserva sus servicios.
7. Los tests anteriores siguen pasando. Si uno afirmaba una hora rota, corregilo y nombralo en el recibo.

## Criterios de aceptación

- [ ] Pasan los chequeos de `slices.conf`.
- [ ] El recibo informa, antes y después, cuántos servicios quedan en `servicios`, cuántos en `pendientes` y cuántos `publicado`, para San Salvador → Palpalá, → El Carmen, → Humahuaca y → Libertador el 2026-12-29.

## Fuera de alcance

Coordenada de la terminal, reglas de días y feriados, vueltas faltantes, líneas urbanas, regenerar datos y cualquier archivo de `frontend/`. No tocar producción, Supabase ni Vercel.
