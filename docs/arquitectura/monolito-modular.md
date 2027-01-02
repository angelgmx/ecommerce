# Monolito modular

- **Estado:** vigente
- **Fase:** 2
- **Decisiones:** [ADR-0008](../adr/0008-monolito-modular.md) · [ADR-0007](../adr/0007-monorepo.md) · [ADR-0005](../adr/0005-postgresql.md) · [ADR-0003](../adr/0003-datos-inmutables.md)

Cómo está construido el backend por dentro: en qué partes se divide, qué puede usar cada una, cómo colaboran, dónde viven los datos y cómo crece el sistema sin perder esa forma. Qué funciones tendrá la tienda y cuándo está en [`funcionalidades.md`](../roadmap/funcionalidades.md).

## 1. Resumen

openecommerce es **una sola aplicación**, dividida por dentro en **módulos que no se conocen entre sí**.

![Monolito modular: la API llama a los flujos, los flujos coordinan los módulos y los módulos solo usan compartido](../assets/diagramas/monolito-modular.png)

Cuatro reglas sostienen todo lo demás:

1. Un módulo no usa otro módulo.
2. Lo que necesita varios módulos va en un flujo.
3. Cada dato tiene un solo módulo dueño, y entre módulos solo viajan identificadores o copias.
4. Las reglas del negocio no conocen HTTP, NestJS ni dónde se guardan los datos.

