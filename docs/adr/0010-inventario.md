# ADR-0010: Inventario

**Estado:** aceptada · **Fecha:** 2026-12-02 · **Fase:** 2

**En una frase:** el stock sale del producto a un módulo propio, que guarda cuántas unidades hay y el historial de por qué.

## El problema

El stock era un campo del producto. Eso mezclaba dos cosas que cambian por motivos distintos: qué vendemos y cuántas quedan. Y un número suelto no explica nada: si hay 3, no sabes si llegaron 10 y se vendieron 7 o si alguien lo cambió a mano.

## Opciones

| Opción | A favor | En contra |
| --- | --- | --- |
| Dejarlo en el producto hasta la fase 5 | Nada que hacer ahora | Separarlo después, con datos y reservas, cuesta mucho más |
| Módulo propio, solo con el número | Sencillo | Devoluciones y pérdidas no dejan rastro |
| **Módulo propio con historial de movimientos** | Siempre se sabe por qué hay lo que hay | Un módulo más |

## Qué decidimos

Cada variante tiene sus **existencias**:

| Campo | Qué es |
| --- | --- |
| `varianteId` | La variante |
| `cantidad` | Unidades en el almacén |
| `reservada` | Unidades apartadas para pedidos sin pagar (`0` hasta la fase 5) |

Lo que se puede vender es `cantidad − reservada`: se calcula, no se guarda.

Cada cambio queda apuntado como un **movimiento**:

| Motivo | Qué hace | Cuándo |
| --- | --- | --- |
| `alta` | Pone la cantidad inicial | Al crear la variante |
| `reposicion` | Suma | Llega mercancía |
| `devolucion` | Suma | Un cliente devuelve algo |
| `merma` | Resta | Rotura, pérdida o robo |
| `recuento` | Pone la cantidad contada | Inventario físico o corrección |

1. La cantidad nunca baja de lo reservado ni de 0.
2. La cantidad solo cambia con un movimiento.
3. Los movimientos no se editan ni se borran. Un error se corrige con otro movimiento.
4. Un movimiento con una `referencia` repetida (un albarán, por ejemplo) se aplica una sola vez.
5. Hay un solo almacén por tienda.

## Qué ganamos y qué perdemos

- ✅ El stock siempre tiene explicación, y las reservas de la fase 5 encajan sin rediseñar.
- ⚠️ Crear o retirar un producto también toca el inventario: eso lo hace un flujo.

## En el código

`packages/modulos/inventario`. Faltan las reservas y el movimiento `venta` (fase 5).
