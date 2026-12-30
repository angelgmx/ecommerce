import { Module } from "@nestjs/common";
import { ProductosController } from "./productos.controller.js";
import { ProductosService } from "./productos.service.js";
import { RepositorioEnMemoria } from "@openecommerce/compartido";
import { catalogo } from "@openecommerce/catalogo";
import { REPOSITORIO_PRODUCTOS } from "./productos.tokens.js";


@Module({
    controllers: [ProductosController],
    providers: [
            ProductosService,
            {
                provide: REPOSITORIO_PRODUCTOS,
                useValue: new RepositorioEnMemoria(catalogo)
            },
        ],
})

export class ProductosModule{}
