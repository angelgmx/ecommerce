/** Da de alta productos nuevos. */

import type { NuevoProducto, Producto } from "./producto.ts";
import { comprobarCategoria, type Categoria } from "./categorias.ts";
import { referenciasDe, SkuOcupado, type Referencias } from "./referencias.ts";
import type { Repositorio } from "@openecommerce/compartido";

/**
 * Da de alta un producto ya validado: le pone ids nuevos, lo guarda y anota la referencia de cada variante.
 * Los ids salen de las referencias, que guardan también los de lo retirado: nunca se reutilizan (ADR-0011).
 * Lanza ErrorCategoria si la categoría no existe y SkuOcupado si un SKU ya se usó, aunque sea en lo retirado.
 */
export function crearProducto(
    productos: Repositorio<Producto>,
    categorias: readonly Categoria[],
    referencias: Referencias,
    nuevo: NuevoProducto,
): Producto {
    comprobarCategoria(categorias, nuevo.categoriaId);

    const skus = new Set<string>();
    for (const { sku } of nuevo.variantes) {
        if (skus.has(sku) || referencias.buscarPorSku(sku) !== undefined) {
            throw new SkuOcupado(sku);
        }
        skus.add(sku);
    }

    const anotadas = referencias.todas();
    const productoId = Math.max(0, ...productos.todos().map(p => p.id), ...anotadas.map(r => r.productoId)) + 1;
    const primeraVariante = Math.max(0, ...anotadas.map(r => r.varianteId)) + 1;

    const producto: Producto = {
        ...nuevo,
        id: productoId,
        variantes: nuevo.variantes.map((variante, i) => ({ ...variante, id: primeraVariante + i })),
    };
    productos.guardar(producto);
    for (const referencia of referenciasDe(producto)) {
        referencias.anotar(referencia);
    }
    return producto;
}
