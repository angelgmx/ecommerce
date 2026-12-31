import { z } from "zod";

const MOTIVO_ID_INVALIDO = "debe ser un entero positivo";

/** Valida el formato del identificador y devuelve un entero seguro. */
export const EsquemaId = z
    .string({ error: MOTIVO_ID_INVALIDO })
    .regex(/^[1-9]\d*$/, { error: MOTIVO_ID_INVALIDO })
    .transform((id) => Number(id))
    .pipe(z.int({ error: MOTIVO_ID_INVALIDO }));
