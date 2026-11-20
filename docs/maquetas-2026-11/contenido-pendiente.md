# Contenido que falta y cómo se representa

Contrato vigente de fase 1, revisión 2. Las recomendaciones del jurado
aportan dirección editorial; no verifican los datos de transporte ni
autorizan inventar experiencias. Adventor quedó pendiente de inspección
visual por Cloudflare/demo inactiva. No se copiaron assets de esa web.

| Necesidad | En esta maqueta | Antes de publicar |
|---|---|---|
| Personas recorriendo lugares | Collage, tarjetas y fichas combinan paisaje y actividad; fallback con foto real disponible | Foto específica, autor/licencia, permiso y consentimiento cuando corresponda; no personas sintéticas presentadas como visitantes reales |
| Equipo detrás de JujuyGo | Bloque del Home antes del footer, omitido si no hay ficha completa | Nombre público, función real, retrato autorizado y relato breve; una persona alcanza |
| Testimonios | Bloque opcional en Home e historias relacionadas en Imperdibles, sin frases fingidas | Relato real, nombre autorizado, destino o uso de la app, fecha y permiso de publicación |
| Guías | Directorio en Zonas; vacío y error independientes del catálogo | Datos existentes; foto/bio/contacto solo con material verificado adicional |
| Hospedajes | Directorio inicial, localidad y «Datos por verificar» | Conciliar fuente, contacto y foto de cada establecimiento; no usar foto de una casa como si fuera el hotel |
| Lugares sin foto específica | Ficha textual con localidad y acceso | Foto de Paleta del Pintor, Monumento, Abra Pampa, La Quiaca, Caimancito, San Francisco, Reyes y Plaza |
| Horarios y tramos | Aviso de consulta; sin horas de ejemplo confirmadas | Resolver 039/040/046 y verificar procedencia por registro |

## Fotografías y assets

Priorizar imágenes reales donde se reconozca el lugar y se vea una
actividad: caminar, recorrer una plaza, observar el paisaje o participar
de una experiencia. No es necesario que cada foto incluya una persona.
No prometer una actividad, acceso o paseo solo porque aparece en una foto.

Uso:

- Hero R5: paisaje con recorte que deje el titular legible.
- Collage: dos marcos, secuencia que cubra cuatro regiones; paisaje y
  personas cuando exista material. No imágenes de otra provincia.
- Carrusel Home: lugar/localidad/región claramente identificados.
- Mapa y Travesía: foto del destino/evento realmente seleccionado.
- Dormir: fotografía editorial identificada si no hay foto del alojamiento.

Cada registro de media necesita `id`, ruta/variantes, dimensiones, alt,
localidad/región o slug asociado, autor, fuente, licencia/permiso,
estado publicable y punto de recorte si corresponde. La imagen y el
crédito cambian juntos; crédito legible fuera de la foto, mínimo 14px.
No usar las 22 referencias pendientes como publicables por estar descargadas.
IA puede servir para ornamentos o ilustraciones identificadas; no
reconstruir una supuesta fotografía documental o un viajero testimonial.

Sin nuevos permisos, el código puede implementar composición y fallbacks
con los assets ya utilizables. El inventario incompleto no se «resuelve»
atribuyendo otro destino a una fotografía.

## Bloque de equipo

Ubicación: Home, después de las bandas Dormir/Travesía y de la historia
opcional, antes del footer. Dos columnas: retrato a la izquierda; nombre,
función y relato
en primera persona a la derecha. En móvil, retrato primero. No afirmar
años de experiencia ni residencia sin datos. El bloque no se publica
hasta tener al menos una ficha completa.

Ficha editorial: ID estable, nombre público, función, biografía en
primera persona validada por esa persona, retrato con procedencia y permiso
de publicación. No incluir contactos privados. Una ficha individual no
se presenta como equipo de múltiples personas ni como servicio de guías.

## Guías en Zonas

`getGuias()` aporta nombre, zona, especialidad, fuente y verificación;
su tipo actual no tiene foto/bio/contacto. Mostrar esos datos como
directorio, sin inventar 30 años de residencia, habilitación ni reserva.
Errores/vacío se explican y no bloquean los lugares de la región.
Un perfil enriquecido solo aparece si existe ficha editorial adicional
vinculada al ID real, con foto, bio y contacto autorizados.
Sin esa ficha, no dibujar avatar ficticio ni botón de contacto.
Fuente/verificación siempre visibles; no llamar «nuestros guías» a
personas sin vínculo demostrado con JujuyGo.

## Bloque de viajeros previsto

Home puede mostrar una historia después de Dormir/Travesía, antes del
equipo. En Imperdibles, historias relacionadas después de la grilla,
filtradas por destino si corresponde. No repetir una misma cita varias
veces en la misma pantalla. Cita breve visible completa, sin autoplay,
estrellas ni puntuación agregada.

Ficha: ID, texto auténtico aprobado, nombre autorizado, fecha, tipo
`uso-app|visita-destino`, destino si corresponde, permiso y foto opcional
con procedencia. No inventar compras, servicios contratados o resultados.
«Probó JujuyGo para organizar un viaje» no se presenta como «viajó con
nosotros». Una foto de stock no se presenta como retrato de quien habla.
Si falta material, omitir sección; no exponer placeholders ni vacío editorial.

## Tono y copy de implementación

Voseo argentino consistente, detalles concretos, lectura en voz alta.
Reservar relato cálido para descubrimiento; horarios, errores y
condiciones operativas precisos. No prometer disponibilidad, ahorro de
tiempo, liderazgo ni seguridad sin evidencia.

Textos de partida para implementar y verificar contra comportamiento:

| Ubicación | Texto |
|---|---|
| Hero | «Revista para soñar, instrumento para moverse.» |
| Bajada | «Elegí qué lugares querés conocer. Te ayudamos a consultar cómo llegar y a ordenar tu viaje por días.» |
| Buscador Home | «¿Qué querés descubrir?» |
| CTA hacia Travesía | «Planificá tu viaje» |
| Introducción Travesía | «¿Ya tenés algunos lugares en mente? Sumalos a tu viaje y revisá cómo conectar cada parada.» |
| Acceso local no confirmado | «Este tramo necesita un traslado local. Confirmá cómo volver antes de sumarlo al día.» |

Biografías y citas no tienen copy de relleno; se solicitan a las personas.
La selección editorial no altera los datos ni «embellece» una advertencia
de transporte. Toda pantalla conserva procedencia y estados operativos.

## Almacenamiento y responsabilidad

Preparar `frontend/src/app/editorial/` bajo base 042 consolidada: tipos,
manifiesto y tests; imágenes optimizadas/licencias en `public/editorial/`.
Son alcances futuros, no archivos creados por esta fase documental.
Home/Imperdibles/Zonas leen una única fuente; los arrays de contenido
humano pueden quedar vacíos. No crear backend/tabla CMS para llenar UI.
El manifiesto editorial no reemplaza catálogo, identidad ni fuentes del
backend. No incluir documentos privados de consentimiento en el bundle;
solo registrar internamente su referencia y exponer datos autorizados.

## Material entregado por Franco

Logo recortado al contenido y variante monocroma clara derivada.
Ilustración transparente preservada. Procedencia: los PNG de Gemini
entregados por el usuario; no se asigna una licencia externa inexistente.
El fondo de papel es un recorte de la maqueta suministrada para revisión.
Las fotos se copian con su crédito/licencia del repositorio y se reducen
a WebP; no se descarga material de los 22 enlaces con permiso pendiente.
