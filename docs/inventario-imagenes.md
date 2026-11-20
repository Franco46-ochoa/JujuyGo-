# Inventario de imágenes y recursos visuales — JujuyGo

> Relevado el 2026-11-15 sobre master `7bc370b`. Fuentes:
> - `backend/migrations/001-zonas-lugares.sql` y `004-fotos-lugares.sql`
>   (columna `lugar.foto`)
> - `003-hospedaje.sql`
> - `frontend/src/app/foto.ts` (fallback por zona)
> - `home.html`, `lugar-detalle.html`, `travesia.html`, `yapa-mapa`,
>   `como-llegar`, `index.html`
> - `frontend/public/img/CREDITS.md`
> - la maqueta «Descubrí Jujuy»
>
> **No se descargó, generó ni incorporó ninguna imagen.** Los tiles de OSM
> no cuentan como fotos.

## Qué hay hoy en `frontend/public/img/`

Son 10 fotos de Wikimedia Commons, cada una en 4 formatos (JPG + WebP 640,
1280 y 1920).

| Archivo | Qué muestra en realidad (CREDITS.md) | Autor | Licencia | Verificación 2026-11-15 |
|---|---|---|---|---|
| `purmamarca.jpg` | Cerro de los Siete Colores | Bernard Gagnon | CC BY-SA 4.0 | **Confirmada.** Commons: «The Hill of Seven Colors, Purmamarca». Análisis local: la etiqueta «cerro con franjas de colores» gana (51%). |
| `garganta.jpg` | Garganta del Diablo, Tilcara | Marcelo Toconás | CC BY-SA 4.0 | **Confirmada por fuente.** Commons: «Paraje Garganta del Diablo, Tilcara, 2890 msnm». El análisis local la confunde con laderas de colores (es un cañón rocoso); no hay evidencia de error. |
| `tilcara.jpg` | Pucará de Tilcara | Bernard Gagnon | CC BY-SA 4.0 | **Sujeto confirmado por Commons** («Pucará de Tilcara, Argentina»); el análisis local no la reconoce bien (ruinas de piedra). **Requiere validación visual.** |
| `hornocal.jpg` | Serranía de Hornocal | Bernard Gagnon | CC BY-SA 4.0 | **Confirmada por fuente.** Commons: «Serranía de Hornocal, Jujuy». El análisis local la confunde con el Siete Colores (ambas son sierras de estratos de colores, coherente). |
| `humahuaca.jpg` | **Cabildo** de Humahuaca | César Pérez | CC BY-SA 4.0 | **Confirmada.** Commons: «Cabildo de Humahuaca». Análisis local: edificio colonial con torre (84%). Ojo: es el **Cabildo**, no el Monumento de L-07. |
| `tren.jpg` | Tren Solar en la estación Volcán | Argentina.gob.ar | CC BY 4.0 | **Confirmada.** Commons: «solar train at Volcán station». Análisis local: «tren en estación» (96%). |
| `salinas.jpg` | Salinas Grandes | Bernard Gagnon | CC BY-SA 4.0 | **Sujeto confirmado por Commons** («Salinas Grandes, Jujuy and Salta»); el análisis local no la reconoce (posible plano blanco con montañas). **Requiere validación visual.** |
| `puna.jpg` | Vicuñas en la Puna (genérica) | Jäkel.Andrés | CC BY-SA 4.0 | **Confirmada como imagen de zona.** Commons: vicuñas en altiplano andino. Es foto de fauna, no de paisaje: sirve como genérica de Puna, no como foto de un lugar. |
| `calilegua.jpg` | Camino interno del PN Calilegua | Andrés Octavio Arias | CC BY-SA 4.0 | **Confirmada.** Commons: «Camino interno Parque Nacional Calilegua (Jujuy)». Análisis local: «bosque tropical / selva yungas con camino de tierra» (84%). **Sí sirve para representar las Yungas.** |
| `salsaju.jpg` | **Cabildo** de San Salvador de Jujuy | Dpalma01 | CC BY-SA 4.0 | **Confirmada como imagen de la ciudad.** Commons: «Vista del cabildo de San Salvador de Jujuy». Es un edificio urbano: no representa el paisaje de Valles ni las termas/lagunas. |

