/**
 * Modelo de producto de la tienda.
 * Los precios se guardan en céntimos (enteros) para evitar errores de redondeo.
 */
import { treeifyError, z } from "zod";

export const EsquemaCategoria = z.enum(["camisetas", "pantalones", "zapatillas", "gorras", "sudaderas"]);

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

/** Regla 2 del ADR-0012: la variante da un valor del menú a cada opción del producto, y a ninguna más. */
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

/** Regla 3 del ADR-0012: no hay dos variantes con la misma combinación, en el orden que sea. */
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

const CamposProducto = z.object({
    id: z.number().int().positive(),
    nombre: z.string().min(1),
    descripcion: z.string().trim().min(1).optional(),
    categoria: EsquemaCategoria,
    opciones: z.array(EsquemaOpcion).max(3),
    variantes: z.array(EsquemaVariante).min(1).max(100),
});

export const EsquemaProducto = CamposProducto.superRefine(validarVariantes);

/** Lo que llega de fuera: los ids, del producto y de sus variantes, los pone el sistema (ADR-0006). */
export const EsquemaNuevoProducto = CamposProducto.omit({ id: true })
    .extend({ variantes: z.array(EsquemaNuevaVariante).min(1).max(100) })
    .superRefine(validarVariantes);

/** Todo de solo lectura, también lo que va dentro: un producto no se modifica, se crea otro (ADR-0003). */
type SoloLectura<T> = T extends (infer Elemento)[]
    ? readonly SoloLectura<Elemento>[]
    : T extends object
      ? { readonly [Clave in keyof T]: SoloLectura<T[Clave]> }
      : T;

export type Categoria = z.infer<typeof EsquemaCategoria>;
export type Opcion = SoloLectura<z.infer<typeof EsquemaOpcion>>;
export type Variante = SoloLectura<z.infer<typeof EsquemaVariante>>;
export type Producto = SoloLectura<z.infer<typeof EsquemaProducto>>;
export type NuevoProducto = SoloLectura<z.infer<typeof EsquemaNuevoProducto>>;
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

export type TipoCupon = "porcentaje" | "fijo";
export type Cupon =
    | { codigo: string; tipo: "porcentaje"; valor: number }
    | { codigo: string; tipo: "fijo"; valor: number };

/** Normaliza un código de cupón: quita espacios y pasa a mayúsculas. */
function normalizarCodigo(codigo: string): string {
    return codigo.trim().toUpperCase();
}

export const CUPONES: readonly Cupon[] = [
    { codigo: "VERANO20", tipo: "porcentaje", valor: 20 },
    { codigo: "AHORRA5",  tipo: "fijo",       valor: 500   }, // -5 €
    { codigo: "MEGADTO",  tipo: "fijo",       valor: 10000 }, // -100 € (mayor que un carrito barato)
];

export function buscarCupon(codigo: string): Cupon | undefined {
    const buscado = normalizarCodigo(codigo);
    return CUPONES.find(c => normalizarCodigo(c.codigo) === buscado);
}