Las secciones 3 a 10 describen lo que existe hoy, con los datos en memoria. Lo previsto está solo en la [sección 11](#11-cómo-se-va-montando).

## 2. Por qué esta arquitectura

### El problema

En una tienda todo se toca: comprar implica productos, stock, carrito, cupones y pedidos. Si cualquier archivo puede usar cualquier otro, al principio se avanza rápido y después cada cambio rompe algo lejano. Ya pasó en la fase 1, con un solo paquete: los cupones acabaron en `producto.ts` y `descuentos.ts` mezclaba catálogo, carrito y cupones.

### Las alternativas

| Arquitectura | Fronteras | Coste de operarla | Por qué no, o por qué sí |
| --- | --- | --- | --- |
| Monolito sin divisiones | Ninguna | Bajo | El acoplamiento crece con cada función |
| Carpetas por módulo | Por acuerdo | Bajo | Nada impide saltárselas con un `import` |
| Microservicios | Por red | Alto | Varios despliegues, fallos de red y datos repartidos para una tienda que cabe en un proceso |
| **Un paquete por módulo** | Las hace cumplir la herramienta | Bajo | Separación real sin pagar el precio de la red |

### Qué se busca

| Cualidad | Qué significa aquí | Qué la consigue |
| --- | --- | --- |
| **Fácil de cambiar** | Una regla de negocio se cambia en un solo módulo | Cada regla tiene un dueño |
| **Fácil de entender** | Se puede leer un módulo sin conocer los demás | API pública pequeña y misma forma en todos |
| **Fácil de probar** | Las reglas se prueban sin base de datos ni red | La infraestructura entra desde fuera |
| **Fácil de operar** | Un solo despliegue | Un único proceso, y una única base de datos cuando llegue |

**Lo que no se busca:** escalar o desplegar módulos por separado, ni usar una tecnología distinta en cada uno. Cada tienda tiene su propia instalación ([ADR-0002](../adr/0002-una-tienda-por-instalacion.md)) y no lo necesita.

## 3. Capas y dependencias

| Capa | Paquetes | Responsabilidad | Puede usar |
| --- | --- | --- | --- |
| **Aplicación** | `apps/api` | Traducir HTTP, validar la entrada y conectar las piezas | Todas las de abajo |
| **Flujos** | `packages/flujos` | Casos de uso que necesitan varios módulos | Módulos y `compartido` |
| **Módulos** | `packages/modulos/*` | Las reglas y los datos de una parte del negocio | `compartido` |
| **Base** | `packages/compartido` | Lo mínimo común, como `Repositorio<T>` | Nada del proyecto |

**Las dependencias van siempre hacia abajo y nunca entre módulos.** Por eso no puede haber ciclos: `catalogo` no usa `inventario`, así que `inventario` nunca acaba dependiendo de sí mismo a través de otro.

`compartido` se mantiene pequeño a propósito. Algo entra solo si lo usan varios módulos **y** no pertenece al negocio de ninguno. Un tipo `Producto` nunca iría ahí: convertiría un detalle del catálogo en una dependencia de todos.

## 4. Los módulos

Un módulo agrupa las reglas, los datos y las palabras de una parte del negocio. En diseño guiado por el dominio se llama **contexto delimitado**.

| Módulo | Es dueño de | Ofrece, entre otras cosas | No conoce |
| --- | --- | --- | --- |
| `catalogo` | Productos, variantes, categorías y referencias | `crearProducto`, `filtrarPorCategoria` | Stock, carritos ni pedidos |
| `inventario` | Existencias y movimientos de cada variante | `Inventario`, `disponible` | Qué es un producto |
| `carritos` | Líneas: variante y cantidad | `anadir`, `quitar`, `cambiarCantidad` | Precios ni stock |
| `pedidos` | Pedidos y su estado | `pagar`, `enviar` | De dónde salieron las líneas |
| `promociones` | Cupones y sus condiciones | `crearCupon`, `aplicarCupon` | Qué hay en el carrito |

La última columna es tan importante como la segunda: **lo que un módulo ignora es lo que puede cambiar sin afectarle.** El inventario cuenta unidades de la variante 7 y le da igual que sea una gorra.

### Dónde se pone una frontera

Algo merece un módulo propio cuando se cumplen las tres condiciones:

1. Tiene **reglas** propias, no solo datos que guardar.
2. Tiene **datos** que nadie más debería escribir.
3. Puede **explicarse sin nombrar** a los demás módulos.

Si dos módulos cambian casi siempre juntos, la frontera está mal puesta. Si para explicar una parte de un módulo sobra el resto, quizá sean dos.

### Forma interna

![Un módulo por dentro: flujos y API entran por index.ts; sus reglas, errores y datos quedan detrás](../assets/diagramas/modulo-por-dentro.png)

`index.ts` es la puerta. Detrás están las reglas, los tipos, los errores y los datos, que nadie de fuera puede importar directamente.

Los módulos son funciones, tipos derivados de esquemas de Zod ([ADR-0006](../adr/0006-zod.md)) e interfaces para lo que se guarda. Los datos son inmutables: cambiar algo devuelve una versión nueva.

No hay carpetas por capas dentro de un módulo mientras sea pequeño. Se añadirán en el que lo necesite, sin que se note desde fuera.

## 5. El contrato de un módulo

**Solo existe lo que exporta `index.ts`.** El `package.json` no abre otras rutas internas:

```ts
import { aplicarCupon } from "@openecommerce/promociones";                     // ✅
import { aplicarCupon } from "@openecommerce/promociones/src/promociones.ts";  // ❌ no se resuelve
```

Un módulo puede reorganizarse por dentro con libertad. Cambiar lo que exporta es cambiar un contrato, y obliga a revisar a quien lo usa.

**Los errores forman parte del contrato.** Cada módulo lanza sus propias clases, como `StockInsuficiente`. No llevan códigos HTTP: la API los traduce según [`api.md`](api.md).

**Entre módulos se comparte el `id`, no el objeto.** El inventario guarda `varianteId`. Es estable y no significa nada para el negocio, a diferencia del nombre o el SKU.

## 6. Los flujos

Un flujo es un caso de uso que necesita varios módulos. Llama a cada uno por su contrato y decide el orden: la secuencia completa se lee en un solo sitio.

`retirarProducto`, por ejemplo, necesita tres:

![retirarProducto: tres comprobaciones sin cambiar nada y, solo si pasan todas, dos escrituras](../assets/diagramas/flujo-retirar-producto.png)

**Primero se comprueba todo y después se escribe.** Así un error esperado, como un pedido pendiente, nunca deja el trabajo a medias.

### Módulo, flujo o API

| Pregunta | Va en |
| --- | --- |
| ¿Es una regla que se explica con los datos de un solo módulo? | Ese módulo |
| ¿Hay que consultar o cambiar varios módulos? | Un flujo |
| ¿Trata de rutas, cabeceras o códigos HTTP? | La API |

Un flujo **coordina**, no acumula reglas. Si dentro aparece un cálculo que solo usa datos de un módulo, su sitio es ese módulo. Y si una operación solo toca uno, la API lo llama directamente: un flujo que únicamente reenvía la llamada no aporta nada.

## 7. Los datos

### Un solo dueño

Solo el módulo dueño escribe un dato. Los demás le piden el cambio. Si dos partes pudieran modificar el stock, ninguna podría garantizar que nunca es negativo.

### Consultar o copiar

Cuando hace falta un dato de otro módulo, hay que decidir qué significa:

![Cuando el precio sube, el carrito muestra el nuevo y el pedido conserva el de la compra](../assets/diagramas/consultar-o-copiar.png)

| Dato | Decisión | Motivo |
| --- | --- | --- |
| Precio en el carrito | Se consulta | El cliente paga el precio vigente |
| Nombre, SKU y precio en el pedido | Se copian al comprar | Lo que se vendió es un hecho y no cambia después |
| Variante en el inventario | Se guarda su `id` | Solo hace falta saber de quién son las unidades |

La pregunta es: **si el original cambia mañana, ¿este dato debe cambiar también?** Si la respuesta es no, se copia.

## 8. Cómo se conectan las piezas

Las reglas necesitan guardar datos, pero no deben saber dónde. Se resuelve con una interfaz, el **puerto**, y una clase que la cumple, el **adaptador**:

![Las reglas piden un Repositorio, un adaptador lo cumple y la API elige cuál](../assets/diagramas/puertos-y-adaptadores.png)

El puerto dice **qué** se necesita. El adaptador sabe **cómo** se hace.

`retirarProducto` recibe un `Repositorio<Producto>` y un `Inventario`. No crea ninguno ni sabe dónde guardan. Hoy lo hacen en memoria.

**Las piezas se eligen en un solo sitio: `apps/api`.** Cada módulo de NestJS dice qué adaptador se usa para cada puerto y NestJS lo entrega por el constructor. Cambiar de almacén es cambiar esa línea, no las reglas.

Por eso NestJS solo aparece en `apps/api`. El resto es TypeScript normal, que se puede usar en un test o en un script sin arrancar nada.

### Recorrido de una petición

![Recorrido de una petición: pipe, controlador, servicio, flujo o módulo y repositorio; los errores van al filtro](../assets/diagramas/peticion-api.png)

Por ejemplo, `GET /productos/7`:

1. El **pipe** comprueba que `7` es un identificador válido.
2. El **controlador** pasa el dato al servicio, sin decidir nada.
3. El **servicio** pide el producto al repositorio. Si la operación tocara varios módulos, llamaría a un flujo.
4. Si no existe, se lanza `ProductoNoEncontrado`, que no sabe nada de HTTP.
5. El **filtro** lo traduce a un `404` con el formato común.

## 9. Cómo se hacen cumplir las reglas

Una regla que solo está escrita acaba rompiéndose. Estas las comprueban las herramientas:

| Regla | Quién la comprueba | Si se rompe |
| --- | --- | --- |
| Un paquete solo usa lo que declara | pnpm | El paquete no se encuentra |
| Solo se importa la API pública | `exports` del `package.json` | La ruta no se resuelve |
| Los módulos no usan NestJS | pnpm: no lo declaran | El paquete no se encuentra |
| Los contratos encajan | `pnpm check` | Error de tipos |

**Límites actuales.** Nada impide añadir `@openecommerce/inventario` a las dependencias de `catalogo`: hoy se detecta en la revisión del pull request. Debe ser una comprobación automática cuando haya integración continua.

## 10. Pruebas

La arquitectura decide qué se prueba en cada nivel:

| Nivel | Qué comprueba | Qué necesita |
| --- | --- | --- |
| Módulo | Sus reglas, sin los demás | Nada |
| Flujo | El orden, los fallos y que no queden cambios a medias | Adaptadores en memoria |
| API | Rutas, validación y errores por HTTP | La aplicación arrancada |

La mayoría de los casos se prueban en los módulos, donde los tests son más rápidos y un fallo señala una sola causa.

## 11. Cómo se va montando

La arquitectura se construye por etapas. Cada una añade una pieza cuando hace falta, sin rehacer las reglas anteriores:

![Cinco etapas: dominio, fronteras, API, persistencia y eventos](../assets/diagramas/etapas-arquitectura.png)

| Etapa | Qué cambia en la estructura | Qué no cambia | Estado |
| --- | --- | --- | --- |
| **1. Dominio** | Las reglas, en TypeScript y en un solo paquete | — | ✅ Fase 1 |
| **2. Fronteras** | Un paquete por módulo, y `flujos` para combinarlos | Las reglas | ✅ Fase 2 |
| **3. API** | NestJS por fuera, conectando adaptadores en memoria | Módulos y flujos | 🚧 Fase 2 |
| **4. Persistencia** | Adaptadores de PostgreSQL y transacciones en los flujos | Las reglas y el contrato de la API | Fase 3 |
| **5. Eventos** | Reacciones en segundo plano | Quien publica no conoce a quien reacciona | Fase 6 |

El orden es intencionado: las reglas son lo más valioso y lo que más tarda en quedar bien. Al empezar por ellas, la base de datos y el framework se adaptan al negocio, y no al revés.

Queda una cuestión abierta para la etapa 4: los repositorios son síncronos y una base de datos responde de forma asíncrona. Los contratos tendrán que devolver promesas, y con ellos cambiarán las firmas de los flujos, aunque no sus reglas. Se decide junto con el ORM.

### Los módulos en la base de datos

En la etapa 4, todos los módulos compartirán una base de datos PostgreSQL, con **un esquema para cada uno**: `catalogo.productos`, `inventario.movimientos`.

![Previsto: una base de datos con un esquema por módulo, sin relaciones entre ellos](../assets/diagramas/esquemas-por-modulo.png)

- **Dentro de un módulo**, claves foráneas y restricciones normales.
- **Entre módulos**, sin claves foráneas. La coherencia la asegura el flujo.
- **Ninguna consulta mezcla esquemas.** Un `JOIN` entre dos módulos rompería la frontera igual que un `import`.

Como la base de datos es una, un flujo podrá guardar todos sus cambios en **una transacción**: o se aplican todos o ninguno. Será la gran ventaja frente a los microservicios.

Una transacción no cubre lo que ocurre fuera, como cobrar con un proveedor de pagos. Ahí hace falta **compensar**: si el cobro falla, el flujo libera las unidades que había reservado.

### Flujos y eventos

Con la etapa 5 habrá dos formas de colaborar:

![Previsto: lo imprescindible ocurre en la compra; el email y las estadísticas reaccionan después](../assets/diagramas/flujo-o-evento.png)

| | Flujo | Evento |
| --- | --- | --- |
| **Se usa cuando** | El paso es parte de la operación | Es una consecuencia |
| **Si falla** | Falla toda la operación | Se reintenta después |
| **Ejemplo** | Comprobar el stock al comprar | Enviar el email de confirmación |

Para no perder ningún evento, se guardará en la misma transacción que el cambio que lo provoca y se publicará después. Es el patrón *outbox*.

### Añadir un módulo

1. Comprobar que cumple las tres condiciones de la [sección 4](#dónde-se-pone-una-frontera). Si no, ampliar uno que ya exista.
2. Escribir su ADR: de qué es dueño y qué no conoce.
3. Crear el paquete con la misma forma que los demás, sin depender de otro módulo.
4. Escribir sus reglas y sus tests.
5. Exportar en `index.ts` solo lo necesario.
6. Crear los flujos que lo combinen con otros.
7. Conectarlo en `apps/api`.

Ningún módulo anterior debería cambiar por dentro. Si hay que modificar varios, conviene revisar la frontera antes de seguir.

## 12. Qué se gana y qué se paga

| Se gana | Se paga |
| --- | --- |
| Cambios localizados en un módulo | Más paquetes que configurar y compilar en orden |
| Fronteras que comprueban las herramientas | Operaciones sencillas que pasan a tener varios pasos |
| Un solo despliegue y, con la base de datos, transacciones locales | Un módulo no se puede escalar por separado |
| Pedidos que conservan su historia | Datos repetidos a propósito |
| Módulos independientes también en la base de datos prevista | Sin claves foráneas ni `JOIN` entre ellos |

### Cuándo habría que replanteárselo

Extraer un módulo a un servicio solo tendría sentido con una razón medible: necesita muchos más recursos que el resto o lo mantiene otro equipo con su propio ritmo. El camino está preparado, porque ya tiene su contrato y sus datos separados. El precio sería cambiar llamadas locales por llamadas de red y transacciones por compensaciones.

No está previsto. Que sea posible es una consecuencia de unas buenas fronteras, no el objetivo.

## Glosario

| Término | Significado |
| --- | --- |
| **Módulo** | Paquete con las reglas y los datos de una parte del negocio |
| **Flujo** | Caso de uso que coordina varios módulos |
| **Contrato** | Lo que un módulo exporta: funciones, tipos y errores |
| **Acoplamiento** | Cuánto obliga a cambiar una parte cuando cambia otra |
| **Puerto** | Interfaz que dice qué necesitan las reglas |
| **Adaptador** | Clase que cumple un puerto con una tecnología concreta |
| **Transacción** | Grupo de cambios que se aplican todos o ninguno |
| **Compensación** | Acción que deshace un paso ya hecho cuando falla uno posterior |
| **Outbox** | Tabla donde se guardan los eventos junto al cambio, para publicarlos después |
