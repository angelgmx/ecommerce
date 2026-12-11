import type { Producto } from "./producto.ts";

/** Producto sin opciones, con una sola variante que comparte su id y tiene el SKU `SKU-<id>`. */
export function productoSimple(id: number, nombre: string, precio: number, categoriaId = 1): Producto {
    return { id, nombre, categoriaId, opciones: [], variantes: [{ id, sku: `SKU-${id}`, precio, opciones: {} }] };
}
