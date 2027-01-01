/**
 * Consultas de lectura sobre los productos del catálogo.
 * Las funciones reciben los productos por parámetro y nunca los modifican.
 */

import { type Producto, type Variante } from "./producto.ts";
import { idsDeLaRama, type Categoria } from "./categorias.ts";
import type { Repositorio } from "@openecommerce/compartido";

/** El precio de la variante más barata, en céntimos: el «desde» que se enseña en los listados. */
export function precioDesde(producto: Producto): number {
    return Math.min(...producto.variantes.map(variante => variante.precio));
}

/** Devuelve el producto con ese id, o `undefined` si no existe. */
export function buscarPorId(catalogo: Producto[], id: number): Producto | undefined {
    return catalogo.find(p => p.id === id);
}

/** Devuelve la variante con ese id junto a su producto, o `undefined` si no existe. */
export function buscarVariante(catalogo: Producto[], varianteId: number): { producto: Producto; variante: Variante } | undefined {
    for (const producto of catalogo) {
        const variante = producto.variantes.find(v => v.id === varianteId);
        if (variante !== undefined) {
            return { producto, variante };
        }
    }
    return undefined;
}

/** Los productos de una categoría y de todas las que tiene debajo: «Ropa» incluye las camisetas. */
export function filtrarPorCategoria(catalogo: readonly Producto[], categorias: readonly Categoria[], categoriaId: number): Producto[] {
    const rama = idsDeLaRama(categorias, categoriaId);
    return catalogo.filter(p => rama.includes(p.categoriaId));
}

type ResumenProducto = {
    id: number;
    nombre: string;
    precioDesde: number;
};

/** Lista todos los productos con su id, su nombre y el precio desde el que se venden. */
export function listarResumen(repo: Repositorio<Producto>): ResumenProducto[] {
    return repo.todos().map(producto => ({
        id: producto.id,
        nombre: producto.nombre,
        precioDesde: precioDesde(producto),
    }));
}
