# Revisión del rediseño — notas de Franco

Registro de lo que se ve mal en cada pestaña y cómo quedó resuelto. Capturas de Franco del estado anterior en `docs/maquetas-2026-11/revision/` (`zonas-card-referencia.png` es la referencia de cómo quiere las tarjetas).

Estado 2026-11-20: **todo implementado, sin commit**. Frontend 166/166, backend 121/121, `npm run build` OK, sin overflow horizontal a 390 y 1440 en las 9 rutas tocadas.

## General

- **Tipografía rara** → HECHO. Fraunces se dibujaba con el corte óptico «display» (trazos finos, formas raras en títulos grandes). Ahora todo usa `opsz 24` (más ancho y parejo, como la referencia) y `letter-spacing: -.01em` en títulos. `frontend/src/styles.css`.

## Home (`/`)

- **Mapa ilustrado con puntos «en cualquier lado»** → HECHO. Las posiciones eran correctas (proyección de las coordenadas reales del catálogo), pero no tenían nombre. Ahora cada punto tiene su etiqueta (La Quiaca, Pozuelos, Hornocal, Tilcara, Purmamarca, Salinas Grandes, Calilegua, Yala, San Salvador como capital), leyenda por región, entrada escalonada y pulso suave. Generado por `docs/maquetas-2026-11/contorno-jujuy.py`.
- **Experiencias estáticas** → HECHO. Las tarjetas entran escalonadas al aparecer en pantalla, avance automático cada 4,5 s con barra de progreso y botón pausa (se frena con mouse encima, con foco o con movimiento reducido), zoom suave de la foto al pasar el mouse.
  - 2.ª vuelta (pedido de Franco: "que recorra sola, sin botones") → HECHO. Cinta continua que avanza sola en bucle, sin flechas, pausa ni barra de scroll; se frena con el mouse encima, con foco o fuera de pantalla. Con movimiento reducido queda quieta, se recorre deslizando y las tarjetas entran con fundido.
- **Dormir no gusta** → HECHO. Banda nueva: localidades donde hay alojamientos cargados con su cantidad real (Tilcara 3, Purmamarca 2, Huacalera 1), cada una enlaza a Dormir filtrado; postal de Purmamarca rotulada «la localidad, no un alojamiento».

## Zonas (`/zonas`)

- **Tarjetas comunes** → HECHO, según la referencia: chip de localidad sobre la foto, corazón (favoritos), borde ondulado, título serif con flecha óxido, estrella + localidad, crédito con ícono de cámara dentro de la tarjeta, mosaico 3 + 2 (una ancha por grupo, solo si tiene foto). Sin foto propia: ilustración de línea (cerros o capilla), nunca la foto de otro lugar.
- **Panel izquierdo** → HECHO como la referencia: foto de la región de fondo fundida en cielo claro, chip, título grande, filas «Cómo llegar en colectivo» y «Localidades clave», «Ver atractivos» y «Ver la región en el mapa».
- **Íconos de región «muy IA»** → HECHO. Reemplazados por la foto real de cada región + una línea (p. ej. «Puna · Altiplano y salares»).

- **Valles incompleta** (3.ª vuelta, pedido de Franco con lista de lugares) → HECHO. `backend/migrations/005-valles-ampliacion.sql` suma 10 lugares con coordenadas verificadas en OpenStreetMap/Nominatim: Museo Histórico Provincial Juan Galo Lavalle, Parque Lineal Xibi-Xibi, Parque San Martín, Catedral Basílica, Serranías de Zapla, Dique Las Maderas, Dique La Ciénaga, Dique Los Alisos, Cascada La Horqueta y Angosto de Jaire. Quedan fuera Paredones de Yala y Cascada Escondida por falta de coordenadas verificables. Valles pasa de 3 a 13 lugares.
- **Faltan imágenes** (2.ª vuelta) → HECHO. Todas las zonas quedaron con foto real en los 27 lugares (verificado en `/zonas` por zona: Quebrada 7/7, Puna 4/4, Yungas 3/3, Valles 13/13). Además de las de Wikimedia Commons, se sumaron fotos de Flickr con licencia CC (Termas de Reyes, Cascada La Horqueta, Dique Las Maderas, Dique Los Alisos) y fotos con atribución sin licencia libre (Angosto de Jaire — sandortokesi.hu; Museo Histórico Lavalle — Caminos Culturales; Termas de Caimancito — Aguas Termales Argentina). Detalle de licencias en `public/img/CREDITS.md`.

