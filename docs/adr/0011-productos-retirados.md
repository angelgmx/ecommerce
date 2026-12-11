# ADR-0011: Productos retirados

**Estado:** aceptada · **Fecha:** 2026-12-11 · **Fase:** 2

**En una frase:** un producto retirado desaparece del catálogo, pero no de la historia: cada variante deja una referencia que nunca se borra.

## El problema

Retirar un producto borraba sus existencias y sus movimientos. Eso rompe la regla 3 del [ADR-0010](0010-inventario.md) y deja sin respuesta preguntas como «¿cuántas unidades perdimos este año?». Y si un SKU antiguo se reutilizara, el historial mezclaría dos productos distintos.

## Opciones

| Opción | A favor | En contra |
| --- | --- | --- |
| Borrar el producto y su historial | Sencillo | Se pierde la historia del stock |
| Archivar el producto | Se puede reactivar | El catálogo arrastra productos muertos y todas las consultas tienen que filtrarlos |
| **Borrar el producto y guardar una referencia de cada variante** | Catálogo limpio e historial completo | Un registro más, que solo crece |

## Qué decidimos

1. Cada variante tiene una **referencia**: su `id`, el `id` de su producto, su SKU y el nombre del producto y de la variante. Se crea con la variante, nunca se edita ni se borra, y vive en el catálogo, aparte de los productos.
2. Un SKU no se reutiliza nunca: una variante nueva no puede usar un SKU que ya tenga referencia. Los ids de producto y de variante tampoco se reutilizan.
3. El SKU de una variante no se corrige. Si está mal, se retira la variante y se crea otra, y así la referencia nunca miente.
4. Retirar un producto lo borra del catálogo con sus variantes. Si queda stock, un movimiento `retirada` lo deja a 0. Las existencias se quedan a 0 y los movimientos no se tocan.
5. No se retira un producto con variantes en un pedido pagado sin enviar: esas unidades ya están vendidas.

## Qué ganamos y qué perdemos

- ✅ El historial del inventario se entiende siempre, aunque el producto ya no exista.
- ⚠️ Retirar toca el catálogo, el inventario y los pedidos: lo hace un flujo.
- ⚠️ Corregir un SKU cuesta más: hay que retirar y volver a crear.

## En el código

- `packages/modulos/catalogo`: `referencias.ts` y `crearProducto`.
- `packages/modulos/inventario`: motivo `retirada`.
- `packages/flujos`: `retirarProducto`.
