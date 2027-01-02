import { BadRequestException, Injectable, StandardSchemaValidationPipe } from "@nestjs/common";
import { z } from "zod";

const MAXIMO_DETALLES_VALIDACION = 50;

// Los esquemas sin mensaje propio usan el español en toda la API.
z.config(z.locales.es());

/** Valida los datos de la petición con esquema y devuelve los errores según el contrato de la API. */
@Injectable()
export class ValidacionPipe extends StandardSchemaValidationPipe {
    constructor() {
        super({
            exceptionFactory: (fallos): BadRequestException => {
                const detalles = fallos.slice(0, MAXIMO_DETALLES_VALIDACION).map((fallo) => {
                    // Standard Schema permite segmentos directos y segmentos con una clave.
                    const segmentos = fallo.path ?? [];
                    const campo = segmentos.length === 0
                        ? "cuerpo"
                        : segmentos
                            .map((segmento) => String(typeof segmento === "object" ? segmento.key : segmento))
                            .join(".");

                    return { campo, motivo: fallo.message };
                });

                return new BadRequestException({
                    codigo: "VALIDACION_FALLIDA",
                    mensaje: "Los datos de la petición no son válidos",
                    estado: 400,
                    detalles,
                });
            },
        });
    }
}
