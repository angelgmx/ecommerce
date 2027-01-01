/** Edita la ficha de un producto que ya existe. */

import { ProductoNoEncontrado, type EdicionProducto, type Producto } from "./producto.ts";
import { comprobarCategoria, type Categoria } from "./categorias.ts";
import type { Repositorio } from "@openecommerce/compartido";

/**
 * Devuelve un producto nuevo con los cambios aplicados y lo guarda.
 * Un campo que llega como undefined no borra el valor actual.
 * Lanza ProductoNoEncontrado si el id no existe y ErrorCategoria si la categoría nueva no existe.
 */
export function editarProducto(repo: Repositorio<Producto>, categorias: readonly Categoria[], id: number, cambios: EdicionProducto): Producto {
    const producto = repo.buscarPorId(id);
    if (producto === undefined) {
        throw new ProductoNoEncontrado(`El producto ${id} no ha sido encontrado`);
    }
    if (cambios.categoriaId !== undefined) {
        comprobarCategoria(categorias, cambios.categoriaId);
    }

    const productoEditado: Producto = {
        ...producto,
        nombre: cambios.nombre ?? producto.nombre,
        descripcion: cambios.descripcion ?? producto.descripcion,
        categoriaId: cambios.categoriaId ?? producto.categoriaId,
    };
    repo.guardar(productoEditado);
    return productoEditado;
}