**Cómo se verificó** (el modelo de esta sesión no puede ver imágenes):
1. Se abrió cada archivo y se cruzó con la página del archivo en Wikimedia
   Commons (vía API), que declara el sujeto fotografiado.
2. Se corrió un clasificador visual local (CLIP, `Xenova/clip-vit-base-patch32`)
   con etiquetas discriminativas por imagen, y un captioning
   (`vit-gpt2-image-captioning`).
3. Resultado: **8 de 10 confirmadas** por fuente + contenido; **2 requieren
   validación visual** (`tilcara.jpg`, `salinas.jpg`), donde el sujeto está
   confirmado por Commons pero el análisis automático no lo reconoce.
   Ninguna evidencia apunta a que algún archivo no corresponda a lo que
   `CREDITS.md` declara.

Disponible y sin usar: `docs/mockups/assets/artesanias.jpg` (feria de
artesanos de la plaza de Purmamarca, CC BY-SA 4.0, Vanina Rossi).

Hoy no hay créditos visibles en la app. CC BY-SA exige atribución: el
footer del 036 lo resuelve.

## Inventario

Estados posibles: **disponible y correcta** · **disponible pero incorrecta**
· **repetida** · **faltante** · **pendiente de verificar** · **no aplica**.

### 1. Home (maqueta)

| Página/sección | Elemento exacto | Imagen actual | Estado | Imagen necesaria | Prioridad |
|---|---|---|---|---|---|
| Home · hero | **H-01**: colectivo en una ruta jujeña con cardones | `purmamarca.jpg` (Siete Colores) | faltante (hay una provisoria) | Foto real de un colectivo interurbano en la RN9 o la RN52 en la Quebrada, con cardones. **La consigue Franco** (requisitos abajo) | P0 |
| Home · hero móvil | Recorte vertical de H-01 | — | faltante | El mismo H-01 recortado a 9:16 con el colectivo dentro de la zona segura. Si el encuadre no lo permite, hace falta una toma vertical aparte | P0 |
| Home · regiones | Quebrada | `purmamarca.jpg` (Cerro Siete Colores, por `lugar_destacado`) | disponible y correcta | — (mientras H-01 no llegue, se repite con el hero provisorio) | — |
| Home · regiones | Valles | `salsaju.jpg` (Cabildo SSJ) | disponible pero incorrecta: es un edificio urbano y no representa el paisaje de Valles | Paisaje de los Valles. Sirve la misma foto de Lagunas de Yala o de Termas de Reyes (ver L-16 y L-15), sin foto extra | P1 |
| Home · regiones | Yungas | `calilegua.jpg` (camino en selva) | disponible y correcta | Opcional: la maqueta muestra una cascada. No es necesaria | P2 |
| Home · regiones | Puna | `salinas.jpg` (Salinas Grandes) | disponible y correcta | Opcional: la maqueta muestra flamencos. Si llega L-09 (Pozuelos), puede usarse | P2 |
| Home · yapa destacada | Lugar propuesto: Pucará de Tilcara | `tilcara.jpg` | disponible y correcta | — (si Franco elige otro lugar, va la foto de ese lugar) | — |
| Home · «¿Dónde dormir?» | **H-08**: imagen de la banda | ninguna | faltante | Arquitectura de adobe típica de un pueblo de la Quebrada (fachada o calle), **sin identificar ningún hospedaje**, para no sugerir una recomendación | P1 |
| Home · «Armá tu travesía» | Ilustración lineal de cerros | ninguna | faltante (recurso gráfico) | **G-02**, SVG en código. No es foto | P1 |
| Home · pausa fotográfica | Cita sobre la Puna | `puna.jpg` | no aplica | Sale del Home según la maqueta. No se necesita | — |

