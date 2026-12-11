# Monolito modular

- **Estado:** vigente
- **Fase:** 2
- **Decisiones:** [ADR-0008](../adr/0008-monolito-modular.md) · [ADR-0007](../adr/0007-monorepo.md) · [ADR-0005](../adr/0005-postgresql.md)

Diseño interno del backend: cómo se divide el dominio, qué reglas gobiernan las dependencias, quién es dueño de cada dato, cómo se coordinan los módulos y cómo puede evolucionar el sistema.

## 1. Resumen

openecommerce es **un único proceso desplegable con una única base de datos**, cuyo dominio está dividido en **módulos con fronteras explícitas**. Cada módulo es un paquete de pnpm con su propia API pública y es dueño de sus datos. Los módulos no dependen entre sí: cualquier operación que necesite más de uno la implementa un **flujo**, que los orquesta.

![Monolito modular: la API llama a los flujos, los flujos coordinan los módulos y los módulos solo usan compartido](../assets/diagramas/monolito-modular.png)

## 2. Objetivos

| Atributo de calidad | Qué significa aquí | Cómo lo consigue el diseño |
| --- | --- | --- |
| **Modificabilidad** | Cambiar una regla de negocio toca un solo módulo | Alta cohesión dentro del módulo y bajo acoplamiento entre módulos |
| **Comprensibilidad** | Quien contribuye por primera vez entiende un módulo sin leer el resto | API pública pequeña y misma forma en todos los paquetes |
| **Testabilidad** | Cada módulo se prueba solo, sin base de datos ni red | Dominio en funciones puras; la infraestructura entra por interfaces |
| **Simplicidad operativa** | Un despliegue, una base de datos, transacciones locales | Un solo proceso: sin red ni datos repartidos entre servicios |
| **Evolución** | Poder extraer un módulo a un servicio si algún día lo justifica | Fronteras y propiedad de los datos ya definidas |

**Lo que no buscamos:**

- Escalar ni desplegar los módulos por separado. Una tienda no lo necesita, y pagarlo por adelantado es el error típico de los microservicios prematuros.
- Que cada módulo use una tecnología distinta.

## 3. Estructura y regla de dependencias

| Capa | Paquetes | Responsabilidad | Puede depender de |
| --- | --- | --- | --- |
| Aplicación | `apps/api` | Transporte HTTP: rutas, validación de la entrada, traducción de errores a códigos | `flujos`, `modulos/*` |
| Orquestación | `packages/flujos` | Casos de uso que cruzan módulos | `modulos/*` |
| Dominio | `packages/modulos/*` | Reglas y datos de una parte del negocio | `compartido` |
| Base | `packages/compartido` | Abstracciones que usan todos: `Repositorio<T>` | Nada del proyecto |

La regla es una sola: **las dependencias apuntan hacia abajo y nunca en horizontal dentro del dominio.** El grafo de dependencias es acíclico por construcción, así que no puede aparecer un ciclo `catalogo → inventario → catalogo`.

La API puede llamar a un módulo directamente cuando la operación solo afecta a ese módulo (por ejemplo, listar productos). Si afecta a varios, llama a un flujo.

## 4. Módulos

Cada módulo es una parte del negocio con un vocabulario propio. Es lo que en diseño guiado por el dominio se llama un **contexto delimitado**: «disponible» significa algo concreto en `inventario` y nada en `catalogo`.

| Módulo | Datos que posee | Contrato público (ejemplos) | Errores propios | No conoce |
| --- | --- | --- | --- | --- |
| `catalogo` | Productos, variantes, árbol de categorías y referencias de variantes | `crearProducto`, `filtrarPorCategoria`, `crearCategoria`, `moverCategoria` | `ProductoNoEncontrado`, `ErrorCategoria`, `SkuOcupado` | Stock, carritos ni pedidos |
| `inventario` | Existencias y movimientos por `varianteId` | `Inventario`, `disponible`, `aplicar`, `retirar` | `StockInsuficiente`, `ExistenciasNoEncontradas` | Qué es un producto |
| `carritos` | Líneas: `varianteId` y cantidad | `anadir`, `quitar`, `cambiarCantidad` | — | Precios y stock |
| `pedidos` | Pedidos, sus líneas copiadas y su estado | `pagar`, `enviar`, `Pedido` | `ErrorPedido` | De dónde salieron las líneas |
| `promociones` | Cupones y sus condiciones | `crearCupon`, `pausarCupon`, `aplicarCupon` | `CuponNoValido`, `CuponRepetido` | Qué hay en el carrito |

La columna «no conoce» define la frontera tanto como la de responsabilidades: es lo que permite cambiar un módulo sin revisar los demás.

### Pendientes para una tienda completa

