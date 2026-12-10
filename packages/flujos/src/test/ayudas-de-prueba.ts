import type { Categoria, Producto } from "../producto.ts";
import { InventarioEnMemoria } from "../inventario.ts";

/** Producto sin opciones, con una sola variante que comparte su id y tiene el SKU `SKU-<id>`. */
export function productoSimple(id: number, nombre: string, categoria: Categoria, precio: number): Producto {
    return { id, nombre, categoria, opciones: [], variantes: [{ id, sku: `SKU-${id}`, precio, opciones: {} }] };
}

/** Inventario con las unidades indicadas para cada id de variante. */
export function inventarioCon(unidades: Record<number, number>): InventarioEnMemoria {
    const inventario = new InventarioEnMemoria();
    for (const [varianteId, cantidad] of Object.entries(unidades)) {
        inventario.darDeAlta(Number(varianteId), cantidad);
    }
    return inventario;
}
