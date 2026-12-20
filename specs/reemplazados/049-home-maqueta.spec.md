# 049 — Home: Revista para soñar

> **REEMPLAZADO por la implementación de Home R5 en el rediseño deployado (`07bbe14`)** (Franco, 2026-12-20).
> No lanzar este slice.

Estado: fase 1, revisión 2 autorizada; especificación, no implementación.
Ruta `/`. Referencia R5 de `docs/maquetas-2026-11/fase-1/README.md`.
Sistema: `docs/maquetas-2026-11/fase-1/design.md`.
Este texto reemplaza el contrato anterior de Home R4 y sus criterios H.
Consolidar con 036 antes de ejecutar; no desarrollar dos Home en paralelo.

## Objetivo y composición

Invitar a descubrir Jujuy, buscar un lugar y entrar a una herramienta
cuando haga falta. Mantener paisaje, papel, serif y verde de R5.

Orden:

1. Header sobre foto: logo, cinco secciones, lupa y CTA Planificá tu viaje.
2. Hero: «Revista para soñar, instrumento para moverse», bajada concreta
   y buscador «¿Qué querés descubrir?».
3. Cinco accesos con icono/texto: Zonas, Mapa, Imperdibles, Dormir, Travesía.
4. Banda partida: texto de regiones + collage de dos fotografías;
   a la derecha, mapa ilustrado y «Abrir mapa».
5. Título de Imperdibles, carrusel manual y «Ver todos los imperdibles».
6. Banda Dormir/Travesía, con foto editorial e ilustración respectivamente.
7. Historia real opcional y «Quiénes hacemos JujuyGo», con contenido
   autorizado según `docs/maquetas-2026-11/contenido-pendiente.md`.
8. Footer.

Galería de actividades pasa a Explorar (050); guías pasan a Zonas (051).
No añadir esos bloques debajo del Home para conservar el antiguo layout.
Mantener sus accesos y datos mediante enlaces/anclas de compatibilidad.
El prototipo `recorrido-v1` es histórico y no prueba esta composición.

## Búsqueda y navegación

Formulario con label visible o accesible; placeholder no sustituye label.
Submit recorta espacios; texto no vacío navega con Router a
`/explorar?q=<texto>`, codificado como query. Vacío muestra «Escribí un
lugar o una localidad» y mantiene foco; no necesita cargar catálogo para
poder buscar. Lupa del header enlaza `/explorar`.
Sin autocompletado global de hoteles, guías o actividades en esta fase:
la búsqueda consulta lugares/localidades y las regiones tienen accesos.

«Conocé las zonas» → `/zonas`; «Abrir mapa» → `/mapas`;
«Ver todos los imperdibles» → `/imperdibles`; Dormir → `/dormir`;
CTA del header y banda Travesía → `/travesia`, misma etiqueta
«Planificá tu viaje». Sin búsqueda Desde/Hasta, nota de horarios ni yapa
lateral del Home antiguo. No usar geolocalización al entrar.

Anclas históricas `#zonas`, `#mapa`, `#imperdibles` y `#hospedajes`
apuntan a los nuevos bloques; `#guias` y `#fotos` (IDs actuales) tienen un
acceso compacto al destino nuevo, no un bloque duplicado.
`#fotos` enlaza a `/explorar#fotos`, cuyo contenedor monta la galería.
No inventar `#fotos-actividades` como supuesto ID histórico.

## Mapa ilustrado

Ilustración estática de Jujuy con ornamentos decorativos y un único
enlace «Abrir mapa». No tiene zoom, ruta calculada ni marcadores
interactivos. No pedir tiles, paradas ni horarios en Home ni importar
YapaMapaComponent. Su asset necesita procedencia; si falta, un panel
editorial con el enlace mantiene la función sin simular cartografía.

## Collage de Regiones

Dos marcos superpuestos e inclinados; posición y tamaño fijos.
Secuencia curada que representa Quebrada, Valles, Yungas y Puna,
combinando paisaje y personas recorriendo el lugar cuando haya fotos.
Cada asset mantiene región, alt, fuente y crédito correctos.

- Intervalo fijo 7000ms, fundido por opacidad de 700ms `ease-in-out`.
  Se reemplaza un marco por turno, alternando; nunca ambos a la vez.
- Título, CTA, marcos y altura no se animan; sin zoom ni parallax.
- Botón visible «Pausar fotos»/«Reanudar fotos». Pausa manual persiste
  mientras el componente esté montado.
- Pausar si está fuera de viewport, pestaña oculta, hover de mouse o
  foco dentro del collage. Al salir de foco, esperar reanudación explícita.
  «Reanudar fotos» permite reiniciar aunque ese botón conserve foco;
  mover foco después a foto/crédito vuelve a pausar. No puede anular
  movimiento reducido, documento oculto o estar fuera de viewport.
  El hover de ese botón no bloquea su propia acción de reanudación.
- `prefers-reduced-motion: reduce`: collage estático, sin timer ni fundido;
  desactivar animación también si la preferencia cambia durante la sesión.
- Preparar/decodificar solo la próxima imagen antes de cambiar. Si falla,
  mantener la actual, omitir asset fallido y no acelerar el timer.
- Si hay menos de tres fotos válidas, mostrar composición estática de
  una/dos fotos y ocultar controles innecesarios; nunca repetir copias.
- Fuente/crédito visibles en una banda sin rotación. Durante la transición
  mantener estable la interacción con enlaces; solo la capa vigente es
  accesible y los cambios automáticos no disparan anuncios `aria-live`.
  Si entra foco o se pausa a mitad de fundido, terminar en un único estado
  estático coherente de foto/alt/crédito sin continuar la rotación.
- Limpiar timers/listeners/observadores al destruir. No precargar toda
  la galería ni retrasar el hero por las fotos del collage.

