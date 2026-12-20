# 051 — Zonas: cuatro formas de conocer Jujuy

> **REEMPLAZADO por la implementación de `/zonas` en el rediseño deployado (`07bbe14`)** (Franco, 2026-12-20).
> No lanzar este slice.

Estado: propuesta. Maqueta `#zonas`; ruta futura `/zonas?zona=:slug`.

**Fase 1, revisión 2:** R2 es la referencia principal. El collage animado
pertenece al Home; esta pestaña mantiene selector, descripción y tarjetas.
Recibe el directorio de guías que antes estaba en Home.

## Objetivo y composición

Entender qué cambia entre Quebrada, Valles, Yungas y Puna y elegir una.
Hero → selector de cuatro regiones → región activa con texto y acceso →
tarjetas de lugares → guías de esa región → mapa/travesía.
Fotos: Purmamarca para Quebrada, Yala para Valles, Calilegua para Yungas,
Pozuelos para Puna. Las fotos de región no se atribuyen a todos sus sitios.

## Datos y comportamiento

`getZonas()` aporta nombre, descripción y orden; `getLugares(zona)`
aporta lugares. Selector regional en orden editorial
Quebrada/Valles/Yungas/Puna; documentar que es orden editorial, no ID.
Región activa por query; primera entrada sin query presenta Quebrada.
Los selectores son enlaces reales a `/zonas?zona=:slug`: seleccionar actualiza
URL y lleva a la ficha de la región; el historial y un enlace compartido
funcionan sin estado en memoria. «Ver región en mapa» conserva zona.
«Conocer lugar» abre su detalle.
La introducción editorial de cada región se mantiene separada del
contenido de transporte. Guías según su contrato real, sin bio/foto
supuestas para completar una tarjeta.

## Estados y responsive

Zona vacía: conservar descripción y foto, ofrecer otras regiones.
Error de lugares: reintento solo de esa consulta, sin borrar selector.
Slug inválido: estado explícito y enlace a todas las zonas.
Desktop cuatro selectores en una fila, tablet/móvil 2×2. Los selectores
son enlaces focuseables con nombre accesible; no exigir gestos ni hover.
La selección actual se distingue en el contenido y el selector.

## Aceptación y pruebas previstas

- Z01: selección muestra solo lugares de la zona y actualiza URL.
- Z02: enlace directo a Puna y Back restauran región.
- Z03: foto/altitud/acceso corresponden al lugar, no al destacado general.
- Z04: error, vacío y región desconocida tienen salida.
- Z05: selección y foco visibles en móvil/teclado; textos largos no cortados.
- Z06: mapa recibe zona y el detalle recibe slug, nunca un nombre traducido.

## Alcance futuro / dependencias

Crear `frontend/src/app/zonas/{zonas.ts,zonas.html,zonas.css,zonas.spec.ts}`;
el integrador actualiza rutas; reutilizar catálogo, tarjetas y header compartido.
Migrar vínculos del antiguo panel de Home cuando esta ruta exista,
manteniendo compatibilidad con enlaces antiguos. Test de componente
para región/estados y E2E Home → zona → lugar → mapa.

## Fase 1 — contrato de implementación

Sistema: `docs/maquetas-2026-11/fase-1/design.md`. R2: hero interior con
«Descubrí Jujuy por sus regiones»; selector horizontal de cuatro regiones;
descripción y acceso a la izquierda, tarjetas de localidades/lugares a
la derecha, footer verde. R1 complementa enlaces a localidades clave.
No implementar cuatro bandas a sangre antes de la región activa.

Componentes: PageHero, RegionSelector, PlaceCard, CollectionState y shell.
Selector con enlaces reales y `aria-current`, no tabs con teclado
incompleto. A 768px selector 2×2 y contenido apilado; en móvil tarjetas
una por fila. Sin scroll horizontal de toda la página.

La selección es `zona` en query, por slug real. Si no hay query, elegir
Quebrada; si la hay inválida, mostrar error recuperable. Respuesta de
la región anterior no sobreescribe la actual. Localidades se agrupan
por `datos_json.localidad`; no crear fichas de localidades inexistentes.
«Ver atractivos» lleva a `/explorar?zona=...`; cada lugar a su detalle;
«Ver en mapa» conserva zona. Acceso a colectivo enlaza Cómo llegar, sin
imprimir líneas 5/7/12 de la imagen sin datos que las respalden.

### Aceptación adicional

- Z07: hero, selector, texto y tarjetas reproducen la estructura de R2
  a 1440px; móvil mantiene los cuatro accesos y región activa visible.
- Z08: cambiar rápidamente Puna → Yungas y recibir Puna última no
  reemplaza Yungas; test con respuestas controladas.
- Z09: localidad sin ficha agrupa lugares reales; ningún enlace
  `/lugares/<nombre-localidad-inventado>`.
- Z10: colección vacía conserva identidad de región y ofrece otra;
  error permite reintentar sin resetear selector.
- Z11: directorio de guías filtra por zona usando `getGuias()`; registros
  sin zona no se asignan arbitrariamente a una región.
- Z12: vacío/error de guías no borra lugares; reintento solo de esa
  fuente. Sin foto/bio/contacto no hay avatar o enlace ficticio.
- Z13: fotos con personas corresponden a la región/lugar y conservan
  crédito; cambiar zona no inicia una rotación automática de fotos.

Guías se consultan con HospedajeService, una vez por entrada y con estado
independiente. Contenedor `id="guias"` para enlaces desde Home.
Mostrar nombre, especialidad disponible, fuente y
verificación; no «nuestros guías» sin relación acreditada. Perfiles
enriquecidos requieren material adicional del manifiesto editorial según
`docs/maquetas-2026-11/contenido-pendiente.md`; no cambiar el DTO para
inventar años de residencia o reservas. Sin registros, estado vacío
útil y acceso al canal de registro solo si existe.

### Alcance y dependencias

Solo `frontend/src/app/zonas/{zonas.ts,zonas.html,zonas.css,zonas.spec.ts}`.
Rutas/header son del integrador 042, tarjetas de base 042.
Depende de base compartida; no de backend nuevo. Tests Z01–Z13,
Router/Back y A01–A18. Skills `badesign-skill` + `emil-design-eng`;
`kero-audit` antes de cierre. No ejecutar como segundo slice de Zonas.
