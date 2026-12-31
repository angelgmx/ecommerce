import { Module } from "@nestjs/common";
import { ProductosController } from "./productos.controller.js";
import { ProductosService } from "./productos.service.js";
import { RepositorioEnMemoria } from "@openecommerce/compartido";
import { catalogo } from "@openecommerce/catalogo";
import { REPOSITORIO_PRODUCTOS } from "./productos.tokens.js";
import { REPOSITORIO_CATEGORIAS } from "./productos.tokens.js";
import { categoriasDeEjemplo } from "@openecommerce/catalogo";


@Module({
    controllers: [ProductosController],
    providers: [
            ProductosService,
            {
                provide: REPOSITORIO_PRODUCTOS,
                useValue: new RepositorioEnMemoria(catalogo)
        },
        {                                 // 3: despensa de categorías, AQUÍ
                provide: REPOSITORIO_CATEGORIAS,
                useValue: new RepositorioEnMemoria(categoriasDeEjemplo)
            },
    ],

})


export class ProductosModule{}
