# ADR-0009: Variantes

**Estado:** aceptada · **Fecha:** 2026-12-02 · **Fase:** 2

**En una frase:** un producto tiene una o más variantes, y la variante es lo que se vende, con su SKU único y su precio.

## El problema

Nadie compra «una camiseta»: compra una camiseta M negra. Lo mismo con un café de 250 g o de 1 kg. Con un solo precio y un solo stock por producto no se sabe si queda la talla M ni se puede cobrar más por el kilo.

Además, nada impedía crear dos veces el mismo producto: un reintento creaba un duplicado sin avisar.

## Opciones

| Opción | A favor | En contra |
| --- | --- | --- |
| Cada talla como un producto aparte | No cambia nada | La ficha se repite y no se puede elegir talla |
| **Opciones en el producto y variantes que se venden** | Es lo que usan Shopify, Medusa y WooCommerce | Más modelo que mantener |

Para evitar duplicados se valoraron el nombre único (dos productos distintos pueden llamarse igual) y **el SKU único** (el estándar del comercio).

## Qué decidimos

El **producto** es la ficha: nombre, descripción, categoría, hasta 3 opciones (`Talla: S, M, L`) y de 1 a 100 variantes.

La **variante** es lo que se vende: `id`, `sku`, `precio` en céntimos y un valor para cada opción (`Talla: M, Color: Negro`).

1. Todo producto tiene al menos una variante. Si no tiene opciones, tiene una sola.
2. Cada variante da un valor de la lista a cada opción del producto.
3. No hay dos variantes con la misma combinación.
4. No hace falta crear todas las combinaciones.
5. El SKU va en mayúsculas, con letras, números y guiones (`CAM-BAS-NEG-M`), y es **único en toda la tienda**. Uno repetido se rechaza con `409 Conflict`.
6. El stock no está en la variante: lo lleva el [inventario](0010-inventario.md), por `varianteId`. Se usa el id porque el SKU se puede corregir y el id no cambia nunca.

## Qué ganamos y qué perdemos

- ✅ Sirve para cualquier tipo de tienda, y no se cuelan productos duplicados.
- ⚠️ El carrito, el pedido y los descuentos pasan a trabajar con variantes, y cambia la API.

## En el código

`producto.ts` valida las reglas 1 a 3 y el formato del SKU. Que no se repita lo comprueba el repositorio y, desde la fase 3, también la base de datos con `UNIQUE`.
