# Slice 036 — Home según la maqueta aprobada «Descubrí Jujuy»

> **REEMPLAZADO por `049-home-maqueta.spec.md` y el rediseño integral deployado en `master` (`07bbe14`)** (Franco, 2026-12-20).
> No lanzar este slice.

**Depende de:** 040, 042, 043

- 040: la vista de Cómo llegar recibe `?origen=` y presenta los horarios
  con las cuatro clases.
- 042: header compartido, marca y menú móvil.
- 043: el mapa con lugares, paradas y leyenda.

**Estado:** reescrito el 2026-11-15. Reemplaza al 036 anterior, que seguía
el prototipo `home.html`. El worktree existente
`.slices/036-home-rediseno` **se descarta** (ver «Qué pasa con el worktree
existente»). No lanzar hasta que Franco apruebe la Ola 0 **y** el
inventario de imágenes (`docs/inventario-imagenes.md`).

## Fuente de verdad

- **Composición:** la maqueta `C:\Users\Elect\Downloads\JujuyGo_ Descubrí
  Jujuy.png`. Copiarla a `docs/mockups/maqueta-descubri-jujuy.png` está
  pendiente de que Franco lo autorice.
- **Tokens, tipografía y reglas:** `docs/design.md`, actualizado el
  2026-11-15. Donde choquen en la composición del Home, manda la maqueta
  (decisión de Franco).
- **Datos:** catálogo, hospedajes, guías y lugares reales. Nada inventado.

Skills que tiene que cargar el worker: `badesign-skill`, `emil-design-eng`
y `mobile-native`. Antes del `worker_done`, `kero-audit` en 1440, 768, 390
y 360.

## Composición (en este orden)

1. **Hero a sangre** (`header.hero`):
   - Header del 042 en variante `sobre-foto`.
   - Eyebrow «Viajá por Jujuy».
   - H1 «Jujuy se descubre.» con segunda línea en itálica «También se puede
     recorrer sin auto.»
   - Bajada: «Encontrá cómo llegar a los lugares que querés conocer.»
   - **Buscador Desde/Hasta funcional** (`form`, `role="search"`):
     - *Desde*: los orígenes base de Cómo llegar (Terminal, Aeropuerto, …)
       más «Mi ubicación».
     - *Hasta*: los lugares del catálogo, agrupados por localidad.
     - Al enviar navega a `/como-llegar/<slugLugar>?origen=<slug>` (ruta
       existente; el parámetro lo agrega 040).
     - Los campos llevan `<label>` visible. Los valores por defecto son
       «Terminal de Ómnibus» y ningún destino.
   - **Nota bajo el buscador:** «Consultá las opciones de transporte
     disponibles · Horarios sujetos a verificación de la fuente.» El botón
     (i) abre una explicación breve (`<details>`) de las cuatro clases:
     salida publicada en el dataset, dato manual verificado, llegada
     estimada y pendiente de verificación.
   - **Foto:** un slot `<picture>` con dirección de arte (horizontal en
     desktop, recorte vertical en móvil). Hasta que llegue la foto del
     colectivo que consigue Franco (inventario H-01), usa `purmamarca`
     **como provisoria**, con un comentario `<!-- provisoria: H-01 -->`.
     El preload de `index.html` sigue a la foto del slot.
2. **«Explorá Jujuy · Un mapa, mil caminos»** (`#mapa`):
   - Columna de texto: «Descubrí rutas, paradas y localidades para
     planificar tu viaje de forma simple.» y el botón «Abrir mapa →», que va
     a `/como-llegar`, porque ese es el mapa operativo.
   - Centro: `yapa-mapa` (043) con lugares y paradas y la leyenda.
   - Derecha: **tarjeta de yapa destacada**.
     - El lugar sale de una constante editorial en `home.ts`
       (`YAPA_DESTACADA = { slug }`).
     - Propuesta pendiente de Franco: `pucara-de-tilcara`, que tiene foto
       propia y 6 servicios confirmados SSJ→Tilcara.
     - Kicker «Yapa destacada». Dice «de la semana» **solo** si Franco
       aprueba la rotación (ver plan, D-07).
     - Foto, nombre y una línea de la `descripcion` del catálogo.
     - «Leer más →» a `/lugares/<slug>`.
     - Si el slug no existe en el catálogo, la tarjeta no se renderiza.
3. **«Descubrí Jujuy · Sus regiones, en una experiencia»** (`#zonas`):
   - Bajada: «Paisajes únicos, cultura viva y tradiciones que inspiran.»
   - **Cuatro tarjetas iguales**, en el orden de la maqueta: Quebrada,
     Valles, Yungas y Puna. El orden va fijado en el frontend; la base no
     se toca.
   - Cada tarjeta lleva foto, nombre y flecha, y abre el **panel de zona
     existente** (dialog).
   - Sin el botón «Conocer las zonas»: no hay una página de zonas a la que
     llevar (lo dice el recibo).
   - Si una región no tiene foto correcta, usa el fallback de zona de
     `foto.ts` y queda marcada en el inventario. No se inventa.
4. **Imperdibles** (`#imperdibles`): se conserva (decisión de Franco), con
   filas editoriales según `design.md`. El criterio de selección **no
   cambia** en este slice: siguen siendo los primeros 6 (deuda C2, P2).
