# ADR-0012: Variantes

- **Estado:** propuesta
- **Fecha:** 2026-12-02
- **Fase:** 2
- **Sustituye a:** [ADR-0009](0009-sku-unico-por-producto.md)

> Un producto tiene opciones (talla, color) y una o más variantes. Cada variante es lo que de verdad se vende: tiene su SKU, su precio y su stock. El carrito, el pedido y el inventario trabajan con variantes, no con productos.

## Contexto

La tienda vende camisetas, pantalones y zapatillas. Nadie compra «una camiseta»: compra una camiseta M negra. Hoy el producto tiene un solo precio y un solo stock, así que no se puede saber si queda la talla M ni vender la XXL más cara.

El [ADR-0009](0009-sku-unico-por-producto.md) proponía un SKU por producto, pero el SKU identifica lo que hay en el almacén: cada talla y color es una caja distinta con su propio stock.

Cambiarlo ahora es lo más barato: el contrato de la API está en propuesta, no hay base de datos y el [inventario](0011-inventario.md) aún no está publicado.

## Decisión

### Qué guarda

**Producto:** lo que el cliente ve como una ficha.

| Campo | Qué es |
| --- | --- |
| `id` | Lo asigna el sistema |
| `nombre` | «Camiseta básica» |
| `descripcion` | Texto opcional |
| `categoria` | Igual que ahora |
| `opciones` | Hasta 3, cada una con su nombre y sus valores: `{ nombre: "Talla", valores: ["S", "M", "L"] }` |
| `variantes` | De 1 a 100 |

**Variante:** lo que se vende, se cobra y se guarda en el almacén.

| Campo | Qué es |
| --- | --- |
| `id` | Lo asigna el sistema |
| `sku` | Código único en toda la tienda: `CAM-BAS-NEG-M`. Mayúsculas, sin espacios |
| `precio` | En céntimos |
| `opciones` | Un valor por cada opción del producto: `{ Talla: "M", Color: "Negro" }` |

### Reglas

1. Todo producto tiene al menos una variante. Un producto sin opciones tiene una sola, con `opciones` vacío: así el resto del sistema no distingue casos.
2. Cada variante da un valor a **todas** las opciones del producto, y ese valor existe en la opción.
3. No hay dos variantes con la misma combinación.
4. No hace falta crear todas las combinaciones: si no existe la XXL roja, no se crea.
5. El SKU es único en toda la tienda. En memoria lo comprueba el repositorio; en la fase 3, además, la base de datos con `UNIQUE`.
6. El stock vive en el [inventario](0011-inventario.md), por variante. La variante no tiene campo `stock`.

### Qué cambia en el resto

| Módulo | Antes | Después |
| --- | --- | --- |
| Inventario | Existencias por `productoId` | Por `varianteId` |
| Carrito | Línea con `productoId` | Línea con `varianteId` |
| Pedido | Copia nombre y precio del producto | Copia también el SKU y la descripción de la variante («M / Negro») |
| Descuentos | Precio del producto | Precio de la variante |

El inventario se identifica por `varianteId` y no por el SKU porque el SKU puede corregirse; el id no cambia nunca. Las integraciones que hablan en SKU lo traducen al id antes de registrar el movimiento.

## Descartado

- **Cada talla como un producto separado:** la ficha se repite y la tienda no puede agruparlas ni mostrar un selector de talla.
- **Stock por producto y talla como texto libre:** no se puede controlar el stock de cada talla.
- **Generar todas las combinaciones automáticamente:** obliga a crear variantes que no existen y a borrarlas después.

## Consecuencias

- Cambia el contrato de la API: `precio` y `stock` pasan del producto a sus variantes, y el carrito recibe `varianteId`. Como el contrato sigue en propuesta, se modifica en lugar de añadir una versión nueva.
- Se adaptan el esquema del producto, el catálogo, el carrito, los descuentos, el pedido y sus tests.
- El [ADR-0009](0009-sku-unico-por-producto.md) pasa a `sustituida por ADR-0012`: su regla del SKU único se mantiene, pero en la variante.
- La tienda web podrá mostrar un selector por opción y saber qué combinaciones están agotadas.
