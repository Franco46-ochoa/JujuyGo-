# Slice 040 — Transporte en la UI con las cuatro clases (absorbe A0)

> **REEMPLAZADO por la integración del rediseño en `master` (`07bbe14`) y `056-cobertura-interior.spec.md`** (Franco, 2026-12-20).
> No lanzar este slice.

**Depende de:** 039 (el contrato de procedencia y estado), 042 (porque los
dos tocan `travesia.html` y `como-llegar.html`: van encadenados).

**Estado:** Ola 0, para revisión de Franco. Por su decisión, este slice
**reemplaza a A0**: no hay un puente de texto aparte.

## Por qué

Después del 039, el backend entrega cada servicio con `procedencia`,
`salida.estado`, `llegada.estado`, `cobertura` y `pendiente`. La UI todavía
muestra `confianza` cruda y llama «Horario publicado» a todo. Este slice
hace que lo que ve el usuario diga exactamente lo que el dato es, **sin
ocultar** horarios válidos ni datos manuales.

## Qué tiene que pasar

1. **Badges globales** en `frontend/src/styles.css`. Se toma como
   referencia el bloque del worktree 036 descartado y se rehace con estas
   clases:

   | Clase | Texto | Cuándo |
   |---|---|---|
   | `.badge-publicado` | «Salida publicada» | `procedencia: 'dataset'` y `salida.estado: 'publicado'` |
   | `.badge-manual` | «Dato verificado» | `procedencia: 'manual-verificado'` |
   | `.badge-estimado` | «Llegada estimada» | Junto a la hora de llegada, siempre que haya llegada |
   | `.badge-pendiente` | «Pendiente de verificación» | `cobertura: 'pendiente'` o `salida.estado: 'pendiente-verificacion'` |

   Contraste ≥ 4,5:1 sobre papel y sobre verde. El estado no se distingue
   solo por color: cada badge lleva texto.
2. **Helper único** `frontend/src/app/transporte-presentacion.ts` (nuevo).
   `clasesServicio(servicio)` devuelve `{ salida, llegada, pendiente }` con
   el texto y la clase. Lo usan Cómo llegar, Travesía y la banda actual del
   Home, sin lógica duplicada.
   - Motivos legibles:
     - `destino-final-distinto`: «Sigue hasta {destino_final}; falta
       confirmar si sube/baja acá»
     - `parada-intermedia`: «Pasa por esta localidad; falta confirmar la
       parada»
     - `destino-final-ambiguo`: «Destino informado de forma ambigua»
     - `sentido-ambiguo`: «Sentido del servicio sin confirmar»
     - `seed-sin-conciliar`: «Horario cargado antes, en conciliación con
       la fuente»
   - El código de la pregunta (Q3–Q7) **no** se muestra al usuario. Sí se
     guarda en `data-pregunta`, para auditar.
3. **Cómo llegar** (`como-llegar.ts` y `.html`):
   - **Servicios confirmados:** salida con su badge, empresa y tipo, y
     frecuencia en texto. La llegada como «~HH:MM» con «Llegada estimada»,
     u omitida si es `null`.
   - **Pendientes:** un bloque «N servicios pendientes de verificación»,
     plegado por defecto (`<details>`). Cada ítem muestra salida, empresa,
     destino final y motivo. **No se ocultan**, pero tampoco se mezclan con
     los confirmados.
   - **Fuente caída** (`fuente.ok === false`): el aviso «La fuente de
     horarios no responde; mostramos solo datos verificados manualmente y
     pendientes». Se ve lo que llegue.
   - **Sin confirmados pero con pendientes** (ej. SSJ→Purmamarca Pueblo):
     el titular es «No hay un servicio confirmado para este tramo» y debajo
     van los pendientes. No se usa «No hay servicios».
   - **Próximas salidas** (condición D-08: que no se pierda lo que hoy da
     la banda del Home). Por defecto, la lista arranca en la hora actual de
     Jujuy y muestra las próximas salidas confirmadas del tramo con su
     clase. Un control «Ver todo el día» muestra el resto.
   - **Parámetro `?origen=<slug>`** (lo necesita el buscador del 036): si el
     slug está en las opciones, preselecciona el origen. Si es
     `mi-ubicacion`, inicia el mismo flujo de geolocalización del botón.
     Si es inválido, queda Terminal y se ignora el parámetro.
   - Se reemplazan `confianza()` («Horario publicado» / «Horario estimado»)
     y los textos fijos que digan «publicado» sobre llegadas.
