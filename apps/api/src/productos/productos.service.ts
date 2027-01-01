import { Inject, Injectable } from "@nestjs/common";
import { type Categoria, comprobarCategoria, editarProducto, type EdicionProducto, filtrarPorCategoria, ordenar, ProductoNoEncontrado, type Producto } from "@openecommerce/catalogo";
import type { Repositorio } from "@openecommerce/compartido";
import { REPOSITORIO_CATEGORIAS, REPOSITORIO_PRODUCTOS } from "./productos.tokens.js";



@Injectable()
export class ProductosService {
    private readonly repositorioProductos: Repositorio<Producto>;
    private readonly repositorioCategorias: Repositorio<Categoria>
    constructor(@Inject(REPOSITORIO_PRODUCTOS) repositorioProductos: Repositorio<Producto>,
                @Inject(REPOSITORIO_CATEGORIAS) repositorioCategorias: Repositorio<Categoria>,
    ) {
        this.repositorioProductos = repositorioProductos;
        this.repositorioCategorias = repositorioCategorias;
    }

    listar(orden?: string, categoriaId?: number): Producto[] {
        //1. Empezar con todos los productos
        let productos = this.repositorioProductos.todos()

        //2. Si piden una categoría, quedarse solo con los suyos
        if (categoriaId !== undefined) {
            const categorias = this.repositorioCategorias.todos()
            comprobarCategoria(categorias, categoriaId)
            productos = filtrarPorCategoria(productos, categorias, categoriaId)
        }
        if (orden === "precio") {
            return ordenar(productos, "precio-asc")
        }
        if (orden === "-precio") {
            return ordenar(productos, "precio-desc")
        }
        return ordenar(productos, "id");

    }
    buscarPorId(idProducto: number): Producto {

        const productoEncontrado = this.repositorioProductos.buscarPorId(idProducto)
        if (productoEncontrado === undefined) {
            throw new ProductoNoEncontrado(`No existe el producto con id ${idProducto}`)
        }
        return productoEncontrado;
    }

    /** Guarda y devuelve el producto editado. Lanza un error si el producto o la nueva categoría no existen. */
    editar(idProducto: number, cambios: EdicionProducto): Producto {
        const categorias = this.repositorioCategorias.todos();
        return editarProducto(this.repositorioProductos, categorias, idProducto, cambios);
    }
}
