# Inventario y trazabilidad

Leído del checkout actual el 2026-11-15, incluyendo modificaciones locales
previas. No es una auditoría de Supabase ni de la publicación de Vercel.

## Referencias

- `Downloads/JujuyGo_ Revista para soñar.png`, 1213 × 1297: Home vigente R5.
- `Downloads/JujuyGo_ Descubrí Jujuy.png`, 1215 × 1295: Home anterior R4,
  reemplazado. Fuentes y precedencia completas en `fase-1/README.md`.
- Revisión 2: carrusel manual, collage alternado, Mapa operativo y
  contenido humano. Adventor recibido como referencia, no inspeccionado.
- `Gemini_Generated_Image_45ex5545ex5545ex.png`: logo transparente.
- `Gemini_Generated_Image_konaz2konaz2kona.png`: cerros y vehículo, transparente.
- `docs/plan-frontend-maqueta.md`: decisiones anteriores; ruta sin
  colectivo, créditos visibles, OSM, transporte honesto.
- `docs/design.md`: sistema anterior Fraunces/Archivo. El usuario ahora
  extiende la dirección de la maqueta a las siete pantallas.

## Qué hay realmente

| Área | Fuente en el proyecto | Hallazgo / consecuencia |
|---|---|---|
| Navegación | `frontend/src/app/app.routes.ts` | Solo Home, lugar, Cómo llegar, Travesía y 404. Cinco secciones necesitan rutas propias |
| Catálogo | `catalogo.service.ts`, `catalogo.types.ts`, migración 001 | 4 zonas y **17** lugares iniciales; región, descripción, acceso, época y coordenadas |
| Zonas | `home/home.ts` y `home/home.html` | Panel dentro del Home; convertir en vista enlazable preservando acceso al detalle |
| Mapa | `yapa-mapa/` | Leaflet/OSM y selección de lugar; no confundir línea esquemática con cobertura |
| Transporte | `transporte.service.ts`, `como-llegar/`, `urbano.service.ts` | Corredor RN9, consulta de acceso, urbano/GPS; dependencias 039–043 antes de prometer conexiones |
| Hospedaje | `hospedaje.types.ts`, `hospedaje.service.ts`, migración 003 | 6 registros de Quebrada, todos sin verificar; sin fotos, contacto, tarifas ni disponibilidad |
| Guías | Tabla `guia`, `getGuias()` | Modelo disponible, sin filas en la migración inicial; tampoco hay foto o bio en el tipo |
| Travesía | `travesia/`, `travesias-guardadas.service.ts` | Fechas, llegada, intereses, días, eventos, validación, guardado y auth existentes |
| Yapas | `travesia.service.ts`, backend `yapa-llm.js` | Redacción y sugerencias; su viabilidad depende del validador |
| Fotografías | `frontend/public/img/CREDITS.md`, manifiesto de actividades | 33 fotos de actividades: 11 con licencia reutilizable y 22 solo referencia |
| Horarios | `docs/servicios-seed-pendientes.md` | Registros sin conciliación y estimaciones; no convertirlos en horarios confirmados |

Los datos del prototipo se extraen de las migraciones 001 y 003 sin
ejecutarlas. Se eligen fotos específicas disponibles: Pozuelos y Yala
usan sus fotos nuevas. Paleta del Pintor no se ilustra con Purmamarca,
ni termas con un cabildo. Cuando falta una foto, se muestra texto.

## Arquitectura de información propuesta

- `/`: Home editorial, búsqueda hacia Explorar; mapa ilustrado sin Leaflet.
- `/explorar`: catálogo general. Query `q`, `zona`, `localidad`; galería
  de actividades después de resultados, con sus filtros propios.
- `/zonas`: cuatro regiones. Query `zona` para región seleccionada.
- `/mapas`: búsqueda/lista/mapa y ficha visual. Queries `q`, `zona`,
  `lugar`, `capas`, `origen`, `vista`; alias legado `capa`.
- `/imperdibles`: selección editorial por slugs existentes.
- `/dormir`: alojamientos. Query `zona`, `localidad`, `tipo`.
- `/travesia`: ruta existente, conservar planes y sesión.
- `/lugares/:slug`: detalle existente, compartido por las siete entradas.
- `/como-llegar/:slugLugar?origen=...`: ruta operativa existente, conservar.

Explorar permite buscar lugares/localidades del catálogo; no promete
búsqueda en hoteles o galería. Zonas introduce cada región y sus guías.
Imperdibles es una selección editorial, no otro buscador idéntico.
Mapas prioriza relaciones geográficas. Dormir es consulta, no reservas.

El prototipo usa hashes para no colisionar con Angular. La ficha se abre
como diálogo de revisión; en producción sigue teniendo URL propia.
«Yapas» permanece como contenido editorial y dentro del plan, sin agregar
una octava pantalla que no fue pedida.

## Recursos de confianza

La procedencia de fotos, los límites de transporte y el estado de
verificación sí están respaldados por archivos. No hay testimonios
autorizados ni fichas completas del equipo. Su posición y contrato se
documentan, sin inventar avales para llenar la maqueta.
Equipo en Home antes del footer; historias reales opcionales en Home
y vinculadas a destinos en Imperdibles. Los guías son directorio aparte,
no miembros de equipo supuestos. Ver `contenido-pendiente.md`.
