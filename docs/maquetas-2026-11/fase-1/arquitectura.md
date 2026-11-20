# Arquitectura de frontend — fase 1

Revisión 2: Home R5, carrusel/collage, Mapa operativo y contenido humano.
Lo marcado como futuro sigue siendo contrato, no código implementado.

## Base verificada

Lectura del checkout del 2026-11-15, incluidos sus cambios locales.
`frontend/package.json` declara Angular ^22.2, TypeScript ~6.0,
RxJS ~7.8, Leaflet ^1.9, Supabase JS ^2.118 y Vitest ^5.
No hay Tailwind, Angular Material ni NgRx.

| Superficie | Evidencia actual | Consecuencia |
|---|---|---|
| Rutas | `app.routes.ts`: Inicio, detalle, Cómo llegar, Travesía, 404 | Zonas/Mapas/Imperdibles/Dormir/Explorar son páginas nuevas |
| HTTP | `provideHttpClient()` y servicios con `HttpClient` | Reutilizar clientes existentes; no agregar fetch paralelo |
| Reactividad | Signals en páginas, Observables en servicios | Signals para UI y computed; RxJS para cancelación de consultas |
| Mapa | `yapa-mapa.component.ts`: OSM real, import dinámico Leaflet, selección y rutas | Extender su API, no construir otro motor |
| Datos | `Lugar`, `Zona`, `Hospedaje`, `PlanTravesia` | Identidad por slug/ID, sin inferir campos desde el diseño |
| Guardado | `TravesiasGuardadasService.guardar` inserta en Supabase | Preservar sesión, serialización y tests existentes |
| Estilos | `styles.css`, Fraunces/Archivo, tokens y foco global | Cambiar por roles; no repartir hex por páginas |
| Fotos | `foto.ts`, galería `fotos-actividades`, assets públicos | Mantener créditos, fallback y reglas de licencias |

El comentario de `yapa-mapa` menciona CARTO, pero la llamada real usa
`tile.openstreetmap.org`. `docs/design.md` dice sin login en MVP, pero el
código implementa OAuth y guardado en cuenta: para esta fase manda el
comportamiento existente, no se elimina autenticación.
No se consultó el inventario cloud; los registros de seed no prueban
disponibilidad ni verificación actual.

## Límites y estructura

```text
Página lazy (URL, estado, composición)
  ├─ servicios existentes HttpClient / Supabase
  ├─ funciones puras de filtrado, curaduría y view models
  └─ componentes de presentación
       ├─ header / footer / hero / tarjetas / estados
       └─ yapa-mapa (único dueño de Leaflet y sus listeners)
```

Las páginas coordinan cargas y navegan. Los componentes reciben datos y
emiten intenciones; no consultan Supabase ni infieren horarios. No crear
una «página genérica» configurable que fuerce la misma composición.
Usar imports standalone, rutas `loadComponent` y estilos encapsulados.
Sin paquetes nuevos para esta fase.

Carpetas futuras bajo `frontend/src/app/`:
`site-header/`, `site-footer/`, `ui/`, `explorar/`, `zonas/`, `mapas/`,
`imperdibles/`, `dormir/`, `editorial/`; conservar `home/`, `travesia/`,
`fotos-actividades/` y `yapa-mapa/`.

## Componentes y contratos

Nombres propuestos, no exports ya disponibles. `input()`/`output()` de
Angular para contratos públicos. Los eventos de catálogo transportan
slugs, nunca nombres traducidos ni objetos de Leaflet.

