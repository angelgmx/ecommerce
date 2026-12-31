import { Inject, Injectable } from "@nestjs/common";
import {Categoria, ordenar, type Producto } from "@openecommerce/catalogo";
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

    listar(orden?: string): Producto[] {
        if (orden === "precio") {
            return ordenar(this.repositorioProductos.todos(), "precio-asc")
        }
        if (orden === "-precio") {
            return ordenar(this.repositorioProductos.todos(), "precio-desc")
        }
        return ordenar(this.repositorioProductos.todos(), "id");
    }
}
