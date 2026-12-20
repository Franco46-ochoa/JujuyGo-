# Spec — extracción de horarios del Terminal de Ómnibus de Jujuy

## Contexto

Estamos auditando/corrigiendo la cobertura de transporte de JujuyGo. El sitio
oficial del Terminal de Ómnibus de Jujuy (`terminaldeomnibusdejujuy.com.ar`)
publica una página por empresa con tablas HTML (TablePress) que detallan cada
recorrido: localidad por localidad, hora de llegada/salida/paso de cada servicio.

Ya descargué todas las páginas y extraje las tablas a TSV. Tu trabajo es
**transcribir fielmente** esas tablas a JSON normalizado. NO investigues en
internet, NO inventes datos, NO interpretes ambiguiedades: si la tabla dice
`0:00`, escribí `0:00`; si dice `......`, escribí `null`.

## Entrada

- TSVs: `docs/investigacion/terminal-horarios/tsv/<slug>.tsv`
- HTML original (por si el TSV perdió algo, ej. bloque de observaciones):
  `docs/investigacion/terminal-horarios/<slug>.html`
- Índice de referencia (empresa → origen → hora llegada terminal → días):
  `docs/investigacion/terminal-horarios/horarios-locales.html`

## Estructura de las tablas fuente

- La tabla suele tener varias SECCIONES (ej. "LINEA N° 3", "SALIDAS",
  "HUMAHUACA - TILCARA - JUJUY Y VICEVERSA", "ANEXO I").
- Dentro de cada sección con datos, la primera fila útil es un encabezado de
  servicios: `LOCALIDADES | <n> | <n> ...` (el número es la cantidad de
  servicios o su etiqueta).
- Cada FILA siguiente es una parada: `LOCALIDAD  <ROL>  <hora> <hora> ...`
- Cada COLUMNA de horas es UN SERVICIO distinto (un micro con su propio
  horario). Las columnas se numeran 1..N desde la primera columna de horas.
- Puede haber VARIOS bloques de SALIDAS dentro de la misma tabla (ida y
  vuelta, o distintos sentidos). Respetá el orden en que aparecen.
- Valores especiales: `......`, `__*__`, `***`, celdas vacías → `null`.
  `0:00` puede ser hora real o placeholder: copiá literal y anotá la duda en
  `notas` de la página.
- Roles vistos: Sale/Sale/LLEGA/Llega/Pasa/PASA. Normalizá a `sale`, `pasa`,
  `llega` (minúsculas).
- Los horarios pueden cruzar medianoche: `25:30`, `26:15`, `0:15` → copiá
  literal tal cual aparecen.

## Salida

Por cada `<slug>.tsv` asignado, escribí
`docs/investigacion/terminal-horarios/extractos/<slug>.json` con esta forma:

```json
{
  "empresa": "NOMBRE TAL CUAL APARECE EN LA TABLA",
  "pagina": "https://terminaldeomnibusdejujuy.com.ar/<slug>/",
  "extraido": "2026-11-30",
  "lineas": [
    {
      "titulo": "texto del encabezado de sección, ej. 'LINEA N° 3'",
      "ruta_declarada": "texto tal cual, ej. 'HUMAHUACA- TILCARA- JUJUY Y VICEVERSA.'",
      "sentido": "descripción corta del sentido del bloque, ej. 'HUMAHUACA hacia S.S. DE JUJUY' — inferí por el orden de las paradas; si no se puede saber, null",
      "bloque": "SALIDAS",
      "dias": "texto si la tabla/observaciones lo indica (ej. 'Diario', 'Lunes a Viernes'), si no null",
      "observaciones": "texto de notas al pie del bloque si existe, si no null",
      "servicios": [
        {
          "col": 1,
          "etiqueta": "etiqueta de la columna si existe (ej. número de servicio), si no null",
          "recorrido": [
            { "orden": 1, "localidad": "HUMAHUACA", "rol": "sale", "hora": "05:15" },
            { "orden": 2, "localidad": "UQUIA", "rol": "pasa", "hora": "05:20" }
          ]
        }
      ]
    }
  ],
  "notas": "cualquier duda de calidad: placeholders, celdas ilegibles, bloques sin datos, etc."
}
```

Reglas del JSON:

- `recorrido` mantiene el orden de las filas de la tabla (orden de paso).
- Si un servicio tiene `null` en una parada, la parada va igual con `"hora": null`.
- Si una fila de la tabla no es una parada (títulos repetidos, filas de
  separación), no la incluyas.
- Si la página no tiene tabla de horarios real (página vacía o solo texto),
  escribí el JSON igual con `"lineas": []` y explicá en `notas` qué contiene.
- Formato de hora: normalizá a `HH:MM` con dos dígitos (`5:15` → `05:15`,
  `06.05` → `06:05`). Si trae formato raro (`7:12` está bien; `1:12` puede
  ser `01:12` o error de origen — copialo normalizado y anotá en `notas`).
- NO completes huecos: si la tabla no da la hora en una parada, va `null`.

## Cierre

Al terminar todos tus slugs, agregá una línea a
`docs/investigacion/terminal-horarios/extractos/RESUMEN-<tu-grupo>.md`:

```
# Grupo <nombre>
| empresa | página | líneas | servicios | cobertura detectada | notas |
```

Con "cobertura detectada" = localidades/zonas que aparecen (ej. "Quebrada:
Humahuaca→Jujuy; Yungas: San Pedro").