| Componente / carpeta | Entrada | Salida / responsabilidad |
|---|---|---|
| SiteHeader / `site-header` | `variante: sobre-foto \| papel`, enlaces habilitados; slot `[acciones]` | Menú, ruta activa, restauración de foco; sesión permanece en su dueño |
| SiteFooter / `site-footer` | Enlaces existentes, créditos de marca | Footer verde compartido, sin URLs ficticias |
| PageHero / `ui/page-hero` | Título, bajada, foto/alt, créditos, breadcrumb | Un h1; slot de buscador solo en Inicio |
| PhotoCredit / `ui/photo-credit` | URL fuente, autor, licencia, descripción | Enlace seguro visible ≥14px; imagen y fuente independientes del enlace de detalle |
| RegionSelector / `ui/region-selector` | Zonas y `selectedSlug` | Enlaces con query y `aria-current`; 4 regiones, sin semántica de tabs incompleta |
| PlaceCard / `ui/place-card` | `Lugar`, foto/crédito, acciones disponibles, variante `contenido \| foto` | Enlaces a detalle/mapa; `agregar(slug)` cuando existe handler |
| EditorialCard / `ui/editorial-card` | Target editorial tipado, foto/crédito, título | Enlace a lugar/localidad/región según su tipo, nunca un Lugar fabricado |
| FeaturedPlace / `ui/featured-place` | Lugar resuelto del catálogo y texto editorial | Destacado en Imperdibles, sin calendario semanal ficticio |
| CollectionState / `ui/collection-state` | Estado, mensaje, acción de recuperación | `retry`; status/error accesibles, conserva espacio de contenido |
| DiscoverySearch / `ui/discovery-search` | Texto y modo `navegar \| filtrar` | `buscar(texto)`; Home navega a Explorar, Mapas filtra su catálogo |
| OriginDestinationForm / `ui/origin-destination-form` | Orígenes, lugares, selección, disponibilidad | `submit({origen, destino})`; se revela desde ficha de Mapas, no se monta en Home |
| RegionsCollage / `ui/regions-collage` | Fotos editoriales aprobadas, créditos | Dos marcos; fundido alternado, pausa/foco/visibility/reduced motion según H05–H07 |
| EditorialCarousel / `ui/editorial-carousel` | Targets resueltos, nombre accesible | Scroll nativo, flechas, foco visible; sin autoplay ni clones |
| TeamBlock / `ui/team-block` | Miembros publicables con retrato/bio/rol | Bloque humano del Home; 0 fichas válidas → sin bloque |
| TravelerStory / `ui/traveler-story` | Historia real autorizada, tipo y destino | Cita atribuida; distingue usar la app de visitar un lugar |
| LugarPreview / `mapas/lugar-preview` | Lugar seleccionado, foto/crédito, estado | Ver detalle, abrir Cómo llegar, agregar a Travesía, cerrar; misma ficha desde pin/fila |
| HospedajeCard / `dormir` | `Hospedaje`, media verificada opcional | Contacto permitido o motivo; no reutilizar Lugar como hotel |
| DaySelector / `travesia` | Días con fecha/estado, índice activo | Selección y agregar día; estado textual visible |
| DayTimeline / `travesia` | Día, eventos/tramos, selección, estado | Seleccionar, quitar, mover, deshacer; sin validación logística propia |
| TripSummary / `travesia` | Resumen derivado y estado de guardado/sesión | Guardar; no kilómetros inventados |
| YapaMapaComponent / `yapa-mapa` | API existente + extensión abajo | Solo representación geográfica y selección |

No extraer botones/inputs triviales si basta CSS y HTML nativo. Extraer
las piezas repetidas con comportamiento o contenido compartido. El
selector regional no es un filtro de intereses del plan.

### Contenido editorial compartido

Base 042 es dueña futura de `editorial/{editorial.types.ts,
editorial.data.ts,editorial.spec.ts}` y `ui/*`.
Un manifiesto separa selección de Imperdibles (lugares y categorías),
destacados del Home (targets tipados), fotografías del collage y fichas
de equipo/historias. Las pantallas solo leen; no mantienen copias.
No agregar un CMS, endpoint de testimonios o esquema nuevo a Supabase
para representar contenido aún no reunido.

```ts
type DestinoEditorial =
  | { tipo: 'lugar'; slug: string }
  | { tipo: 'localidad'; nombre: string; zonaSlug?: string }
  | { tipo: 'zona'; slug: string };
```

Resolver con catálogo/zonas. Lugar → `/lugares/:slug`; localidad →
`/explorar?localidad=...` (agregar zona si existe); zona → `/zonas?zona=...`.
Un target desconocido se omite, sin usar el nombre como slug inventado.
La selección de portada es un subconjunto editorial, no debe copiar el
orden ni convertir todas las categorías de la pestaña en diapositivas.

Contratos de fotos/personas en
[contenido-pendiente.md](../contenido-pendiente.md). Equipo/historias
pueden ser arrays vacíos. Nunca completar para satisfacer el layout con
personas o experiencias generadas. Los datos de guías de `getGuias()`
conservan su tipo; foto/bio/contacto requieren contenido real adicional,
no inferencias de los campos actuales.

