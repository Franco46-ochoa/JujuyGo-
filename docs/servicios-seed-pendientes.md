# Servicios del seed sin conciliación exacta con el dataset — JujuyGo

> Preparado el 2026-11-15 para que Franco complete las dos últimas columnas.
> **No se modificó ningún horario ni se eliminó ningún registro.**
>
> Fuente del seed: `backend/src/seed.js` (`salidasIda`, `salidasVuelta`),
> generado por un worker en el slice 04 (commit `bf8c5d3`). En la tabla
> `horario`, la salida y la llegada al destino final quedaron con
> `confianza = 'publicado'` y las paradas intermedias con `'estimado'`; el
> campo `fuente` dice `horario-quebrada.netlify.app`, pero eso es el texto
> que escribió el seed, no una verificación registro por registro.
> `frecuencia_dias` quedó `'diario'` en todos, también sin verificar contra
> la frecuencia real del dataset.
>
> Regla de coincidencia exacta (la misma del spec 039): **empresa + hora +
> destino final** contra `backend/src/data/horario-quebrada.js`
> (`dataset.horarios`). Que haya un registro del dataset a la misma hora no
> alcanza: tiene que coincidir la empresa y el destino.

## 1. Los 5 servicios de ida con respaldo del dataset

Estos **sí** tienen equivalente exacto en el dataset. Se listan separados,
no entran en la tabla para completar.

| ID seed | Empresa | Salida | Destino final | Equivalente en dataset |
|---|---|---|---|---|
| `rn9-ida-0615` | Panamericano | 06:15 | La Quiaca | `hq-0016` (Local, f1) |
| `rn9-ida-0705` | Evelia | 07:05 | Humahuaca | `hq-0025` (Rápido, f2) **y** `hq-0026` (Local por Purmamarca, f3): a esa hora y empresa hay dos servicios con destino Humahuaca |
| `rn9-ida-0915` | Evelia | 09:15 | Humahuaca | `hq-0052` (Local por Purmamarca, f1) |
| `rn9-ida-0930` | Panamericano | 09:30 | La Quiaca | `hq-0057` (Rápido, f1) |
| `rn9-ida-1600` | Evelia | 16:00 | Humahuaca | `hq-0139` (Local por Purmamarca, f1) |

Nota sobre `rn9-ida-0705`: el seed lo cargó como un solo servicio diario,
pero el dataset tiene **dos** registros distintos a las 07:05 (Rápido y
Local por Purmamarca, con frecuencias distintas). La conciliación fina de
ese caso queda para el 039.

## 2. Los 18 servicios pendientes de identificar

Columnas para completar por Franco:
- **¿Lo cargué/verifiqué manualmente?** (sí / no / parcial)
- **Evidencia o fuente** que lo respalda (captura, correo, hoja de ruta,
  verificación en terminal, etc.).

Mientras queden vacías, el 039 los trata como `seed-sin-conciliar`: se
conservan visibles pero **no** se presentan como horarios respaldados.

### Ida (San Salvador de Jujuy → norte)

| ID | Empresa | Origen | Destino final | Horario | Días (seed) | Procedencia registrada | Evidencia en el repo | ¿Manual/verificado? | Evidencia/fuente |
|---|---|---|---|---|---|---|---|---|---|
| `rn9-ida-0530` | Panamericano | Terminal SSJ | La Quiaca | 05:30 | diario | seed.js | A las 05:30 desde SSJ solo hay `hq-0010` (Evelia → Humahuaca, f2). **Ningún Panamericano a las 05:30 en el dataset.** | | |
| `rn9-ida-0700` | Panamericano | Terminal SSJ | Humahuaca | 07:00 | diario | seed.js | A las 07:00 solo hay `hq-0023` (Evelia → Tilcara, f2). Es el servicio que muestra hoy el Home. | | |
| `rn9-ida-0745` | Panamericano | Terminal SSJ | Humahuaca | 07:45 | diario | seed.js | A esa hora hay `hq-0036` (Panamericano → **La Quiaca**, f2): mismo empresa y hora, **destino distinto**. | | |
| `rn9-ida-1100` | Panamericano | Terminal SSJ | Humahuaca | 11:00 | diario | seed.js | A esa hora hay `hq-0076` (Panamericano → **La Quiaca**, f1): mismo empresa y hora, **destino distinto**. | | |
| `rn9-ida-1230` | Evelia | Terminal SSJ | Humahuaca | 12:30 | diario | seed.js | A esa hora solo hay `hq-0096` (Vientos del Norte → Purmamarca Pueblo, f1). **Ninguna Evelia a las 12:30.** | | |
| `rn9-ida-1400` | Panamericano | Terminal SSJ | La Quiaca | 14:00 | diario | seed.js | **Ningún servicio del dataset a las 14:00 desde SSJ.** | | |
| `rn9-ida-1730` | Panamericano | Terminal SSJ | Humahuaca | 17:30 | diario | seed.js | A esa hora solo hay `hq-0155` (Evelia → Humahuaca, f1): mismo destino, **empresa distinta**. | | |
| `rn9-ida-1900` | Evelia | Terminal SSJ | Humahuaca | 19:00 | diario | seed.js | A esa hora solo hay `hq-0173` (Panamericano → Humahuaca, f1): mismo destino, **empresa distinta**. | | |
| `rn9-ida-2030` | Panamericano | Terminal SSJ | La Quiaca | 20:30 | diario | seed.js | **Ningún servicio del dataset a las 20:30 desde SSJ.** | | |

