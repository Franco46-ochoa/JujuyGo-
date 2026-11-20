---
version: anydesign-1
name: JujuyGo — fase 1 revisión 2
source: "R5: Home Revista para soñar; R2: Zonas, Imperdibles y Dormir; R3: Travesía; decisiones de revisión 2: Mapa y movimiento. Ver README.md."
captured_at: 2026-11-15
description: |
  Paisajes de Jujuy, papel cálido, títulos serif y acciones óxido.
  La información de transporte mantiene controles legibles y procedencia.
colors:
  primary: "#B5492A"
  surface: "#F4EDE3"
  surface-elevated: "#FFF9F0"
  text-primary: "#241610"
  text-muted: "#65554C"
  forest: "#183C32"
  transport: "#2E4A3E"
  accent: "#D2B477"
  border: "#CBB9A4"
  on-primary: "#FFFFFF"
typography:
  display: {fontFamily: "Fraunces, Georgia, serif", fontSize: 56px, fontWeight: 500, lineHeight: 1.1}
  heading: {fontFamily: "Fraunces, Georgia, serif", fontSize: 32px, fontWeight: 500, lineHeight: 1.2}
  body: {fontFamily: "Archivo, Arial, sans-serif", fontSize: 16px, fontWeight: 400, lineHeight: 1.5}
  caption: {fontFamily: "Archivo, Arial, sans-serif", fontSize: 14px, fontWeight: 400, lineHeight: 1.5}
spacing:
  base: 4px
  scale: [4, 8, 12, 16, 24, 32, 48, 64]
rounded:
  image: 4px
  card: 8px
  panel: 12px
  button: 999px
motion:
  feedback: 120ms
  disclosure: 180ms
  collage-fade: 700ms
  collage-interval: 7000ms
  collage-easing: "cubic-bezier(0.77, 0, 0.175, 1)"
components:
  action: {backgroundColor: "{colors.primary}", textColor: "{colors.on-primary}", rounded: "{rounded.button}"}
  filter: {backgroundColor: "{colors.surface-elevated}", textColor: "{colors.text-primary}", rounded: "{rounded.button}"}
  destination-card: {backgroundColor: "{colors.surface-elevated}", textColor: "{colors.text-primary}", rounded: "{rounded.card}"}
  itinerary-day: {backgroundColor: "{colors.surface-elevated}", textColor: "{colors.text-primary}", rounded: "{rounded.panel}"}
---

# Design Analysis: JujuyGo

> AnyDesign · 2026-11-15 · Reconstrucción y sistema para fase 1.

## Source

✅ Cinco imágenes del usuario identificadas R1–R5 en [README](README.md).
✅ Fuentes y tokens existentes leídos en `frontend/src/styles.css`.
⚠️ Medidas, radios y colores nuevos son decisiones de reconstrucción.
No se extrajo CSS de las imágenes ni se identificó una tipografía exacta
por sus píxeles. El script de visión no pudo completar el análisis.
R5 reemplaza a R4 en Inicio; las decisiones de carrusel/collage/Mapa son
de la conversación, no animaciones observadas en un PNG. Adventor no pudo
inspeccionarse: no es fuente de tokens ni layout medidos.

## TL;DR

El paisaje da identidad; el papel contiene la información. Usar la misma
marca en el Inicio editorial y en el planificador operativo, con mayor
densidad en este último. Las tarjetas de R2 son una elección explícita
de estas referencias, no deben sustituirse por filas por una regla genérica.

## 1. Visual identity

### 1.1 Surface description

✅ Personalidad: cálida, territorial, editorial; foto panorámica y serif.
✅ Clima: cuaderno de viaje, papel con borde irregular.
✅ Referencia visual: paisaje andino junto a controles de mapa funcionales.
✅ Densidad: hero editorial en R5, cronología densa en R3.
⚠️ Mapa usa encabezado compacto sin hero panorámico, según revisión 2.
⚠️ Posicionamiento: descubrir la provincia y organizar el viaje sin auto.

### 1.2 Brand voice / Atmosphere

Voseo argentino, nombres reales y acciones concretas: «Elegí», «Buscá»,
«Guardá». El paisaje invita; los datos permiten decidir. El diseño no
convierte una aproximación, foto ilustrativa o pendiente de verificación
en una promesa de servicio.
Mantener «Revista para soñar, instrumento para moverse» como titular del
Home y una bajada que explique elegir lugares, consultar acceso y ordenar
días. Evitar «experiencias únicas» como relleno. Equipo e historias con
voz real; no atribuir opiniones redactadas por IA a supuestos visitantes.
Ejemplos y condiciones en [contenido-pendiente.md](../contenido-pendiente.md).

