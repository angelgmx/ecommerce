/** Edita la ficha de un producto que ya existe. */

import { ProductoNoEncontrado, type EdicionProducto, type Producto } from "./producto.ts";
import { comprobarCategoria, type Categoria } from "./categorias.ts";
import type { Repositorio } from "@openecommerce/compartido";

/**
 * Devuelve un producto nuevo con los cambios aplicados y lo guarda.
 * Los campos omitidos se conservan. Una descripción null se borra y un texto la sustituye.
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

    const productoEditado = {
        ...producto,
        nombre: cambios.nombre ?? producto.nombre,
        categoriaId: cambios.categoriaId ?? producto.categoriaId,
    };

    // La copia conserva la descripción si el cambio no la incluye.
    if (cambios.descripcion === null) {
        delete productoEditado.descripcion;
    } else if (cambios.descripcion !== undefined) {
        productoEditado.descripcion = cambios.descripcion;
    }

    repo.guardar(productoEditado);
    return productoEditado;
}
