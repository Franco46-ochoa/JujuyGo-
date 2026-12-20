# 053 — Imperdibles: selección editorial

> **REEMPLAZADO por la implementación de `/imperdibles` en el rediseño deployado (`07bbe14`)** (Franco, 2026-12-20).
> No lanzar este slice.

Estado: propuesta. Maqueta `#imperdibles`; ruta futura `/imperdibles`.

**Fase 1, revisión 2:** R2 gobierna filtros, destacado y grilla. El
carrusel manual se usa solo en Home, no reemplaza esta grilla.

## Objetivo y contenido

Ayudar a elegir a quien todavía no sabe por dónde empezar.
Hero → filtros → destacado editorial → grilla de lugares con fotografía
y acceso → historias reales relacionadas si existen → Travesía.

Selección propuesta, sin puntuaciones de usuarios:
Cerro de los Siete Colores, Pucará de Tilcara, Serranía del Hornocal,
Salinas Grandes, Lagunas de Yala y Parque Nacional Calilegua.
Es una decisión editorial para revisar, no un ranking medido.
Cada tarjeta responde qué se encuentra, dónde está y qué hay que confirmar.

## Datos y acciones

Lista de slugs curados resuelta contra `getLugares()`. Descripción corta
editorial, altitud y acceso del catálogo. Un slug ausente se omite sin
romper las otras tarjetas; no se inventa una ficha.
Filtro por región disponible sin reorganizar el orden editorial.
«Conocer el lugar» abre detalle; «Sumar» crea intención para el plan;
«Ver en mapa» conserva destino. El bloque de testimonios depende del
material autorizado definido en `docs/maquetas-2026-11/contenido-pendiente.md`.

## Estados y móvil

Carga con tarjetas reservadas. Vacío de filtro con restablecer. Error con
reintento. Sin foto, tarjeta textual completa; sin selección editorial
disponible, ofrecer Explorar. En móvil foto encima de texto y acciones
visibles, no una tabla horizontal.

## Aceptación / tests previstos

- I01: solo slugs reales, sin duplicados; desaparecido uno, siguen los demás.
- I02: cada foto es del destino indicado y mantiene crédito/fuente.
- I03: Hornocal no promete colectivo hasta el mirador; Salinas no promete
  frecuencia directa; Calilegua conserva coordinación del último tramo.
- I04: filtros, detalle, mapa y agregado funcionan con teclado.
- I05: sin testimonios reales no hay citas ficticias ni sección vacía.

## Alcance futuro

`frontend/src/app/imperdibles/*`; ruta a cargo de integración 042;
reutilizar catálogo y componente de lugar. Tests de curaduría contra
fixture de catálogo, error parcial y flujo a Travesía.
No alterar seed para convertir una foto en una atracción nueva.

## Fase 1 — contrato de implementación

Hero interior → filtros por categoría y región → destacado editorial
horizontal → grilla de tarjetas → footer. R2 principal, R1 complementa
la segunda fila regional. Tres columnas cuando hay ancho, dos en tablet,
una en móvil. No sustituir la grilla por filas numeradas.
Sistema: `docs/maquetas-2026-11/fase-1/design.md`.

Componentes: PageHero, filtros nativos, FeaturedPlace, PlaceCard y
CollectionState. Categorías de arquitectura: Todos (sin query),
Naturaleza, Cultura, Historia, Aventura y Gastronomía; región intersecta
categoría. El destacado se oculta si no satisface los filtros activos.

Consumir `editorial/editorial.data.ts` de base 042: slugs curados y
categorías revisadas contra descripciones reales. El Home lee la misma
fuente para sus destacados, sin duplicar listas. No añadir campos a Lugar.
La lista propuesta de seis lugares sigue siendo candidata editorial,
no ranking. Categorías sin fichas revisadas quedan deshabilitadas con
motivo. Un slug faltante se omite y no bloquea los demás.

Destacado usa Pucará mientras no exista ficha de Lipán; título «Yapa
destacada», sin «de la semana» hasta existir selección fechada.
Datos prácticos son texto de acceso del catálogo y enlace a Cómo llegar;
duraciones/rutas solo con servicio y procedencia, nunca desde el PNG.

### Aceptación adicional

- I06: categoría y región se intersectan y sobreviven Back/Forward;
  cero coincidencias ofrece limpiar, sin añadir otro lugar.
- I07: un lugar con dos categorías aparece una vez; slug faltante no
  deja tarjeta ni enlace vacío.
- I08: destacado respeta filtros y no promete actualización semanal.
- I09: grilla y destacado siguen R2; fallback sin imagen conserva
  nombre, acceso y acciones accesibles.
- I10: Home y pestaña resuelven selección desde el mismo manifiesto;
  aquí solo lugares de catálogo, sin tarjetas regionales fingidas como Lugar.
- I11: historias reales diferencian uso de JujuyGo de visita al destino,
  respetan permiso y filtros; sin material se omiten sin dejar huecos.
- I12: ninguna rotación automática de resultados; grilla accesible
  para comparar mientras los filtros permanecen operables.

### Alcance y dependencias

`frontend/src/app/imperdibles/{imperdibles.ts,imperdibles.html,
imperdibles.css,imperdibles.spec.ts}`.
Base 042 es dueña de `editorial/*` y componentes comunes; no se editan
desde esta pantalla. Catálogo actual; integrador registra ruta.
No backend/seed/servicios globales. Tests I01–I12 y A01–A18.
Skills `badesign-skill` + `emil-design-eng`; `kero-audit` antes de cierre.
