# Plan de implementación y criterios comunes

Revisión 2 autorizada: R5 y decisiones de carrusel, collage, Mapa y
confianza. Los SPECs 049/052 fueron reemplazados, no extendidos con
otra composición simultánea; sus IDs H/M ahora refieren a esta revisión.

Esta fase produce contratos, no lanza workers ni ejecuta migraciones.
No hay necesidad de delegar la preparación. El orden siguiente evita
varios escritores sobre rutas, tokens o el componente de mapa.

## Consolidación requerida antes de lanzar slices

Los SPECs antiguos tienen alcances incompatibles con estas referencias.
No basta con pasar el nuevo documento a un worker y pedirle que ignore
su SPEC. El coordinador debe consolidar los archivos indicados primero.

| Dueño futuro | Consolidación concreta | Alcance que debe quedar autorizado |
|---|---|---|
| Base 042 | Logo entregado; cinco secciones + lupa a Explorar; footer; tokens; collage/carrusel y contenido editorial compartido | `site-header/*`, `site-footer/*`, `ui/*`, `editorial/*`, `styles.css`, `public/brand/*`, `public/editorial/*`, `docs/design.md`, `app.routes.ts`, `index.html`; `.ts/.html/.css` actuales solo para shell |
| Datos 039/041 | Coordenadas y procedencia comunes en contexto y `/transporte/paradas` | Sus archivos backend actuales; sin mezclar maquetación |
| Mapa 043 | API de `arquitectura.md`: orden, paradas seleccionables, capa atenuada y error de tiles | `yapa-mapa/*` y tests; sin cambios desde 052/055 |
| Inicio 036 + 049 | Un solo Home R5; búsqueda hacia Explorar; mapa ilustrado; carrusel/collage; retirar consultas de transporte | `home/*`; `index.html` solo preload con 042; galería/guías se retiran al integrarse 050/051 |
| Acceso 040 | Mantener consulta operativa y origen; acompañar resultado con foto del destino real si está disponible | Sus archivos actuales de Cómo llegar y tests; foto del lugar resuelto, sin ampliar recorrido ni afirmar cobertura |
| Travesía 044 + 055 | R3 para desktop; reglas operativas de 044/046; borrador al autenticar | `travesia/*` enumerados en 055; quitar prohibición de ajustar composición; no cambiar backend/serialización sin prueba |
| Integración 042, segunda pasada | Registrar rutas lazy tras existir páginas; actualizar links y títulos | Solo rutas/header/metadata, mismo dueño que la base |

Los alcances anteriores están **propuestos para consolidación**, no
modificados en silencio en 036/040/042/043/044. Los SPECs 049–055 son contratos
de pantalla completos para esta fase; no deben lanzarse simultáneamente
con sus equivalentes antiguos.

## Orden y dependencias

```text
base 042 (componentes/tokens; enlaces actuales)
   ├─ 050 Explorar + galería ─────────────────────────┐
   ├─ 051 Zonas + guías                              │
   ├─ 053 Imperdibles                                ├─ integración de rutas 042
   └─ 054 Dormir                                     │          │
039 + 041 ── 043 mapa compartido ── 052 Mapa ─────────┘          └─ 036/049 Inicio R5
039 ── 040 transporte ──────────── 052 (Cómo llegar)
039 ── 040 transporte ─┐
039 ── 046 validación ─┼─ 044/055 Travesía ── 045 yapas
043 + base 042 ────────┘
047 assets existentes ── revisión de fotos/créditos en cada pantalla
```

Explorar, Zonas, Imperdibles y Dormir pueden trabajar sobre los contratos
compartidos una vez estabilizados. No dependen de que otra página consulte
datos primero. 050 recibe la búsqueda de Home y reusa la galería existente;
051 incorpora guías con el servicio actual.
Home se integra cuando sus enlaces tienen destinos reales; no carga
Leaflet ni espera horarios/paradas para funcionar. La dependencia de
tener `/mapas` publicado no implica consultar sus fuentes en Home.
055 preserva
la ruta existente y consume los estados nuevos cuando 040/046 estén
verificados. El prototipo `recorrido-v1` no sustituye ninguna dependencia.

## Propiedad de archivos

| Archivo o carpeta futura | Único dueño |
|---|---|
| `app.routes.ts`, `app.config.ts`, `index.html`, `styles.css`, `docs/design.md`, `public/brand/`, `public/editorial/` | Base/integración 042 |
| `site-header/`, `site-footer/`, `ui/`, `editorial/` | Base 042 |
| `home/` | 036/049 consolidado |
| `explorar/` | 050 |
| `zonas/` | 051 |
| `mapas/` | 052 |
| `imperdibles/` | 053; lee `editorial/`, no mantiene una copia |
| `dormir/` | 054 |
| `travesia/` y subcomponentes del plan | 044/055; 045 después, sin solapamiento |
| `yapa-mapa/` | 043 |
| `fotos-actividades/` | Componente existente 047; 050 lo importa sin modificarlo |
| Contratos de servicios compartidos | Dueño del slice de datos; no cada pantalla |

