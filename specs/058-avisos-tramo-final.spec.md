# Slice 058 — No prometer colectivo hasta donde no llega

**Depende de:** nada (se complementa con 057, pero cada uno funciona sin el otro)
**Agente:** antigravity
**Fuente:** Franco, 2026-12-25: «dale, hacé el arreglo urgente» (texto de Salinas Grandes y avisos del tramo final). Evidencia: `docs/auditoria/producto-web.md`, en el checkout principal.
**Alcance de archivos:** `frontend/src/app/acceso.ts`, `frontend/src/app/acceso.spec.ts`, `frontend/src/app/imperdibles/`, `frontend/src/app/como-llegar/`, `frontend/src/app/transporte-presentacion.ts`, `frontend/src/app/transporte-presentacion.spec.ts`

## Por qué

En Imperdibles, Salinas Grandes dice «Cómo llegar: colectivo ~1 h 15 min». Ese tiempo es solo hasta el cruce de Purmamarca; faltan unos 65 km de montaña. Un viajero sin auto puede quedar varado. La API ya avisa (`tiene_servicio_rn9: false` y `alternativa_honesta`), pero `resumirAcceso` lo ignora si hay servicios hasta la parada de conexión.

Además, `como-llegar.html` solo muestra `alternativa_honesta` cuando `tiene_servicio_rn9` es falso. El slice 057 empieza a mandarla también para destinos con colectivo hasta un pueblo cercano (Calilegua, Caimancito, Pozuelos).

## Qué tiene que pasar

1. En `resumirAcceso`, si hay servicios y además (`tiene_servicio_rn9 === false` o `alternativa_honesta` no vacía), el colectivo **no llega al destino**:
   - texto `Colectivo hasta <nombre de paradaDestino> + traslado aparte` (sin parada: `Colectivo + traslado aparte`);
   - `duracion: null`, `trasladoLocal: true`, `modo: 'colectivo'`.
2. La tarjeta de Imperdibles muestra ese texto respetando las mayúsculas del nombre del pueblo (hoy aplica `toLowerCase()` a todo).
3. En Cómo llegar, si `tiene_servicio_rn9` es verdadero y hay `alternativa_honesta`, se muestra un aviso visible antes del relato, con título «El colectivo no llega hasta el lugar» y ese texto. Reusar el estilo de `nota-acceso-local`; no crear colores ni tipografías. No duplicarlo cuando `tiene_servicio_rn9` es falso.
4. `motivoPendiente` reconoce el motivo nuevo `horario-a-confirmar` → «Horario a confirmar: el dato publicado no es confiable». Actualizar el tipo si es una unión cerrada.
5. Un servicio con `hora_llegada`, `duracion_minutos` o `hora_salida` en `null` no muestra «null», «undefined», «NaN» ni un separador suelto.

## Tests exigidos

1. `resumirAcceso` con forma de Salinas (servicio de 75 min, `tiene_servicio_rn9: false`, parada «Purmamarca Cruce»): texto del punto 1 y `duracion: null`.
2. Lo mismo con forma de Calilegua (`tiene_servicio_rn9: true` y `alternativa_honesta`).
3. Un destino normal (Tilcara) sigue mostrando «Colectivo» y su duración.
4. La tarjeta muestra «Purmamarca Cruce» con mayúsculas.
5. Cómo llegar muestra el aviso una sola vez en los dos casos y no lo muestra sin `alternativa_honesta`.
6. `horario-a-confirmar` da el texto nuevo.
7. Un servicio con horas `null` no imprime «null» ni «NaN».

## Criterios de aceptación

- [ ] Pasan los chequeos de `slices.conf`.
- [ ] El aviso se lee completo a 390 px, sin desplazamiento horizontal. Si no pudiste mirarlo en un navegador, decilo en el recibo.

## Fuera de alcance

Fotos, tipografía, elegir fecha, ver la vuelta, menú y cualquier archivo de `backend/`. No tocar producción.
