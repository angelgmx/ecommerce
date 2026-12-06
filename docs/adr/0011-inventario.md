# ADR-0011: Inventario

- **Estado:** aceptada
- **Fecha:** 2026-12-02
- **Fase:** 2

> El stock sale del producto y pasa a un módulo `inventario` propio, con las existencias y el historial de lo que ha pasado con ellas.

## Contexto

El stock era un campo más del producto. Eso tenía dos problemas:

- Mezclaba dos cosas que cambian por motivos distintos: qué vendemos y cuántas unidades quedan.
- Un número suelto no cuenta nada. Si hay 3 unidades, no sabes si llegaron 10 y se vendieron 7 o si alguien lo cambió a mano.

Separarlo más tarde, con datos ya guardados y con las reservas encima, costaría mucho más que hacerlo ahora.

## Opciones consideradas

| Opción | A favor | En contra |
| --- | --- | --- |
| Dejar el stock en el producto hasta la fase 5 | Nada que hacer ahora | Habría que separarlo luego, con datos y reservas de por medio |
| Módulo propio, solo con el número | Sencillo | Las devoluciones y mermas no dejan rastro |
| **Módulo propio con historial de movimientos** | Se sabe siempre por qué hay lo que hay | Un módulo más que mantener |

## Decisión

Cada variante tiene sus **existencias** (desde el [ADR-0012](0012-variantes.md); antes eran por producto):

| Campo | Qué es |
| --- | --- |
| `varianteId` | La variante a la que pertenecen |
| `cantidad` | Unidades en el almacén |
| `reservada` | Unidades apartadas para pedidos sin pagar. Vale `0` hasta la fase 5 |

Lo que se puede vender es `cantidad − reservada`. Se calcula, no se guarda.

Y cada cambio queda apuntado como un **movimiento**, con su motivo:

| Motivo | Qué hace | Cuándo |
| --- | --- | --- |
| `alta` | Fija la cantidad inicial | Al crear la variante |
| `reposicion` | Suma | Llega mercancía |
| `devolucion` | Suma | Un cliente devuelve algo |
| `merma` | Resta | Rotura, pérdida o robo |
| `recuento` | Fija la cantidad contada | Inventario físico o corrección |

Las reglas:

1. La cantidad nunca baja de lo reservado ni de 0.
2. La cantidad solo cambia con un movimiento.
3. Los movimientos no se editan ni se borran. Un error se corrige con otro movimiento.
4. Si llega dos veces un movimiento con la misma `referencia` (un albarán, por ejemplo), se aplica solo una vez.
5. Un solo almacén por tienda.

El inventario no conoce el catálogo ni el carrito. Los que los combinan son los flujos: al crear un producto se dan de alta sus existencias, y al añadir al carrito se comprueba que hay unidades.

## Consecuencias

**Positivas:** el stock siempre tiene explicación, y las reservas de la fase 5 encajan sin rediseñar nada.

**Negativas:** crear o retirar un producto ya no es una sola operación: hay que tocar también el inventario.

## Implementación

`packages/nucleo/src/inventario.ts`. Fuera por ahora: reservas y movimiento `venta` (fase 5), varios almacenes y aviso de stock bajo (fase 7).