### 1.3 The "ONE brand thing"

- ✅ Encuentro del paisaje con papel irregular y trazo de cerros.
- ✅ Vincula la marca a la geografía de Jujuy.
- ⚠️ Usar SVG decorativo, sin ruido sobre texto y controles.
- ✅ Reservarlo para hero, bandas y footer; nunca debajo de horarios.

## 2. Design System (tokens)

### 2.1 Colors

| Token | Hex | Role | Where it appears | Confidence |
|---|---|---|---|---|
| `primary` | #B5492A | Acción/selección | CTA, región activa, pins de lugares | ✅ código; conservado |
| `surface` | #F4EDE3 | Papel | Fondo general | ✅ código; conservado |
| `surface-elevated` | #FFF9F0 | Superficie legible | Inputs y tarjetas | ⚠️ propuesta |
| `text-primary` | #241610 | Texto principal | Cuerpo/títulos | ✅ código; conservado |
| `text-muted` | #65554C | Texto secundario opaco | Créditos y metadatos | ⚠️ reemplaza alfa sobre textura |
| `forest` | #183C32 | Verde profundo | Footer, resumen, título de mapa | ⚠️ aproximación de R2–R4 |
| `transport` | #2E4A3E | Transporte | Pins con colectivo | ✅ código; conservado |
| `accent` | #D2B477 | Acento claro/foco oscuro | Foco sobre verde | ✅ código; nuevo rol propuesto |
| `border` | #CBB9A4 | Separador decorativo | Bordes de paneles | ⚠️ no alcanza por sí solo para identificar controles |
| `on-primary` | #FFFFFF | Texto de CTA | Botón óxido | ⚠️ propuesta comprobada |

Alias futuros: `--oxido` → `{colors.primary}`, `--papel` →
`{colors.surface}`, `--tinta` → `{colors.text-primary}`, `--verde` →
`{colors.transport}`; sumar `--bosque` para `{colors.forest}`.
No cambiar silenciosamente el verde semántico de transporte.

### 2.2 Typography

| Token | Size | Weight | Line-height | Use |
|---|---|---|---|---|
| `display` | 56px | 500 | 1.1 | Hero desktop; móvil 36px |
| `heading` | 32px | 500 | 1.2 | Sección; móvil 28px |
| `body` | 16px | 400 | 1.5 | Texto y formularios |
| `caption` | 14px | 400 | 1.5 | Fuente/crédito/estado |

✅ Familias Fraunces/Archivo existentes; ⚠️ escala propuesta para estas
composiciones. Máximo 65ch en párrafos; cifras tabulares para horarios.
Itálicas donde la referencia vigente las muestra: bajada de R3 y título
de Imperdibles de R5; el titular principal R5 va en redonda. No recrear
el logo con texto. Atribución de Leaflet puede conservar 12px.

### 2.3 Spacing

⚠️ Escala propuesta 4, 8, 12, 16, 24, 32, 48, 64px. Separación de
secciones 32–64px; evitar heredar 110px entre todos los bloques, porque
R2 y R3 muestran interiores compactos. Gaps de grilla 16–24px.

### 2.4 Radii

⚠️ Imagen 4px, tarjeta 8px, panel 12px, CTA 999px. Radios internos
menores que externos por su inset. Filtros agrupados sin convertir cada
dato de transporte en una píldora.

### 2.5 Elevation system

| Level | Name | Treatment | Use |
|---|---|---|---|
| 0 | Contenido | Fondo y un borde, sin sombra | Tarjetas/paneles |
| 1 | Superpuesto | Sombra discreta solo cuando flota | Menú/diálogo |

⚠️ Decisión de implementación. Las sombras exteriores de los montajes
R1/R2 pertenecen a la presentación de las maquetas, no a la página web.

### 2.6 Borders

