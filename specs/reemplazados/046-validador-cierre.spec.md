# Slice 046 — Validador: un plan cierra solo si cierra de verdad

> **REEMPLAZADO por la integración de `backend/src/itinerario/validar.js` en `master` (`07bbe14`)** (Franco, 2026-12-20).
> No lanzar este slice.

**Depende de:** 039 (que ya cambia `validar.js` y `routes/travesia.js`).

Puede correr en la misma ola que el 040, una vez que el 039 tenga CIERRA y
esté en master. El 040 es solo frontend y este es solo backend: no
comparten archivos.

**Estado:** Ola 0, para revisión de Franco.

## Problemas verificados en `backend/src/itinerario/validar.js` (master `7bc370b`)

- **Último día sin regreso.** Cuando `llegada === 'auto'`, el generador
  (`travesia.model.ts:261`) pone `cierre = ultimaParada` en el último día.
  `validarTramo` sale temprano si `origen === destino` (línea 111): no hay
  tramo de regreso, no hay conflicto y el día queda `validado: true`.
- **Día sin eventos.** Da `validado: true` con 0 conflictos y cuenta como
  un día que «cierra».
- **Traslado local sin horario** (Hornocal: `acceso_local`). Se trata como
  si un margen fijo resolviera el regreso.
- **Eventos superpuestos.** El conflicto existe (línea 197), pero se salta
  el tramo de ese evento y `paradaActual` avanza igual. El tramo siguiente
  se valida desde una parada a la que el plan nunca llegó.

## Qué tiene que pasar

1. **`sin-regreso`.** En el último día, el destino de cierre es
   `plan.termina_en` (campo nuevo, opcional) o, si falta, el `origen` del
   día 1 o `terminal-jjs`.
   - Si la última parada es distinta y no se resuelve un tramo `regreso`,
     hay conflicto `sin-regreso`: «El último día no tiene regreso a {X}».
     La propuesta es «Agregá el regreso o indicá dónde termina tu viaje».
   - Si `plan.termina_en` es igual a la última parada, no hay conflicto: el
     viajero lo declaró.
2. **`dia-vacio`.** Un día sin eventos da `estado: 'sin-plan'`,
   `validado: false` y un aviso (no un error). No cuenta para el
   `validado` del plan.
3. **`condicional`.** Si un evento tiene `acceso_local` y no hay un horario
   para ese acceso, el día queda `condicional: true` con el motivo, y
   `validado: false`. El plan puede decir «cierra con condiciones», nunca
   «cierra».
4. **Superpuestos.** Ante `eventos-superpuestos`, `paradaActual` **no**
   avanza a la parada del evento superpuesto: el tramo siguiente sale de
   la última parada alcanzada.
5. **Fuente caída** (`fuente.ok === false` del 039). Los tramos que solo se
   resolverían con el dataset dan `fuente-no-disponible`. Los que resuelve
   una entrada manual sí se resuelven.
6. `validado` del plan = todos los días `validado === true`, ninguno
   `sin-plan` ni `condicional`, y sin `sin-regreso`.
7. **El contrato solo suma cosas:** el campo opcional `termina_en`; los
   tipos de conflicto `sin-regreso`, `dia-vacio` y `fuente-no-disponible`;
   y en cada día, `estado` y `condicional`. Consumidores revisados:
   `travesia.ts` y `travesia.types.ts`. Los tipos nuevos los agrega el 044;
   mientras tanto el frontend actual los muestra como conflictos genéricos,
   que ya sabe pintar.

## Alcance de archivos

- `backend/src/itinerario/validar.js`
- `backend/src/routes/travesia.js` (validación de `termina_en`)
- `backend/test/itinerario.test.js` y `backend/test/travesia.test.js`

**No tocar:**
- El frontend (el 044 muestra esto)
- `margenes.js`, salvo leer de él
- Datos

## Tests exigidos (`node --test`, puros sobre `validarItinerario`, sin DB)

1. Último día que termina en Humahuaca, sin `termina_en` → `sin-regreso`, y
   el plan da `validado: false`.
2. Lo mismo con `termina_en: 'humahuaca'` → sin conflicto `sin-regreso`.
3. Un día con `eventos: []` → `estado: 'sin-plan'`, y el plan da
   `validado: false`.
4. Un evento en Hornocal (acceso local) → `condicional: true`, y el día da
   `validado: false`.
5. Eventos A 10:00 (120 min) y B 10:30 en otra parada → hay
   `eventos-superpuestos` y el tramo hacia C sale de la parada de A.
6. Con `fuente.ok: false` y sin manuales → `fuente-no-disponible`. Con un
   manual que cubre el tramo → resuelto.
7. Regresión: los casos existentes de `itinerario.test.js` siguen verdes, o
   se justifica cada cambio.

## Criterios de aceptación

- [ ] Checks de `slices.conf`. Estos tests no usan DB.
- [ ] Recibo con el JSON real de `/travesia/validar` para el plan piloto
      contra el backend local.
