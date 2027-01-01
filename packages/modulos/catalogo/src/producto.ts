/**
 * Modelo de producto de la tienda.
 * Los precios se guardan en céntimos (enteros) para evitar errores de redondeo.
 */
import { z } from "zod";

/** Una opción del producto y los valores que admite: { nombre: "Talla", valores: ["S", "M", "L"] }. */
export const EsquemaOpcion = z.object({
    nombre: z.string().trim().min(1),
    valores: z.array(z.string().trim().min(1)).min(1),
});

/** Lo que se vende: tiene su SKU, su precio y un valor para cada opción, como { Talla: "M" }. */
export const EsquemaVariante = z.object({
    id: z.number().int().positive(),
    sku: z.string().trim().toUpperCase().min(1).max(64).regex(/^[A-Z0-9]+(-[A-Z0-9]+)*$/),
    /** Precio en céntimos: 1990 son 19,90 €. */
    precio: z.number().int().positive(),
    opciones: z.record(z.string().trim().min(1), z.string().trim().min(1)),
});

export const EsquemaNuevaVariante = EsquemaVariante.omit({ id: true });

type ProductoConVariantes = {
    opciones: { nombre: string; valores: string[] }[];
    variantes: { opciones: Record<string, string> }[];
};

/** Regla 2 del ADR-0009: la variante da un valor del menú a cada opción del producto, y a ninguna más. */
function validarOpciones(producto: ProductoConVariantes, ctx: z.RefinementCtx): void {
    producto.variantes.forEach((variante, i) => {
        const ruta = ["variantes", i, "opciones"];

        for (const nombre of Object.keys(variante.opciones)) {
            if (!producto.opciones.some(opcion => opcion.nombre === nombre)) {
                ctx.addIssue({ code: "custom", message: `el producto no tiene la opción ${nombre}`, path: ruta });
            }
        }

        for (const opcion of producto.opciones) {
            const valor = variante.opciones[opcion.nombre];
            if (valor === undefined) {
                ctx.addIssue({ code: "custom", message: `falta un valor para ${opcion.nombre}`, path: ruta });
            } else if (!opcion.valores.includes(valor)) {
                ctx.addIssue({ code: "custom", message: `${valor} no es un valor de ${opcion.nombre}`, path: ruta });
            }
        }
    });
}

/** Regla 3 del ADR-0009: no hay dos variantes con la misma combinación, en el orden que sea. */
function validarCombinacionesUnicas(producto: ProductoConVariantes, ctx: z.RefinementCtx): void {
    const vistas = new Set<string>();

    producto.variantes.forEach((variante, i) => {
        const combinacion = JSON.stringify(producto.opciones.map(opcion => variante.opciones[opcion.nombre]));
        if (vistas.has(combinacion)) {
            ctx.addIssue({ code: "custom", message: "otra variante ya tiene esta combinación", path: ["variantes", i, "opciones"] });
        }
        vistas.add(combinacion);
    });
}

function validarVariantes(producto: ProductoConVariantes, ctx: z.RefinementCtx): void {
    validarOpciones(producto, ctx);
    validarCombinacionesUnicas(producto, ctx);
}

const MOTIVO_TEXTO_VACIO = "debe ser un texto no vacío";
const MOTIVO_CATEGORIA_INVALIDA = "debe ser un entero positivo";
const TextoNoVacio = z.string({ error: MOTIVO_TEXTO_VACIO }).trim().min(1, { error: MOTIVO_TEXTO_VACIO });

const CamposProducto = z.object({
    id: z.number().int().positive(),
    nombre: TextoNoVacio,
    descripcion: TextoNoVacio.optional(),
    // Si falla el entero, Zod se detiene antes de comprobar si es positivo.
    categoriaId: z.int({ error: MOTIVO_CATEGORIA_INVALIDA, abort: true })
        .positive({ error: MOTIVO_CATEGORIA_INVALIDA }),
    opciones: z.array(EsquemaOpcion).max(3),
    variantes: z.array(EsquemaVariante).min(1).max(100),
});

export const EsquemaProducto = CamposProducto.superRefine(validarVariantes);

/** Lo que llega de fuera: los ids, del producto y de sus variantes, los pone el sistema (ADR-0006). */
export const EsquemaNuevoProducto = CamposProducto.omit({ id: true })
    .extend({ variantes: z.array(EsquemaNuevaVariante).min(1).max(100) })
    .superRefine(validarVariantes);

/** Campos opcionales que se pueden editar. La descripción se borra con null; las opciones y las variantes se editan aparte. */
export const EsquemaEdicionProducto = CamposProducto
    .pick({ nombre: true, descripcion: true, categoriaId: true })
    .extend({ descripcion: CamposProducto.shape.descripcion.nullable() })
    .partial();

/** Todo de solo lectura, también lo que va dentro: un producto no se modifica, se crea otro (ADR-0003). */
type SoloLectura<T> = T extends (infer Elemento)[]
    ? readonly SoloLectura<Elemento>[]
    : T extends object
      ? { readonly [Clave in keyof T]: SoloLectura<T[Clave]> }
      : T;

export type Opcion = SoloLectura<z.infer<typeof EsquemaOpcion>>;
export type Variante = SoloLectura<z.infer<typeof EsquemaVariante>>;
export type Producto = SoloLectura<z.infer<typeof EsquemaProducto>>;
export type NuevoProducto = SoloLectura<z.infer<typeof EsquemaNuevoProducto>>;
export type EdicionProducto = SoloLectura<z.infer<typeof EsquemaEdicionProducto>>;
export type NuevaVariante = SoloLectura<z.infer<typeof EsquemaNuevaVariante>>;

/** Los valores de la variante en el orden de las opciones del producto: «M / Negro». Vacío si no tiene opciones. */
export function describirVariante(producto: Producto, variante: Variante): string {
    return producto.opciones.map(opcion => variante.opciones[opcion.nombre]).join(" / ");
}

export class ProductoNoEncontrado extends Error {
    constructor(mensaje: string) {
        super(mensaje);
        this.name = "ProductoNoEncontrado";
    }
}
