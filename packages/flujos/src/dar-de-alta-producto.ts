import { crearProducto } from "@openecommerce/catalogo";
import type { Categoria, NuevoProducto, Producto, Referencias } from "@openecommerce/catalogo";
import type { Repositorio } from "@openecommerce/compartido";
import type { Inventario } from "@openecommerce/inventario";

/**
 * Guarda un producto ya validado y devuelve su ficha tras dar de alta el stock a cero.
 * Si la categoría no existe o un SKU está repetido, el catálogo rechaza el alta antes de escribir.
 */
export function darDeAltaProducto(
    productos: Repositorio<Producto>,
    categorias: readonly Categoria[],
    referencias: Referencias,
    inventario: Inventario,
    nuevo: NuevoProducto,
): Producto {
    const producto = crearProducto(productos, categorias, referencias, nuevo);

    for (const variante of producto.variantes) {
        inventario.darDeAlta(variante.id, 0);
    }

    return producto;
}