Galería existente: 050 importa `fotos-actividades` y la monta en Explorar,
sin mutar su dataset ni sus permisos. 049 la retira de Home solo después
de integrarse el nuevo destino. 051 consume guías con estado independiente
del catálogo, filtradas por zona; no convierte a guías en miembros del
equipo ni inventa una asociación comercial.

### Límites de carga y movimiento del Home

Home solo necesita catálogo/zonas para resolver destinos editoriales.
El buscador y los enlaces principales funcionan antes de esa carga.
No importa Leaflet, no pide tiles, paradas, horarios ni GPS.
Mapa ilustrado es asset decorativo y enlace, sin controles cartográficos.

Collage: `opacity` con CSS, intervalo 7000ms y fundido 700ms; controlar
timer con visibilidad, foco, pausa y preferencia de movimiento. Decodificar
solo próxima foto. Evitar listeners/timers huérfanos al navegar.
Carrusel: scroll nativo con snap; no librería de animaciones ni gesto JS
que impida desplazarse verticalmente. No autoplay. Home es el único dueño
de estos dos comportamientos editoriales; las grillas de otras pestañas
no se convierten automáticamente en carruseles.

### Contrato de mapa

Disponible hoy: `lugares`, `centro`, `zoom`, `lugarSeleccionado`, `altura`,
`modoMini`, `interactive`, `rutaPuntos`, `rutaPolyline` y evento
`lugarSelected: Lugar`. Conservarlos para no romper Cómo llegar/detalle.

Extensión requerida al consolidar 043:

```ts
// Propuesta de contrato; coordenadas siguen admitiendo null.
interface ParadaMapa {
  slug: string;
  nombre: string;
  tipo: string;
  lat: number | null;
  lng: number | null;
  orden_en_linea?: number;
  coordenadas?: string;
}
// Inputs opcionales nuevos, con defaults compatibles:
// paradas: ParadaMapa[] = []
// conexion: boolean = false
// lugaresAtenuados: Lugar[] = []
// Outputs nuevos:
// paradaSelected: ParadaMapa
// tilesEstado: 'disponible' | 'error'
```

`lugares` contiene el conjunto activo; `lugaresAtenuados` solo contexto
de otros días. Si un slug está en ambos, gana activo y hay un pin.
Fit bounds usa activos válidos al cambiar selección de día/región; si
no hay coordenadas, mantiene encuadre. Ordenar conexiones por
`orden_en_linea`; sin orden completo no dibujar conexión automática.
`conexion` es esquema punteado con leyenda, no itinerario vial.
`rutaPolyline` conserva la geometría del servicio cuando existe, con su
semántica indicada por el consumidor. Nunca inferir kilómetros a partir
de segmentos rectos.

Validar `Number.isFinite` y rango lat [-90,90], lng [-180,180], sin
coerción `null → 0`; coordenadas inválidas conservan fila accesible.
Pueblo/Cruce distintos por slug. No mostrar pins agrupados como si fueran
paradas equivalentes. Selección de mapa no mueve el foco del teclado.
Al destruir: mapa, listeners y consultas propios se limpian. Un error de
tiles conserva lista, leyenda y selección; reintento no duplica instancias.

## Rutas, queries y navegación

| Ruta canónica | Query | Propósito |
|---|---|---|
| `/` | Sin query nueva | Home editorial; submit hacia `/explorar?q=...` |
| `/explorar` | `q`, `zona`, `localidad` | Catálogo general; extensión previa sin referencia nueva |
| `/zonas` | `zona` | Región activa; default Quebrada si no viene parámetro |
| `/mapas` | `q`, `zona`, `lugar`, `capas`, `origen`, `vista` | Lista/mapa, búsqueda, selección y origen para Cómo llegar |
| `/imperdibles` | `zona`, `categoria` | Selección editorial |
| `/dormir` | `zona`, `localidad`, `tipo` | Directorio de alojamientos |
| `/travesia` | `agregar` (slug de lugar) | Intención de agregar al borrador |
| `/lugares/:slug` | Sin query nueva | Detalle existente |
| `/como-llegar/:slugLugar` | `origen` (slug de parada) | Resultado de consulta operativa |
| `/como-llegar` | Contrato actual | Consulta libre existente |
| `**` | — | 404 existente |

