# 048 — Maquetas navegables y contrato de las siete pantallas

> **REEMPLAZADO por `docs/maquetas-2026-11/fase-1/` y el rediseño integral deployado (`07bbe14`)** (Franco, 2026-12-20).
> No lanzar este slice.

Estado: preparación y revisión visual; no implementación de producción.
Fecha: 2026-11-15.

## Fase 1 — ampliación documental

Pedido actual: analizar las referencias adjuntas y el repositorio,
producir arquitectura, tokens, componentes, rutas, estados y aceptación.
Se recibieron cinco imágenes con seis vistas diferentes. Revisión 2:
Home «Revista para soñar», carrusel manual de Imperdibles, collage
regional animado, Mapa operativo, contenido humano y búsqueda en Explorar.
Franco autorizó incorporar estas decisiones a la fase 1.
La fuente de esta fase es
`docs/maquetas-2026-11/fase-1/README.md`.

En esta fase no se pide construir o volver a capturar el prototipo.
Se mantienen los alcances documentales de este SPEC: completar 049–055
y el paquete `docs/maquetas-2026-11/`. El recibo de esta fase vive en
`docs/maquetas-2026-11/fase-1/recibo.md`.
No se considera cumplida la entrega navegable original por escribir
estos documentos; son entregas distintas.

Aceptación de fase 1:

- Referencias trazables por pantalla y variantes resueltas.
- Inventario contrastado con código; distinguir existente de propuesto.
- Tokens exportables con contraste calculado y limitaciones declaradas.
- Contratos de componentes, URL, estados y datos; sin endpoints inventados.
- SPEC por pantalla, archivos dueños, dependencias y pruebas observables.
- Conflictos con SPECs anteriores visibles antes de iniciar implementación.
- Contratos verificables de carrusel/collage, pausa, teclado y movimiento
  reducido; mapa ilustrado separado del interactivo.
- Equipo, guías y testimonios distinguidos, con datos reales y estados
  sin contenido; Adventor registrado sin afirmar inspección visual.

## Pedido original del prototipo (histórico)

Franco pide Home, Explorar, Zonas, Mapas, Imperdibles, Dormir y Armá tu
travesía con contenido del proyecto, la estética de «Descubrí Jujuy», su
logo y su ilustración. Cada maqueta debe acompañarse de SPEC, plan y
pruebas para guiar la modificación posterior de la aplicación.

## Alcance de archivos

- Este SPEC y `specs/049-*.spec.md` a `specs/055-*.spec.md`.
- `docs/maquetas-2026-11/`: inventario, sistema visual, plan, matriz de
  pruebas y decisiones pendientes.
- `docs/mockups/recorrido-v1/`: prototipo, scripts de preparación/servidor/
  verificación, datos de demostración extraídos del repo, assets y capturas.
- `recibos/048-maquetas-siete-pantallas/`: evidencia y recibo.

Se leen frontend, backend y specs existentes. No se modifica la app,
datos cloud, migraciones, specs anteriores ni documentos ya editados.
No commit, push, cambio de rama ni despliegue.

## Entrega

1. Siete vistas navegables y responsive; contenido real del catálogo
   versionado, nunca presentado como inventario cloud actualizado.
2. Una ficha de lugar compartida; filtros, selección en mapa y borrador
   de travesía demostrables. Persistencia solo local con clave exclusiva.
3. Estados de carga, vacío y error seleccionables desde controles de
   revisión separados de la interfaz pública.
4. SPEC por pantalla con origen de datos, acciones, estados, aceptación,
   alcance futuro y pruebas. Plan que coordina los slices 036, 039–047.
5. Capturas de las siete pantallas en escritorio y móvil.

## Criterios de aceptación de esta entrega

- Navegar entre las siete vistas sin tocar rutas de la app publicada.
- Ningún precio, testimonio, identidad de guía, horario o disponibilidad
  inventados. Datos de demostración identificados.
- Fotografías con crédito y origen; no sustituir la foto de un lugar
  por otra de una localidad diferente sin indicación.
- No overflow desde 320 px, foco visible, formularios etiquetados,
  controles táctiles de 44 px y menú usable por teclado.
- Verificación reproducible del prototipo, revisión visual y recibo
  que distingue pruebas ejecutadas de pruebas futuras de la app.

## Chequeos

Ejecutar el verificador local del prototipo y la auditoría de pantallas.
Los checks generales de `slices.conf` siguen siendo requisito para
cerrar un slice de producción; esta entrega documental no afirma ese
cierre ni necesita conectarse a una base de datos.
