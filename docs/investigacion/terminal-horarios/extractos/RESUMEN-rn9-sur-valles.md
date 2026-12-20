# Grupo RN9-SUR-VALLES

| empresa | página | líneas | servicios | cobertura detectada | notas |
|---|---|---|---|---|---|
| VIENTOS DEL NORTE | https://terminaldeomnibusdejujuy.com.ar/viento-del-norte/ | 2 (LINEA Nª 4 A experimental, SALIDAS+REGRESO) | 16 | Quebrada/RN9 norte: Jujuy ↔ Purmamarca, La Ciénaga, Puerta de Potrero (vía León, Barcena, Volcán, Tumbaya) | Muchos horarios "raros" (1:12, 3:36, 7:12, 10:48, 0:00…) copiados literales, probable data errónea del sitio. Empresa figura como "VIENTOS" (plural); el índice la lista "VIENTO DEL NORTE". Etiquetas de columna ("1 . 2", "1 . 3") remiten a prolongaciones de período lectivo. |
| TRANSPORTE NAHUEL SRL | https://terminaldeomnibusdejujuy.com.ar/transporte-nahuel/ | 2 (LINEA N° 86, SALIDA+REGRESO) | 8 | Valles: Jujuy ↔ San Pedro de Jujuy, Rodeito, Santa Clara, El Fuerte (cruce Perico) | Horarios raros (múltiplos de 72 min) literales; "---"→null; "LLEGA / SALE" conservado como `llega / sale`; columnas agrupan servicios por día (obs. 1-6). |
| TRANSPORTE CRUZ. | https://terminaldeomnibusdejujuy.com.ar/t-cruz/ | 2 (LINEA N° 73, SALIDAS+LLEGADAS) | 2 | Valles: Jujuy ↔ Laguna de Tesorero (vía Río Lozano, Casa Condori, El Durazno, Cementerio, Río Tesorero) | 1 servicio por sentido, Mié/Vie/Dom. Columna "Modalidad" del original contiene el rol. |
| TU. ARGENTINA SRL | https://terminaldeomnibusdejujuy.com.ar/tu-argentina/ | 4 (LINEA N° 29-A y 29-B, ida+vuelta c/u) | 14 | Valles: San Pedro de Jujuy ↔ San Juan de Dios (29-A por El Mollar/El Acherral; 29-B por Rodeito, Santa Clara, Arroyo Colorado) | 29-A con muchos horarios raros literales (10:48, 7:12, 3:36, 0:00); "***"→null; bloques sin rótulo SALIDAS/LLEGADAS (orden de tabla = sentido). |
| "GCH GASPAR" | https://terminaldeomnibusdejujuy.com.ar/gch-gaspar/ | 2 (LINEA N° 40, ida+vuelta) | 2 | Puna (NO Valles/RN9): Abra Pampa ↔ Muñayoc (vía Cochinoca, Queta, Abra de Queta) | Tabla con colspans (columna vacía extra en TSV); 1 servicio por sentido, Lunes y Viernes. |
| ETEL VIAJES- DE MORALES ETELVINA RITA. | https://terminaldeomnibusdejujuy.com.ar/etel-viajes/ | 2 (LINEA N° 74, SALIDAS+LLEGADAS) | 5 | Quebrada de Humahuaca: Jujuy ↔ El Moreno (vía León, Barcena, Volcán, Tumbaya, Purmamarca, Crece/Cruce Colorado) | Muchos horarios raros literales en ambos bloques; obs. del servicio 3 duplicada en la fuente; orden de paradas del bloque LLEGADAS respetado tal cual la tabla. |
| FACUNDO GUTIERREZ E HIJOS SRL. | https://terminaldeomnibusdejujuy.com.ar/fdo-gutierrez-e-hijos-srl/ | 2 (LINEA N° 56, ida+vuelta) | 4 | Puna/Cochinoca (NO Valles/RN9): Abra Pampa ↔ Rinconadillas (vía Miraflores, Tambillos, Casabindo, Santa Ana, Tusaquillas, Sausalito, Alfarcito) | Horarios raros literales; en el regreso el servicio "4" solo tiene hora en las últimas 4 paradas (desde Casabindo); nota al pie sobre modificación de línea N° 61. |

## Totales del grupo

- JSON escritos: **7** (`extractos/<slug>.json`)
- Entradas en `lineas`: **16** bloques (8 empresas-línea con ida/vuelta; tu-argentina tiene 2 líneas × 2 sentidos)
- Servicios extraídos: **51** columnas-horario

## Problemas encontrados (transversales)

1. **Datos de horarios erróneos en el sitio origen**: varias empresas (tu-argentina 29-A, etel-viajes, fdo-gutierrez, y parcialmente viento-del-norte/nahuel en el bloque de regreso) tienen celdas con horas que son múltiplos exactos de 72 minutos (`1:12`, `2:24`, `3:36`, `4:48`, `6:00`, `7:12`, `8:24`, `9:36`, `10:48`, `12:00`, `13:12`) mezcladas con horarios plausibles. Se transcribieron literales y se anotó en `notas` de cada JSON; NO se corrigieron.
2. **`0:00` ambiguo**: aparece seguido en esas mismas tablas; se normalizó a `00:00` y se marcó como posible placeholder.
3. **Horas sin minutos**: `16` y `20` (nahuel, viento) → `16:00`/`20:00`, anotado.
4. **Roles combinados**: nahuel usa `LLEGA / SALE` → conservado como `llega / sale`.
5. **`***` / `---` / celdas vacías** → `null` según spec.
6. **Celdas con punto final** en localidades (`San Salvador de Jujuy.`, `ABRA PAMPA.`, `Tumbaya.`) → se quitó el punto final.
7. **gch-gaspar y fdo-gutierrez no tienen rótulo SALIDAS/LLEGADAS**: `bloque: null` y el sentido se infirió por el orden de paradas.
8. **Cobertura real del grupo**: Valles (nahuel, t-cruz, tu-argentina) + Quebrada norte/RN9 (viento-del-norte, etel-viajes) + Puna (gch-gaspar, fdo-gutierrez). Ojo: gch-gaspar y fdo-gutierrez NO cubren Valles — son líneas de Puna/Cochinoca.
