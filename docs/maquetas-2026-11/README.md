# JujuyGo — siete pantallas para revisar

**Actualización de arquitectura:** la [fase 1, revisión 2](fase-1/README.md)
incluye el Home «Revista para soñar», carrusel, collage, Mapa operativo
y criterios de confianza. Analiza cinco imágenes y completa los SPECs
049–055. El prototipo descrito abajo es una propuesta anterior; no es
evidencia de implementación de esos nuevos contratos.

Propuesta del 15 de noviembre de 2026. El alcance es **maquetas + SPEC +
plan de implementación + pruebas previstas**. La aplicación Angular y el
sitio publicado no se modifican en esta entrega.

## Abrir las maquetas

Desde la raíz del proyecto:

```sh
python docs/mockups/recorrido-v1/server.py
```

Abrir http://127.0.0.1:55810. Navegar desde el encabezado o la barra
«Revisión de maquetas». Esa barra permite mostrar carga, vacío, error y
consultar la especificación de la pantalla; no forma parte del producto.
El estado inicial usa datos del repositorio. «Armá tu travesía» guarda
solo un borrador de demostración en este navegador.

| Pantalla | Maqueta | SPEC | Trabajo de la persona |
|---|---|---|---|
| Home | `#home` | [049](../../specs/049-home-maqueta.spec.md) | Entender JujuyGo y elegir por dónde empezar |
| Explorar | `#explorar` | [050](../../specs/050-explorar-maqueta.spec.md) | Buscar y comparar lugares de todo Jujuy |
| Zonas | `#zonas` | [051](../../specs/051-zonas-maqueta.spec.md) | Elegir una región y conocer su carácter |
| Mapas | `#mapas` | [052](../../specs/052-mapas-maqueta.spec.md) | Ubicar lugares y distinguir accesos y paradas |
| Imperdibles | `#imperdibles` | [053](../../specs/053-imperdibles-maqueta.spec.md) | Elegir entre una selección editorial |
| Dormir | `#dormir` | [054](../../specs/054-dormir-maqueta.spec.md) | Comparar localidades y alojamientos |
| Armá tu travesía | `#travesia` | [055](../../specs/055-travesia-maqueta.spec.md) | Ordenar destinos por día y revisar conexiones |

## Documentos de trabajo

- [Inventario y trazabilidad](inventario.md): qué existe y qué se propone.
- [Sistema visual](design.md): referencia, tokens, componentes y límites.
- [Plan de implementación](plan.md): orden, archivos y relación con los slices.
- [Plan de pruebas](pruebas.md): aceptación verificable y comandos.
- [Pendientes de contenido](contenido-pendiente.md): material necesario.
- [Recibo y evidencia](../../recibos/048-maquetas-siete-pantallas/README.md).

## Cómo revisar

Primero comparar Home con la referencia. Después recorrer Explorar →
ficha de lugar → agregar a travesía → revisar el borrador. También probar
Zonas → mapa y Dormir → filtros. Revisar las mismas vistas en celular.
Los estados se pueden inspeccionar sin desconectar la red.

La propuesta de rutas, selección editorial, textos y organización queda
lista para revisión; su existencia en este paquete no implica aprobación
ni cierre de los slices de producción.
