import { BadRequestException, Injectable, StandardSchemaValidationPipe } from "@nestjs/common";

/** Valida los parámetros con esquema y devuelve los errores según el contrato de la API. */
@Injectable()
export class ValidacionPipe extends StandardSchemaValidationPipe {
    constructor() {
        super({
            exceptionFactory: (fallos): BadRequestException => {
                const detalles = fallos.map((fallo) => {
                    // Standard Schema permite segmentos directos y segmentos con una clave.
                    const segmentos = fallo.path ?? [];
                    const campo = segmentos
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
