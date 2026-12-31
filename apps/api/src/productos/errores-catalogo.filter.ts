import { Catch, type ArgumentsHost, type ExceptionFilter } from "@nestjs/common";
import type { Response } from "express";
import { ProductoNoEncontrado } from "@openecommerce/catalogo";
@Catch(ProductoNoEncontrado)                       // qué error recoge
export class ErroresCatalogoFilter implements ExceptionFilter {
    catch(error: ProductoNoEncontrado, host: ArgumentsHost): void {
        // la respuesta que se va a enviar al cliente
        const respuesta = host.switchToHttp().getResponse<Response>();

        respuesta.status(404).json({
            codigo: "PRODUCTO_NO_ENCONTRADO",
            mensaje: error.message,         // el texto que pusiste al lanzarlo
            estado: 404,
        });
    }
}