| Módulo o cambio | Responsabilidad | Estado |
| --- | --- | --- |
| `promociones` · límite de usos | Cuántas veces se puede usar un cupón, contando pedidos pagados | 📅 Previsto · fase 5 |
| `carritos` · dónde vive el carrito | Carrito persistente por cliente o por sesión | 🚧 En proceso · ADR-0012 |
| `inventario` · reservas | Reservar stock durante el checkout y liberarlo si no se paga | 📅 Previsto · fase 5 |
| `clientes` | Cuentas, direcciones y roles | 📅 Previsto · fase 4 |
| `pagos` | Cobros, reembolsos y webhooks del proveedor | 📅 Previsto · fase 6 |
| `notificaciones` | Emails de pedido confirmado, pagado y enviado, a partir de eventos | 📅 Previsto · fase 6 |
| `envios` | Métodos y tarifas de envío, seguimiento | 🔍 Evaluando |
| `impuestos` | IVA por tipo de producto y por destino | 🔍 Evaluando |
| `facturacion` | Facturas numeradas y Verifactu | 🔍 Evaluando |
| `devoluciones` | Solicitudes, aprobación y reembolso | 🔍 Evaluando |

Cada módulo nuevo entra con su ADR: qué datos posee, qué no conoce y con qué módulos se coordina. Hasta entonces, ninguno de los marcados como «evaluando» es un compromiso.

**Forma interna.** Hoy cada módulo es un puñado de funciones puras y tipos derivados de Zod ([ADR-0006](../adr/0006-zod.md)). Cuando crezca se dividirá en `dominio/` (reglas puras), `aplicacion/` (casos de uso del módulo) e `infra/` (repositorios), sin que cambie su API pública.

## 5. Contratos entre módulos

**API pública.** Un paquete solo expone lo que exporta su `index.ts`, y su `package.json` solo abre esa entrada en `exports`. Cualquier otra ruta no se resuelve:

```ts
import { aplicarCupon } from "@openecommerce/promociones";                     // ✅ contrato público
import { aplicarCupon } from "@openecommerce/promociones/src/promociones.ts";  // ❌ no se resuelve
```

Así un módulo puede reorganizarse por dentro sin romper a quien lo usa. Cambiar su `index.ts`, en cambio, es cambiar un contrato y se revisa como tal.

**Referencias por id.** Un módulo nunca guarda objetos de otro: guarda su identificador. El inventario guarda `varianteId`, no la variante. Se usa el id y no el SKU porque el id es estable y el SKU es un dato de negocio que puede corregirse.

**Errores tipados.** Cada módulo lanza sus propias clases de error. La API las traduce a HTTP en un único filtro de excepciones ([`api.md`](api.md)). Ningún módulo sabe qué es un código `409`.

## 6. Coordinación: flujos

Un flujo es un **caso de uso que cruza módulos**. Recibe lo que necesita, consulta y modifica cada módulo a través de su contrato público y decide el resultado. Es **orquestación**: hay un único sitio donde se lee la secuencia completa.

```ts
// packages/flujos/src/carrito-seguro.ts
import { buscarVariante } from "@openecommerce/catalogo";
import { anadir } from "@openecommerce/carritos";
import { disponible } from "@openecommerce/inventario";
```

Recorrido del checkout, de la API al pedido:

```
POST /pedidos                       apps/api: valida el cuerpo y llama al flujo
└─ checkout(catalogo, inventario, carrito)       packages/flujos
   ├─ carritos     ¿tiene líneas?
   ├─ catalogo     ¿existe cada variante? ¿a qué precio?
   ├─ inventario   ¿hay unidades suficientes?
   └─ pedidos      crea el pedido con una copia de nombre, SKU y precio
```

Los módulos no se llaman entre sí: todos responden al flujo.

Hoy los flujos son funciones puras que reciben el estado por parámetro. Desde la fase 3 recibirán los servicios de cada módulo, inyectados por la API.

## 7. Datos

**Propiedad.** Cada dato tiene un único módulo dueño, y solo ese módulo lo escribe. Si otro módulo necesita cambiarlo, pide el cambio a través del contrato público del dueño, nunca escribiendo directamente.

**Persistencia (fase 3).** Una sola base de datos PostgreSQL, con **un esquema por módulo**: `catalogo.productos`, `inventario.movimientos`…

- Dentro de un módulo, claves foráneas y restricciones normales.
- **Entre módulos, sin claves foráneas.** La integridad entre módulos la garantiza el flujo que los coordina. Es el precio de poder separar un módulo algún día.

**Referencia o copia.** Cuando un módulo necesita un dato de otro, decide si lo consulta cada vez o guarda una copia:

| Dato | Decisión | Motivo |
| --- | --- | --- |
| Precio en el carrito | Referencia: se consulta al catálogo | El cliente paga el precio vigente |
| Precio, nombre y SKU en el pedido | Copia en el momento de comprar | Lo cobrado es un hecho: no cambia aunque el producto cambie o se retire |
| Variante en el inventario | Referencia por `varianteId` | El inventario solo necesita saber a qué cuenta pertenecen las unidades |