Título visible «Mapa», URL `/mapas` por consistencia del paquete previo.
No crear `/mapa` como segunda página. `capas` usa lista ordenada separada
por coma de `lugares,paradas,conexiones`; default lugares y paradas.
`conexiones` solo se habilita con contrato y orden de paradas disponible.
Aceptar query antigua `capa` como alias de lectura y normalizar con
`replaceUrl`; una selección válida de `capas` tiene prioridad.

IDs de categoría editorial: `naturaleza`, `cultura`, `historia`,
`aventura`, `gastronomia`. Sin `categoria` equivale a Todos.
El manifiesto editorial por slug define pertenencia múltiple; no inferir
categorías desde el nombre o una fotografía. Antes de habilitar un filtro,
su clasificación debe estar revisada; categorías sin fichas quedan
deshabilitadas y explicadas.

Queries se decodifican con Router. Slug desconocido muestra aviso y
acción de limpiar, no un resultado de otra región silenciosamente.
Una query vacía equivale a ausente; capas desconocidas se descartan con
aviso y, si no queda ninguna válida, se usa el default.
En Mapa, `lugar` fuera de `zona` o `q` muestra «El lugar no pertenece al filtro»
con acción de quitar filtro; no enfocar un pin oculto.
Filtros discretos crean historial; búsqueda de texto usa debounce y
`replaceUrl`. Back/Forward restaura selección, no crea bucles de effects.
`localidad` se compara normalizada para buscar, conserva etiqueta original.
Al cambiar zona se limpia localidad incompatible.

`vista` acepta `mapa|lista`, default mapa; valor inválido normaliza con
`replaceUrl`. En móvil, el cambio de vista conserva filtros/selección.
Desktop siempre muestra panel y mapa; conserva `vista` para volver a
móvil. Abrir Cómo llegar es estado local de la ficha, con destino
precargado; submit navega al resultado existente. Cerrar ficha limpia
`lugar`, sin borrar `q`, `zona`, `capas`, `origen` ni `vista`.

Header final: Zonas, Mapa, Imperdibles, Dormir, Travesía y
CTA Planificá tu viaje. Lupa accesible «Buscar lugares» enlaza `/explorar`;
el buscador del hero envía texto a esa misma ruta.
Cómo llegar conserva URL y accesos desde mapa/fichas/footer, fuera de
las cinco secciones principales. Sin Yapas independiente ni submenús
sin contenido. Menú
<900px, Escape/cierre al navegar/foco restaurado; `aria-current`.
Preservar fragmentos antiguos del Home como anclas durante transición.
Home preserva anclas antiguas con bloques nuevos o accesos a la sección
trasladada (`/#fotos` → acceso a `/explorar#fotos`;
`/#guias` → acceso a `/zonas#guias`). El contenedor de guías de Zonas
usa `id="guias"`. Son IDs del contenido, no rutas nuevas.
No registrar imports de páginas aún inexistentes ni habilitar enlaces
hacia ellas antes de la integración.

## Estado y contratos de datos

```ts
type EstadoColeccion<T> =
  | { estado: 'cargando' }
  | { estado: 'listo'; datos: T[] }
  | { estado: 'vacio' }
  | { estado: 'error'; mensaje: string };
```

Es un view model propuesto, no un nuevo DTO backend. Mantener estados
independientes para catálogo, zonas, hospedajes, paradas y tiles. No usar
un `forkJoin` sin recuperación parcial que descarte todas las secciones
cuando falla una. `switchMap` o revisión de request para evitar que una
consulta vieja reemplace la región/destino actual. Cancelar al destruir.

| Dominio | Servicio y campos reales | Lo que NO se debe deducir |
|---|---|---|
| Lugares | `CatalogoService`: slug, zona_slug, foto, lat/lng, datos_json.localidad, descripción/acceso | Tipo turístico, ranking, frecuencia de transporte |
| Zonas | `getZonas`: nombre/slug/orden/descripción/destacado | Todo lugar comparte la foto del destacado |
| Hospedajes | `HospedajeService`: tipo/localidad/fuente/verificado/contacto_url | Foto, coordenadas, metros a parada, precio, rating o reservas |
| Transporte | `TransporteService`: paradas y Cómo llegar | Línea dibujada prueba servicio real |
| Travesía | `TravesiaService`: contexto/validar; `PlanTravesia` | `llegada: auto` significa modo auto |
| Cuenta | `AuthService`, `TravesiasGuardadasService` | Guardado local o link compartido ya existe |

