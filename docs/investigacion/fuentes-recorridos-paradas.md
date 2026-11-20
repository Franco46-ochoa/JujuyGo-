# Fuentes de recorridos y paradas — JujuyGo

Investigación del 2026-11-20: de dónde sacar recorridos (trazas/paradas ordenadas) y coordenadas de paradas para líneas urbanas e interurbanas de Jujuy. Complementa `terminal-horarios/` (horarios del terminal).

## Resumen ejecutivo

| Zona | Mejor fuente de paradas/recorrido | Estado |
|---|---|---|
| Urbanas SSJ/Yala | Municipalidad (KMZ oficiales) + colejuy + Bondis-AR | Fuerte, casi todo disponible |
| Valles (San Pedro/Perico/El Fuerte) | Anexos terminal + SUBE provincial + arbus.ar + Nominatim | Parcial, varias fuentes complementarias |
| Yungas (Calilegua/Yuto/San Martín) | Anexos terminal + Nominatim + OSM | Solo nombres de parada; geocodificar |
| Quebrada (RN9) | Anexos terminal + Nominatim + OSM | Idem |
| Puna (Susques/La Quiaca) | Anexos terminal + Nominatim | Idem; sin sistema de transporte público formal |

## Fuentes relevadas

### 1. Municipalidad de SSJ — trazas KMZ oficiales ⭐
- URL: `https://participacionciudadana.sansalvadordejujuy.gob.ar/` (sección SUTU / "Sistema Único de Transporte Urbano") y `https://turismo.sansalvadordejujuy.gob.ar/transporte/`
- Publica **trazas KMZ oficiales** por línea (`LINEA 1 LICITACION.kmz`, etc.) tras la redistribución del 1/8/2026 (El Urbano + Santa Ana).
- Tipos de cobertura incluyen "Interurbana Reyes / Yala / Lozano" → puede cubrir líneas suburbanas hacia Yungas.
- **Uso**: geometría oficial urbana. **Verificado 2026-11-20**: los nombres de traza (`LINEA N LICITACION.kmz`) figuran en `https://participacionciudadana.sansalvadordejujuy.gob.ar/2026/08/10/test-lineas/` pero los archivos los sirve **MuniMAP** (`https://munimap.sansalvadordejujuy.gob.ar/`), que **requiere login** institucional → pedible al municipio (Secretaría de Servicios Públicos / Dirección de Tránsito y Transporte).

### 2. colejuy (ya integrado) ⭐
- `https://colejuy.vercel.app` — 54 líneas urbanas; 39 de Santa Ana con recorrido y paradas; el resto solo recorrido municipal.
- Ya se consume vía `backend/src/colejuy.js` → `/api/urbano/*` (incluye `paradas-cercanas`).

### 3. Bondis-AR ⭐ (geometría urbana alternativa)
- `https://jujuy.bondisar.com.ar/` — proyecto ciudadano (Matheo Brandan), datos de "Cuando SUBO".
- GeoJSON públicos: `/map/jujuy.geojson` (trazas, ~230 KB), `/map/areas.geojson` (~1,1 MB), `/map/nombres_lineas.json`, `/map/calles.geojson`, `/map/puntos-carga.json`.
- **Solo urbano** (El Urbano + Santa Ana; `/empresas/` lista solo esas dos). Util para trazas urbanas con coordenadas; solapa con colejuy pero agrega geometría.
- Mapa en vivo con paradas y colectivos (JS; los GeoJSON son estáticos).

### 4. SUBE provincial en Jujuy / Cuándo SUBO ⭐ (Valles)
- Noticia oficial: SUBE sumó **97 colectivos de 33 líneas provinciales** en Jujuy: Gral. Savio (15, 15A, 25, 25A-C, 52), San Cayetano (8, 9, 45 y variantes), Figueroa (8, 9, 50, 50A, 91, 92), Futuro (6, 9, 20, 47), San José (3A, 15, 15A, 60).
- Corredores: SSJ–Perico–Pampa Blanca–Aguas Calientes–Puesto Viejo–Manantiales–Monterrico–El Carmen–El Ceibal–La Mendieta–San Antonio (**Valles / RN34**).
- App "Cuándo SUBO" (`cuandosubo.sube.gob.ar`, OneBusAway): muestra paradas, recorridos y tiempo real. **Verificado 2026-11-20**: el sitio responde `302 Security Redirect` en loop a todo request no-navegador (WAF); endpoints OBA vacíos. La API no es accesible programáticamente desde este entorno. Próximo paso si se quiere: abrir la web en navegador y verificar si figuran las líneas jujeñas (Gral Savio 15/25/52, San Cayetano 8/9/45, Figueroa 8/9/50/91/92, Futuro 6/9/20/47, San José 3A/15/60); si están, la vía es inspeccionar el tráfico de la app (dispositivo/emulador) o pedir acceso a Nación Servicios.
- **Uso potencial**: fuente oficial de paradas+recorridos del corredor de Valles. Es la mejor opción para esa zona si se logra acceso.