**Consistencia.** Al haber una sola base de datos, un flujo puede ejecutar sus pasos en **una transacción local** que compartan los repositorios de los módulos que toca. Es consistencia fuerte sin coste de red, y es la mayor ventaja de un monolito frente a los microservicios. Solo los pasos que salen del proceso, como el cobro con un proveedor de pagos, necesitan **compensación**: si el pago falla después de reservar stock, el flujo libera la reserva. El diseño concreto se decide en los ADR de la fase 5 (concurrencia) y la fase 6 (pagos).

## 8. Cómo se hacen cumplir las reglas

Una regla que solo vive en un documento acaba rompiéndose. Estas las comprueba la máquina:

| Regla | Mecanismo | Qué pasa si se rompe |
| --- | --- | --- |
| Un paquete solo usa lo que declara | pnpm con dependencias estrictas | *Cannot find module* al compilar |
| Solo se importa la API pública | `exports` con una única entrada `"."` | La ruta interna no se resuelve |
| El dominio no depende de NestJS ni de infraestructura | Los módulos no lo declaran | *Cannot find module* |
| Tipos coherentes entre paquetes | `pnpm check` compila todo en orden de dependencias | Error de tipos |

**Lo que aún no se comprueba solo:** nada impide que alguien añada `@openecommerce/inventario` al `package.json` de `catalogo`. Hoy lo detecta la revisión del pull request. Cuando llegue la integración continua (fase 8) se añadirá una comprobación automática del grafo de dependencias que falle en ese caso.

## 9. Pruebas

| Nivel | Qué cubre | Infraestructura |
| --- | --- | --- |
| Unitarias de módulo | Las reglas de cada módulo por separado | Ninguna |
| Unitarias de flujo | La coordinación entre módulos, con datos de ejemplo de cada uno | Ninguna: repositorios en memoria |
| Integración (fase 3) | Repositorios contra PostgreSQL real | Base de datos de pruebas |
| End-to-end (fase 2) | La API completa por HTTP | La aplicación arrancada |

Los datos de ejemplo que comparten los tests de varios paquetes se publican aparte, como `@openecommerce/catalogo/pruebas`, para no copiarlos en cada test. La cobertura se mide sobre todos los paquetes juntos, con un umbral del 80 %.

## 10. Compromisos

| Ganamos | Pagamos |
| --- | --- |
| Fronteras comprobadas por el compilador | Más paquetes que configurar y compilar en orden |
| Cambios localizados en un módulo | Operaciones sencillas que pasan a ser un flujo de varios pasos |
| Transacciones locales y un solo despliegue | No se puede escalar un módulo por separado |
| Módulos extraíbles en el futuro | Sin claves foráneas entre módulos: la integridad entre ellos depende de los flujos |
| Copias que conservan la historia | Datos repetidos a propósito, y la decisión de qué copiar en cada caso |

## 11. Evolución

**Eventos de dominio (fase 6).** Algunas reacciones no deben formar parte del caso de uso que las provoca: enviar un email cuando un pedido se paga no puede hacer fallar el pago. Para eso un módulo publicará eventos como `PedidoPagado`, y otros reaccionarán sin que el emisor los conozca (coreografía). Para no perder eventos, se guardarán en la misma transacción que el cambio y se publicarán después (patrón *outbox*).

**Extraer un módulo.** Si un módulo llegara a necesitar escalar o desplegarse por separado, el camino ya está trazado:

1. Su esquema de base de datos ya es suyo y no tiene claves foráneas hacia fuera.
2. Su contrato público pasa de ser una llamada a una función a ser una API por red.
3. Los flujos que lo usan sustituyen la llamada local por una llamada remota, y la transacción local por compensación.

No está previsto hacerlo. Que sea posible es una consecuencia de unas buenas fronteras, no un objetivo.

## Glosario

| Término | Significado |
| --- | --- |
| **Módulo** | Paquete que agrupa las reglas y los datos de una parte del negocio |
| **Contexto delimitado** | Frontera dentro de la cual las palabras del negocio tienen un significado preciso |
| **Flujo** | Caso de uso que coordina varios módulos |
| **Contrato público** | Lo que un módulo exporta en su `index.ts`; todo lo demás es privado |
| **Orquestación** | Un componente central decide la secuencia de pasos |
| **Coreografía** | Cada módulo reacciona a eventos de otros, sin un director |
| **Compensación** | Acción que deshace el efecto de un paso ya completado cuando falla uno posterior |
| **Outbox** | Tabla donde se guardan los eventos en la misma transacción que el cambio, para publicarlos después sin perderlos |
