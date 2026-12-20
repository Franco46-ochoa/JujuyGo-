# 050 — Explorar: catálogo general

> **REEMPLAZADO por la implementación de `/explorar` en el rediseño deployado (`07bbe14`)** (Franco, 2026-12-20).
> No lanzar este slice.

Estado: propuesta. Maqueta `#explorar`; ruta futura `/explorar`.

Fase 1, revisión 2: recibe la búsqueda de Home R5 y la galería de
actividades trasladada. No tiene maqueta propia nueva. Sistema:
`docs/maquetas-2026-11/fase-1/design.md`. Contratos comunes:
`docs/maquetas-2026-11/fase-1/arquitectura.md`.

## Objetivo y estructura

Encontrar un lugar por nombre o localidad, comparar posibilidades y
llevarlo al mapa o a la travesía.

Header → título «¿Qué te gustaría conocer?» → búsqueda por nombre o
localidad → filtro de región → cantidad de resultados → mosaico de
lugares con fotografía específica → acceso a travesía.
La ficha compartida agrega descripción, altitud, mejor época y acceso.
La galería «Jujuy en imágenes» se ubica después de los resultados; el
equipo se presenta en Home, no se duplica en Explorar.

## Datos y acciones

- `CatalogoService.getLugares/getZonas`; no un nuevo endpoint de búsqueda
  para 17 lugares. Filtrado local normalizado sin distinción de tildes.
- Query `q`, `zona` y `localidad` restaura búsqueda y filtros.
- Nombre y «Conocer el lugar» llevan a `/lugares/:slug`.
- «Ver en mapa» lleva a `/mapas?lugar=:slug&zona=:zona`.
- «Sumar a mi travesía» usa el contrato compartido de intención:
  `/travesia?agregar=:slug`. No sobrescribe un plan existente.
- Filtro desconocido: aviso y acción explícita de restablecer; slug
  inexistente: estado de no encontrado, nunca excepción.
- No agregar un filtro de dificultad/precio/accesibilidad: no existen
  campos verificados para sostenerlo.

## Estados

Carga con espacio reservado; vacío por filtros ofrece «Limpiar filtros»;
vacío de catálogo ofrece reintentar; error conserva búsqueda y botón
reintentar. Una imagen fallida conserva nombre y acciones, sin asignar
una foto de otra localidad. Móvil: filtros apilados y una columna.

## Aceptación y pruebas previstas

- E01: «Tilcara» encuentra sus lugares y «Purmámarca» equivale a
  «purmamarca»; combinar con zona es intersección.
- E02: cero resultados anuncia cantidad y ofrece restablecer.
- E03: Back conserva query y región; enlaces abren URLs compartibles.
- E04: ficha permite teclado, Escape y retorno de foco en la maqueta;
  en Angular el detalle conserva su ruta.
- E05: agregar el mismo lugar no genera duplicado silencioso.
- E06: catálogo parcial y sin foto sigue operable.

## Alcance futuro / plan

Crear `frontend/src/app/explorar/{explorar.ts,explorar.html,explorar.css,
explorar.spec.ts}`; ruta a cargo del integrador 042; reutilizar servicios
y detalle. Header compartido 042 y contrato de agregado 055.
Tests de filtrado en el spec de componente; E2E para URL/Back y
Explorar → detalle → Travesía.

## Fase 1 — precisión de contrato y alcance

Componentes: PageHero, RegionSelector, PlaceCard y CollectionState.
Queries `q`, `zona`, `localidad`; combinarlas por intersección. Incluir
localidad permite el enlace «Explorar localidad» de Dormir.
Filtrar `datos_json.localidad`, sin asumirla presente en todos los
lugares. Texto normalizado para tildes/mayúsculas y espacios exteriores.
Un filtro desconocido muestra aviso y acción explícita de restablecer;
no se cambia a todas las regiones sin informar. Este comportamiento
evita el fallback silencioso a otra región.

El detalle sigue siendo ruta existente, no agregar modal de producción.
Búsqueda usa debounce y reemplaza entrada de historial; selectores
discretos crean entrada. Datos cargados una vez por página, filtros
locales; no requests por cada tecla para este catálogo.

- E07: `localidad=Tilcara` combinado con `zona` y `q` muestra solo
  coincidencias; datos sin localidad no se inventan para completar.
- E08: slug regional desconocido da mensaje y limpiar; Back restaura
  filtros sin ciclo de navegación.
- E09: buscar a teclado y borrar consulta mantiene foco; count usa
  `aria-live` y no anuncia un mensaje por cada imagen.
- E10: `/explorar?q=...` desde Home aplica consulta inicial; tildes,
  espacios y Back no pierden texto ni filtros.
- E11: galería de actividades existente se monta aquí, conserva créditos,
  fuentes, permisos y filtros propios; no consulta horarios.
- E12: cero resultados del buscador no se rellena con fotos de la
  galería: se distinguen el catálogo buscable y el contenido fotográfico.

La galería se monta en un contenedor `id="fotos"` para `/explorar#fotos`.
Reusa `fotos-actividades` por import, sin editar su componente
ni dataset. Tiene encabezado y filtros propios; `q` no aparenta buscar
ese inventario ni crear fichas a partir de una foto. Puede mantener su
filtro regional independiente, claramente etiquetado.
Base/integración habilita enlace/ancla de Home al nuevo destino antes
de retirar la galería antigua; no dejarla inaccesible entre slices.

Alcance exclusivo: los cuatro archivos `explorar.*` enumerados arriba.
`app.routes.ts` es del integrador 042; no editar componentes compartidos,
backend o seed desde 050. Depende de base 042; el contrato de intención
se define en arquitectura y lo implementa 055. La integración habilita
«Sumar» cuando ese consumidor esté disponible; no es dependencia
circular de compilación.
Pruebas E01–E12 y A01–A18 de `fase-1/implementacion.md`.
Skills: `badesign-skill` + `emil-design-eng`; `kero-audit` al implementar.