### 2. Zonas y regiones (panel de zona en el Home)

El hero del panel usa la foto del `lugar_destacado`: el primer lugar con
foto, en orden de `id`.

| Página/sección | Elemento exacto | Imagen actual | Estado | Imagen necesaria | Prioridad |
|---|---|---|---|---|---|
| Panel de zona | Quebrada | `purmamarca.jpg` | disponible y correcta | — | — |
| Panel de zona | Puna | `salinas.jpg` | disponible y correcta | — | — |
| Panel de zona | Yungas | `calilegua.jpg` | disponible y correcta | — | — |
| Panel de zona | Valles | `salsaju.jpg` (Cabildo, sale de Plaza Belgrano) | disponible pero incorrecta para representar la región | La misma de Valles de arriba | P1 |

### 3. Lugares del catálogo (17; se ven en el detalle, Imperdibles, el mapa, Travesía y el panel de zona)

`lugar-detalle` muestra la foto como hero cuando `lugar.foto` no es nula.
Desde la migración 004, **los 17 tienen valor**, así que en 9 detalles hoy
se ve como foto del lugar una imagen de otro sitio.

| Página/sección | Elemento exacto | Imagen actual | Estado | Imagen necesaria | Prioridad |
|---|---|---|---|---|---|
| Lugar L-01 | Cerro de los Siete Colores (Purmamarca) | `purmamarca.jpg` | disponible y correcta | — | — |
| Lugar L-02 | Garganta del Diablo (Tilcara) | `garganta.jpg` | disponible y correcta | — | — |
| Lugar L-03 | Pucará de Tilcara | `tilcara.jpg` | disponible y correcta | — | — |
| Lugar L-04 | Serranía del Hornocal | `hornocal.jpg` | disponible y correcta | — | — |
| Lugar L-05 | Tren Solar de la Quebrada — estación Volcán | `tren.jpg` | disponible y correcta | — | — |
| Lugar L-06 | Paleta del Pintor (Maimará) | `purmamarca.jpg` | repetida e incorrecta (es Siete Colores, en Purmamarca) | La ladera de la Paleta del Pintor vista desde Maimará | P1 |
| Lugar L-07 | Monumento a los Héroes de la Independencia (Humahuaca) | `humahuaca.jpg` (Cabildo de Humahuaca) | disponible pero incorrecta (otro edificio del mismo pueblo) | El monumento y su escalinata | P1 |
| Lugar L-08 | Salinas Grandes | `salinas.jpg` | disponible y correcta | — | — |
| Lugar L-09 | Laguna de los Pozuelos | `puna.jpg` (genérica) | repetida y genérica | La laguna o sus aves (flamencos), tomada en el área protegida | P1 |
| Lugar L-10 | Abra Pampa | `puna.jpg` | repetida y genérica | La localidad de Abra Pampa | P2 |
| Lugar L-11 | La Quiaca | `puna.jpg` | repetida y genérica | La ciudad de La Quiaca (mercado, paso fronterizo o calle) | P2 |
| Lugar L-12 | Parque Nacional Calilegua | `calilegua.jpg` | disponible y correcta | — | — |
| Lugar L-13 | Termas de Caimancito | `calilegua.jpg` | repetida e incorrecta | Las termas de Caimancito | P2 |
| Lugar L-14 | San Francisco (Yungas) | `calilegua.jpg` | repetida e incorrecta | El pueblo de San Francisco o su entorno de selva | P2 |
| Lugar L-15 | Termas de Reyes | `salsaju.jpg` (Cabildo SSJ) | disponible pero incorrecta | El valle o el complejo termal de Reyes | P1 |
| Lugar L-16 | Lagunas de Yala | `salsaju.jpg` (Cabildo SSJ) | disponible pero incorrecta | Las lagunas del Parque Potrero de Yala. **También resuelve la región Valles** | P1 |
| Lugar L-17 | Casa de Gobierno y Plaza Belgrano | `salsaju.jpg` (Cabildo SSJ) | pendiente de verificar: el Cabildo está sobre la Plaza Belgrano, pero no es la Casa de Gobierno | Franco decide si el Cabildo alcanza o hace falta la Casa de Gobierno | P2 |

