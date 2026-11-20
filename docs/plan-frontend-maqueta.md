# Plan de frontend — maqueta «Descubrí Jujuy»

2026-11-15. Propuesta preparada a partir de las imágenes de Franco y del
frontend actual. No se lanzaron slices ni se modificó código de la app.

## Objetivo y fuentes

Reproducir la composición del Home: foto panorámica, titular a la izquierda,
buscador Desde/Hasta, papel cálido, mapa con yapa lateral, cuatro regiones,
banda Dormir/Travesía y footer. Usar el logo y la ilustración entregados.

Se revisaron las imágenes, `PARTE.md`, `docs/plan-cierre.md`, el sistema
visual, inventario, specs 036 y 039–045, rutas, estilos, Home, mapa,
servicios de transporte, detalle, Travesía y tests cercanos.

El plan de cierre del 15/11 contiene decisiones posteriores a `PARTE.md`:
A0 absorbido por 040, header 042, mapa 043 y Travesía 044. Este plan
complementa esos slices y conserva sus decisiones de producto.

La búsqueda de fotos ya está documentada en
[seleccion-imagenes-frontend.md](seleccion-imagenes-frontend.md):
11 fotos descargadas para revisión. Franco autorizó el hero con ruta sola:
se elige RN52/Cuesta de Lipán de Bernard Gagnon; quedan dos necesidades
principales pendientes, Termas de Reyes y Caimancito. No confundir las versiones de revisión con assets
optimizados ni con fotografías ya integradas.

## Composición y comportamiento

| Bloque | Implementación prevista |
|---|---|
| Header | Logo nuevo; Zonas, Mapa, Imperdibles, Dormir, Travesía, Cómo llegar; CTA «Planificá tu viaje». Menú móvil y controles de sesión conservados |
| Hero | Titular y bajada de la maqueta; foto con recorte desktop/móvil y velo localizado que mantenga legibilidad |
| Buscador | Formulario real con labels. Terminal como origen inicial, destino sin seleccionar; destinos agrupados por localidad. Envía a `/como-llegar/<slugLugar>?origen=<slug>` |
| Transporte | Nota breve y explicación de procedencia; sin horas de ejemplo. GPS únicamente tras una acción del usuario |
| Mapa | Texto a la izquierda, Leaflet/OSM al centro, yapa editorial a la derecha. Lugares y paradas distinguibles; Pueblo/Cruce separados |
| Regiones | Quebrada, Valles, Yungas, Puna. Cuatro tarjetas que abren el panel de zona existente |
| Imperdibles | Filas editoriales conservadas según el plan de cierre |
| Dormir / Travesía | Banda partida; Dormir despliega el listado real con verificación visible. Travesía usa la ilustración nueva y enlaza al planificador |
| Guías | Franja compacta con datos o estado vacío y enlace al registro |
| Footer | Variante clara del logo, frase de marca, enlaces existentes y créditos de imágenes |

OSM reemplaza la imagen satelital de la maqueta. No se agregan lupa global,
desplegables sin contenido, redes sin cuentas ni enlaces sin destino.
El botón del buscador sí tiene función. Se conservan Imperdibles y Guías,
aunque el Home resulte más largo que la captura.

«Yapa destacada» usa un lugar del catálogo; Pucará de Tilcara sigue siendo
la propuesta editorial. La foto conseguida de Cuesta de Lipán no crea por
sí sola una ficha o una ruta. La banda de próximas salidas desaparece solo
cuando Cómo llegar cubra esa consulta, como exige el 040.

## Sistema visual y assets

Integración local realizada en el alcance `047-fotos-actividades`:
RN52/Cuesta de Lipán en el hero y las 33 imágenes de la lista en
«Jujuy en imágenes», dentro del Home, con filtros por región. Se generaron
105 variantes WebP sin ampliar imágenes. Autor, fuente y licencia se
muestran debajo; foto y fuente enlazan al original. Las 22 referencias
mantienen el permiso pendiente. Esta sección no agrega fichas, coordenadas
ni transporte al catálogo y funciona sin consultar la API.
Los demás cambios del rediseño siguen en sus respectivos slices.

- Fraunces en titulares, Archivo en textos y controles. El lettering del
  logo se conserva como imagen, no se reconstruye con una fuente parecida.
- Base: tokens vigentes de `styles.css`, sin introducir Tailwind ni otra
  librería. Ocre y texto secundario difieren de valores antiguos de
  `docs/design.md`: no revertir mejoras de contraste.
- Papel rasgado y ornamentos simples en SVG; la banda de Travesía usa
  la ilustración entregada, con espacio libre para texto.
- Preparar `frontend/public/brand/` dentro del alcance del 042: logo
  recortado, variante clara, ilustración y procedencia. Los PNG ya tienen
  transparencia; revisar contornos al componerlos sobre papel y verde.
- Fotos con `srcset`, `sizes` y dimensiones reservadas. Hero prioritario;
  fotos inferiores lazy. Las nuevas asignaciones de lugares necesitan
  alcance explícito de datos/assets, no cambios escondidos dentro del 036.
- Por pedido de Franco, mostrar bajo cada foto el autor/crédito y la
  fuente en texto de 14 px, legible y siempre visible. La foto y el enlace
  del crédito llevan a la página original. Mantener la navegación a la
  ficha del lugar como acción independiente, sin enlaces anidados.
  La galería de revisión ya aplica este formato. Las 22 referencias sin
  licencia confirmada siguen requiriendo permiso antes de publicar:
  atribuir la fuente no reemplaza la autorización.
