# Slice 042 — Header compartido, marca JujuyGo y menú móvil

**Depende de:** nada

No comparte archivos con el slice de horarios, así que puede correr en
paralelo con él.

**Estado:** Ola 0, para revisión de Franco.

## Por qué

- La marca pública es **JujuyGo**. Hoy dicen «Yapa» los títulos de ruta,
  `index.html` y los logos de las cuatro pantallas.
- No hay menú en móvil: el nav no entra en 390 ni en 360.
- La maqueta pide un nav único: logo, ítems y el CTA «Planificá tu viaje».

## Qué tiene que pasar

1. **Componente `frontend/src/app/site-header/`** (standalone): logo, nav,
   CTA y menú móvil.
   - Input `variante: 'sobre-foto' | 'papel'`. Sobre la foto es
     transparente con texto papel, y al hacer scroll pasa a papel; ese
     comportamiento de `navFijada` hoy vive en `home.ts` y se mueve al
     componente.
   - **Logo:** el wordmark «JujuyGo» en Fraunces, con el trazo de cerros
     tomado de `docs/mockups/logo/logo-mark.svg` como SVG inline.
     `aria-label="JujuyGo, inicio"`.
   - **Ítems** (solo destinos reales):
     - Zonas → `/` con fragmento `zonas`
     - Mapa → `/` con `mapa`
     - Imperdibles → `/` con `imperdibles`
     - Dormir → `/` con `hospedajes`
     - Travesía → `/travesia`
     - Cómo llegar → `/como-llegar`
   - **CTA** «Planificá tu viaje →» a `/travesia`.
   - **No se muestran:** la lupa (no hay búsqueda), el ítem «Yapas» (no
     tiene destino) ni los desplegables ▾ (no tienen ítems reales).
     Decisión de Franco.
   - **Menú móvil, por debajo de 900 px:**
     - botón «Menú» con `aria-expanded` y `aria-controls`;
     - panel con los ítems y el CTA;
     - Escape cierra y el foco vuelve al botón;
     - navegar cierra el panel;
     - con el panel abierto no hay scroll del fondo;
     - hit areas ≥ 44 px;
     - en 360 no hay overflow.
   - `aria-current="page"` en la ruta activa.
2. **`app.config.ts`:** `withInMemoryScrolling({ anchorScrolling:
   'enabled', scrollPositionRestoration: 'enabled' })` para que los
   fragmentos funcionen desde otras páginas.
3. **Reemplazar los headers propios:**
   - `home.html` (`nav.hero-nav`)
   - `como-llegar.html`
   - `lugar-detalle.html`
   - `travesia.html`: **se conservan** los controles de sesión (avatar,
     «Entrar con Google»). Se reubican dentro del header en el slot
     `<ng-content select="[acciones]">`.
   - `no-encontrado.html`, si tiene header propio.
4. **Títulos:**
   - `app.routes.ts`: «… — JujuyGo».
   - `index.html`: `<title>JujuyGo — Descubrí Jujuy sin auto</title>` y
     `<meta name="description" content="Lugares de Jujuy, cómo llegar en
     colectivo y travesías día por día armadas sobre horarios
     publicados.">`. Copy a confirmar por Franco.
5. **No se renombra** `yapa*`, `TipoYapa`, `/api/yapa/*`, `yapa-mapa` ni las
   clases `.yapa-*`.

## Alcance de archivos

- `frontend/src/app/site-header/*` (nuevo: `.ts`, `.html`, `.css`,
  `.spec.ts`)
- `frontend/src/app/app.config.ts`, `app.routes.ts`, `frontend/src/index.html`
- `home.html`, `home.ts`, `home.css`: solo quitar el nav propio y montar el
  componente; más los ajustes de foco/contraste que exija `kero-audit`
  (`.hero-cta:focus-visible`, botones de error y CTA de transporte)
- `como-llegar.html` y `.css`, `lugar-detalle.html` y `.css`,
  `travesia.html` y `travesia-auth.css`, `no-encontrado.html`: solo el
  bloque del header; más en `lugar-detalle` la variante condicional del
  header (`sobre-foto` solo con lugar cargado) y la intensidad del
  `.detail-veil` que exige `kero-audit`
- Los specs existentes que buscaban «Yapa» en el logo

**No tocar:**
- Backend
- Tokens
- Lógica de travesía y de Cómo llegar
- `docs/design.md` (se actualiza en la Ola 0)

## Tests exigidos (Vitest)

1. El header muestra «JujuyGo» y no muestra «Yapa» como marca, en las cinco
   rutas.
2. Los ítems son exactamente los seis listados y el CTA. No hay lupa, ni
   «Yapas», ni botones de desplegable.
3. Menú móvil: click en el botón → `aria-expanded="true"` y panel visible;
   Escape → cerrado y foco en el botón; navegar → cerrado.
4. En Travesía siguen el botón «Entrar con Google» y el avatar (mocks de
   sesión).
5. Los títulos de las cinco rutas terminan en «— JujuyGo».
6. Los fragmentos: `routerLink="/" fragment="zonas"` presentes.

## Criterios de aceptación

- [ ] Checks de `slices.conf`; build OK; diff dentro del alcance.
- [ ] `kero-audit` en las cinco rutas a 1440, 390 y 360: menú operable por
      teclado, sin overflow, contraste del header sobre foto y sobre papel.
- [ ] Se aplica la regla de DB del plan (B-01). Este slice no toca backend,
      pero `tests-back` corre igual: necesita el pool y el pre-chequeo de
      `.env` de `slices.conf`. Si no están, no se lanza.
