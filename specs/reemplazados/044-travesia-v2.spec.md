# Slice 044 — Travesía v2 map-first (reescribe el 037)

> **REEMPLAZADO por `travesia.v2.ts` y la consolidación de Travesía en el rediseño deployado (`07bbe14`)** (Franco, 2026-12-20).
> No lanzar este slice.

**Depende de:** 040, 046

- 040: badges y presentación de las cuatro clases en `travesia.*`.
- 046: el validador emite `sin-regreso`, `dia-vacio` y `condicional`. Esta
  pantalla los muestra.

**Estado:** Ola 0. Franco aprobó la reescritura del 037 como 044
(2026-11-15). El spec `037-travesia-timeline.spec.md` queda **reemplazado**.

## Fuente de verdad

- El prototipo v2
  (`C:\Users\Elect\orca\projects\prototipos-jujuygo\travesia-v2.html`,
  `.css` y `.js`, gh-pages `0e415b2`) con las 22 pruebas de interacción de
  `pruebas/`: un solo mapa, los días como objetos, paradas operables y hoja
  inferior en móvil.
- `docs/design.md`.
- Los datos del prototipo son de ejemplo. **No son fixtures funcionales.**

Skills: `badesign-skill`, `emil-design-eng`, `gestures` (hoja inferior),
`mobile-native` y `kero-audit`.

## Condiciones de Franco (cada una con test)

1. No afirmar que un itinerario cierra si falta el regreso: se muestra el
   conflicto `sin-regreso` del 046.
2. Los eventos superpuestos se ven en el día: `eventos-superpuestos`.
3. Los días sin transporte de regreso quedan identificados.
4. Las cuatro clases se distinguen (helper del 040).
5. Si falla la fuente, la información sigue disponible: aviso, más los
   datos manuales y pendientes. El plan no «cierra».
6. No se eliminan datos manuales verificados (la UI no filtra
   `procedencia: 'manual-verificado'`).
7. Sin escrituras inseguras: los tests mockean Supabase; el guardado sigue
   igual que hoy (RLS del usuario).

## Qué tiene que pasar

1. **Un solo mapa** para todo el plan, con los puntos del día seleccionado
   resaltados y los de los otros días atenuados. `fitBounds` al día, con
   padding.
   - Se reutiliza `yapa-mapa` (043) si alcanza; si no, se declara en el
     recibo qué se reutilizó.
   - Las etiquetas atenuadas no tapan las activas: deuda visual de la v2
     (la etiqueta de Tilcara).
2. **Días como objetos**: tarjeta o pestaña por día con fecha, estado
   (cierra / condicional / no cierra / sin plan), eventos y tramos.
   - En desktop, el día 2 del plan piloto entra en el panel sin recortarse
     (deuda de la v2).
3. **Paradas operables**: tocar una parada en la lista o en el mapa muestra
   sus servicios del tramo con las clases.
   - El piloto tiene que mostrar así estos dos registros:
     - `hq-0595` como «Pendiente de verificación» (Q3);
     - `hq-0761` como pendiente con el destino final Perico (Q4).
4. **Móvil**: una hoja inferior con dos alturas (resumen y detalle),
   arrastrable 1:1, que se puede interrumpir. Escape o el botón cierran.
   Respeta `prefers-reduced-motion`.
5. **Traslados sin horario** (Hornocal, acceso local): el día se marca
   «Condicional: el traslado local no tiene horario fijo; verificá el
   regreso».
6. El wizard de armado y el guardado no se rediseñan; solo se reubican.

## Alcance de archivos

- `frontend/src/app/travesia/travesia.html`, `travesia.ts`,
  `travesia.css`, `travesia-plan.css`, `travesia-motion.css` y
  `travesia.spec.ts`
- `travesia.types.ts`: los tipos de los conflictos nuevos del 046
- Un componente nuevo opcional en `frontend/src/app/travesia/plan-mapa/*`

**No tocar:**
- `travesia.yapas.ts` y la `yapa-card` (045)
- Backend
- `yapa-mapa/*`: si hace falta cambiarlo, se declara y se frena
- Tokens

## Tests exigidos (Vitest)

1. Un plan validado con regreso muestra «cierra». Con el conflicto
   `sin-regreso` no lo muestra, y el aviso y su propuesta son visibles.
2. Con `eventos-superpuestos`, el día muestra el aviso y los dos eventos
   quedan marcados.
3. Con `dia-vacio`, el día queda en estado «sin plan» y no cuenta como
   cerrado.
4. `condicional` (acceso local sin horario) muestra el texto del punto 5.
5. `fuente.ok: false` muestra el aviso. Los tramos manuales del fixture se
   ven con «Dato verificado» y el plan no dice «cierra».
6. Al seleccionar el día 2, el mapa recibe solo las coordenadas de ese día
   como activas (spy sobre `fitBounds`).
7. Hoja inferior: con un ancho de 390, existe; Escape la cierra; con
   reduced motion no hay transición (clase).
8. El guardado sigue llamando al servicio mockeado con el mismo
   `PlanTravesia` que antes (regresión).

## Criterios de aceptación

- [ ] Checks de `slices.conf`; build OK; diff dentro del alcance.
- [ ] `kero-audit` en 1440, 390 y 360; captura por estado de día; 0
      errores de consola.
- [ ] Recibo contra el backend local del 039 y el 046, con el plan piloto
      17–19/11/2026.
