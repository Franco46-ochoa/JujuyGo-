# 055 — Armá tu travesía: destinos, días y conexiones

> **REEMPLAZADO por la implementación de `/travesia` (v2) en el rediseño deployado (`07bbe14`)** (Franco, 2026-12-20).
> No lanzar este slice.

Estado: propuesta. Maqueta `#travesia`; ruta existente `/travesia`.
Complementa 044/045/046; no sustituye sus reglas logísticas.

**Fase 1, revisión 2:** R3 gobierna la composición desktop. El apartado final
prevalece sobre la disposición de ilustración/wizard del prototipo.

## Objetivo y composición

Convertir lugares elegidos en un borrador por días, revisar traslados y
guardar. Ilustración entregada → fechas/llegada/intereses → días →
timeline de lugares con fotografías → mapa del día → revisión/guardado.

## Contrato de interacción

- Fechas, llegada e intereses conservan `PlanTravesia` y validaciones.
- Intención `?agregar=:slug` desde otra pantalla: resolver contra catálogo,
  pedir día cuando hay plan; sin plan conservar selección al configurar.
- Agregar/quitar/reordenar por botones accesibles; drag opcional, nunca
  única alternativa. Duplicados se avisan, no se agregan silenciosamente.
- Cambiar día actualiza timeline y mapa de ese día.
- Editar invalida la validación anterior. Llamar backend de 046; solo
  respuesta vigente con fuente disponible puede aprobar conexiones.
- Distinguir pendiente, condicional, conflicto, sin regreso y confirmado.
  Ningún «cierra» a partir de disponibilidad parcial o seed sin conciliar.
- Guardar conserva servicio de planes y sesión actuales. No migrar
  storage/auth por un cambio de diseño. Fallo de guardado conserva edición.
- Deshacer una eliminación repone el lugar en posición y día originales.
- Yapas 045 dentro del día y descartables; nunca obligatorias para guardar.

## Comportamiento de esta maqueta

Dos días de ejemplo explícitos, selector de destinos, agregar, quitar,
subir/bajar, deshacer y persistir borrador bajo `jujuygo-maqueta-v1`.
Fechas/llegada/intereses editables como demostración.
No llama a Supabase, al validador ni a horarios. «Revisar conexiones»
explica ese límite y conserva el borrador. Mapa conecta solo selección
visual, sin dibujar un itinerario confirmado.

## Estados / responsive

Sin destinos invita a Explorar. Carga de contexto, error con reintento,
datos parciales, conexión sin verificar, guardado fallido y guardado en
cuenta. Persistencia de sesión para retorno OAuth no equivale a guardado
durable; el guardado local del prototipo pertenece solo a la demostración.
En móvil días arriba, timeline primero, mapa después; acciones con texto.
No ocultar conflictos en una hoja cerrada.

## Aceptación y pruebas

- T01: agregar desde Explorar preserva plan existente y selecciona día.
- T02: subir/bajar/quitar afectan solo día activo; deshacer restaura posición.
- T03: fecha final anterior a inicial y llegada vacía bloquean confirmar.
- T04: edición de plan validado vuelve a pendiente; respuesta antigua
  del validador no sobreescribe una edición más reciente.
- T05: día vacío, sin regreso, superposición y fuente caída muestran
  estado correcto, conforme fixtures de 044/046.
- T06: guardado y sesión se mantienen; fallo conserva borrador.
- T07: reload del prototipo restaura su borrador, no toca planes de la app.
- T08: mapa resalta el día elegido y usa sus puntos para bounds; otros
  días pueden quedar atenuados. Acción de yapa revalida.

## Alcance futuro

`frontend/src/app/travesia/{travesia.ts,travesia.html,travesia.css,
travesia.spec.ts,travesia.model.ts,travesia.model.spec.ts}`,
`travesias-guardadas.service.ts` solo si exige compatibilidad demostrada.
Reutilizar tipos/servicios. Cualquier cambio en su contrato se coordina
con 044/046 y tests backend; no ampliar alcance por conveniencia visual.

## Fase 1 — contrato de implementación

Sistema: `docs/maquetas-2026-11/fase-1/design.md`; contrato de edición,
mapa y sesión en `fase-1/arquitectura.md`.
Hero panorámico → tres columnas: configuración, días/timeline,
mapa/resumen → footer. R3 principal; R1 aporta el selector para sumar
destinos. La ilustración existente puede mantenerse en un bloque
secundario, no reemplaza el hero de R3.

