import { Module } from "@nestjs/common";
import { catalogo, categoriasDeEjemplo } from "@openecommerce/catalogo";
import { RepositorioEnMemoria } from "@openecommerce/compartido";
import { ProductosController } from "./productos.controller.js";
import { ProductosService } from "./productos.service.js";
import { REPOSITORIO_CATEGORIAS, REPOSITORIO_PRODUCTOS } from "./productos.tokens.js";

/** Expone las rutas y los repositorios del catálogo. */
@Module({
    controllers: [ProductosController],
    providers: [
        ProductosService,
        // Con useFactory, cada aplicación crea su propia despensa al arrancar. Así los tests no comparten datos.
        {
            provide: REPOSITORIO_PRODUCTOS,
            useFactory: () => new RepositorioEnMemoria(catalogo),
        },
        {
            provide: REPOSITORIO_CATEGORIAS,
            useFactory: () => new RepositorioEnMemoria(categoriasDeEjemplo),
        },
    ],
})
export class ProductosModule {}
