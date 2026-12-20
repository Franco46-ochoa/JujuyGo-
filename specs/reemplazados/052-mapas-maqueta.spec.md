# 052 — Mapa: explorar, ver el destino y consultar cómo llegar

> **REEMPLAZADO por la implementación de `/mapas` en el rediseño deployado (`07bbe14`)** (Franco, 2026-12-20).
> No lanzar este slice.

Estado: fase 1, revisión 2 autorizada; especificación, no implementación.
Ruta `/mapas`, título «Mapa». Reemplaza el contrato previo de hero y
formulario permanente. R2 aporta lenguaje visual; la nueva composición
se define aquí. Sistema y contratos: `docs/maquetas-2026-11/fase-1/`.

## Objetivo y composición

Descubrir lugares geográficamente, ver qué hay en ellos y elegir cómo
llegar o agregarlos a una travesía.

Desktop: header compacto sobre papel → «Explorá Jujuy» y búsqueda por
lugar/localidad → panel lateral de 320px y mapa flexible. Sin hero
fotográfico alto antes del mapa. Filtros regionales, capas y resultados
viven en el panel; fotografía aparece en fila/ficha del lugar.
La altura del mapa aprovecha el viewport, con mínimo orientativo 480px
solo cuando cabe; evitar mínimos que corten acciones a 200% de zoom.
Footer después del área de trabajo, sin overlay sobre controles.

```text
Header: logo · cinco secciones · buscar · Planificá tu viaje
Explorá Jujuy                  [Buscar lugar o localidad]
-------------------------------------------------------
Región / capas / resultados | Mapa OSM y leyenda
Ficha del lugar elegido    | Pins de lugares y paradas
-------------------------------------------------------
```

Componentes: shell, búsqueda accesible, RegionSelector,
YapaMapaComponent, CollectionState, ficha visual propia de `mapas/`,
OriginDestinationForm solo en el flujo de Cómo llegar.

## URL, selección y datos

`q`, `zona`, `lugar`, `capas`, `origen`, `vista` según arquitectura.
`vista=lista|mapa` permite restaurar la vista móvil; default mapa.
`capa` se acepta como alias de lectura y se normaliza con `replaceUrl`.
Filtrado por `q` de nombres/localidades sin distinguir tildes ni
mayúsculas; intersección con zona. Es filtro del catálogo, no de horarios.

Lugares/zonas: CatalogoService. Paradas: TransporteService después de
039/041/043. Estados independientes por fuente. Lista contiene lugares
sin coordenadas con nota; no crear pins con `null`, NaN o fuera de rango.
Fit bounds a resultados geográficos válidos, sin mover foco de teclado.
Selección por pin o fila usa el mismo slug y abre la misma ficha.

Ficha: foto específica con crédito, nombre/localidad, descripción breve
y acciones «Ver detalle», «Cómo llegar», «Sumar a mi travesía».
Sin foto, mantener texto y acciones; no usar una fotografía de otro sitio.
No añadir aquí un carrusel animado. «Sumar» usa `/travesia?agregar=...`.
Cerrar ficha quita `lugar` de la URL y conserva filtros/origen/vista;
devuelve foco al disparador si sigue disponible, o al encabezado de
resultados. Selección oculta por filtro muestra aviso/limpiar según
arquitectura, nunca un pin invisible seleccionado.

Una parada seleccionada muestra nombre/tipo y datos disponibles en una
ficha de parada distinta; no le asigna foto de atracción ni acción de
agregar al itinerario como si fuera un Lugar.

## Flujo Cómo llegar

La exploración inicial no muestra Desde/Hasta.
Al accionar «Cómo llegar» en la ficha, abrir un panel de formulario con
el destino seleccionado y origen manual (o query válida).
Permitir cambiar destino por otro lugar real; validar antes de submit.
Origen default: terminal válida del catálogo de paradas, nunca slug
supuesto si la fuente no lo entregó. Si no hay origen disponible,
explicar y reintentar, sin bloquear lectura del lugar.

Submit → `/como-llegar/:slugLugar?origen=:slugParada` del contrato 040.
La consulta operativa sigue allí; no duplicar ruteo/horarios en Mapas.
Cerrar formulario devuelve a ficha y conserva selección. GPS únicamente
con acción explícita y contrato existente; denegación permite origen manual.
Fotos en el resultado operativo se proponen al consolidar 040, referidas
al destino resuelto, no a lugares fuera del recorrido.

## Capas y representación

