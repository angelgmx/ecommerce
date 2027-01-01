import { EsquemaEdicionProducto } from "@openecommerce/catalogo";
import { EsquemaNuevoMovimiento } from "@openecommerce/inventario";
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

/** Exige al menos un campo editable en el cuerpo de la petición. */
export const EsquemaCuerpoEdicion = EsquemaEdicionProducto.refine(
    (cambios) => Object.keys(cambios).length > 0,
    { error: "indica al menos un campo para editar" },
);

/** Valida la nota opcional con las mismas reglas que los movimientos de inventario. */
export const EsquemaConsultaRetirada = z.object({
    nota: EsquemaNuevoMovimiento.shape.nota,
});

export type ParametrosProducto = z.output<typeof EsquemaParametrosProducto>;
export type ConsultaProductos = z.output<typeof EsquemaConsultaProductos>;
export type CuerpoEdicion = z.output<typeof EsquemaCuerpoEdicion>;
export type ConsultaRetirada = z.output<typeof EsquemaConsultaRetirada>;
