import { Catch, HttpException, HttpStatus, Logger, type ArgumentsHost, type ExceptionFilter } from "@nestjs/common";
import type { Response } from "express";

/** Da a los errores HTTP el formato del contrato de la API. */
@Catch()
export class ErroresHttpFilter implements ExceptionFilter {
    private readonly logger = new Logger(ErroresHttpFilter.name);

    /** Envía la respuesta de error y registra los fallos inesperados. */
    catch(error: unknown, host: ArgumentsHost): void {
        const respuesta = host.switchToHttp().getResponse<Response>();
        let estado = HttpStatus.INTERNAL_SERVER_ERROR;

        if (error instanceof HttpException) {
            estado = error.getStatus();
            const cuerpo = error.getResponse();
            if (
                estado !== HttpStatus.UNSUPPORTED_MEDIA_TYPE
                && typeof cuerpo === "object" && cuerpo !== null && "codigo" in cuerpo
            ) {
                respuesta.status(estado).json(cuerpo);
                return;
            }
        } else if (typeof error === "object" && error !== null) {
            // El lector del cuerpo también puede entregar su error directamente.
            if ("status" in error && esErrorDePeticion(error.status)) {
                estado = error.status;
            } else if ("statusCode" in error && esErrorDePeticion(error.statusCode)) {
                estado = error.statusCode;
            }
        }

        if (estado === HttpStatus.BAD_REQUEST) {
            respuesta.status(estado).json({
                codigo: "PETICION_MAL_FORMADA",
                mensaje: "La petición está mal escrita: revisa el JSON o la dirección",
                estado,
            });
            return;
        }

        if (estado === HttpStatus.NOT_FOUND) {
            respuesta.status(estado).json({
                codigo: "RUTA_NO_ENCONTRADA",
                mensaje: "Esta dirección no existe en la API",
                estado,
            });
            return;
        }

        if (estado === HttpStatus.PAYLOAD_TOO_LARGE) {
            respuesta.status(estado).json({
                codigo: "CUERPO_DEMASIADO_GRANDE",
                mensaje: "La petición es demasiado grande",
                estado,
            });
            return;
        }

        if (estado === HttpStatus.UNSUPPORTED_MEDIA_TYPE) {
            respuesta.status(estado).json({
                codigo: "FORMATO_NO_ADMITIDO",
                mensaje: "El formato o la codificación de la petición no está admitido",
                estado,
            });
            return;
        }

        if (esErrorDePeticion(estado)) {
            respuesta.status(estado).json({
                codigo: "PETICION_NO_VALIDA",
                mensaje: "La petición no se puede procesar",
                estado,
            });
            return;
        }

        if (error instanceof Error) {
            this.logger.error(error.message, error.stack);
        } else {
            this.logger.error("Se lanzó un valor sin mensaje ni pila de error.");
        }

        estado = HttpStatus.INTERNAL_SERVER_ERROR;
        respuesta.status(estado).json({
            codigo: "ERROR_INTERNO",
            mensaje: "Ha ocurrido un error inesperado. Inténtalo de nuevo más tarde.",
            estado,
        });
    }
}

function esErrorDePeticion(estado: unknown): estado is number {
    return typeof estado === "number" && Number.isInteger(estado) && estado >= 400 && estado < 500;
}
