# Horarios del Terminal de Ómnibus de Jujuy — extracción de investigación

Extracción realizada el **2026-11-19** desde
<https://terminaldeomnibusdejujuy.com.ar/> con autorización del dueño del sitio
(declarada por Franco). **No es el dataset autorizado**: el dataset de
producción sigue siendo `backend/src/data/horario-quebrada.js`. Esto es
materia prima para evaluar una segunda fuente (o completar la cobertura de
Yungas, Valles y Puna).

## Qué hay en esta carpeta

| Archivo | Contenido |
|---|---|
| `extraer.py` | Script reproducible: baja las páginas, parsea las tablas y regenera todo. `python extraer.py` |
| `llegadas-terminal.csv` | Tabla "Horarios Locales" completa: 161 servicios con empresa, origen (tramo de ruta), **hora de llegada a la terminal** y días de prestación. Página modificada por última vez: 2025-06-05 |
| `nacionales.csv` | Tabla "Horarios Nacionales": 58 filas con empresa, origen, salida, destino y llegada. Modificada: 2023-03-28 (vieja) |
| `anexos.json` | Anexo detallado por empresa (39 páginas): líneas, paradas con operación (Sale/Pasa/Llega), tiempos crudos por servicio, observaciones (días por número de servicio), fecha `modified` de la página y `calidad_tiempos` |
| `lineas-indice.md` | Índice de ~50 líneas/variantes con región estimada |
| `extraccion.json` | Metadatos de la corrida |

## Cómo está armada la fuente

- WordPress + plugin TablePress. Las tablas se pueden leer del HTML público;
  no hay API REST de TablePress.
- **Tabla de locales** (`tablepress-1`): una fila por servicio que **llega** a la
  terminal. El "origen" es un tramo ("Calilegua", "Yuto por Caimancito",
  "de Perico a La Quiaca", "Susques"...). No hay paradas intermedias ni hora
  de salida.
- **Anexos por empresa** (`/<empresa>/`, un anexo "Anexo I" por página):
  sí tienen paradas intermedias con Sale/Pasa/Llega y una columna de horas
  por número de servicio. Las **OBSERVACIONES** dicen qué días corre cada
  número de servicio (equivalente a las frecuencias R4 del dataset actual,
  pero en texto libre).
- Algunas empresas tienen **varias líneas en el mismo anexo** (Gral Savio:
  25, 25-A, 25-B, 25-C) y otras publican **un solo anexo** aunque operan más
  líneas: el resto solo aparece en la tabla de llegadas.

## Advertencias importantes

1. **Llegadas ≠ salidas.** La tabla maestra solo da la hora de arribo a la
   terminal. Para itinerarios hace falta la hora de salida, que está en los
   anexos (cuando son legibles) o hay que estimarla.
2. **Tiempos corruptos en varios anexos.** El HTML viene de PDFs
   escaneados/convertidos y muchas celdas tienen basura (`0:00`, `7:12`,
   `1:12`...). `calidad_tiempos` mide el % de horas que parecen reales:
   - **Bien** (>0,8): t-cruz, gch-gaspar, el-quiaqueno, santa-ana,
     24-de-septiembre, san-cayetano, barranca, tasil, transporte-iruya,
     transporte-fenix, armagedon, gral-savio, viento-del-norte, travil,
     balut (0,57), etc.
   - **Mal** (<0,4): panamericano (0,06), san-jose-3a (0,13), transporte-lopez
     (0,17), fdo-gutierrez (0,19), transporte-zoe (0,08), yasuvi (0,26),
     pana-bus (0,28), purmamarca (0,32), burgos (0,4), etel (0,37).
   - Sin datos parseables (`None`): linea-60, pal-bus, san-jose-15-60 —
     usan un layout transpuesto (localidades en columnas) que el parser no
     cubre; son líneas urbanas/locales.
3. **Cobertura parcial.** Los anexos detallan ~1 línea por empresa; la tabla
   de llegadas lista ~160 servicios de ~30 orígenes. Muchas llegadas de
   Yungas/Valles/Puna (Calilegua, Yuto, San Martín, El Brete, Ocloyas,
   Tumbaya, Casabindo, Susques, Puesto Sey, El Fuerte, Abra Pampa,
   Rinconada, Yavi, etc.) **no tienen anexo con paradas**: solo hora de
   llegada a terminal y días.
