---
version: anydesign-1
name: JujuyGo — Descubrí Jujuy, siete pantallas
source: "Maqueta de Franco, 1215x1295, y dos PNG de marca"
captured_at: 2026-11-15
description: |
  Papel cálido, paisaje de Jujuy a sangre y títulos editoriales.
  La herramienta de viaje mantiene la misma marca con controles legibles.
colors:
  primary: "#96502A"
  surface: "#F8EFE4"
  surface-elevated: "#FFF9EF"
  text-primary: "#1F2E28"
  text-muted: "#6B5D4E"
  border: "#B7A48D"
  forest: "#1F2E28"
  sand: "#E9CFA9"
  footer: "#16211D"
typography:
  display: {fontFamily: "Fraunces, Georgia, serif", fontSize: 56px, fontWeight: 500, lineHeight: 1.05}
  body: {fontFamily: "Archivo, Arial, sans-serif", fontSize: 16px, fontWeight: 400, lineHeight: 1.5}
spacing:
  base: 4px
  scale: [4, 8, 12, 16, 24, 32, 48, 64]
rounded:
  image: 4px
  button: 999px
components:
  button-primary: {backgroundColor: "{colors.primary}", textColor: "{colors.surface-elevated}", rounded: "{rounded.button}"}
  place-card: {backgroundColor: "transparent", rounded: "none"}
  zone-band: {backgroundColor: "{colors.forest}", textColor: "{colors.surface-elevated}"}
  ridge: {backgroundColor: "{colors.forest}", textColor: "{colors.surface-elevated}"}
---

# Design Analysis: JujuyGo

> Análisis con anydesign. Énfasis: reconstrucción y extensión a siete vistas.

Este documento conserva el sistema del prototipo `recorrido-v1`.
Para la implementación solicitada en fase 1, usar
[fase-1/design.md](fase-1/design.md), basado en las cuatro referencias
actuales y con precedencia definida por pantalla.

## Source

✅ La captura del usuario gobierna la composición. Los dos PNG son
marca/ilustración, no alternativas visuales. ✅ Fraunces y Archivo vienen
del código actual. ⚠️ Colores y medidas se ajustan para la reconstrucción;
no se afirma que sean valores extraídos del archivo original de diseño.

## TL;DR

Conservar el paisaje panorámico, papel, verde profundo y terracota, logo
original, recortes suaves y densidad compacta del Home. Extenderlos a
pantallas completas cuyo orden depende de la tarea.

## 1. Visual identity

### 1.1 Surface description

✅ En el Home la foto ocupa aproximadamente el tercio superior. Debajo:
texto/mapa/yapa; introducción/regiones; dos bandas; footer oscuro.
No usar secciones gigantes que desplacen el mapa dos pantallas hacia abajo.

### 1.2 Brand voice / Atmosphere

Español argentino con voseo. «Elegí», «mirá», «armá». Frases concretas:
qué hay, desde dónde se llega y qué falta confirmar. Sin superlativos,
testimonios sintéticos ni disponibilidad supuesta.

### 1.3 The "ONE brand thing"

El paisaje entra en contacto con el papel y con el dibujo de cerros:
Jujuy como cuaderno de viaje. El logo se usa como imagen transparente.

## 2. Design System (tokens)

{colors.surface} (#F8EFE4), {colors.forest} (#1F2E28) y
{colors.primary} (#96502A) forman la base, medidas por regiones sobre la
captura: el verde es casi negro desaturado (#182820–#24322A en la referencia)
y la terracota es apagada, no roja. Los títulos usan
{typography.display}, el contenido {typography.body}.
Escala 4 px, fotos de contenido con borde inferior de papel rasgado
(clip-path), controles redondos solo en CTA. Fotos sin sombras ni bordes
de tarjeta: la separación es por filetes finos sobre papel.
El papel se obtiene de un recorte sin texto de la referencia entregada.

## 3. Components

#### button-primary

44 px mínimos, texto centrado, foco de alto contraste y flecha SVG
cuando corresponde. Acción principal terracota; navegación secundaria
verde o contorno. Deshabilitado siempre con motivo legible.

#### place-card

Fila editorial, no tarjeta: número de índice en serif itálica, localidad,
título grande, descripción y acciones; la foto va al costado con borde
de papel rasgado y se alterna izquierda/derecha. Foto específica con
crédito visible; texto sin foto cuando no hay imagen correcta.
En Home las cuatro regiones sí son tarjetas comparables por la referencia.

#### zone-band

Banda fotográfica a sangre con degradado inferior, nombre de región en
serif, carácter y enlace. En escritorio cuatro columnas; el conjunto
termina en borde rasgado y un ornamento de cerros.

#### ridge

Silueta SVG de cerros en verde a baja opacidad entre secciones:
separa la apertura de la herramienta sin agregar cajas ni sombras.

### Shared elements

Header con las siete entradas y CTA de Travesía; versión móvil expandible,
Escape y devolución de foco. Footer con marca y enlaces reales al prototipo.
Filtros etiquetados; ficha con acceso, época y altitud; estados de datos.
Ilustración original en banda de Travesía; no recrearla como icono.

## 4. Layout

- Home: foto/buscador → mapa/yapa → cuatro regiones → Dormir/Travesía.
- Explorar: título/buscador → filtros → filas editoriales de lugares → ficha.
- Zonas: introducción → cuatro bandas fotográficas → región activa con lugares.
- Mapas: encabezado corto → filtros/lista a la izquierda y mapa amplio.
- Imperdibles: apertura fotográfica → filas editoriales grandes → plan.
- Dormir: foto de localidad identificada → filtros → directorio + consejo.
- Travesía: configuración → destinos ordenados + mapa/resumen.

Desktop 1215–1440, tablet 768–1024, móvil 390/320. En móvil el mapa queda
debajo de filtros, las regiones en una columna y las bandas se apilan.
No depender del hover para revelar acciones.

## 5. Reconstruction

HTML/CSS/JS aislados para revisar; Angular standalone al implementar.
Leaflet local para mostrar coordenadas reales. La referencia muestra mapa
satelital (tonos tierra #484028–#303020); el prototipo usa imágenes
satelitales Esri World Imagery con atribución para igualar ese material.
Decisión pendiente para producción: satélite Esri vs. capas OSM. Hero RN52 sin colectivo según
decisión previa documentada; no fotomontar un transporte.

## 6. Do's and Don'ts

### Do

- Do: usar el logo entregado y la composición de la referencia.
- Do: separar controles de revisión del producto.
- Do: medir colores por regiones de la captura, no estimarlos a ojo.

### Don't
- Don't: recuperar el wordmark viejo de Yapa o la composición anterior.
- Don't: usar fotos de otros sitios para completar una ficha.
- Don't: agregar estrellas de hoteles, reseñas o sellos sin fuente.
- Don't: usar la terracota saturada #A63F23 ni el verde luminoso #19382F;
  la referencia usa #96502A y verdes casi negros (#182820–#24322A).

## 7. Validation and open questions

✅ Referencias disponibles, catálogo y assets revisados. Probar contraste
en colores pintados, foco, estados, navegación, 320 px y capturas de cada
pantalla. Las fotos de personas, alojamientos y equipo requieren curaduría;
la selección editorial se presenta como propuesta. Ver pruebas.md y
contenido-pendiente.md. La aprobación estética corresponde a Franco.

- ¿La selección editorial propuesta representa los lugares que Franco
  quiere recomendar primero? Revisar con las maquetas.
- ¿Qué retratos, historias y contactos pueden publicarse? Contenido pendiente.