### Travesía: edición, validación y guardado

Conservar `PlanTravesia { llegada, intereses, dias }`, fechas en cada
día y eventos con ID estable, lugar, hora, duración y parada. 046 agrega
contratos; sus tipos se incorporan de forma aditiva cuando esté listo.
`termina_en`, `condicional`, `fuente` y estados nuevos son dependencias
planificadas, no campos disponibles comprobados en el frontend actual.

Estado de configuración → borrador → validando → resultado vigente.
Toda edición incrementa revisión local, invalida resultado y vuelve a
pendiente. Respuesta con revisión anterior se descarta. Conflicto,
condicional, sin plan y fuente caída nunca muestran «cierra».
Resumen toma número de días/fechas/destinos del plan; horas solo de
tramos válidos y con etiqueta de procedencia. No mostrar suma de
traslados como duración completa del viaje.

`agregar` se resuelve contra catálogo una sola vez. Con plan, pedir día
destino; sin plan, conservar intención al configurar. Una vez consumida,
quitar query con `replaceUrl`; Back/reload no duplica eventos.
Una selección repetida en el mismo día avisa; permitir otro día mediante
acción explícita. Mover/quitar solo modifica día activo; Deshacer repone
el evento con ID/posición originales y revalida.

Guardado: estado aparte `idle/guardando/guardado/error`. Guardar no
certifica logística; se puede conservar un borrador con advertencia.
Una edición posterior quita el mensaje de guardado vigente. Bloquear
doble submit mientras guarda; error conserva plan editable.
Sin sesión, usar el flujo Google existente. Antes de un redirect externo,
preservar borrador/selección/intención en almacenamiento de sesión con
clave versionada `jujuygo.travesia.pendiente.v1`, sin tokens ni datos de
cuenta. Restaurar mediante serialización validada, manejar JSON inválido
y storage denegado; si falla, explicar antes de salir para no perder el
plan silenciosamente. Limpiar esa clave tras recuperación confirmada.
El guardado durable sigue en Supabase. Probar sin escribir en cloud.

## Matriz común de estados

| Evento | Representación | Recuperación |
|---|---|---|
| Carga inicial | Espacio reservado y status legible | Evitar flashes de vacío y foco movido |
| Cero datos | Mensaje de catálogo sin datos | Acceso a otra sección |
| Cero coincidencias | Filtros conservados y cantidad 0 | Limpiar filtros |
| Error HTTP | Mensaje junto a la sección afectada | Reintento de esa consulta |
| Foto fallida | Fallback textual con ratio reservado | Mantener acciones y créditos conocidos |
| Sin coordenadas | Sin pin, sí fila | Mostrar ubicación no confirmada |
| Tiles fallidos | Aviso junto al mapa | Lista siempre operable y reintento |
| GPS denegado | Origen manual | No volver a pedir automáticamente |
| Cambio de día/región durante carga | Estado de selección actual | Ignorar respuesta vieja |
| Formulario inválido | Error asociado al campo | Foco al primer error al submit |
| Fuente transporte no disponible | Procedencia y estado pendiente | No borrar datos manuales verificados |
| Error de sesión/guardado | Mensaje accionable, borrador intacto | Reintentar sin generar dobles guardados |
| Falta contenido humano autorizado | Sección editorial omitida | Publicar solo al reunir ficha real, no inventar |
| Próxima foto de collage fallida | Se conserva imagen visible | Saltar fallida sin aumentar frecuencia |
| Collage con foco/pausa/movimiento reducido | Contenido estable | Reanudar explícitamente tras foco o pausa; reduced motion queda estático |
| Carrusel con pocos elementos | Lista corta sin clones | Controles solo si hay desplazamiento |
| Cambiar lista/mapa móvil | Misma selección y filtros | Cierre/restauración de foco sin perder contexto |

`aria-live="polite"` para cantidad/carga; errores al submit asociados
por `aria-describedby`. No anunciar cada pin por separado.
