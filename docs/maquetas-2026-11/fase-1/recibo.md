# Recibo — fase 1, revisión 2

Fecha: 2026-11-15. Revisión 2 autorizada por Franco.
Estado: entrega documental actualizada; implementación,
auditoría de pantallas y consolidación de slices de producción pendientes.

## Trabajo realizado

Analizadas cinco imágenes visibles. R5 «Revista para soñar» reemplaza
R4 en Home; R2 define Zonas/Imperdibles/Dormir, R3 Travesía.
Mapa adopta la composición operativa acordada: búsqueda/lista/mapa,
ficha con foto y consulta Desde/Hasta bajo demanda.
Explorar recibe búsqueda y galería; Zonas recibe guías.

Relevados rutas, estilos, dependencias, componentes de mapa, tipos,
servicios HTTP, serialización/guardado, autenticación, specs de transporte
y validación, plan/pruebas anteriores y `slices.conf`.
Documentados componentes con entradas/salidas, queries, estados,
responsabilidad por archivo y aceptación observable.

Se corrigieron discrepancias de planificación: grillas frente a filas
antiguas; `capa` frente a `capas`; seis hoteles como fixture y no cantidad
de producción; día activo frente a contexto atenuado en mapa; OAuth
frente a la promesa antigua de guardado local; `llegada: auto` frente a
un supuesto modo de viaje. Los datos visuales no verificables tienen
tratamiento definido sin inventar campos.

Cambios de revisión 2:

- SPECs 049 y 052 reemplazados íntegramente para evitar dos layouts
  contradictorios. Sus IDs H/M ahora describen los nuevos contratos.
- Home con búsqueda hacia Explorar, cinco accesos, mapa ilustrado,
  collage de dos fotos y carrusel manual de Imperdibles. Sin Leaflet,
  tiles ni consultas de transporte al entrar.
- Collage cada 7000ms, fundido de 700ms, pausa/foco/visibilidad,
  movimiento reducido, fallo de imagen y limpieza de timers. Reanudar
  funciona con foco en su propio botón y no anula reduced motion.
- Carrusel sin autoplay ni clones, teclado/swipe/flechas; grilla
  conservada en la pestaña Imperdibles.
- Header de cinco secciones y lupa a Explorar; Cómo llegar sigue
  accesible desde mapa/fichas/footer. Verificados IDs existentes
  `#fotos` y `#guias` para conservar accesos al trasladar contenido.
- Manifiesto editorial compartido con targets lugar/localidad/región,
  media, equipo e historias; propiedad única bajo base 042.
- Equipo antes del footer; testimonios reales opcionales; guías
  separados del equipo. Fotos de experiencias con fuente/permiso y
  copy cercano sin ocultar límites operativos.
- Adventor registrado como referencia no inspeccionada, sin atribuirle
  diseño ni extraer assets de una página bloqueada.

## Archivos de esta entrega

| Alcance documental | Archivos |
|---|---|
| Fase 1 actualizada | `docs/maquetas-2026-11/fase-1/{README.md,arquitectura.md,design.md,implementacion.md,design-tokens.json,recibo.md}` |
| Contenido y trazabilidad actualizados | `docs/maquetas-2026-11/{README.md,contenido-pendiente.md,inventario.md,pruebas.md}` |
| SPECs actualizados | `specs/048-maquetas-siete-pantallas.spec.md` y 049–055 |
| Conservados | `fase-1/design-a11y.md`: paleta sin cambios; `../design.md` y `../plan.md`: contexto del prototipo anterior, ya marcado histórico |

El checkout ya tenía cambios locales en frontend, documentos, scripts y
SPECs. Esta entrega solo editó los documentos enumerados; no hizo
commit, push, cambio de rama, despliegue ni escrituras externas.

## Verificación ejecutada

- Durante la sesión, `vision.py` en los cinco PNG: 5/5 intentos fallidos
  (Gemini 403 por billing; Anthropic conexión). Análisis sobre las imágenes
  adjuntas; no se atribuye éxito al script.
- Pillow: dimensiones verificadas; R5 es 1213×1297px, ancho usado en QA.
- `check_contrast.py` de revisión 1: 7/7 pares planos AA; el menor ratio
  es 4.57:1. Se conserva el informe porque esta revisión no cambia colores.
- `lint_design_md.py`: 6/6 controles pasan, 0 advertencias y 0 fallos
  después de corregir el formato de preguntas abiertas.
- `build_tokens_json.py`: regenerados 42 tokens (tres de movimiento
  añadidos); JSON parseable.
- Verificación documental directa de revisión 2: 19 archivos, 19 enlaces
  relativos válidos, 93 criterios de pantalla sin IDs duplicados por
  SPEC y A01–A18 completos; 0 errores.
- `git diff --check`: sin errores de whitespace en cambios rastreados.
  Git advierte conversiones LF/CRLF en archivos previamente modificados.
  Los archivos nuevos se verifican también mediante lectura directa.
- Revisión propia: corregidos alcance compartido de editorial, ancho R5,
  referencias al Home anterior, ID histórico `#fotos` y la interacción
  entre foco y botón Reanudar. Las secciones históricas quedan señaladas;
  no sustituyen los contratos actuales.

No se ejecutó revisión independiente de otro modelo: no se lanzaron
agentes para esta tarea. La revisión propia no equivale al juez requerido
por `slices` para cerrar una implementación.

## Gaps y límites

1. 036/040/042/043/044 conservan sus textos anteriores. La tabla de
   `implementacion.md` identifica las consolidaciones de alcance previas
   a ejecución; no lanzar en paralelo SPECs que sean del mismo dueño.
2. No se ejecutaron tests Angular/backend, build, verificador del
   prototipo ni kero-audit: no hubo cambios de aplicación.
3. El contraste de tokens no certifica fotos/texturas/estados pintados.
   Móvil es una adaptación propuesta pendiente de QA.
4. Mapa/Travesía dependen de datos 039/041/046 y consulta 040; el Home
   editorial no depende funcionalmente de horarios. Hoteles, equipo,
   guías enriquecidos e historias siguen condicionados al material real.
5. Los PNG no aportan tokens originales, variantes móviles ni prueba
   de disponibilidad real. Los permisos/recortes de assets se revisan
   antes de publicación.
6. No se publicaron GitHub issues ni se sincronizó el tracker en esta fase.
7. Adventor no pudo verse: Cloudflare en ThemeForest y demo pública
   encontrada inactiva. No condiciona esta actualización autorizada.

La fase 1 entrega una arquitectura revisable y contratos de pantalla.
No declara cerrados 048 como prototipo navegable ni slices de producción.