### 5. arbus.ar/colectivos (Valles, un operador)
- `https://arbus.ar/colectivos` — 8 líneas provinciales de "Empresa Argentina" con **paradas ordenadas, horarios por día, tarifas y mapa en vivo**.
- Líneas: San Pedro–La Mendieta, SSJ–Palma Sola, San Pedro–Perico (directo y por Lotes), San Pedro–Santa Clara–El Piquete, etc.
- Cobertura: corredor San Pedro/Perico/Palma Sola (Valles). Un solo operador pero datos completos y publicados.

### 6. OpenStreetMap / Overpass + Nominatim ⭐ (geocodificación)
- **Overpass**: 951 nodos `highway=bus_stop` en el bbox Quebrada+Valles (-24.3,-66.2,-22.8,-64.8). Hay relaciones `route=bus` urbanas (ver wiki OSM). Cobertura interurbana por verificar por corredor (queries grandes dan timeout; usar bboxes chicos o mirrors).
- **Nominatim**: resuelve **todas** las localidades interurbanas con coordenadas exactas (verificado: Calilegua, El Fuerte, Susques, Tumbaya, Caimancito, etc.).
- **Estrategia práctica**: tomar los nombres de parada de los anexos del terminal (ya extraídos, ordenados por línea) → geocodificar con Nominatim → donde exista `bus_stop` OSM cercano, usar esa coordenada (más precisa que el centroide de la localidad).

### 7. bus-america.com (referencia vieja)
- `https://www.bus-america.com/ARemp_lin/linJUJ/Jujuy.htm` — recorridos textuales de muchas empresas interurbanas (Balut, Panamericano, Cotta Norte, Evelia, Gral. Savio…). **Datos de 2008**: solo referencia estructural, no usar como fuente.

### 8. Portal de datos abiertos provincial
- `https://datos.gajujuy.gob.ar/` — relevado: no hay datasets de transporte (solo licitaciones/SUSEPU y organismos).

### 9. turismo.sansalvadordejujuy.gob.ar/transporte
- Página oficial de turismo: lista líneas urbanas y SUBE. Sin recorridos interurbanos.

## Brechas que quedan

- **Yungas y Puna**: ninguna fuente abierta da recorridos+paradas estructurados. Única vía: anexos del terminal (nombres ordenados) + geocodificación Nominatim/OSM + validación en campo o con el titular.
- **Cuándo SUBO**: si la app expone paradas/recorridos de las 33 líneas provinciales, sería la fuente oficial ideal para Valles. Requiere ingeniería inversa de la app o pedido formal a Nación Servicios.
- **KMZ municipales**: sin descargar aún; verificar contenido y licencia.

## Recomendación

1. **Urbanas**: KMZ municipal (oficial) como geometría + colejuy/Bondis-AR para paradas.
2. **Valles**: priorizar acceso a Cuándo SUBO; mientras tanto, anexos + Nominatim + arbus.ar como respaldo.
3. **Yungas/Puna/Quebrada**: pipeline de geocodificación de paradas de anexos (Nominatim → OSM snap) + validación con el titular (Q1–Q5).
4. Todo lo extraído sigue siendo **no autorizado** hasta validación; ver `terminal-horarios/README.md`.

**Actualización Cuándo SUBO (2026-11-20)**: la web también está bloqueada
para el usuario (mismo WAF). La app móvil queda como única vía de ver si
figuran las líneas jujeñas.

**Actualización arbus.ar (2026-11-20)**: verificado — cada página de línea
trae JSON embebido con la traza real del recorrido (polyline codificado) y
los waypoints de las paradas con coordenadas. `extraer-arbus.py` ya extrajo
las 8 líneas → `arbus-lineas.json` en `terminal-horarios/`. Incluye horarios
por día y tarifas entre paradas en HTML (pendiente de extraer). Es la mejor
fuente abierta para el corredor Valles.