Componentes: PageHero, DaySelector, DayTimeline, TripSummary,
PlaceCard para candidatos, YapaMapaComponent y controles existentes.
Conservar fechas/llegada/intereses y cálculo de plan. «1/2/3/4+ días»
es atajo sobre fechas reales, no un segundo número independiente.
Reducir duración con eventos afectados requiere revisar cuáles se
quitarán; no borrar días silenciosamente. 4+ permite elegir fechas.
Regiones filtran candidatos, no borran destinos ya elegidos.

«Modo de viaje» no usa `Llegada`: mostrar colectivo; auto no disponible
con explicación hasta existir motor/contrato de auto. «Llegás en auto»
del formulario actual sigue siendo válido como forma de llegada.
Los pasos superiores son selección de día/resumen, no progreso temporal
real ni confirmación logística automática.

Desktop ≥1200px: 264px configuración, timeline flexible, 320px mapa.
En tablet dos columnas. En móvil día/estado y timeline primero, mapa
después; conservar hoja inferior operable de 044 si se implementa, con
botón de abrir/cerrar, Escape y foco restaurado. Los conflictos permanecen
visibles fuera de la hoja. No se exige arrastrar para editar el plan.

Un mapa: lugares del día activos, otros días atenuados. Según T08,
otros días pueden permanecer visibles como contexto; solo activos
determinan bounds. No aplicar polilínea azul vial de R3 a puntos sin
geometría. Mostrar fuente del traslado y distinguir estimación/publicado.
Cerros/localidades corresponden a slugs reales, no a la asociación
errónea Siete Colores–Humahuaca de la imagen.

Guardar conserva `TravesiasGuardadasService` y esquema existente.
Antes de redirigir a Google conservar borrador de sesión como especifica
arquitectura; el prototipo local no sustituye esta prueba.
No sumar Compartir público sin contrato. Guardado fallido conserva todo;
guardar borrador con conflicto no cambia su validación.

### Aceptación adicional

- T09: consumir `?agregar` una vez; query inválida da mensaje, repetir
  URL/Back no duplica evento; con plan pide día sin reemplazarlo.
- T10: validación de revisión N que llega después de editar N+1 no
  devuelve el plan a confirmado.
- T11: CTA sin sesión conserva borrador antes de OAuth; al volver lo
  recupera; JSON inválido o storage denegado tiene salida explicada.
- T12: duración y regiones no eliminan eventos silenciosamente; auto
  como llegada no activa rutas de automóvil.
- T13: doble click de guardar hace una llamada en curso; error mantiene
  plan y permite retry; editar quita confirmación de guardado anterior.
- T14: todos los días aparecen en selección sin recorte; estado activo
  sincroniza timeline/mapa; reducir ancho no oculta conflicto/regreso.
- T15: resumir no muestra kilómetros inventados ni usa horas de R3
  como fixtures de transporte.
- T16: foto de cada evento corresponde al lugar de ese evento; al cambiar
  día no queda imagen/alt/crédito del anterior. Sin foto conserva
  cronología y fuente operativa; no sustituye por otro destino.

Fotografías de experiencias acompañan eventos reales, sin afirmar que
una actividad forma parte de un traslado solo por estar en la foto.
Intro cercana según contenido-pendiente; horas, conflictos y condiciones
siguen precisos. Sin collage automático dentro del timeline.
CTA de entrada desde Home/header mantiene «Planificá tu viaje».

### Alcance y dependencias

Consolidar 044/055 antes de implementación. Archivos:
`travesia.ts`, `.html`, `.css`, `travesia-plan.css`,
`travesia-motion.css`, `travesia-auth.css`, `travesia.spec.ts`,
`travesia.types.ts`, `travesia.model.ts`, `travesia.model.spec.ts`,
`travesia.guardadas.ts`, `travesia.guardadas.spec.ts`;
subcomponentes `travesia/day-selector/*`, `day-timeline/*`,
`trip-summary/*`, `plan-mapa/*` si son necesarios.
Reusar serialización existente; cualquier cambio debe probar carga de
planes antiguos. No cambiar tabla/RLS ni `TravesiasGuardadasService`.

Dependencias: base 042, 040, mapa 043 extendido y 046. Yapas 045 después
de estabilizar esta vista; no editar su motor en este slice.
Tests T01–T16 (T07 solo prototipo, no gate de Angular), regresiones de
modelo/guardado, A01–A18. Skills `badesign-skill` + `emil-design-eng`;
`mobile-native`/`gestures` si hay hoja; `kero-audit` antes de cierre.
