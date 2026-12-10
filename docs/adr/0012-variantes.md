# ADR-0012: Variantes

- **Estado:** aceptada
- **Fecha:** 2026-12-02
- **Fase:** 2
- **Sustituye a:** [ADR-0009](0009-sku-unico-por-producto.md)

> Un producto tiene opciones (talla, color, peso…) y una o más variantes. La variante es lo que de verdad se vende: tiene su SKU, su precio y su stock.

## Contexto

Nadie compra «una camiseta». Compra una camiseta M negra. Y no pasa solo con la ropa: un café se vende en 250 g o en 1 kg, y un móvil en 128 o 256 GB.

Con un solo precio y un solo stock por producto no se puede saber si queda la talla M ni cobrar más por el kilo. Como el proyecto es una plantilla para cualquier tienda, tiene que servir para todos esos casos.

Ahora es el mejor momento para cambiarlo: no hay base de datos y el contrato de la API todavía está en propuesta.

## Opciones consideradas

| Opción | A favor | En contra |
| --- | --- | --- |
| Cada talla como un producto aparte | No cambia nada | La ficha se repite y no se puede elegir talla |
| Talla como texto libre en el producto | Sencillo | El stock de cada talla no se controla |
| **Opciones en el producto y variantes que se venden** | Es lo que usan Shopify, Medusa o WooCommerce | Más modelo que mantener |

## Decisión

El **producto** es la ficha que ve el cliente: `nombre`, `descripcion`, `categoria`, hasta 3 `opciones` (`{ nombre: "Talla", valores: ["S", "M", "L"] }`) y de 1 a 100 `variantes`.

La **variante** es lo que se vende: `id`, `sku`, `precio` en céntimos y el valor que elige para cada opción (`{ Talla: "M", Color: "Negro" }`).

Las reglas:

1. Todo producto tiene al menos una variante. Uno sin opciones tiene una sola, con `opciones` vacío, y así el resto del sistema no hace casos especiales.
2. Cada variante da un valor a todas las opciones del producto, y ese valor está en la lista.
3. No hay dos variantes con la misma combinación.
4. No hace falta crear todas las combinaciones: si no vendes la XXL roja, no existe.
5. El SKU es único en toda la tienda, en mayúsculas, con números y guiones sueltos (`CAM-BAS-NEG-M`).
6. La variante no tiene stock: lo lleva el [inventario](0011-inventario.md), por `varianteId`.

El inventario usa el id y no el SKU porque el SKU se puede corregir y el id no cambia nunca.

## Consecuencias

**Positivas:** la plantilla sirve para cualquier tipo de tienda, y la web podrá mostrar un selector por opción y qué combinaciones están agotadas.

**Negativas:** el precio y el stock salen del producto, y el carrito, el pedido y los descuentos pasan a trabajar con variantes. También cambia el contrato de la API.

## Implementación

Las reglas 1 a 3 y el formato del SKU las valida el esquema de `producto.ts`. Que el SKU no se repita en la tienda lo comprobará el repositorio, y en la fase 3 también la base de datos. El carrito, el pedido, los descuentos y el inventario ya trabajan con `varianteId`.
