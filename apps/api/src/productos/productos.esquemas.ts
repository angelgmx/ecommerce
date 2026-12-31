import { z } from "zod";
import { EsquemaId } from "../comun/esquema-id.js";

/** Valida el identificador de la ruta de un producto. */
export const EsquemaParametrosProducto = z.object({
    id: EsquemaId,
});

/** Valida los filtros y la ordenación del listado de productos. */
export const EsquemaConsultaProductos = z.object({
    orden: z.enum(["precio", "-precio"], { error: "debe ser precio o -precio" }).optional(),
    categoriaId: EsquemaId.optional(),
});

export type ParametrosProducto = z.output<typeof EsquemaParametrosProducto>;
export type ConsultaProductos = z.output<typeof EsquemaConsultaProductos>;