Base prepara el manifiesto editorial con datos comprobados y listas
vacías donde falte material humano. No bloquea el layout por no tener
testimonios; sí bloquea publicar un asset sin permiso.
Si una tarjeta necesita una capacidad no prevista, se amplía primero el
contrato del dueño de `ui/`. No copiarla en cuatro páginas.

## Aceptación transversal de la implementación

| ID | Resultado observable | Evidencia requerida |
|---|---|---|
| A01 | Header/footer únicos; cinco secciones y lupa a Explorar; logo original, títulos JujuyGo; sesión conservada | Tests header y rutas actuales/nuevas; captura |
| A02 | Deep links, Back/Forward y filtros restauran el estado de URL | Tests Router y flujo navegador por ruta |
| A03 | Cada carga tiene vacío/error/reintento; error de una capa no borra las demás | Fixtures de respuesta parcial, red demorada y caída |
| A04 | Teclado completo, foco visible, controles ≥44px en táctil; 200% zoom | Recorrido manual y medición de DOM |
| A05 | Sin overflow a 320/360/390/768/1024/1440; fotos y fuentes cargadas | Capturas por ruta; Inicio adicional a 1213px |
| A06 | Contraste ≥4.5 texto, ≥3 grande/controles/estados; textura y foto incluidas | kero-audit, valores pintados y denominadores |
| A07 | OSM atribuido, coords inválidas sin pins, lista accesible sin tiles | Tests mapa + fallo de tiles en navegador |
| A08 | Procedencia visible; fuente caída/sin regreso nunca «cierra» | Fixtures 039/040/046 y plan piloto local |
| A09 | Guardado/sesión compatibles; error no pierde edición | Tests mockeados existentes y casos 055 |
| A10 | Hero dimensionado/prioritario; collage solo próxima foto; resto lazy; Home sin Leaflet/tiles/transporte | Network por ruta, build dentro de budgets; LCP/CLS y bytes antes/después con mismo perfil |
| A11 | Fotos específicas, licencia y crédito; no reservas/rating inventados | Manifiesto por foto y revisión de datos |
| A12 | Selección rápida no muestra resultados viejos ni duplica marcadores | Tests de concurrencia/cambio de URL y día |
| A13 | Collage alternado 7000/700ms con pausa/foco/visibility; carrusel manual; reduced motion estático | Timers controlados y navegador, preferencia cambiada en vivo |
| A14 | Composición R5 para Home, R2 para interiores, R3 para Travesía; Mapa según 052 | Captura Home a 1213px; comparación con excepciones, no solo prototipo |
| A15 | Galería en Explorar y guías en Zonas, accesibles desde enlaces antiguos | Flujo desde Home y regresiones de datos/créditos |
| A16 | Equipo/testimonios reales con permisos; ausencia omite bloques | Fixtures 0/1/múltiples, ficha incompleta, tipo uso-app/visita-destino |
| A17 | Carrusel enfocable/swipe/flechas, sin clones ni scroll horizontal de página | Navegador con pocas/muchas tarjetas, teclado y móvil |
| A18 | Ficha visual del mapa y de eventos usa foto/alt/crédito del destino correcto; copy preciso y cercano | Selección rápida y fallback; revisión de fuente y lectura de textos |

## Pruebas por pantalla

Los prefijos H/E/Z/M/I/D/T se mantienen; H/M se redefinen en revisión 2
y los otros se amplían. Las pruebas nuevas viven en el test existente
de su componente cuando lo hay.
No crear tests de literales CSS ni pruebas que solo repitan el template.

- Home: búsqueda de descubrimiento, enlaces, collage/pausa, carrusel,
  equipo opcional y ausencia de requests de transporte.
- Explorar/Zonas/Imperdibles: filtros combinados, slug desconocido,
  clasificación editorial ausente, respuestas fuera de orden.
- Mapa: selección bidireccional, foto, capas/query, lista/mapa móvil,
  formulario de acceso bajo demanda, paradas nulas y tiles fallidos.
- Dormir: filtros, URL inválida, sin coordenadas/fotos/contacto, cero datos.
- Travesía: edición/validación concurrente, intención consumida una vez,
  guardar sin sesión y recuperar borrador, error de storage/guardado,
  foto por evento/día y datos de acceso sin suavizar advertencias.

Base 042 prueba componentes de collage/carrusel y validación de manifiesto
en sus propios `.spec.ts`; no duplicar todos esos tests en Home.
La verificación visual incluye pausa del collage durante lectura de
créditos, cambios de preferencia y pantalla pequeña/teclado virtual en Mapa.

Comandos de producción previstos, **no ejecutados por esta entrega**:

```sh
# Desde frontend/
npm test -- --watch=false
npm run build
# Desde la raíz, al cerrar cada slice ya consolidado:
./slices verificar <id>
```

`slices.conf` exige frontend y backend con DB local aislada y validación
de su URL. No quitar ese gate ni usar Supabase para tests. Los budgets
actuales: initial warning 500kB/error 1MB; estilo por componente
warning 20kB/error 22kB. No aumentarlos para ocultar regresiones.

Cada recibo de implementación declara SPEC/criterios cubiertos, archivos,
comandos/resultados, capturas, entorno y gaps. No confundir «SPEC escrito»,
«unit tests verdes», «UI medida» y «diseño aceptado».
