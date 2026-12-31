import { Catch, Logger, type ArgumentsHost, type ExceptionFilter } from "@nestjs/common";
import type { Response } from "express";
import { ProductoNoEncontrado, ErrorCategoria } from "@openecommerce/catalogo";

/** Traduce los errores del catálogo a respuestas HTTP. */
@Catch(ProductoNoEncontrado, ErrorCategoria) // qué error recoge
export class ErroresCatalogoFilter implements ExceptionFilter {
    // Identifica este filtro en los registros del servidor.
    private readonly logger = new Logger(ErroresCatalogoFilter.name);

    /** Envía al cliente el estado y el cuerpo de la respuesta de error. */
    catch(error: ProductoNoEncontrado | ErrorCategoria, host: ArgumentsHost): void {
        // la respuesta que se va a enviar al cliente
        const respuesta = host.switchToHttp().getResponse<Response>();

        // El producto solicitado por id no existe.
        if (error instanceof ProductoNoEncontrado) {
            respuesta.status(404).json({
                codigo: "PRODUCTO_NO_ENCONTRADO",
                mensaje: error.message, // el texto que pusiste al lanzarlo
                estado: 404,
            });
            return;
        }

        // La categoría usada para filtrar los productos no existe.
        if (error.motivo === "NO_ENCONTRADA") {
            respuesta.status(404).json({
                codigo: "CATEGORIA_NO_ENCONTRADA",
                mensaje: error.message,
                estado: 404,
            });
            return;
        }

        // Guardamos el detalle del error inesperado en el servidor sin enviarlo al cliente.
        this.logger.error(error.message, error.stack);

        respuesta.status(500).json({
            codigo: "ERROR_INTERNO",
            mensaje: "Ha ocurrido un error inesperado. Inténtalo de nuevo más tarde.",
            estado: 500,
        });
    }

}
