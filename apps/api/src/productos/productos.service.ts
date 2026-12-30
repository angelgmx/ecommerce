import { Inject, Injectable } from "@nestjs/common";
import {ordenar, type Producto } from "@openecommerce/catalogo";
import type { Repositorio } from "@openecommerce/compartido";
import { REPOSITORIO_PRODUCTOS } from "./productos.tokens.js";



@Injectable()
export class ProductosService {
    private readonly repositorio: Repositorio<Producto>;
    constructor(@Inject(REPOSITORIO_PRODUCTOS) repositorio: Repositorio<Producto>) {
        this.repositorio = repositorio;
    }

    listar(): Producto[] {
        return ordenar(this.repositorio.todos(), "id");
    }
}