- El hero usa RN52/Cuesta de Lipán sin colectivo, conforme a la decisión
  posterior de Franco. Actualizar H-01 y la exigencia de colectivo en el
  spec antes de implementar; conservar autor y licencia CC BY-SA 4.0.
- La lista adicional de actividades tiene su propia galería y manifiesto
  en `docs/mockups/fotos-actividades/`. Descargar una foto no verifica
  horarios, transporte, dificultad, apertura ni disponibilidad de la actividad.

## Responsive y estados

Desktop: márgenes comunes, mapa en tres columnas y banda final partida.
Tablet: reorganizar mapa/yapa y regiones 2×2. En 390/360: menú compacto,
buscador apilado, mapa de 360 px de alto con leyenda debajo, yapa después
del mapa, regiones en una columna y banda final apilada.

No fijar la altura total a los 1295 px de la captura. Verificar 320 px y
zoom 200%, controles de 44×44 px e inputs de al menos 16 px. Menú con
Escape, foco restaurado y cierre al navegar; si es modal, fondo inactivo
y foco contenido. Ilustración decorativa sin movimiento continuo.

Diseñar carga, vacío, error y reintento para catálogo, paradas, hospedajes
y guías. Un error de paradas no elimina el catálogo. Coordenadas nulas no
crean marcadores. Fuente fallida y pendientes siguen el contrato del 039
y la presentación del 040. No rellenar estados vacíos con datos de muestra.

## Orden de ejecución

| Paso | Slice | Entrega |
|---|---|---|
| 0 | Preparación | Incorporar la selección y el hero de ruta sin colectivo al inventario; corregir alcances/contratos antes de lanzar |
| 1 | 042 | Assets de marca, header compartido, menú y títulos; coordinado con el 039 de datos |
| 2 | 040, después de 039+042 | Transporte honesto, próximas salidas y parámetro de origen para el buscador |
| 3 | 043, después de 039 | Paradas y leyenda en el mapa. Coordenadas mantienen su tarea independiente 041 |
| 4 | 036, después de 040+042+043 | Home completo, buscador, regiones, bandas y footer |
| 5 | 044, después de 040+046 | Travesía v2 según su prototipo; agregar dependencia 043 si reutiliza su contrato |
| 6 | 045 | Yapas dentro del día, apoyadas en datos validados |
| 7 | Integración | Fotos, comparación visual, pruebas de flujos y recibo |

Correcciones necesarias en los specs:

1. **042:** reemplazar el logo viejo de Yapa en `docs/mockups/logo/` por
   el entregado. Agregar assets y los `.ts` de las páginas al alcance para
   importar el header standalone.
2. **042:** `app.config.ts` ya configura `withInMemoryScrolling`.
   Verificarlo; no repetir una implementación existente.
3. **036:** permitir usar `public/brand/` y sustituir el dibujo de G-02
   por la ilustración. No usar `foto.ts` para logos: presupone variantes
   fotográficas JPG/WebP.
4. **036/043:** definir cómo llega el catálogo de paradas al Home. El 039
   explicita coordenadas nulas de Pueblo en `/travesia/contexto`, pero
   debe aclararse el mismo contrato para `/transporte/paradas` si se usa
   `TransporteService.getParadasRN9()`.
5. **043:** incluir `orden_en_linea` en el tipo que necesita la conexión
   esquemática; validar latitud y longitud. Una línea no demuestra cobertura.
6. **044:** definir el componente de mapa del plan antes de prometer días
   activos/atenuados y selección de paradas con una API que hoy no lo ofrece.
7. **Fotos:** definir la tarea que integra las imágenes seleccionadas y
   cambia sus asignaciones; Valles no queda resuelto usando el Cabildo
   como fallback. Las fotos de hoteles siguen condicionadas.

## Criterios de aceptación

- Tests de buscador/navegación, query de origen, menú/foco, panel de zona,
  estados de datos, coordenadas nulas y conservación de sesión/guardado.
  Reutilizar los archivos de pruebas existentes donde corresponda.
- Tests frontend y build verdes; checks del repo con DB descartable,
  conforme al bloqueo B-01. No ejecutar contra bases compartidas.
- Auditoría en 1440, 1024, 768, 390 y 360; comprobaciones a 320 y zoom 200%.
  Contraste, foco, hit areas, teclado, reduced motion y ausencia de overflow.
- Comparación con la maqueta a 1215 px, con la excepción autorizada del
  hero de ruta sin colectivo, más capturas responsive. Evaluar
  composición, recortes, tamaño visible del logo y bordes con transparencia.
- Créditos completos y visibles; ninguna foto de un sitio asignada a otro.
- Una sola petición de hero y preload consistente. Medir bytes, LCP y CLS
  antes/después con el mismo perfil, además de los budgets de Angular.
- Verificar GPS denegado, fuente caída, catálogo vacío y fallo de tiles.
  Probar en teléfono real cuando esté disponible; distinguirlo de emulación.
- Recibo con archivos, resultados, capturas y gaps. No declarar fidelidad
  completa mientras falten decisiones de foto/recorte o evidencia de QA.
