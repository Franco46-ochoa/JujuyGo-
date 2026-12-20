# Slice 045 — Yapas dentro del plan (reescribe el 038 sobre la v2)

> **REEMPLAZADO por `travesia.yapas.ts` en el rediseño deployado (`07bbe14`, con deuda menor de intercalado en `docs/agents/plan-orquestacion.md` §5 Fase 0.2)** (Franco, 2026-12-20).
> No lanzar este slice.

**Depende de:** 044

**Estado:** Ola 0. El spec `038-yapas-inline.spec.md` queda
**reemplazado**. Se conserva su intención: la yapa vive dentro del día y
explica por qué no rompe el plan.

## Qué tiene que pasar

1. Cada yapa sugerida se inserta en el día de la v2, en su posición
   cronológica (`hora_sugerida`). Si no la tiene, va después del evento al
   que aplica; la regla se declara en el recibo. Visual: la caja `✳ yapa`
   del prototipo.
2. **«Cierra porque…»**: la justificación sale **solo** de datos validados
   (el mismo servicio, la ventana entre tramos validados o la caminata
   adyacente con su margen).
   - Si no hay razón demostrable, la línea no se muestra.
   - **Se elimina el texto genérico** «sale de los horarios reales»
     (`travesia.html`, A5).
3. Las yapas nunca usan un servicio pendiente, del seed sin conciliar o de
   un día condicional como justificación.
4. Las acciones Sumar y Dejar pasar se mantienen. Sumar convierte la yapa en
   evento y **re-valida** el día; si deja de cerrar, se ve el conflicto.
5. La `yapa-card` separada desaparece.
6. No se renombra `yapa*`, `TipoYapa` ni `/api/yapa/*`. El backend no se
   toca.

## Alcance de archivos

- `frontend/src/app/travesia/travesia.yapas.ts` y su spec
- `travesia.html`, `travesia.ts` y los CSS de travesía (solo el bloque de
  yapas)
- `travesia.spec.ts`

## Tests exigidos (Vitest)

1. Una yapa con `hora_sugerida` queda entre los eventos correctos.
2. Una yapa sin razón demostrable no tiene la línea «Cierra porque».
3. Ninguna yapa cita un servicio con `cobertura: 'pendiente'`.
4. Sumar → aparece el evento y se llama a validar. Si la validación
   devuelve un conflicto, se ve el conflicto.
5. No queda `.yapa-card` en el DOM, ni el texto «sale de los horarios
   reales».

## Criterios de aceptación

- [ ] Checks de `slices.conf`; build OK; diff dentro del alcance.
- [ ] `kero-audit` en 1440 y 390.
