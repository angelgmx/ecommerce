import { Inject, Injectable } from "@nestjs/common";
import { type Categoria, comprobarCategoria, editarProducto, type EdicionProducto, filtrarPorCategoria, ordenar, ProductoNoEncontrado, type Producto } from "@openecommerce/catalogo";
import type { NuevoProducto, Referencias } from "@openecommerce/catalogo";
import type { Repositorio } from "@openecommerce/compartido";
import { darDeAltaProducto, retirarProducto } from "@openecommerce/flujos";
import type { Inventario } from "@openecommerce/inventario";
import { INVENTARIO, REFERENCIAS, REPOSITORIO_CATEGORIAS, REPOSITORIO_PRODUCTOS } from "./productos.tokens.js";



@Injectable()
export class ProductosService {
    private readonly repositorioProductos: Repositorio<Producto>;
    private readonly repositorioCategorias: Repositorio<Categoria>;

    private readonly referencias: Referencias;
    private readonly inventario: Inventario;

    constructor(
        @Inject(REPOSITORIO_PRODUCTOS) repositorioProductos: Repositorio<Producto>,
        @Inject(REPOSITORIO_CATEGORIAS) repositorioCategorias: Repositorio<Categoria>,
        @Inject(REFERENCIAS) referencias: Referencias,
        @Inject(INVENTARIO) inventario: Inventario,
    ) {
        this.repositorioProductos = repositorioProductos;
        this.repositorioCategorias = repositorioCategorias;
        this.referencias = referencias;
        this.inventario = inventario;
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

    /** Crea el producto con stock inicial cero. Lanza un error si la categoría o los SKU no se pueden usar. */
    crear(nuevo: NuevoProducto): Producto {
        const categorias = this.repositorioCategorias.todos();
        return darDeAltaProducto(this.repositorioProductos, categorias, this.referencias, this.inventario, nuevo);
    }

    /** Guarda y devuelve el producto editado. Lanza un error si el producto o la nueva categoría no existen. */
    editar(idProducto: number, cambios: EdicionProducto): Producto {
        const categorias = this.repositorioCategorias.todos();
        return editarProducto(this.repositorioProductos, categorias, idProducto, cambios);
    }

    /** Retira el producto y su stock. Lanza un error si no existe o si la retirada entra en conflicto. */
    retirar(idProducto: number, nota?: string): void {
        // Los pedidos se conectan en la fase 5.
        retirarProducto(this.repositorioProductos, this.inventario, [], idProducto, nota);
    }
}