## Imperdibles del Home

Carrusel manual con scroll nativo y ajuste al inicio de tarjeta.
En escritorio amplio, tres tarjetas completas y parte de la siguiente;
tablet dos y parte de otra si cabe; móvil una y un adelanto de la próxima.
Con menos contenido mostrar lo que exista, sin clones ni bucle infinito.

Flechas «Anterior»/«Siguiente», swipe y teclado; todas las tarjetas
alcanzables por Tab y las enfocadas se desplazan a la vista. Botones
deshabilitados en extremos; ocultos si no hay overflow. No capturar
flechas de teclado fuera del control ni bloquear el scroll vertical.
Sin autoplay. Desplazamiento suave de ratón/táctil solo si corresponde;
teclado y movimiento reducido usan cambio inmediato.
Nombre/localidad visibles sin hover, crédito fuera de la foto.

Usar el manifiesto compartido `editorial/` definido en arquitectura:
un destino puede ser lugar, localidad o región. Lugar abre detalle,
localidad `/explorar?localidad=...`, región `/zonas?zona=...`.
«La Quebrada» nunca fabrica una ficha de lugar; no asignar toda localidad
a un único atractivo por comodidad. No mostrar puntuaciones ni duraciones
copiadas de imágenes. La pestaña Imperdibles conserva su grilla.

## Datos y estados

Catálogo/zonas resuelven los targets editoriales contra entidades reales.
Texto, buscador, cinco accesos y bandas son utilizables durante la carga.
Error de catálogo afecta solo tarjetas dinámicas: mensaje y reintento;
cero selección válida ofrece Explorar, sin datos de relleno.
Fotos del collage y contenido humano son manifiestos locales revisados,
no endpoints nuevos. No borrar contenido editorial por error de transporte.
Equipo/testimonio incompleto o sin permiso: omitir bloque, sin skeleton
permanente, identidades inventadas ni espacio vacío.

## Responsive y contenido

Debajo de 900px menú compacto; los cinco accesos se acomodan en filas
sin carrusel obligatorio. En móvil bandas/collage/mapa se apilan,
fotos conservan proporción y texto no queda sobrepuesto.
Solo la pista del carrusel desplaza horizontalmente, no toda la página.
Medir 320–1440px y comparación específica a 1213px, ancho de R5.

La bajada del hero explica buscar y planificar en lenguaje cercano.
Mantener una frase de marca no habilita frases genéricas de venta.
Foto de habitación es editorial, sin atribución a hotel no verificado.
Fotos con personas representan actividades reales en el lugar nombrado.
Ver contratos de contenido para permisos, biografías y testimonios.

## Criterios de aceptación

- H01: orden de secciones y proporciones siguen R5 a 1213px; no aparecen
  el buscador Desde/Hasta, mapa Leaflet ni yapa lateral de R4.
- H02: submit válido abre `/explorar?q=...` con tildes/espacios codificados;
  vacío valida junto al campo sin navegar.
- H03: cinco accesos y CTA tienen rutas reales; header tiene cinco
  secciones, lupa funcional y no duplica Cómo llegar en el menú principal.
- H04: entrada al Home no solicita tiles/horarios/paradas ni permisos GPS.
- H05: collage cambia solo un marco cada 7000ms; fundido 700ms no mueve
  texto, marcos, crédito en interacción ni altura.
- H06: pausa manual/foco/fuera de viewport/pestaña oculta y reduced motion
  detienen rotación; desmontar no deja timers/observers.
- H07: imagen siguiente fallida conserva actual; 0/1/2 fotos válidas
  generan fallback o collage estático sin duplicados.
- H08: carrusel sin autoplay, operable con flechas/teclado/swipe; extremo
  deshabilitado y tarjeta enfocada visible; 0/1/muchos no generan clones.
- H09: lugar/localidad/región abren destinos distintos y correctos;
  fuente y crédito de foto no anidan el enlace de destino.
- H10: fallo de catálogo conserva búsqueda/accesos; retry no reinicia
  toda la página ni deja tarjetas con destinos inválidos.
- H11: guías/galería se encuentran en Zonas/Explorar, anclas previas
  llevan a accesos útiles y no hay duplicación de esas secciones.
- H12: sin equipo/testimonio autorizado no hay nombres ni reseñas;
  con contenido válido se ve completo antes del footer.
- H13: sin overflow de página desde 320px; hit areas/foco/zoom/contraste
  conformes; animación no compite con carrusel automático inexistente.
- H14: hero prioritario con dimensión/preload; collage carga solo próxima
  foto; fotos inferiores lazy; no dependencia Leaflet de esta ruta.

## Alcance de archivos y dependencias

Dueño 036/049 consolidado: `frontend/src/app/home/{home.ts,home.html,
home.css,home.spec.ts}`. Usa componentes `ui/`, datos `editorial/` y
assets preparados por base 042; no cambia sus contratos desde este slice.
Base/integrador 042 es dueño de rutas, CSS global, assets compartidos y
`index.html`/preload. Se retira aquí el montaje de galería/guías después
de que 050/051 tengan los destinos correspondientes.

Depende de base 042, catálogo editorial y rutas 050–054 integradas.
No depende funcionalmente de horarios 039/040 o paradas 043 para renderizar;
la existencia de `/mapas` es una dependencia de navegación separada.
047 aporta assets existentes, no permiso para publicar los pendientes.

Tests H01–H14 en `home.spec.ts` y componentes dueños; timers falsos para
pausa/fallos, navegador para swipe/foco/visibilidad y red para H04/H14.
A01–A18 de `fase-1/implementacion.md`, build y QA al implementar.
Skills: `badesign-skill`, `emil-design-eng`, `animate`, `choreograph`,
`mobile-native`; `kero-audit` antes de cierre.
