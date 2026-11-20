# Fase 1 — Arquitectura y SPECs

Fecha: 2026-11-15. Revisión 2 autorizada por Franco después de elegir
«Revista para soñar», carrusel, collage y nueva pestaña Mapa.
Entrega documental basada en cinco imágenes, recomendaciones del jurado
y el checkout actual. No inicia la implementación ni certifica
el prototipo anterior como reproducción de estas referencias.

## Entrada y precedencia

Inicialmente se recibieron cuatro archivos; después llegó un quinto
que reemplaza el Home. Cubren **seis vistas diferentes**. Explorar pasa
a recibir la búsqueda del Home y la galería de actividades, sin
atribuirle una maqueta nueva.

| ID | Archivo en `C:/Users/Elect/Downloads/` | Lectura y autoridad de composición |
|---|---|---|
| R1 | `Presentación UI de viajes JujuyGo.png` | Cinco vistas: variantes de selector de región, filtros de mapa, tarjetas, alojamiento y constructor de días |
| R2 | `Maquetas web de JujuyGo.png` | Referencia principal para Zonas, Imperdibles y Dormir; lenguaje visual del Mapa, cuya composición cambia en revisión 2 |
| R3 | `Planificá tu travesía por Jujuy.png` | Principal para Travesía desktop: configuración izquierda, cronología central, mapa y resumen a la derecha |
| R4 | `JujuyGo_ Descubrí Jujuy.png` | Referencia anterior de Inicio, reemplazada por R5; no combinar su buscador Desde/Hasta ni su mapa embebido con R5 |
| R5 | `JujuyGo_ Revista para soñar.png` | Principal para Inicio: búsqueda de descubrimiento, cinco accesos, collage regional/mapa ilustrado, Imperdibles, Dormir/Travesía y footer |

Precedencia: decisiones de esta revisión → R5 para Home, R3 para Travesía
y R2 para Zonas/Imperdibles/Dormir → R1 para detalles compatibles.
Mapa usa la composición operativa de SPEC 052: encabezado compacto,
búsqueda, panel de resultados y mapa amplio. No se recibieron diseños
móviles: su adaptación es una propuesta, no una observación de imágenes.

Dimensiones comprobadas: R1/R2/R3 1536×1024px; R4 1215×1295px;
R5 1213×1297px. Las imágenes permanecen en la carpeta de origen; este
paquete no las convierte en assets de producción.

Se intentó `analizar-imagen/vision.py` para los cinco archivos:
Gemini devolvió 403 por billing y Anthropic falló por conexión. El análisis
se basa en las imágenes visibles en la conversación; no hay informe
externo exitoso. Los tokens propuestos no se presentan como mediciones
de un archivo Figma.