Lugares óxido; paradas verde y símbolo diferente. Leyenda y atribución OSM
visibles. Pueblo y Cruce de Purmamarca siguen siendo entidades separadas.
«Conexiones» es esquema punteado de paradas ordenadas, no ruta vial.
Deshabilitar con motivo si faltan datos/orden; no fingir RN9/RN52/RN40.
Las polilíneas existentes conservan procedencia; no significan servicio
confirmado. Error de tiles deja lista, fichas y navegación operables.

## Móvil y accesibilidad

Debajo de 900px: búsqueda arriba, filtros compactos accesibles, mapa
amplio y ficha inferior desplegable al seleccionar.
Botones «Ver lista»/«Ver mapa» con estado; lista ofrece todos los lugares,
incluidos los que no tienen pin. Volver entre vistas conserva selección.
Ficha inferior no modal, con resumen/detalle por botón; arrastre opcional,
nunca necesario. Sin focus trap ni bloqueo permanente del scroll.
Escape/cerrar devuelve foco; no cubrir zoom, atribución o navegación.
El teclado virtual, safe areas y landscape deben dejar controles accesibles.
Si no cabe el panel a 200% de zoom, fluye bajo el mapa en el documento.
Con reduced motion, apertura/cierre/cambio de vista sin desplazamiento animado.

## Estados

Carga, catálogo vacío, cero coincidencias, error de catálogo, paradas
fallidas, tiles fallidos, ficha sin foto/coords y origen inválido.
Cada sección falla de forma aislada; reintento específico conserva URL.
Respuestas viejas no sustituyen filtros actuales. Sin resultados conservar
encuadre y ofrecer limpiar; no ajustar bounds a un array vacío.

## Criterios de aceptación

- M01: pin, fila, URL y ficha identifican el mismo lugar; selección de
  parada usa otra ficha y no muta el destino turístico silenciosamente.
- M02: coordenadas inválidas no producen marcador; fila/ficha permanecen.
- M03: `q` y región se intersectan; bounds solo con resultados válidos;
  cambios rápidos no recuperan resultados viejos ni duplican pins.
- M04: tiles fallidos conservan lista/ficha/enlaces y atribución; retry
  no crea otra instancia de Leaflet.
- M05: Pueblo/Cruce distintos; capas y leyenda no afirman cobertura vial.
- M06: GPS denegado conserva origen manual y no vuelve a pedir permiso.
- M07: toda información y acciones accesibles por lista/teclado;
  foco se restaura al cerrar ficha/formulario.
- M08: `capas`, alias `capa`, `q`, `zona`, `lugar`, `origen`, `vista`
  sobreviven Back/Forward sin bucles.
- M09: Cómo llegar revela formulario precargado; submit válido conserva
  origen/destino; al entrar por primera vez no muestra ese formulario.
- M10: fallo de paradas permite explorar y explica bloqueo del origen;
  foto fallida conserva contenido sin sustituirla por otro lugar.
- M11: selección fuera del filtro muestra salida explícita; cerrar ficha
  elimina solo `lugar`, no filtros ni vista.
- M12: salir/volver a ruta limpia listeners/mapa y no duplica consultas.
- M13: encabezado compacto deja mapa visible en primer viewport desktop;
  móvil ofrece lista/mapa y ficha expandible con botones, no solo gestos.
- M14: ficha contiene foto real/crédito y tres acciones; sin foto usa
  fallback. No fotos de actividades ajenas como si fueran parte de la ruta.
- M15: panel inferior a 320px, landscape y zoom 200% no tapa controles;
  Escape, reduced motion y teclado virtual mantienen acceso.

## Alcance de archivos y dependencias

`frontend/src/app/mapas/{mapas.ts,mapas.html,mapas.css,mapas.spec.ts}`;
subcomponente opcional `mapas/lugar-preview/*` para ficha.
No editar `yapa-mapa/*`: extensión de arquitectura es prerequisito 043.
Rutas/header/UI/servicios compartidos conservan sus dueños.
Dependencias: base 042, 039/041/043 y 040 para enviar consulta operativa.
Sin proveedor satelital, nuevos endpoints o nueva biblioteca de gestos.

Tests M01–M15; contrato de mapa en 043, router con servicios mockeados,
navegador con tiles bloqueados y panel móvil. A01–A18, build y QA.
Skills `badesign-skill`, `emil-design-eng`, `mobile-native`; `gestures`
solo si se agrega arrastre; `kero-audit` antes de cerrar.
