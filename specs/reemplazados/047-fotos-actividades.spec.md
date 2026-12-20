# 047 — Incorporar las 34 fotografías al frontend

> **REEMPLAZADO por la integración de `fotos-actividades` en `/explorar#fotos` del rediseño deployado (`07bbe14`)** (Franco, 2026-12-20).
> No lanzar este slice.

Pedido directo de Franco: incorporar las imágenes descargadas, con crédito
pequeño visible y foto enlazada a su fuente. Trabajo directo en el checkout
actual, sin lanzar el rediseño 036 ni cambiar de rama.

## Resultado

- RN52/Cuesta de Lipán como hero del Home, con preload consistente y crédito.
- Las 33 imágenes de actividades en una sección del Home por región,
  accesible aunque falle el catálogo remoto. Los filtros muestran nombres
  de regiones y conservan foco de teclado.
- Foto y crédito enlazan a la fuente original. Autor y licencia visibles
  a 14 px; las 22 referencias conservan «Requiere permiso para publicarse».
- Variantes WebP sin ampliar, dimensiones declaradas, `sizes` y carga lazy
  salvo el hero. Fuentes y permisos conservados en créditos de assets.
- No crear fichas, coordenadas, servicios o actividades habilitadas a partir
  de las fotografías. No modificar backend, datos, tokens ni dependencias.

## Alcance de archivos

- `specs/047-fotos-actividades.spec.md`
- `scripts/preparar-fotos-actividades.py`
- `frontend/public/img/actividades/*`
- `frontend/src/app/fotos-actividades/*`
- `frontend/src/app/home/home.ts`, `home.html`, `home.css`, `home.spec.ts`
- `frontend/src/index.html`
- `docs/plan-frontend-maqueta.md`
- `recibos/047-fotos-actividades/*`

## Verificación

Tests frontend y build; filtro por región, créditos/fuentes, estados de
permiso y hero integrado. Comprobar todas las variantes y que sus anchos
reales coincidan con el srcset; preload idéntico al hero.
Revisar en navegador escritorio y móvil, sin overflow, con controles de
44 px y créditos legibles. Revisión propia de diff y recibo.

El cierre de `./slices` requiere además sus checks de backend con DB
descartable y juez independiente. No se ejecutan contra una DB compartida
ni se declara ese cierre si no están disponibles. No publicar: la
incorporación local no resuelve los 22 permisos pendientes.
