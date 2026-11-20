# Plan para llevar las maquetas a la aplicación

La planificación más reciente es
[fase-1/implementacion.md](fase-1/implementacion.md): precisa dueños,
contratos y consolidaciones necesarias. Este plan conserva el contexto
del prototipo anterior y no debe lanzarse como un segundo DAG.

Esta entrega prepara el trabajo. La implementación comienza después de
revisar la propuesta visual; no se ejecuta por abrir estas maquetas.

## Decisiones comunes antes de tocar Angular

1. Revisar las siete pantallas y resolver observaciones en este paquete.
2. Consolidar SPEC 049–055 con 036/039–047: una tarea dueña por archivo.
3. Confirmar rutas propuestas y compatibilidad con enlaces del Home.
4. Cerrar fotos/contactos disponibles; mantener los estados honestos donde
   siga faltando contenido. No bloquea el diseño de filtros o navegación.

## Secuencia y dependencias

| Orden | Trabajo | Entrada | Salida verificable |
|---|---|---|---|
| 1 | Base visual y navegación | 042 + design.md | Logo, tokens, header/footer, menú móvil, títulos JujuyGo; rutas sin enlaces muertos |
| 2 | Datos y acceso honesto | 039 → 040; 041; 046 | Fuente/estimaciones claras, coordenadas válidas y validación logística |
| 3 | Catálogo y ficha compartida | 050 + detalle existente | Filtros, URL, estados y acciones hacia mapa/plan |
| 4 | Zonas e Imperdibles | 051/053 + catálogo | Dos experiencias distintas sobre los mismos lugares |
| 5 | Dormir | 054 + servicio existente | Directorio, filtros y contactos condicionados |
| 6 | Mapa de pantalla completa | 043 + 052 + datos paso 2 | Lista/pins/capas sincronizados, fallback sin tiles |
| 7 | Home | 036 + 049 + rutas anteriores | Composición de la referencia con enlaces reales |
| 8 | Travesía | 044 + 055 + 046 + intención de catálogo | Timeline por día, borrador, validación, guardado compatible |
| 9 | Yapas y fotos restantes | 045 + 047 + permisos | Sugerencias viables e imágenes específicas con créditos |
| 10 | Integración | Todos | QA responsive, accesibilidad, pruebas y comparación con maquetas aprobadas |

```text
Marca/header ── catálogo ── zonas / imperdibles / dormir ──┐
039 ── 040 ──────────────────────────────────────────────┤
041 + 043 ── mapas ──────────────────────────────────────┤── Home
046 + catálogo + 044 ── Travesía ── 045 ─────────────────┘
```

No hay necesidad de varios agentes en esta preparación. Si luego se
reparte, `app.routes.ts`, tokens y header tienen un único dueño; los
slices de pantallas no editan simultáneamente esos archivos.

## Reutilización y cambios

- Mantener Angular standalone, lazy routes, Leaflet, servicios HTTP y auth.
- Extraer header/footer y una presentación de lugar compartida; no un
  generador genérico de páginas que haga iguales las siete pantallas.
- Conservar `/lugares/:slug`, `/como-llegar` y `/travesia`.
- Crear cinco páginas: Explorar, Zonas, Mapas, Imperdibles y Dormir.
- Separar contenido editorial de datos operativos. El orden de una
  selección no modifica IDs ni califica fiabilidad de transporte.
- Fotos en `public/` con dimensiones/srcset/créditos y carga diferida;
  logo e ilustración no pasan por `foto.ts`.
- No introducir una biblioteca UI ni un backend de reservas.

## Entregable por slice de implementación

SPEC consolidado, diff dentro de alcance, pruebas exigidas, build,
capturas desktop/móvil, recibo con gaps. Checks de `slices.conf` sobre
base local descartable. Ningún check de base debe apuntar a Supabase.
El paquete 048 no declara ejecutados esos checks generales.

## Riesgos concretos

1. Horarios sin conciliación: resolver antes de aprobar conexiones.
2. Datos de hoteles incompletos: mantener consulta sin reservas.
3. Nuevas rutas: evitar perder detalle/Back/query y links viejos.
4. Planes guardados: asegurar compatibilidad antes de cambiar timeline.
5. Fotos de referencia sin permiso: fuera de publicación.
6. Fidelidad: el OSM y hero sin colectivo son diferencias registradas;
   el resto del Home se evalúa contra la captura del usuario.
