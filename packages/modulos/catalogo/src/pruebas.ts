import type { Categoria, Producto } from "./producto.ts";

/** Producto sin opciones, con una sola variante que comparte su id y tiene el SKU `SKU-<id>`. */
export function productoSimple(id: number, nombre: string, categoria: Categoria, precio: number): Producto {
    return { id, nombre, categoria, opciones: [], variantes: [{ id, sku: `SKU-${id}`, precio, opciones: {} }] };
}