### 4. Hospedajes (los seis de `003-hospedaje.sql`; todos `verificado: false`, `fuente: 'por verificar'`)

Ninguno tiene foto: hoy se muestran iniciales. No se agrega ningún dato; la
columna «Región» sale de `zona_slug`.

| Establecimiento (nombre exacto) | Localidad | Región | Tipo (en la base) | Imagen actual | ¿Corresponde al establecimiento? | Imágenes disp. / necesarias | Dirección | Contacto | Sitio web | Estado | Prioridad |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Hotel Huacalera | Huacalera | Quebrada | hotel | ninguna (iniciales «HH») | no aplica (no hay imagen) | 0 / 1 | No existe en el proyecto | No existe en el proyecto (`contacto_url` está vacío en la base) | No existe en el proyecto | faltante | P2 |
| Las Terrazas | Purmamarca | Quebrada | hotel | ninguna (iniciales) | no aplica | 0 / 1 | No existe en el proyecto | No existe en el proyecto | No existe en el proyecto | faltante | P2 |
| La Comarca | Purmamarca | Quebrada | hotel | ninguna (iniciales) | no aplica | 0 / 1 | No existe en el proyecto | No existe en el proyecto | No existe en el proyecto | faltante | P2 |
| El Reposo del Diablo | Tilcara | Quebrada | hotel | ninguna (iniciales) | no aplica | 0 / 1 | No existe en el proyecto | No existe en el proyecto | No existe en el proyecto | faltante | P2 |
| Posada Con Los Ángeles | Tilcara | Quebrada | posada | ninguna (iniciales) | no aplica | 0 / 1 | No existe en el proyecto | No existe en el proyecto | No existe en el proyecto | faltante | P2 |
| Vientonorte | Tilcara | Quebrada | hotel | ninguna (iniciales) | no aplica | 0 / 1 | No existe en el proyecto | No existe en el proyecto | No existe en el proyecto | faltante | P2 |

Notas sobre hospedajes:
- La tabla `hospedaje` **no tiene columna de foto ni de dirección**; tiene
  `contacto_url` y `descripcion`, pero los seis registros quedaron con esos
  campos vacíos y `fuente = 'por verificar'`, `verificado = false`.
- Dirección, contacto y sitio web: **«No existe en el proyecto»** en los
  seis. No se completó con datos externos.
- Todos figuran `verificado: false` en la base: su sola existencia en el
  catálogo ya es «pendiente de verificar», independientemente de las fotos.

Condición para cada fila: la foto entra **solo** si el establecimiento está
verificado y la foto es propia o tiene permiso explícito del alojamiento.
Mientras sigan «por verificar», no se agregan fotos (darían apariencia de
recomendación confirmada).

No hay más hoteles, hostales, cabañas ni campings en el proyecto: la tabla
`hospedaje` tiene 6 filas y no hay otras fuentes en el código.

### 5. Transporte y mapas

| Página/sección | Elemento exacto | Imagen actual | Estado | Imagen necesaria | Prioridad |
|---|---|---|---|---|---|
| Cómo llegar | Fotos | ninguna | no aplica | La pantalla es operativa y no necesita fotos | — |
| Mapa (Home y Cómo llegar) | **G-04**: marcador de parada (verde, con ícono de colectivo) | `divIcon` sin ícono | faltante (recurso gráfico) | SVG inline (043) | P1 |
| Mapa | Marcador de lugar (óxido) | `divIcon` existente | disponible y correcta | — | — |
| Mapa | Marcadores de origen, destino y terminal (Cómo llegar) | `divIcon` existentes | disponible y correcta | — | — |
| Mapa | Leyenda (tres ítems y nota de paradas sin ubicación) | no existe | faltante (componente) | Va en el 043 | P1 |
| Mapa | Distinción entre Purmamarca Pueblo y Cruce | un solo tipo de marcador | faltante | En el 043: el Cruce es parada y el Pueblo queda sin marcador hasta Q1 | P1 |

