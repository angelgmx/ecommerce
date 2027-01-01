
openecommerce separa **qué hace una tienda** (el dominio) de **cómo se expone y dónde se guarda** (la infraestructura). Las reglas de negocio no dependen de ningún framework, base de datos ni proveedor de pagos.

## Documentos

Esta página es la visión general. Cada parte del sistema tiene su documento, que se completa en la fase en la que se construye:

| Documento | Contenido | Estado |
| --- | --- | --- |
| Visión general (esta página) | Capas, módulos, flujo de compra, principios y estrategia de pruebas | vigente |
| [`monolito-modular.md`](monolito-modular.md) | Cómo está dividida la tienda en módulos, sus reglas y dónde va cada cosa nueva | vigente |
| [`monorepo.md`](monorepo.md) | Estructura del repositorio, qué hace cada fichero, cómo se usan los paquetes y comandos | vigente |
| [`api.md`](api.md) | Contrato de la API: recursos, rutas, códigos de estado y formato de error | fase 2 |
| [`modelo-de-datos.md`](modelo-de-datos.md) | Entidades, relaciones, restricciones e índices | fase 3 |
| [`seguridad.md`](seguridad.md) | Autenticación, autorización y revisión frente al OWASP Top 10 | fase 4 |
| [`pagos.md`](pagos.md) | Flujo de pago, webhooks e idempotencia | fase 6 |
| [`despliegue.md`](despliegue.md) | Infraestructura en AWS, entornos y observabilidad | fase 9 |

## Capas

![Capas de openecommerce: clientes, API, dominio con flujos y módulos, y persistencia](../assets/diagramas/arquitectura-capas.png)

| Capa | Responsabilidad | No debe |
| --- | --- | --- |
| **API** | Traducir HTTP al dominio y de vuelta: rutas, validación de entrada, códigos de estado, documentación OpenAPI | Contener reglas de negocio |
| **Dominio** (flujos y módulos) | Las reglas de la tienda: stock, cantidades, descuentos, estados del pedido | Importar NestJS, Prisma ni nada de infraestructura |
| **Persistencia** | Guardar y recuperar datos detrás de la interfaz `Repositorio<T>` | Decidir qué es válido para el negocio |

La dependencia va siempre hacia dentro: la API conoce el dominio, el dominio no conoce la API. Así, cambiar de framework o de base de datos no toca las reglas de negocio, y el núcleo se prueba con tests unitarios que no necesitan levantar nada.

### Recorrido de una petición

![Recorrido de una petición en la API](../assets/diagramas/peticion-api.png)

Toda entrada se valida antes de llegar al controlador; los errores del dominio se traducen a HTTP en un único punto. El controlador solo traduce y delega.

## Módulos

Un paquete por módulo ([ADR-0008](../adr/0008-monolito-modular.md)). Un módulo no usa otro: lo que combina varios va en `flujos`. Explicado a fondo en [`monolito-modular.md`](monolito-modular.md).

![Monolito modular](../assets/diagramas/monolito-modular.png)

| Paquete | Archivos | Responsabilidad |
| --- | --- | --- |
| `catalogo` | `producto.ts`, `producto-entrada.ts`, `catalogo.ts`, `datos-de-ejemplo.ts`, `crear-producto.ts`, `editar-producto.ts`, `catalogo-remoto.ts`, `categorias.ts`, `referencias.ts` | Producto y variantes, entrada desde JSON, datos de ejemplo, consultas, alta y edición de productos, árbol de categorías y referencias de variantes que nunca se borran |
| `inventario` | `inventario.ts` | Existencias de cada variante y movimientos que las explican, también al retirarla |
| `carritos` | `carrito.ts` | Añadir, quitar y cambiar cantidad, sin estado mutable |
| `pedidos` | `pedido.ts` | El pedido y su ciclo de vida: `pendiente → pagado → enviado` |
| `promociones` | `promociones.ts` | Cupones que crea la tienda: pausarlos, comprobar caducidad e importe mínimo y aplicarlos |
| `flujos` | `carrito-seguro.ts`, `descuentos.ts`, `checkout.ts`, `retirar-producto.ts` | Carrito con comprobación de stock, subtotal y total con cupón, del carrito al pedido y retirar un producto |
| `compartido` | `repositorio.ts` | Contrato `Repositorio<T>` y su implementación en memoria |

## Flujo de una compra

![Del carrito al pedido y sus estados](../assets/diagramas/flujo-compra.png)

- El **carrito** guarda solo identificadores: el precio se consulta siempre en el catálogo actual.
- El **pedido** es una fotografía: copia nombre y precio en el momento de la compra, así que un cambio de precio posterior no altera pedidos antiguos.
- Los estados solo avanzan. Un pedido no se edita: cada transición devuelve uno nuevo.

## Principios

| Principio | Motivo | Referencia |
| --- | --- | --- |
| Importes en céntimos enteros | La aritmética de coma flotante descuadra los totales (`0.1 + 0.2 !== 0.3`) | Fase 1 |
| Datos inmutables | Sin efectos secundarios ni datos a medias si una operación falla | [ADR-0003](../adr/0003-datos-inmutables.md) |
| Validar en la frontera | Los tipos desaparecen al ejecutar; todo dato externo se valida al entrar y lo de dentro ya es de fiar | [ADR-0006](../adr/0006-zod.md) |
| Una sola fuente de verdad por modelo | El tipo se deriva del esquema; tipo y validación no pueden contradecirse | [ADR-0006](../adr/0006-zod.md) |
| El identificador lo asigna el sistema | Nadie puede sobrescribir un recurso existente enviando su id | [ADR-0006](../adr/0006-zod.md) |
| Errores del dominio con clase propia | La API traduce cada error a su código HTTP por su clase, sin depender del texto del mensaje | Fase 2 |
| Una tienda por instalación | Cada tienda despliega la suya: imposible mezclar datos entre tiendas | [ADR-0002](../adr/0002-una-tienda-por-instalacion.md) |

## Estrategia de pruebas

| Nivel | Qué cubre | Herramienta | Desde |
| --- | --- | --- | --- |
| Unitario | Todos los paquetes, con umbral de cobertura del 80 % | Vitest | Fase 1 |
| e2e | Cada endpoint de la API: respuesta correcta, validación y errores | Vitest + Supertest | Fase 2 |
| Integración | Repositorios contra una base de datos de pruebas | Vitest + PostgreSQL en Docker | Fase 3 |

## Estructura del repositorio

Desde la fase 2 el repositorio es un monorepo con pnpm workspaces ([ADR-0007](../adr/0007-monorepo.md)): los módulos en `packages/` y la API en `apps/api`. Qué hace cada fichero y cómo se trabaja con él está en [`monorepo.md`](monorepo.md).

![Monorepo: la API importa flujos y módulos, nunca al revés](../assets/diagramas/monorepo.png)