Separadores 1px `{colors.border}` (#CBB9A4). Controles identificables
mediante borde `{colors.text-muted}` (#65554C), label y estado.
Foco 2px con offset 3px: primary en claro; accent sobre forest.
Textura limitada a zonas decorativas y sin oscurecer el fondo de lectura.

### 2.7 Accessibility quick-check

Siete pares calculados en [design-a11y.md](design-a11y.md): todos AA para
texto normal. Óxido/papel 4.57:1; blanco/óxido 5.31:1; papel/forest 10.44:1.
Son colores planos, no una auditoría de píxeles renderizados. Foto,
textura, hover, selección y disabled deberán medirse en navegador.

## 3. Components Inventory

### 3.1 Generic components

#### action

CTA óxido, secundario verde/contorno; altura mínima 44px y padding 12/24px.
R1–R5 muestran reposo; hover/focus/busy/disabled son estados a implementar.
Busy conserva ancho y nombre; un botón deshabilitado tiene motivo visible.
CTA del header y banda Travesía: «Planificá tu viaje», mismo destino.

#### filter

Selector de región/categoría: nombre e icono, seleccionado óxido.
Checkboxes y selects nativos para multiselección y formularios.
Área táctil ≥44px; no depender solo del color. ⚠️ propuesta accesible.

#### destination-card

Foto 4:3 o 16:10, nombre, localidad, acceso y acción independiente.
R2 usa tarjetas en Zonas/Imperdibles/Dormir; R5 superpone nombre/localidad
en fotos del carrusel de Imperdibles del Home. Crédito siempre visible
fuera de la foto. La pestaña Imperdibles mantiene grilla con filtros.
Sin fotografía disponible, contenido textual; no otra localidad.

#### itinerary-day

Número/fecha, estado textual, eventos con hora y traslado, yapa opcional.
Seleccionado relaciona timeline/mapa; pendiente o conflicto es explícito.
R3 inspira composición; tiempos y orden dependen del plan real.

### 3.2 Signature components

- HeroPaisaje: fotografía, velo localizado, título y borde de papel.
- CollageRegiones: dos marcos quietos superpuestos; cambia una foto por
  vez con paisaje/personas de cada región, crédito y pausa accesibles.
- MapaConLeyenda: lugares óxido, paradas verdes con iconos diferentes,
  lista equivalente, ficha con foto y atribución OSM. En Home se usa
  MapaIlustrado, un acceso estático sin controles o rutas calculadas.
- TravesiaResumen: papel y cabecera verde; resumen calculado, sin números
  decorativos que sugieran distancia o duración no disponibles.

## 4. Layout & Composition

### 4.1 Grid & containers

⚠️ Contenedor máximo 1440px, gutters 32px desktop y 16px móvil.
Hero interior 220–280px orientativos, sin alto fijo que corte textos.
Inicio más alto con buscador; no fijar el alto total a la captura.
Mapa es excepción: header/título/buscador compactos y mapa visible desde
el primer viewport, sin hero fotográfico. Panel desktop de 320px.

### 4.2 Composition patterns

R5: hero y búsqueda → cinco accesos → texto/collage de regiones junto a
mapa ilustrado → título y carrusel manual de Imperdibles → banda
Dormir/Travesía → historia real opcional/equipo → footer.
R2: hero → selector/filtros → grilla de contenido en las pestañas
Zonas/Imperdibles/Dormir. No copiar carrusel ni collage a cada página.
R3: 264px configuración + centro flexible (mínimo 480px) + 320px resumen,
gaps de 24px cuando el ancho lo permite.
Mapa: barra de búsqueda → lista/filtros a la izquierda y mapa a la
derecha; selección abre ficha con foto y acciones.

### 4.3 Responsive behavior

❓ No hay capturas móviles; propuesta para probar:

| Ancho | Comportamiento |
|---|---|
| ≥1200px | Tres columnas en Travesía; panel lateral de Mapa; carrusel Home con 3 tarjetas y adelanto |
| 900–1199px | Travesía en dos columnas; carrusel Home con 2 tarjetas y adelanto si cabe |
| <900px | Menú compacto; Mapa con búsqueda y alternancia lista/mapa, ficha inferior; Travesía en una columna |
| 320–599px | Home apilado; carrusel con 1 tarjeta y adelanto; grillas de pestañas en 1 columna; selector regional 2×2 |

En Travesía móvil: día/estado → timeline → mapa/resumen. Hoja inferior
de detalles si se conserva 044, con alternativa en lista y cierre por
teclado; nunca ocultar el conflicto principal. Validar 200% de zoom.
En Home los cinco accesos pueden formar filas; solo la pista del
carrusel desplaza horizontalmente. En Mapa móvil la ficha no modal
expande por botón; no exige arrastre y puede fluir bajo el mapa si falta
espacio. Teclado virtual y safe areas no ocultan acciones.

### 4.4 Image behavior

- Logo: asset entregado, ratio original, variante clara para footer.
- Hero: `object-fit: cover`, foco por imagen y recorte móvil verificado.
- Fotos: `foto.ts` solo para fotografías; dimensiones, srcset y lazy.
- Experiencias: alternar paisajes con personas recorriendo destinos
  reconocibles; no personas sintéticas presentadas como viajeros reales.
- Collage: próxima foto decodificada antes del fundido; si falla,
  conservar la visible. No descargar toda la colección anticipadamente.
- Dormir: imagen editorial de habitación identificada; no prueba
  disponibilidad ni corresponde a hotel específico sin datos verificados.
- Papel/cerros: SVG decorativo `aria-hidden`, no rasterizar la página.
- Mapa operativo: Leaflet/OSM; jamás una captura como mapa operable.
- Mapa del Home: ilustración decorativa con un enlace; no solicita tiles.

### 4.5 Motion

Revisión 2: collage editorial cada `{motion.collage-interval}` (7000ms),
fundido `{motion.collage-fade}` (700ms) con
`{motion.collage-easing}` (cubic-bezier(0.77, 0, 0.175, 1)).
Solo opacidad, un marco por turno; sin movimiento de títulos, marcos,
créditos en interacción ni altura. El intervalo reinicia después de pausa
temporal; no acumular cambios al volver a la pestaña.

Pausar por botón, foco, hover, fuera de viewport o documento oculto.
Después de foco o pausa manual, reanudar solo mediante botón.
La acción explícita permite rotar con foco/hover en «Reanudar»; volver
a enfocar una foto/crédito pausa otra vez. No anula pestaña oculta,
fuera de viewport ni movimiento reducido. Pausa durante fundido resuelve
un estado estático coherente de foto/alt/crédito.
Con movimiento reducido, composición estática sin timer; al retirar
esa preferencia esperar reanudación explícita.
Carrusel siempre manual, con scroll nativo y snap; sin clones ni autoplay.
Teclado/reduced motion no disparan desplazamiento suave.
No imponer 700ms a menús: conservan `{motion.disclosure}` (180ms).

## 5. Reconstruction Notes

Angular standalone + CSS existente; no Tailwind, Material ni nuevo store.
Reusar servicios HttpClient y separar componentes visuales de consultas.
Empezar por tokens/header, tarjetas y contrato de mapa antes de las páginas.
Detalles difíciles: recorte de hero, contraste sobre fotos, collage
interrumpible, foco del carrusel y sincronización URL/pins/plan.
Estados: reposo, foco, pressed, carga, vacío, error parcial y reintento.

| Layer | Confidence | Why |
|---|---|---|
| Composición desktop de Home/interiores | ✅ | R5/R2/R3 según precedencia |
| Nueva composición de Mapa | ⚠️ | Decisión de conversación especificada en 052 |
| Tipografías elegidas | ✅ | Código actual |
| Valores exactos de la maqueta | ⚠️ | PNG sin tokens originales |
| Móvil y valores de movimiento | ⚠️ | Decisiones documentadas; pendiente validación renderizada |

## 6. Do's and Don'ts

### Do

- Reservar `{colors.primary}` (#B5492A) para acción, selección y lugares.
- Usar `{colors.forest}` (#183C32) en footer/resumen como R3/R5.
- Mantener `{typography.display}` para titulares sobre paisaje.
- Usar `{rounded.card}` (8px) en grillas de R2 y créditos fuera de la foto.
- Separar con `{spacing.base}` (4px) y sus múltiplos; densidad operativa en R3.

### Don't

- No reemplazar `{colors.surface}` con grandes superficies blancas de dashboard.
- No usar `{colors.accent}` sobre papel para texto pequeño.
- No usar `{rounded.button}` en cada panel de contenido.
- No convertir el papel en ruido detrás de `{typography.body}`.
- No usar `{colors.transport}` como única señal de verificación: incluir texto.

## 7. Open Questions

- Falta aprobación del resultado renderizado; se obtiene al implementar
  y comparar con R2/R3/R5 y contratos de movimiento/Mapa, no del prototipo anterior.
- Faltan recortes finales y confirmación de assets publicables; revisar
  marca, fotos y manifiestos antes de integrar.
- Móvil no tiene referencia entregada: validar la adaptación propuesta.

Los controles sin datos están resueltos con estados explícitos en los
SPECs; no requieren inventar contratos para dibujarlos.

## 8. Companion files

`design-tokens.json`: generado desde este frontmatter, no editado a mano.
`design-a11y.md`: contraste calculado de siete pares.
`README.md`: referencias, excepciones y precedencia.
`arquitectura.md`: componentes Angular y estados.
