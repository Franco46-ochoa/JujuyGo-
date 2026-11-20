===RECIBO===
hecho: Componente standalone `app-site-header` (variante `sobre-foto`/`papel`) con logo JujuyGo
(wordmark Fraunces + cerros inline de `docs/mockups/logo/logo-mark.svg`, `aria-label="JujuyGo, inicio"`),
los seis ítems exactos (Zonas/Mapa/Imperdibles/Dormir → `/` con fragmento; Travesía; Cómo llegar), CTA
«Planificá tu viaje →» a `/travesia`, `aria-current="page"` en la ruta activa, y menú móvil ≤900px
(botón Menú con `aria-expanded`/`aria-controls`, panel con ítems+CTA, Escape cierra y devuelve el foco,
navegar cierra, scroll del fondo bloqueado, hit areas ≥44px). El comportamiento `navFijada` se movió de
`home.ts` al componente. Headers propios reemplazados en home, como-llegar, lugar-detalle, travesia
(controles de sesión en el slot `[acciones]`) y no-encontrado (montado: la ruta `**` no tenía header y el
test de las cinco rutas lo exige). Títulos `app.routes.ts` e `index.html` a «— JujuyGo» + meta
description del spec. `app.config.ts` ya tenía `withInMemoryScrolling` (sin cambios necesarios). Footer
de home: marca «Yapa» → «JujuyGo» (logo; el concepto copy "Tu yapa" queda).

archivos:
- NUEVO frontend/src/app/site-header/{site-header.ts, site-header.html, site-header.css, site-header.spec.ts}
- frontend/src/app/app.routes.ts, frontend/src/index.html
- frontend/src/app/home/{home.html, home.ts, home.css} (nav propio quitado; footer-brand renombrado)
- frontend/src/app/como-llegar/{como-llegar.html, como-llegar.css} + como-llegar.ts (solo import del componente — necesario para montarlo; el alcance listaba .html/.css)
- frontend/src/app/lugar-detalle/{lugar-detalle.html, lugar-detalle.css} + lugar-detalle.ts (solo import; back-link conservado en el slot)
- frontend/src/app/travesia/{travesia.html, travesia-auth.css} + travesia.ts (solo import; auth-controles al slot)
- frontend/src/app/no-encontrado/{no-encontrado.html, no-encontrado.ts} (header montado + import)
- recibos/042-header-marca-movil/recibo-agente.md

chequeos:
- `cd frontend && npm test -- --watch=false` (tests-front de slices.conf): 14 archivos, 87 tests, todos verdes.
  Incluye los 7 tests nuevos de site-header.spec.ts (marca en las 5 rutas, ítems exactos + CTA sin
  lupa/Yapas/desplegables, menú móvil click/Escape-foco/navegar + scroll-lock, aria-current, títulos
  «— JujuyGo», fragmentos routerLink, auth Entrar con Google/avatar en Travesía).
- `cd frontend && npm run build`: OK (production build sin warnings de budget).
- `cd backend && npm test` (tests-back): 68 tests, 0 fallos. backend/.env existía → corrió igual.
- Check `tests` de raíz: no hay package.json → se salta por diseño de slices.conf.
- Smoke real con playwright-cli (ng serve + Chromium): 360px sin overflow en las 5 rutas
  (scrollWidth=360); Menú abre panel con 6 ítems+CTA y bloquea scroll; Escape cierra y foco vuelve al
  botón; click en Zonas navega a /#zonas y cierra; a 1440 el nav muestra ítems y CTA, y al scrollear
  la variante sobre-foto pasa a papel (.fijada, CTA óxido). /travesia a 360 muestra JujuyGo +
  «Entrar con Google» + Menú sin overflow.

gaps:
- El audit del detalle sin backend muestra el estado de error (header `papel`);
  se probó aparte el estado con foto usando el lugar de `site-header.spec.ts`
  como respuesta simulada, sin escritura de datos. Los errores de carga del
  catálogo en el navegador de pruebas no representan fallas del header.
- `.travesia-nav` quedó como regla CSS muerta en `travesia.css` (archivo fuera del alcance declarado;
  solo `travesia.html` y `travesia-auth.css` estaban permitidos). Sin efecto funcional.
- Errores de consola en el smoke: `net::ERR_CONNECTION_REFUSED` a localhost:3000 (backend no levantado
  para el preview); ambiental, no del slice.
- En `/` sin fragmento ningún ítem lleva `aria-current` (los cuatro apuntan a `/` con fragmentos
  distintos); con `/#zonas` etc. sí marca el ítem correspondiente. Decisión razonable pero revisable.
===FIN===

## Adenda de verificación visual (orquestador)

- Ejecutado `kero-audit/scripts/audit.mjs` sobre servidor local `localhost:4200`,
  rutas `/`, `/lugares/pucara-de-tilcara`, `/como-llegar`, `/travesia` y
  `/pagina-inexistente`, a 1440x900, 390x844 y 360x800. Evidencia:
  `kero-audit/report.json`, `kero-audit-run.log` y 15 capturas.
  Resultado final: 15/15 sin fallas duras, contraste textual bajo 0, scroll
  horizontal 0, faltas de foco 0 y errores de consola del audit 0.
- Primera pasada detectó bajo contraste del detalle sin imagen: el header
  blanco flotaba sobre papel. `lugar-detalle.html` usa `papel` cuando aún
  no hay lugar cargado y `sobre-foto` cuando la foto ya se ve. Se ajustó
  contraste de `.back-link` y `.detail-veil`, y anillos de foco en Home.
- En `/` el header sobre foto de Purmamarca tiene texto blanco sobre cielo
  oscuro: píxel de fondo de la captura a 390 (200,50) = RGB(9,72,119),
  contraste blanco 9.52:1. En la variante papel `#241610` sobre
  `#F4EDE3` da 15.09:1. El audit de texto sobre fondo pintado no mide
  imágenes (se declara explícitamente como limitación).
- En detalle con foto simulada del lugar existente del test, la variante es
  `sobre-foto`, la imagen carga y no hay overflow a 390. La primera captura
  mostró menú blanco sobre cerro claro con contraste insuficiente; el fondo
  de las píldoras sobre foto ahora es `rgba(36,22,16,.82)`. Píxel de
  fondo dentro del botón en la nueva captura `lugar-foto-390.png`: RGB
  (52,41,36), contraste blanco 14.11:1.
- Con teclado a 390 y 360: Enter abre (`aria-expanded=true`), Escape
  cierra y devuelve foco, click en Zonas navega a `/#zonas`; sin overflow.
  El audit caminó 4-12 controles por pantalla, sin foco invisible.
