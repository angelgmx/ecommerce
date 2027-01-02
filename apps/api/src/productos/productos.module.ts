import { Module } from "@nestjs/common";
import { catalogo, categoriasDeEjemplo, referenciasDe, ReferenciasEnMemoria } from "@openecommerce/catalogo";
import { RepositorioEnMemoria } from "@openecommerce/compartido";
import { InventarioEnMemoria } from "@openecommerce/inventario";
import { ProductosController } from "./productos.controller.js";
import { ProductosService } from "./productos.service.js";
import { INVENTARIO, REFERENCIAS, REPOSITORIO_CATEGORIAS, REPOSITORIO_PRODUCTOS } from "./productos.tokens.js";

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
        {
            provide: REFERENCIAS,
            useFactory: () => new ReferenciasEnMemoria(catalogo.flatMap(referenciasDe)),
        },
        {
            provide: INVENTARIO,
            useFactory: () => {
                const inventario = new InventarioEnMemoria();

                for (const producto of catalogo) {
                    for (const variante of producto.variantes) {
                        inventario.darDeAlta(variante.id, 0);
                    }
                }

                return inventario;
            },
        },
    ],
})
export class ProductosModule {}