4. **Travesía** (`travesia.ts` y `.html`, solo la presentación de los
   tramos y conflictos):
   - Cada tramo lleva el badge de salida y la llegada estimada.
   - El conflicto `cobertura-pendiente` se muestra con su mensaje y la
     cantidad de pendientes.
   - El resumen solo dice que el día «cierra» si `validado === true`.
5. **Home, banda actual** (`home.html` y `home.ts`, mínimo). La banda
   «Próximos servicios» que está hoy en producción usa el helper:
   - salida con su badge;
   - llegada «~HH:MM · Llegada estimada»;
   - pendientes contados al pie.

   El 036 la reemplaza después. Este cambio existe para que producción
   quede correcta aunque el 036 se demore. Es lo que absorbe a A0.

## Alcance de archivos

- `frontend/src/styles.css` (solo el bloque de badges)
- `frontend/src/app/transporte-presentacion.ts` y su `.spec.ts` (nuevos)
- `frontend/src/app/transporte.service.ts` y su spec (tipos de respuesta)
- `frontend/src/app/como-llegar/como-llegar.ts`, `.html`, `.css`,
  `.types.ts` y `.spec.ts`
- `frontend/src/app/travesia/travesia.ts`, `travesia.html`,
  `travesia-plan.css`, `travesia.types.ts` y `travesia.spec.ts`
- `frontend/src/app/home/home.html`, `home.ts` y `home.spec.ts` (solo la
  banda de transporte)

**No tocar:**
- Backend
- `travesia.yapas.ts` (045)
- `travesia.model.ts`, salvo los tipos
- `yapa-mapa/*`
- `site-header/*`
- Tokens

## Tests exigidos (Vitest; trabajá con `tdd`)

1. Helper: un fixture por clase (dataset, manual, pendiente con cada
   motivo, seed sin conciliar) da el texto y la clase de la tabla. Una
   llegada `null` no produce badge de llegada.
2. Helper: ninguna entrada produce el texto «publicad» asociado a una
   llegada.
3. Cómo llegar: con 2 confirmados y 3 pendientes, renderiza 2 ítems en la
   lista principal y «3 servicios pendientes de verificación» plegado.
4. Cómo llegar: con 0 confirmados y 10 pendientes, aparece el titular «No
   hay un servicio confirmado» y los 10 pendientes están accesibles.
5. Cómo llegar: con `fuente.ok: false` aparece el aviso; los servicios
   manuales del fixture se ven con «Dato verificado».
6. Cómo llegar: `?origen=aeropuerto-jujuy` preselecciona el aeropuerto;
   `?origen=xyz` deja Terminal; `?origen=mi-ubicacion` llama a
   geolocalización (mock).
7. Travesía: un tramo publicado muestra «Salida publicada» y «Llegada
   estimada»; el conflicto `cobertura-pendiente` muestra su mensaje y el
   día no dice «cierra».
8. Home, banda: con un fixture de `hq-0023` muestra 07:00 «Salida
   publicada», sin llegada «publicada».
9. Próximas salidas: con el reloj mockeado a las 10:00, la lista arranca
   en la primera salida ≥ 10:00; «Ver todo el día» muestra las anteriores.
10. Regresión: los specs existentes de Cómo llegar, Travesía y Home pasan,
   o se actualizan con la justificación en el recibo.

## Criterios de aceptación

- [ ] Checks de `slices.conf`; build OK; diff dentro del alcance.
- [ ] `kero-audit` en Cómo llegar y Travesía (1440 y 390): contraste de los
      cuatro badges sobre papel y sobre verde, foco del `<details>`, 0
      errores de consola.
- [ ] Recibo con capturas reales contra el backend local del 039 (fecha
      2026-11-17): Terminal→Pucará de Tilcara, Terminal→Cerro Siete Colores
      (sin confirmados) y Humahuaca→Terminal.

## Fuera de alcance

- Rediseño de Travesía (044)
- Yapas (045)
- Home nuevo (036)
- Reglas del validador (046)