Referencia externa aportada: [Adventor, ThemeForest](https://preview.themeforest.net/item/adventor-travel-wordpress-theme/full_screen_preview/33554129).
La vista mostró Cloudflare; la dirección pública encontrada
`adventor.wpengine.com` estaba inactiva. No se inspeccionaron sus
pantallas ni se le atribuyen tokens, animaciones o composiciones.
Los audios del jurado sí orientan el contenido: experiencias con
personas, presentación del equipo, historias reales y texto cercano.

## Decisiones incorporadas en revisión 2

- Home editorial R5; «¿Qué querés descubrir?» navega a `/explorar?q=...`.
- Cinco secciones principales: Zonas, Mapa, Imperdibles, Dormir, Travesía.
  Lupa enlaza a Explorar. Cómo llegar conserva su ruta y accesos desde
  mapa, fichas y footer, fuera de la navegación principal.
- Imperdibles del Home: carrusel manual, sin autoplay; en su pestaña,
  grilla con filtros.
- Regiones del Home: dos fotos superpuestas; cambia una por vez cada
  7 segundos con fundido de 700ms, pausa y alternativa estática.
- Mapa del Home ilustrado, con un enlace al mapa real; sin Leaflet ni
  consultas de transporte en Inicio.
- Pestaña Mapa: búsqueda/lista/pins sincronizados y ficha con fotografía.
  Desde/Hasta aparece al elegir Cómo llegar, con destino precargado.
- Galería de actividades en Explorar y guías en Zonas.
- Equipo antes del footer del Home; historias de viajeros solo con
  material real autorizado. Si falta contenido, se omite el bloque.
- Fotos de personas explorando combinadas con paisajes reales; copy con
  voseo y acciones concretas. Sin reseñas, guías ni experiencias sintéticas.

## Documentos y SPECs

- [Sistema visual y tokens](design.md).
- [Arquitectura, componentes, rutas y estados](arquitectura.md).
- [Plan, dependencias y aceptación transversal](implementacion.md).
- [Contenido, fotografías y confianza](../contenido-pendiente.md).
- SPECs [048](../../../specs/048-maquetas-siete-pantallas.spec.md),
  [049 Inicio](../../../specs/049-home-maqueta.spec.md),
  [050 Explorar](../../../specs/050-explorar-maqueta.spec.md),
  [051 Zonas](../../../specs/051-zonas-maqueta.spec.md),
  [052 Mapa](../../../specs/052-mapas-maqueta.spec.md),
  [053 Imperdibles](../../../specs/053-imperdibles-maqueta.spec.md),
  [054 Dormir](../../../specs/054-dormir-maqueta.spec.md),
  [055 Travesía](../../../specs/055-travesia-maqueta.spec.md).
- [Recibo de esta fase](recibo.md).

Los apartados «Fase 1» de los SPECs prevalecen sobre las descripciones
del prototipo `recorrido-v1`. Este último sigue siendo evidencia de una
propuesta anterior. `../design.md` describe esa propuesta; el sistema
visual para el nuevo trabajo es [design.md](design.md).
`docs/design.md` sigue gobernando el código vigente hasta que la tarea de
base visual lo sincronice. No hay aprobación visual de una implementación
derivada implícita en esta entrega.

## Decisiones de producto conservadas

- Angular standalone, TypeScript, CSS, RxJS, HttpClient, Leaflet/OSM.
- Marca JujuyGo; conservar identificadores técnicos `yapa*`.
- Hero de paisaje según R5; RN52 queda como alternativa disponible,
  no como foto obligatoria de la nueva composición.
- OSM real en las pantallas operativas; atribución visible. El acceso
  ilustrado del Home no representa una ruta calculada.
- Mantener autenticación y guardado Supabase existentes.
- Datos de transporte con procedencia; sin horarios ni calificaciones
  copiados de las maquetas.
- Créditos visibles y fotos de la localidad/lugar que representan.

## Diferencias intencionales frente a las imágenes

| Referencia | Resolución |
|---|---|
| Lupa, desplegables y navegación | Lupa funcional hacia Explorar; cinco secciones. Sin chevrons ni submenús hasta definir opciones reales; yapas dentro del plan |
| Estrellas, reseñas, metros a parada, cercanía de hoteles | No hay campos ni fuente suficientes. Mostrar verificación/contacto; cercanía deshabilitada con motivo |
| Tipos «hostel», «cabaña», «apart hotel» | Usar los tipos reales del contrato de hospedajes |
| «Yapa de la semana» de R1/R2/R4 | Solo en Imperdibles: destacado del catálogo, sin calendario ficticio. No hay yapa lateral en el nuevo Home |
| Auto como modo del plan | `llegada: auto` es forma de llegada, no motor de rutas en auto. Selector de modo no se habilita sin contrato nuevo |
| 08:00, 09:20, duración y kilómetros | Solo valores del plan/servicios con fuente; no inferir recorrido vial de una línea entre pins |
| Siete Colores dentro de un día Tilcara–Humahuaca | Vincular por slug/coordenadas: el atractivo está en Purmamarca; la maqueta no valida su logística |
| Guardar/compartir | Guardar usa cuenta existente; compartir público no tiene contrato y queda fuera de esta fase |
| Redes, contacto y FAQ | Solo enlaces existentes; equipo se muestra en Home sin inventar una página de contacto |

## Pendientes que afectan ejecución

Consolidar los alcances antiguos 036/042/043/044 con esta fase antes de
lanzarlos; se detalla exactamente qué falta en
[implementacion.md](implementacion.md). Verificar assets de marca y
licencias antes de publicar. Resolver fuentes 039/041/046 antes de dar
por confirmado transporte o validación. Es posible implementar los
estados parciales y vacíos sin inventar esos datos.
