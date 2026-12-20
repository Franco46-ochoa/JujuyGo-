# Slice 043 — Mapa: lugares, paradas y leyenda (OSM)

> **REEMPLAZADO por la integración de `yapa-mapa` y `/mapas` en el rediseño deployado (`07bbe14`)** (Franco, 2026-12-20).
> No lanzar este slice.

**Depende de:** 039

Lo que se usa de ese slice: el slug `purmamarca-pueblo` y el contrato de
paradas con coordenadas `null` y `coordenadas: 'pendiente-autorizacion'`.
Este mapa lo monta después el Home.

**Estado:** Ola 0, para revisión de Franco.

## Decisiones que aplica (Franco, 2026-11-15)

- **Seguimos con OpenStreetMap.** Sin otro proveedor de tiles, sin
  dependencias nuevas y sin simular una capa satelital o de terreno.
- **Pueblo y Cruce de Purmamarca son separados** en datos, en marcadores y
  en la leyenda.
- Las líneas entre paradas son **conexiones esquemáticas**. Nunca se
  presentan como el recorrido del colectivo; tampoco el OSRM.

## Qué tiene que pasar (`yapa-mapa`)

1. **Input nuevo `paradas`** (opcional): `{ slug, nombre, tipo, lat, lng,
   coordenadas? }[]`.
   - Las que tienen coordenadas se dibujan como **marcador verde** con
     ícono de colectivo (SVG inline).
   - Las que tienen `lat: null` **no se dibujan**. Se listan en una nota de
     la leyenda: «Purmamarca Pueblo: parada sin ubicación confirmada».
2. **Lugares** (input existente): siguen en **óxido**.
   - El lugar Cerro de los Siete Colores es un *lugar*, no una parada.
   - El Cruce es una parada verde distinta. La etiqueta del Cruce dice
     «Purmamarca Cruce (RN9)».
3. **Conexión esquemática** opcional (input `conexion: boolean`): una
   polyline punteada fina entre las paradas, en el orden de
   `orden_en_linea`.
4. **Leyenda** (un componente dentro del mapa, accesible como lista):
   - Lugares turísticos
   - Paradas de colectivo
   - Conexión esquemática (no es el recorrido exacto)
   - La nota de paradas sin ubicación, si las hay
5. **Estilo dentro de OSM:**
   - Controles de zoom con tokens. Radios de 3–4 px; 999 px solo en
     píldoras.
   - Filtro opcional sobre la capa de tiles: `sepia` ≤ .25 y `saturate`
     ≤ .9. No puede bajar el contraste de las etiquetas del mapa por debajo
     del de hoy.
   - **La atribución OSM tiene que quedar visible** (ODbL).
6. Los marcadores no se tapan entre sí en el zoom inicial de la Quebrada.
   Si hace falta, se reutiliza el clustering existente (deuda C4 parcial).

## Alcance de archivos

- `frontend/src/app/yapa-mapa/yapa-mapa.component.ts`, `.html`, `.css`,
  `.types.ts` y `.spec.ts`
- `yapa-mapa.clustering.ts` (solo si hace falta para las paradas)

**No tocar:**
- `home.*` (el 036 monta el mapa con paradas)
- `como-llegar.*`
- Backend
- `package.json`

## Tests exigidos (Vitest)

1. Con 3 paradas con coordenadas y 1 con `null`: 3 marcadores de clase
   parada y la nota de la leyenda nombra la parada sin ubicación.
2. Las clases de marcador son distintas para lugar y para parada. Cruce y
   Pueblo nunca comparten marcador.
3. La leyenda tiene los tres ítems y queda expuesta como `role="list"`.
4. `conexion=true` dibuja una sola polyline con `dashArray`.
5. La atribución OSM está presente en el DOM.
6. Sin el input `paradas`, el comportamiento actual no cambia (regresión de
   los specs existentes).

## Criterios de aceptación

- [ ] Checks de `slices.conf`; build OK; diff dentro del alcance.
- [ ] Captura del mapa en una página de prueba del spec, o el recibo
      explica cómo se verificó.
