# Plan de pruebas y evidencia

Separar tres cosas: pruebas ejecutadas del prototipo, pruebas previstas
de Angular/backend y aprobación visual del usuario.

Plan de aplicación actualizado a fase 1, revisión 2. El verificador del
prototipo histórico no cubre el nuevo Home/collage/carrusel ni Mapa 052.
Los criterios A01–A18 están en `fase-1/implementacion.md`.

## Prototipo: verificación ejecutable

Con el servidor en 55810:

```sh
node docs/mockups/recorrido-v1/verify.cjs
```

Usa `playwright-core` disponible en `frontend/node_modules` y Chromium/
Chrome instalado. No se conecta a DB ni a Supabase. Capturas e informe
quedan dentro de `docs/mockups/recorrido-v1/evidence/`.

Cobertura requerida:

- Siete rutas × escritorio 1440 × móvil 390 y overflow a 320.
- Títulos, imágenes cargadas, errores JS y destinos internos.
- Explorar: búsqueda con tildes, filtro combinado y cero resultados.
- Zonas: cambiar región y navegar al mapa.
- Mapa: pin/lista y selección de destino.
- Imperdibles: ficha y agregado al borrador.
- Dormir: filtros, vacíos y contactos deshabilitados.
- Travesía: agregar, cambiar día, ordenar, quitar/deshacer, guardar/reload.
- Estados de carga/vacío/error, reintento y menú móvil/Escape.
- Teclado, foco y reduced motion.

## Aplicación: tests que se escribirán al implementar

| Familia | SPEC / IDs | Nivel y ubicación |
|---|---|---|
| Navegación compartida | H03, H11, E03, Z02, D06 | Cinco secciones/lupa; header y rutas; E2E URL/Back/anclas trasladadas |
| Home / búsqueda | H01–H14 | `home.spec.ts`, comparación R5 a 1213px; ausencia de requests de transporte |
| Collage/carrusel | H05–H08, A13, A17 | Tests de `ui/*`: timers/foco/visibility/reduced motion; navegador para swipe/scroll |
| Catálogo y galería | E01–E12 | `explorar.spec.ts`, búsqueda recibida de Home y galería sin duplicar dataset |
| Zonas y guías | Z01–Z13 | `zonas.spec.ts`, query/restauración; guía vacía/parcial sin afectar lugares |
| Mapas | M01–M15 | `yapa-mapa` + pantalla; ficha con foto, lista/mapa móvil y consulta bajo demanda |
| Curaduría/confianza | I01–I12, H12, A16 | `imperdibles.spec.ts` y `editorial.spec.ts`; slugs ausentes, historia/ficha sin permiso |
| Hospedaje | D01–D11 | `dormir.spec.ts`, protocolo de URL, nulls y foto editorial |
| Planificador | T01–T16 | `travesia.spec.ts`, modelo y guardado; foto por evento. T07 es solo del prototipo histórico |
| Fuente/validación | 039/040/044/046 | Tests backend existentes en DB local aislada |

Usar fixtures reales pero deterministas: no depender de horarios que
cambian con el reloj ni de disponibilidad de Supabase. Mockear el servicio
de transporte en frontend; probar lógica del validador en backend.

## Criterios transversales

1440, 1213, 1024, 768, 390, 360 y 320 px; zoom 200%; fuente lista antes de
capturar; sin overflow. Texto ≥14 px, controles táctiles ≥44 px, labels,
contraste AA, teclado, foco visible y retorno al cerrar diálogo/menú.
Reducir movimiento respeta preferencias. Error de tiles no quita lista.
Revisar textos largos, imágenes ausentes y respuesta parcial.

Fotos sobrepuestas necesitan revisión del velo sobre la imagen, no solo
contraste del color CSS. No afirmar pruebas en teléfono físico cuando
solo hubo emulación de viewport.

Fixtures de contenido: 0/1/2/muchas fotos, próxima foto fallida, targets
lugar/localidad/zona, consentimiento ausente, uso-app vs visita-destino.
Collage: probar pausa explícita, entrada/salida de foco, pestaña oculta,
fuera de viewport, preferencia cambiada en vivo y destrucción.
Carrusel: lista corta sin flechas innecesarias, último item sin clones,
foco de una tarjeta fuera de vista, swipe sin bloquear scroll de página.
Mapa móvil: ficha/teclado virtual/zoom no tapan acciones o atribución.

## Gate posterior de producción

`npm test -- --watch=false` y `npm run build` en frontend; checks backend
según `slices.conf` con DB descartable. Revisión del diff en loop y recibo
con resultados. Despliegue y publicación no forman parte de 048.
