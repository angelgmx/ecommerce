import { InventarioEnMemoria } from "@openecommerce/inventario";

/** Inventario con las unidades indicadas para cada id de variante. */
export function inventarioCon(unidades: Record<number, number>): InventarioEnMemoria {
    const inventario = new InventarioEnMemoria();
    for (const [varianteId, cantidad] of Object.entries(unidades)) {
        inventario.darDeAlta(Number(varianteId), cantidad);
    }
    return inventario;
}