### Vuelta (norte → San Salvador de Jujuy)

El seed modela la vuelta saliendo de Humahuaca o de La Quiaca y llegando a
Terminal SSJ. Las horas son las de salida en el origen.

| ID | Empresa | Origen | Destino | Horario | Días (seed) | Procedencia registrada | Evidencia en el repo | ¿Manual/verificado? | Evidencia/fuente |
|---|---|---|---|---|---|---|---|---|---|
| `rn9-vta-0600` | Evelia | Humahuaca | Terminal SSJ | 06:00 | diario | seed.js | **Ningún servicio del dataset a las 06:00 desde Humahuaca.** | | |
| `rn9-vta-0730` | Panamericano | Humahuaca | Terminal SSJ | 07:30 | diario | seed.js | A esa hora solo hay `hq-0715` (San José → Tilcara): otra empresa y otro destino. | | |
| `rn9-vta-0740` | Panamericano | La Quiaca | Terminal SSJ | 05:00 | diario | seed.js | **Ningún servicio del dataset a las 05:00 desde La Quiaca.** | | |
| `rn9-vta-1130` | Evelia | Humahuaca | Terminal SSJ | 11:30 | diario | seed.js | A esa hora solo hay `hq-0737` (Panamericano → Iruya): otra empresa y otro destino. | | |
| `rn9-vta-1330` | Panamericano | Humahuaca | Terminal SSJ | 13:30 | diario | seed.js | **Ningún servicio del dataset a las 13:30 desde Humahuaca.** | | |
| `rn9-vta-1530` | Evelia | Humahuaca | Terminal SSJ | 15:30 | diario | seed.js | A esa hora hay `hq-0761` (Panamericano → Perico, Rápido) y `hq-0762` (San José → Tilcara): ninguno es Evelia ni termina en SSJ como tal. El `hq-0758` (Evelia → SSJ) sale a las **15:10**, no 15:30. | | |
| `rn9-vta-1700` | Panamericano | Humahuaca | Terminal SSJ | 17:00 | diario | seed.js | **Ningún servicio del dataset a las 17:00 desde Humahuaca.** | | |
| `rn9-vta-1900` | Evelia | Humahuaca | Terminal SSJ | 19:00 | diario | seed.js | A esa hora solo hay `hq-0782` (San José → Tilcara): otra empresa y otro destino. | | |
| `rn9-vta-1910` | Panamericano | La Quiaca | Terminal SSJ | 16:30 | diario | seed.js | **Ningún servicio del dataset a las 16:30 desde La Quiaca.** | | |

## 3. Qué NO afirma esta tabla

- Que los 18 sean incorrectos o inventados: **solo** afirma que el
  repositorio no contiene evidencia que los respalde ni que los contradiga
  registro por registro. La decisión de Franco define su categoría final.
- Que el texto `fuente = 'horario-quebrada.netlify.app'` sea falso: es la
  fuente que declaró quien cargó el seed; lo que falta es la verificación
  por registro.
- Nada sobre las paradas intermedias: los horarios de llegada intermedios
  del seed son todos **llegadas estimadas** (delta fijo por parada), nunca
  horarios publicados. El 039 los reclasifica.