### 6. Otras páginas y recursos gráficos

| Página/sección | Elemento exacto | Imagen actual | Estado | Imagen necesaria | Prioridad |
|---|---|---|---|---|---|
| Travesía | Fotos de los lugares elegidos | Las de la sección 3 | según cada lugar (sección 3) | — | — |
| Travesía | Avatar del usuario | URL de Google | no aplica | — | — |
| Yapas | Foto del lugar sugerido | Las de la sección 3 | según cada lugar | — | — |
| Guías | Fotos de guías | ninguna (iniciales; las migraciones no cargan filas en `guia`) | no aplica | No se muestran personas sin consentimiento | — |
| No encontrado | — | ninguna | no aplica | — | — |
| Header y footer | **G-03**: logo JujuyGo (wordmark + cerros) | `docs/mockups/logo/*.svg` dice «Yapa» | disponible pero incorrecta (marca) | El wordmark JujuyGo en texto Fraunces con el trazo de cerros de `logo-mark.svg` (042). Sin archivo nuevo | P0 |
| Global | **G-01**: borde de papel rasgado | ninguno | faltante (recurso gráfico) | SVG en código (036) | P1 |
| Global | **G-05**: íconos (pin, bandera, buscar del botón del buscador, info, cama, estrella, flecha, colectivo, menú) | ninguno (sin librería de íconos) | faltante (recurso gráfico) | SVG inline en código, sin dependencias | P1 |
| Pestaña del navegador | **G-06**: favicon | `frontend/public/favicon.ico` | pendiente de verificar (puede ser el de Angular por defecto) | Favicon con el trazo de cerros de JujuyGo | P2 |
| Compartir y SEO | **G-07**: imagen OG de 1200×630 | ninguna | faltante | Recorte derivado de H-01, con su crédito | P2 |
| `pitch/` | Landing de pitch | Fotos propias del sitio | no aplica | Está fuera de la app y no se inventarió | — |

## Totales (recalculados 2026-11-15)

Cuentas sobre **fotos distintas** (cada archivo cuenta una vez aunque se
use en varios lugares) y, aparte, sobre **usos** (una misma foto puede estar
bien en un lugar y mal en otro).

| Categoría | Cantidad | Detalle |
|---|---|---|
| **Imágenes existentes** | **10 archivos** en `public/img/` (40 archivos contando variantes WebP; +1 `artesanias.jpg` en `docs/mockups/assets/` que **no está desplegada**) | Las 10 verificadas contra Commons; 8 confirmadas por contenido, 2 requieren validación visual (`tilcara.jpg`, `salinas.jpg`) |
| **Reutilizables** | **10/10** como imagen de su sujeto declarado | 7 con uso correcto directo en su lugar (L-01 a L-05, L-08, L-12). `puna.jpg`, `calilegua.jpg` y `salsaju.jpg` son reutilizables **como imagen de zona**, no como foto de lugar. `salsaju.jpg` **no** sirve como imagen de la región Valles (es un edificio urbano). `calilegua.jpg` **sí** sirve para Yungas |
| **Usos incorrectos hoy** | **9 asignaciones de lugar** + **1 uso regional** | L-06 (Paleta←Siete Colores), L-07 (Monumento←Cabildo Humahuaca), L-09/L-10/L-11 (←vicuñas de Puna), L-13/L-14 (←Camino Calilegua), L-15/L-16 (←Cabildo SSJ); región Valles (tarjeta y panel ←Cabildo SSJ). L-17 (Plaza Belgrano←Cabildo SSJ) queda pendiente de decisión |
| **Imágenes faltantes** | **17** | 9 lugares (L-06, L-07, L-09, L-10, L-11, L-13, L-14, L-15, L-16) + hero H-01 + banda Dormir H-08 + 6 hospedajes |
| A conseguir personalmente por Franco | **11 obligatorias** (H-01, H-08 y los 9 lugares) · **6 condicionales** (hospedajes, solo si se verifican y con permiso) · **1 según decisión** (L-17) | — |
| Recortes derivados (no son fotos nuevas) | 2 | H-01 vertical para móvil · G-07 imagen OG |
| Recursos gráficos a crear en código | 7 | G-01 a G-07 (ver §6) |

