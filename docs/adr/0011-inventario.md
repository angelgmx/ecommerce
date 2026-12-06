# ADR-0011: Inventario

- **Estado:** propuesta
- **Fecha:** 2026-12-02
- **Fase:** 2

> El stock sale del producto y pasa a un módulo `inventario` propio, con las existencias de cada producto y un historial de movimientos. Se separa ahora, antes de que haya base de datos y reservas.

## Contexto

Hoy el stock es un campo de `Producto`. Eso mezcla dos cosas que cambian por motivos distintos: qué se vende (nombre, precio, categoría) y cuántas unidades hay. Con el monolito modular ([ADR-0010](0010-monolito-modular.md)), comprobar el stock al añadir al carrito obligaría al carrito a conocer el catálogo.

Además, un número suelto no explica nada. Si hay 3 unidades, no se sabe si llegaron 10 y se vendieron 7 o si alguien lo corrigió a mano.

Hacer las mejoras del núcleo más adelante exigiría migrar datos guardados

## Decisión

### Qué guarda

**Existencias**, una por producto:

| Campo        | Qué es                                                              |
| ------------ | ------------------------------------------------------------------- |
| `productoId` | El producto al que pertenecen                                       |
| `cantidad`   | Unidades que hay en el almacén                                      |
| `reservada`  | Unidades apartadas para pedidos sin pagar. Vale `0` hasta la fase 5 |
| `disponible` | `cantidad − reservada`. Se calcula, no se guarda                    |

**Movimientos**, el historial de cada cambio:

| Campo                | Qué es                                                                        |
| -------------------- | ----------------------------------------------------------------------------- |
| `id`                 | Identificador del movimiento                                                  |
| `productoId`         | El producto                                                                   |
| `motivo`             | Por qué cambió la cantidad (tabla siguiente)                                  |
| `variacion`          | Unidades que entran (positivo) o salen (negativo)                             |
| `cantidadResultante` | La cantidad después del movimiento                                            |
| `nota`               | Texto libre opcional: proveedor, incidencia…                                  |
| `referencia`         | Identificador opcional en el sistema que lo envía: albarán, id del proveedor… |
| `fecha`              | Cuándo se registró                                                            |

| Motivo | Efecto | Origen |
| --- | --- | --- |
| `alta` | Fija la cantidad inicial | Al crear el producto |
| `reposicion` | Suma unidades | Llega mercancía |
| `devolucion` | Suma unidades | Un cliente devuelve un producto |
| `merma` | Resta unidades | Rotura, pérdida o robo |
| `recuento` | Fija la cantidad contada; la variación es la diferencia | Inventario físico o corrección |

### Reglas

1. La cantidad nunca baja de lo reservado (ni de 0): un movimiento que la dejaría por debajo se rechaza.
2. La cantidad solo cambia mediante un movimiento. No hay forma de editarla sin dejar rastro.
3. Los movimientos no se modifican ni se borran: un error se corrige con otro movimiento.
4. Un `recuento` igual a la cantidad actual se registra con variación `0`: deja constancia de que se comprobó.
5. Un movimiento con una `referencia` ya registrada para ese producto no se aplica otra vez: devuelve el original. Así una integración puede reintentar sin duplicar stock.
6. Un solo almacén por tienda, como corresponde a una instalación por tienda ([ADR-0002](0002-un-inquilino-por-instalacion.md)).

### Cómo se conecta

`inventario` no conoce el catálogo ni el carrito; los flujos los combinan:

- **Crear un producto:** crea el producto en `catalogo` y sus existencias con un movimiento `alta`.
- **Editar el stock de un producto:** registra un movimiento `recuento`.
- **Añadir al carrito o cambiar una cantidad:** comprueba que hay suficientes unidades disponibles.
- **Retirar un producto:** elimina también sus existencias y su historial. Con base de datos se revisará en la fase 3.

### Fuera por ahora

| Queda fuera | Cuándo |
| --- | --- |
| Reservas con caducidad y movimiento `venta` | Fase 5, con el checkout |
| Varios almacenes | Sin fecha: una tienda, un almacén |
| Aviso de stock bajo | Cuando exista el panel de administración (fase 7) |
| Conectores con proveedores o marketplaces | Cuando haya autenticación (fase 4). Usarán la misma ruta de movimientos con `referencia` |

## Descartado

- **Dejar el stock en `Producto` hasta la fase 5:** obliga a separarlo después con datos ya guardados y a la vez que se añaden las reservas.
- **Solo un número, sin historial:** más simple, pero no explica por qué el stock tiene el valor que tiene, y las devoluciones y mermas quedan invisibles.

## Consecuencias

- El contrato de la API no cambia: `POST /productos` sigue recibiendo `stock` y los productos siguen devolviéndolo (las unidades disponibles). Se **añaden** rutas para consultar el inventario y registrar movimientos ([api.md](../arquitectura/api.md#inventario)).
- Las reservas de la fase 5 encajan sin rediseñar: `reservada` ya existe.
- La fase 3 parte de dos tablas, existencias y movimientos, con la restricción `cantidad >= 0` en la base de datos.
- Cuesta un refactor del núcleo y dos flujos nuevos (crear producto y comprobar disponibilidad) antes de la tarea 2.3.