4. **La columna `region` del índice es heurística** (por palabras clave en
   ruta y paradas). Sirve para orientarse, no es clasificación oficial.
5. Mezcla líneas interurbanas con urbanas/locales (ej. evelia 3, jama-bus 3,
   san-jose 3-A/60, santa-ana 3, viento-del-norte, pal-bus, gch-gaspar 40,
   transporte-zoe 40, figueroa 50...). Hay que distinguirlas antes de usar
   los datos (regla R7 del spec 039).
6. Algunas "horas" de la tabla de llegadas usan `.` en vez de `:` (`17.20`)
   y hay que normalizar. Los días vienen en texto libre ("Lunes a Viernes
   hábiles", "Sábados, Domingos y Feriados", "Periodo Lectivo") — parsearlos
   a frecuencias exige reglas propias.
7. Los nombres de parada del terminal no coinciden necesariamente con los
   del dataset autorizado ni tienen coordenadas: habría que geolocalizarlos
   y verificarlos (misma situación que Q1 del spec 039).

## Líneas relevantes por región (según anexos + tabla de llegadas)

- **Yungas**: Balut 1 (Lib. Gral. San Martín–SSJ), Purmamarca JV 58/68
  (Lib. San Martín–Yuto vía Calilegua/Caimancito), líneas 23/36 de
  23-de-agosto y 24-de-septiembre (Libertador–Valle Grande–Valle Colorado).
  En llegadas: Calilegua, Yuto (x Caimancito/Calilegua/Perico),
  Libertador Gral. San Martín (muchas frecuencias Balut y Purmamarca).
- **Valles**: Gral Savio 25 y variantes (Perico–Pampa Blanca–Puesto Viejo),
  Figueroa 50 (SSJ–Dique Los Alisos), Futuro 9, San Cayetano 9,
  Tu Argentina 29/29-B (San Pedro–San Juan de Dios), Transporte Nahuel 86
  (SSJ–San Pedro–Santa Clara–El Fuerte), 60 La Mendieta, 10 Palpala,
  Vientos del Norte (SSJ–Barcena–Volcán–Tumbaya), Transporte Iruca 70
  (Humahuaca–Abra del Cóndor), Transporte Cruz 73 (SSJ–Laguna Tesorero),
  Barrancas 84 (Jujuy–Casabindo), San José 3-A (Purmamarca–Maimará–Tilcara).
  En llegadas: San Pedro, El Brete, Ocloyas, Tumbaya, El Fuerte, Casabindo,
  Humahuaca/Tilcara/Purmamarca (Quebrada).
- **Puna**: Travil 23 y Andes Bus 23 (SSJ–Susques por Purmamarca/Lipán/
  Aguas Blancas/Colorados), Andes Norte 67 (La Quiaca–Cabrería),
  El Yaveño 71 (La Quiaca–Yavi), Yasuvi 88 (La Quiaca–Suripujio–
  Inticanca–Angosto–Saladillos–Larcas), Transporte Lopez 80
  (La Quiaca–El Condor), Panamericano 65 (Abra Pampa–Rinconada–Liviara),
  Burgos 39-B y Puna Bus 39-A (Abra Pampa–Rinconada–Orosmayo–Cusis Cusi),
  Fdo. Gutiérrez 56 (Abra Pampa–Rinconadillas), GCH Gaspar 40 y
  Transporte Zoe 40 (Abra Pampa–Muñayoc). En llegadas: Susques, Puesto Sey,
  Lipán, Potrero, La Quiaca, Abra Pampa, Rinconada, Yavi, Suripujio,
  Inticanca, Angosto, Saladillos, Larcas, Aguas Blancas, Colorados,
  Casabindo, Hipólito Yrigoyen, El Aguilar, El Talar, Palma Sola,
  La Ciénaga, Abdón Castro Tolay.

## Qué falta para usar estos datos en JujuyGo

1. Decidir si esta fuente es aceptable y con qué nivel de verificación
   (mismo debate que Q1–Q5 del spec 039: el titular autorizó el acceso,
   pero los datos hay que validarlos).
2. Resolver el mapeo **número de servicio → días** de las OBSERVACIONES a
   frecuencias tipo R4, y distinguir servicios "Común" vs "Rápido".
3. Limpiar tiempos corruptos: contrastar anexos contra la tabla de llegadas
   (que está limpia) y, idealmente, contra fotos/consultas al terminal.
4. Geolocalizar las paradas y emparejarlas con localidades del catálogo.
5. Cubrir las líneas que solo están en la tabla de llegadas: pedir al
   terminal los anexos faltantes o inferir conservadoramente
   (`cobertura-pendiente` según las reglas R0–R7).

## Geocodificación de paradas (2026-11-20)

`geocodificar.py` geocodifica cada localidad de parada via Nominatim (OSM)
con rate-limit y cache (`geocodificacion-cache.json`). Salidas:

- `paradas-geocodificadas.json`: 152 localidades únicas -> lat/lon, tipo OSM,
  display_name, líneas que la usan.
- `lineas-paradas-geo.csv`: 570 filas (empresa, linea, seccion, orden,
  localidad, lat, lon, osm_type, calidad).

Resultado: **120/152 localidades (79%) y 492/570 paradas (86%) con
coordenadas**. Las ~32 sin resolver son en su mayoría cruces/empalmes/
ríos (correctamente marcados `no_geocodificable`) y ~9 localidades muy
chicas ausentes de OSM (`sin_resultado`, p.ej. Fildos de Oro, Abra de
Cianzo, M. Verón, Saladillos) — requieren relevamiento manual.

Verificado: la línea 23 de Travil (SSJ–Susques) arma una traza real por
Purmamarca → Lipán → Aguas Blancas → Susques. Hay un artefacto del
parser: existe una "parada" llamada `Sale` (ruido de fila malformada).

Limitaciones: la coordenada es del lugar (localidad/admin), no del poste
de la parada; para paradas intraurbanas o ensides de ruta conviene
cruzar con `bus_stop` de OSM o el KMZ municipal. OSM tiene solo ~5 paradas
mapeadas en todo el corredor Yungas → Nominatim es la única vía abierta.

## Mapa local (2026-11-20)

```
python geocodificar-candidatos.py   # hasta 8 candidatos Nominatim por localidad (caja Jujuy)
python generar-mapa.py              # elige candidato por línea + traza con OSRM -> mapa-data.js
python -m http.server 8765          # abrir http://127.0.0.1:8765
```

- Para cada línea, `generar-mapa.py` elige el candidato de cada parada que
  minimiza el recorrido (así "Volcán" cae en Tumbaya y no en un barrio de
  Perico; "Angosto" en El Angosto, Yavi, y no en un cerro de Susques).
- Descarta paradas que obligan a un desvío > 3x y > 40 km respecto de sus
  vecinas (se listan en el popup de cada línea).
- Traza cada tramo con OSRM público (`osrm-cache.json`). Resultado: 327/336
  tramos por ruta; 9 quedan como recta punteada (OSRM no rutea caminos de
  ripio/huella o daba rodeos > 2.5x).
- Las paradas son el centro de la localidad, no el poste. Terminal: misma
  coordenada que `terminal-jjs` del backend (pendiente de verificar).

## arbus.ar (Empresa Argentina, corredor Valles) — 2026-11-20

`extraer-arbus.py` baja las 8 líneas de `https://arbus.ar/colectivos` y
decodifica el polyline embebido (`line-data` JSON) → `arbus-lineas.json`:
geometría real del recorrido (traza completa), waypoints = coordenadas de
paradas en orden, nombres de paradas, URL de posiciones en vivo.

Mejor fuente abierta para Valles: trazado real (no estimado con OSRM),
paradas con coordenadas exactas, horarios por día y tarifas entre paradas
en la página (aún no extraídos). Cobertura: SSJ–Palma Sola y ramales de
San Pedro/Perico/La Mendieta/El Piquete/Arroyo Colorado/Piedritas/Santa Clara.