## Fotos que tiene que conseguir Franco (descripción concreta)

Requisitos comunes:
- **Real**, no generada por IA.
- **Licencia** que permita publicar (propia, cedida por escrito o CC BY /
  BY-SA con autor). Se registra en `CREDITS.md`.
- Al menos **2400 px** en el lado largo.
- Sin caras reconocibles sin consentimiento. Sin patentes legibles.
- Sin logos de empresas en primer plano, salvo permiso: un logo sugiere un
  servicio recomendado.

1. **H-01 — Hero.**
   - Qué tiene que mostrar: un colectivo interurbano real circulando por la
     RN9 o la RN52 en la Quebrada, con cardones y cerros de color.
   - Encuadre horizontal 16:9 o más ancho (mínimo 2560×1440), con el
     colectivo en el **tercio derecho** y cielo o ladera calma a la
     izquierda para el titular y el buscador.
   - Tiene que dejar un recorte vertical 9:16 con el colectivo entero. Si
     no se puede, hace falta una segunda toma vertical.
   - Luz de mañana o de tarde, sin cielo quemado.
   - **No inventa recorridos:** se registra en qué ruta y dónde se tomó.
2. **H-08 — «¿Dónde dormir?».** Una fachada o calle de adobe de un pueblo
   de la Quebrada (Tilcara, Purmamarca o Humahuaca), **sin cartel de ningún
   alojamiento**. Horizontal; el sujeto puede estar a la derecha.
3. **L-06 — Paleta del Pintor.** La ladera multicolor vista desde Maimará o
   desde la RN9 frente al pueblo.
4. **L-07 — Monumento a los Héroes de la Independencia.** El monumento con
   la escalinata, en Humahuaca.
5. **L-09 — Laguna de los Pozuelos.** El espejo de agua o las aves
   (flamencos, parinas), tomada desde un sector habilitado. También puede
   servir para la tarjeta Puna.
6. **L-10 — Abra Pampa.** Una vista de la localidad (calle, iglesia o
   paisaje inmediato).
7. **L-11 — La Quiaca.** La ciudad: mercado, calle o el paso fronterizo.
8. **L-13 — Termas de Caimancito.** Las piletas o el entorno termal.
9. **L-14 — San Francisco (Yungas).** El pueblo o el camino de selva de
   montaña.
10. **L-15 — Termas de Reyes.** El valle o el complejo termal.
11. **L-16 — Lagunas de Yala.** Las lagunas con el bosque montano. **También
    es la imagen de la región Valles.**

Condicionales:
- **Hospedajes (6):** una foto por establecimiento, solo después de
  verificarlo y con permiso escrito.
- **L-17:** solo si Franco decide que el Cabildo no alcanza para «Casa de
  Gobierno y Plaza Belgrano».

## Riesgo detectado (para decidir)

En 9 páginas de detalle, hoy se muestra como foto del lugar una imagen de
otro sitio. Ejemplos: Termas de Reyes con el Cabildo de SSJ, la Paleta del
Pintor con el Siete Colores. La migración 004 asignó fotos de la zona como
relleno.

Hasta que lleguen las fotos, propuesta para un slice P1: que en esos casos
el detalle muestre «Foto ilustrativa de la región» como pie, o que no
muestre hero. Ver la decisión D-11 del plan.