## Mapa (`/mapas`)

- **Que se vea solo Jujuy** → HECHO. Velo color papel fuera del límite provincial (OSM), borde punteado, no se puede salir del encuadre ni alejar más que la provincia entera.
- **Se recargaba al escribir** → HECHO. Causa: cada pausa al escribir navegaba y el campo se pisaba con el texto viejo, y el mapa se reencuadraba con cada tecla. Ahora filtra en el momento, la URL se actualiza sin navegar y el mapa reencuadra recién al dejar de escribir.
- **Buscador «al vicio»** → HECHO. Va arriba de todo («¿A dónde querés ir?»), con sugerencias de lugares y localidades (teclado ↑ ↓ Enter Esc), botón para borrar, cuenta de coincidencias, y busca por palabras: «laguna de yala» ahora encuentra «Lagunas de Yala» (antes no, por la «s»). Regiones como botones.
- **Laguna de Yala sin colectivo ni recorrido** → HECHO. La ficha muestra «Cómo te acercás en transporte público»: Línea 35 · Santa Ana, bajás en «Los Nogales (Final de Recorrido)», a 1,9 km en línea recta. «Ver recorrido» dibuja la línea con sus paradas y marca «Bajate acá». Funciona para cualquier lugar con paradas urbanas a menos de 3 km (colejuy, en vivo).
- **Faltaban los colectivos de la capital** → HECHO. Capa «Colectivos de la capital» con las 54 líneas de colejuy (Santa Ana y El Urbano): elegís una y se dibuja su recorrido con paradas. Las «paradas aproximadas» del servicio a Humahuaca se descartan.
- **Tren sin recorrido ni paradas** → HECHO. Capa «Tren Solar de la Quebrada»: vía real (OpenStreetMap, ~42 km como dice el sitio oficial) y las seis estaciones oficiales (Volcán, Tumbaya, Purmamarca, Posta de Hornillos, Maimará, Tilcara) con coordenadas de OSM. La ficha de un lugar a menos de 2,5 km de una estación la ofrece. Horarios y boletos: enlace a trensolar.com.ar (no se inventan). Extracción: `docs/investigacion/tren-solar/extraer-tren-solar.py` → `frontend/public/investigacion/tren-solar.json`.

## Dormir (`/dormir`)

- **Mismo rediseño que Zonas** → HECHO. Panel con foto de fondo (Purmamarca rotulada como localidad), filtros como filas dentro del panel, tarjetas en el mismo lenguaje (chip de localidad, tipo, borde ondulado, ilustración de casa porque no hay fotos de alojamientos con permiso).

## Travesía (`/travesia`)

- **«¿Qué querés hacer?» tipo Tinder** → HECHO. Mazo de a una tarjeta: deslizar a la derecha (o ♥) suma, a la izquierda (o ✕) pasa; sellos «Me interesa» / «Paso» mientras arrastrás, deshacer, flechas del teclado, progreso «3 de 17», resumen final con chips para quitar. Los lugares marcados con el corazón en Zonas/Explorar aparecen primero con «En tus favoritos». Sigue disponible «Ver todos en lista».

## Pendiente / a decidir

- El corazón guarda favoritos solo en este navegador (sin cuenta). Si se quiere en la cuenta de Google, hace falta tabla en Supabase.
- Distancias a paradas y estaciones son en línea recta (se aclara en pantalla); a pie puede ser más.
- Tren Solar y líneas urbanas no tienen horarios en la app: el tren remite a trensolar.com.ar; colejuy no publica horarios.
- Coordenadas de «Lagunas de Yala» del catálogo están cerca de Los Nogales; validar en el terreno el acceso a pie desde la última parada de la 35.
- Revisión visual final de Franco y commit.
