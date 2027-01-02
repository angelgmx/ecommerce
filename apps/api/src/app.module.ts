import { Module } from "@nestjs/common";
import { APP_FILTER, APP_PIPE } from "@nestjs/core";
import { ErroresHttpFilter } from "./comun/errores-http.filter.js";
import { ValidacionPipe } from "./comun/validacion.pipe.js";
import { ProductosModule } from "./productos/productos.module.js";

/** Módulo raíz de la API. Registra la validación y el filtro de errores globales. */
@Module({
    imports: [ProductosModule],
    providers: [
        { provide: APP_PIPE, useClass: ValidacionPipe },
        { provide: APP_FILTER, useClass: ErroresHttpFilter },
    ],
})
export class AppModule {}