5. **Banda partida** (`#hospedajes`):
   - **«¿Dónde dormir?»**: «Encontrá alojamientos con identidad, en el
     lugar que querés estar.»
     - El botón «Ver opciones» despliega (`aria-expanded`) la lista real de
       hospedajes, con «Pendiente de verificar · Fuente: …» como hoy.
     - Sin fotos de establecimientos.
     - Imagen de la banda: H-08 del inventario. Si no está, la banda va sin
       foto (fondo arena).
   - **«Armá tu travesía»** (verde): «Elegí tus destinos, organizá tu
     recorrido y guardá tu itinerario.» y «Planificar viaje →» a
     `/travesia`.
6. **Guías** (`#guias`): se conserva, como franja compacta debajo de la
   banda partida, con el estado vacío actual y el enlace al Registro
   Provincial.
7. **Footer**:
   - Wordmark JujuyGo y «Turismo de Jujuy, con identidad.»
   - **Solo destinos que existen:** Zonas, Mapa, Cómo llegar, Armá tu
     travesía y **Créditos de fotos**.
   - Los créditos son una lista visible construida desde
     `frontend/public/img/CREDITS.md`, en forma de constante TypeScript
     copiada a mano. La atribución es obligatoria por CC BY-SA.
   - Sin redes, sin «Sobre», sin «Contacto», sin «Preguntas frecuentes».

**Salen del Home:**
- La sección «Un viaje en cuatro movimientos».
- La pausa fotográfica con cita.
- La banda «Próximos servicios»: el buscador lleva a Cómo llegar, que
  muestra los servicios con su clase. Así no se duplica (D-08 del plan, a
  confirmar por Franco).

**Ornamentos:** bordes de papel rasgado y la línea de cerros óxido son SVG
inline, `aria-hidden`. Se hacen en código y quedan sujetos a la aprobación
del inventario (G-01, G-02). Sin texturas descargadas.

## Móvil (390 y 360)

- Hero:
  - H1 con `clamp()`.
  - El buscador se apila: Desde, Hasta y el botón a todo el ancho; campos
    de 44 px o más; `font-size` ≥ 16 px en los inputs (para que iOS no
    haga zoom).
  - La nota va debajo.
- El mapa pasa a 360 px de alto, con la leyenda debajo del mapa y no
  encima. La tarjeta de yapa va debajo del mapa.
- Regiones:
  - A partir de 560 px: una grilla de 2×2.
  - Por debajo: una columna.
  - El título y la flecha nunca se pisan (regresión de la auditoría: Yungas
    cortada, flecha de Puna).
- La banda partida se apila. Sin scroll horizontal en 360.

## Alcance de archivos

- `frontend/src/app/home/home.html`, `home.css`, `home.ts`, `home.spec.ts`
- `frontend/src/index.html` (solo el preload del hero)
- `docs/mockups/maqueta-descubri-jujuy.png` (copia, si Franco la autoriza)

**No tocar:**
- Backend
- `yapa-mapa/*` (043)
- `site-header/*` (042)
- `como-llegar/*` (040)
- `styles.css` y los tokens globales
- `public/img/*`: no se agregan imágenes en este slice

## Tests exigidos (Vitest)

1. **Orden:** hero < `#mapa` < `#zonas` < `#imperdibles` < `#hospedajes` <
   `#guias` < footer, verificado con `compareDocumentPosition`.
2. **Buscador:** elegir «Terminal» y «Pucará de Tilcara» y enviar navega a
   `/como-llegar/pucara-de-tilcara?origen=terminal-jjs`. Sin destino, no
   navega y muestra un error asociado al campo.
3. **Yapa destacada:** con el slug presente, renderiza el nombre y el
   enlace del catálogo. Con un slug inexistente, no renderiza la tarjeta.
4. **Regiones:** son cuatro tarjetas en el orden Quebrada, Valles, Yungas y
   Puna; el click abre el panel de esa zona.
5. **Dormir:** «Ver opciones» alterna `aria-expanded` y muestra los 6
   hospedajes del mock con «Pendiente de verificar».
6. **Footer:** cada enlace tiene `routerLink` o fragmento a una sección que
   existe. No hay `href` externos salvo los créditos. Los créditos listan
   los 10 archivos de `CREDITS.md`.
7. **Sin horarios en el Home:** no aparece ningún patrón HH:MM fuera del
   buscador.
8. **Sin elementos falsos:** no hay lupa, ni «Yapas» en el nav, ni redes
   (regresión de la decisión de Franco).

## Criterios de aceptación

- [ ] Checks de `slices.conf`; build OK; diff dentro del alcance.
- [ ] `kero-audit` en 1440, 768, 390 y 360, con captura por ancho en
      `recibos/036-…/capturas/`: contraste, hit areas, foco, sin overflow,
      0 errores de consola.
- [ ] Una comparación lado a lado con la maqueta en el recibo: qué coincide
      y qué difiere, y por qué.

## Qué pasa con el worktree existente (`.slices/036-home-rediseno`)

El worktree se revisó el 2026-11-15. Tiene checks verdes y **no tiene
juez**.

- **Se descarta:** la reestructura de `home.html`, `home.css`, `home.ts` y
  `home.spec.ts`. Seguía el prototipo viejo y sacaba el mapa, los
  hospedajes y las guías, que Franco pidió conservar. Además fijaba la
  banda sobre servicios del seed.
- **Sirve como referencia para 040** (no se mergea desde acá):
  - `getProximos()` y `transporte.service.spec.ts`;
  - el bloque `.badge-*` de `styles.css`, que hay que rehacer para las
    cuatro clases.
- El worktree y su rama se borran solo con autorización de Franco
  (operación destructiva).
