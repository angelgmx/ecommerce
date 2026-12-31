import { Module } from "@nestjs/common";
import { APP_PIPE } from "@nestjs/core";
import { ValidacionPipe } from "./comun/validacion.pipe.js";
import { ProductosModule } from "./productos/productos.module.js";

/** Módulo raíz de la API y punto de registro de la validación global. */
@Module({
    imports: [ProductosModule],
    providers: [{ provide: APP_PIPE, useClass: ValidacionPipe }],
})
export class AppModule {}
