# 054 — Dormir: elegir dónde hacer base

> **REEMPLAZADO por la implementación de `/dormir` en el rediseño deployado (`07bbe14`)** (Franco, 2026-12-20).
> No lanzar este slice.

Estado: propuesta. Maqueta `#dormir`; ruta futura `/dormir`.

**Fase 1, revisión 2:** usar composición de R2 y estados del apartado final.
Los seis registros mencionados abajo son fixtures del seed, no un
requisito de cantidad fija para el catálogo de producción.

## Objetivo y composición

Elegir una localidad y consultar alojamientos, sin sugerir reservas ni
disponibilidad que JujuyGo no ofrece.
Hero de Purmamarca identificado como localidad → filtros → directorio
de seis alojamientos iniciales → consejo de base según recorrido →
Travesía. Las fotos del pueblo no se presentan como fotos de los hoteles.

## Contrato y acciones

`HospedajeService.getHospedajes(zona)` y tipo `Hospedaje`.
Filtros región/localidad/tipo con intersección; query preserva selección.
Fila: nombre, tipo, localidad, fuente, estado de verificación y contacto
cuando exista. No estrellas, precios por noche, cupos, fotos de
habitaciones ni amenities sin nuevos campos y fuentes.
Los seis registros del seed son «Datos por verificar» y no tienen URL
de contacto. «Contacto no disponible» queda deshabilitado con motivo.
Cuando exista URL, validar protocolo https/http, abrir con protección
externa y etiquetar «Consultar alojamiento», nunca «Reservar ahora».
«Explorar localidad» muestra lugares de la localidad, sin afirmar que
el alojamiento tenga coordenadas (el tipo no las incluye).

## Estados y responsive

Carga; error con reintento; región/localidad vacía con limpiar filtros;
ficha incompleta; contacto ausente; fotografía ausente.
En móvil las filas se apilan conservando nombre, estado y localidad.
Al cambiar región, limpiar localidad incompatible.

## Aceptación y pruebas

- D01: seis nombres exactos del seed y seis estados sin verificar.
- D02: filtro Tilcara encuentra sus tres alojamientos; Puna queda vacía.
- D03: sin contacto no existe enlace ficticio ni botón de reserva.
- D04: URL de protocolo no permitido no se renderiza como enlace.
- D05: foto de Purmamarca rotulada como localidad, no como hotel.
- D06: Back/restauración de query y reset de localidad incompatible.

## Alcance futuro / dependencia de contenido

`frontend/src/app/dormir/*`, ruta; reutilizar servicio/tipo sin alterar
backend. Fotos, contactos y verificaciones requieren otro slice de
contenido si se consiguen. No bloquear toda la pantalla por ellos:
el directorio honesto ya es útil. Tests en componente y E2E de filtros.

## Fase 1 — contrato de implementación

Hero «Descansá en Jujuy» → barra de localidad/tipo/cercanía → cantidad
de resultados y grilla → footer. R2 principal; filtros laterales de R1
no se suman como duplicado. Tarjetas 3/2/1 columnas según ancho.
Sistema: `docs/maquetas-2026-11/fase-1/design.md`.

Componentes: PageHero, filtros nativos, HospedajeCard y CollectionState.
El hero puede mostrar una localidad rotulada; tarjetas sin foto de hotel
usan presentación textual, no una imagen del pueblo como habitación.
Cada tarjeta: nombre, tipo, localidad, descripción disponible, fuente,
verificación y contacto. No corazones sin persistencia de favoritos.

Tipos permitidos actuales: hotel, hostería, posada, refugio y camping.
No exponer cabañas/hostel/apart hotel como filtros que aparentan cobertura.
«Cercanía a parada» visible deshabilitado con explicación «Falta confirmar
la ubicación de los alojamientos»; no ordenar con distancia estimada.
Localidad/tipo/región sí funcionan con query y filtros combinados.

No se requiere exactamente seis alojamientos en producción: admitir
0/1/muchos. Los criterios D01/D02 se ejecutan sobre el fixture del seed.
Verificación se obtiene del registro, no se fuerza siempre a falso.
Enlace de contacto solo http/https; destino inválido equivale a ausente.
No navegación a una página de reserva o detalle de hotel inexistente.

### Aceptación adicional

- D07: payload 0/1/20 cambia el número real y no genera cards de relleno.
- D08: filtro de cercanía no se activa sin coordenadas; no metros,
  rating, reseñas, precio ni disponibilidad inventados.
- D09: foto ausente no rompe composición ni atribuye otro alojamiento.
- D10: falla de API muestra reintento y mantiene filtros; payload con
  `verificado: true` refleja ese estado sin alterar datos.
- D11: la banda Dormir de Home puede usar fotografía editorial de una
  habitación con procedencia; no se reutiliza como foto de cada hotel
  ni se presenta como disponibilidad confirmada.

Lenguaje de consulta, no de reserva. Mantener calidez con descripciones
concretas del lugar y fuente; no inventar anfitriones, experiencias,
testimonios o amenities. Criterios fotográficos y de copy en
`docs/maquetas-2026-11/contenido-pendiente.md`.

### Alcance y dependencias

`frontend/src/app/dormir/{dormir.ts,dormir.html,dormir.css,dormir.spec.ts}`
y subcomponente `dormir/hospedaje-card/*` si se extrae.
Base 042; HospedajeService actual. Ruta propiedad del integrador.
Tests D01–D11/A01–A18, sin escribir DB. Skills `badesign-skill` +
`emil-design-eng`; `kero-audit` antes de cierre.
