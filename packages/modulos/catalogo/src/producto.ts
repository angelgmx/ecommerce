/**
 * Modelo de producto de la tienda.
 * Los precios se guardan en céntimos (enteros) para evitar errores de redondeo.
 */
import { z } from "zod";

const MAXIMO_NOMBRE = 200;
const MAXIMO_DESCRIPCION = 5000;
const MAXIMO_TEXTO_OPCION = 50;
const MAXIMO_VALORES_POR_OPCION = 100;
const MAXIMO_OPCIONES = 3;
const MAXIMO_VARIANTES = 100;
const MAXIMO_SKU = 64;
const MAXIMO_PRECIO = 100_000_000;
const MOTIVO_TEXTO_VACIO = "debe ser un texto no vacío";
const MOTIVO_ENTERO_POSITIVO = "debe ser un entero positivo";
const MOTIVO_SKU_INVALIDO = "debe contener letras o números, con guiones solo entre grupos";
const TextoOpcion = textoNoVacio(MAXIMO_TEXTO_OPCION);

/** Una opción del producto y los valores que admite: { nombre: "Talla", valores: ["S", "M", "L"] }. */
export const EsquemaOpcion = z.object({
    nombre: TextoOpcion,
    valores: z.array(TextoOpcion, { error: "debe ser una lista de valores" })
        .min(1, { error: "debe contener al menos un valor" })
        .max(MAXIMO_VALORES_POR_OPCION, { error: `debe contener como máximo ${MAXIMO_VALORES_POR_OPCION} valores`, abort: true }),
}, { error: "debe ser una opción con nombre y valores" });

/** Lo que se vende: tiene su SKU, su precio y un valor para cada opción, como { Talla: "M" }. */
export const EsquemaVariante = z.object({
    id: z.int({ error: MOTIVO_ENTERO_POSITIVO, abort: true }).positive({ error: MOTIVO_ENTERO_POSITIVO }),
    sku: z.string({ error: MOTIVO_TEXTO_VACIO }).trim().toUpperCase()
        .min(1, { error: MOTIVO_TEXTO_VACIO, abort: true })
        .max(MAXIMO_SKU, { error: mensajeLongitudMaxima(MAXIMO_SKU), abort: true })
        .regex(/^[A-Z0-9]+(-[A-Z0-9]+)*$/, { error: MOTIVO_SKU_INVALIDO }),
    /** Precio en céntimos: 1990 son 19,90 €. */
    precio: z.int({ error: MOTIVO_ENTERO_POSITIVO, abort: true })
        .positive({ error: MOTIVO_ENTERO_POSITIVO })
        .max(MAXIMO_PRECIO, { error: `debe ser como máximo ${MAXIMO_PRECIO} céntimos` }),
    opciones: z.record(TextoOpcion, TextoOpcion, {
        error: (problema) => {
            if (problema.code === "invalid_key") {
                return problema.issues[0]?.message;
            }

            return "debe ser un objeto con un valor por opción";
        },
    }),
}, { error: "debe ser una variante con SKU, precio y opciones" });

export const EsquemaNuevaVariante = EsquemaVariante.omit({ id: true });

type ProductoConVariantes = {
    opciones: { nombre: string; valores: string[] }[];
    variantes: { opciones: Record<string, string> }[];
};

/** Busca nombres y valores repetidos después de que Zod quite los espacios. */
function validarOpcionesUnicas(producto: ProductoConVariantes, ctx: z.RefinementCtx): void {
    const nombresVistos = new Set<string>();

    producto.opciones.forEach((opcion, indiceOpcion) => {
        if (nombresVistos.has(opcion.nombre)) {
            ctx.addIssue({
                code: "custom",
                message: `la opción ${opcion.nombre} está repetida`,
                path: ["opciones", indiceOpcion, "nombre"],
            });
        }
        nombresVistos.add(opcion.nombre);

        const valoresVistos = new Set<string>();
        opcion.valores.forEach((valor, indiceValor) => {
            if (valoresVistos.has(valor)) {
                ctx.addIssue({
                    code: "custom",
                    message: `el valor ${valor} está repetido en la opción ${opcion.nombre}`,
                    path: ["opciones", indiceOpcion, "valores", indiceValor],
                });
            }
            valoresVistos.add(valor);
        });
    });
}

function valorDeOpcion(opciones: Readonly<Record<string, string>>, nombre: string): string | undefined {
    if (!Object.hasOwn(opciones, nombre)) {
        return undefined;
    }

    return opciones[nombre];
}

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
            const valor = valorDeOpcion(variante.opciones, opcion.nombre);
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
        const valores = producto.opciones.map(opcion => valorDeOpcion(variante.opciones, opcion.nombre));
        if (valores.includes(undefined)) {
            return;
        }

        const combinacion = JSON.stringify(valores);
        if (vistas.has(combinacion)) {
            ctx.addIssue({ code: "custom", message: "otra variante ya tiene esta combinación", path: ["variantes", i, "opciones"] });
        }
        vistas.add(combinacion);
    });
}

function validarVariantes(producto: ProductoConVariantes, ctx: z.RefinementCtx): void {
    validarOpcionesUnicas(producto, ctx);
    validarOpciones(producto, ctx);
    validarCombinacionesUnicas(producto, ctx);
}

function mensajeLongitudMaxima(maximo: number): string {
    return `debe tener como máximo ${maximo} caracteres`;
}

function textoNoVacio(maximo: number) {
    return z.string({ error: MOTIVO_TEXTO_VACIO }).trim()
        .min(1, { error: MOTIVO_TEXTO_VACIO })
        .max(maximo, { error: mensajeLongitudMaxima(maximo), abort: true });
}

function listaDeVariantes<Esquema extends z.ZodType>(esquema: Esquema) {
    return z.array(esquema, { error: "debe ser una lista de variantes" })
        .min(1, { error: "debe contener al menos una variante" })
        .max(MAXIMO_VARIANTES, { error: `debe contener como máximo ${MAXIMO_VARIANTES} variantes`, abort: true });
}

const CamposProducto = z.object({
    id: z.int({ error: MOTIVO_ENTERO_POSITIVO, abort: true }).positive({ error: MOTIVO_ENTERO_POSITIVO }),
    nombre: textoNoVacio(MAXIMO_NOMBRE),
    descripcion: textoNoVacio(MAXIMO_DESCRIPCION).optional(),
    // Si falla el entero, Zod se detiene antes de comprobar si es positivo.
    categoriaId: z.int({ error: MOTIVO_ENTERO_POSITIVO, abort: true })
        .positive({ error: MOTIVO_ENTERO_POSITIVO }),
    opciones: z.array(EsquemaOpcion, { error: "debe ser una lista de opciones" })
        .max(MAXIMO_OPCIONES, { error: `debe contener como máximo ${MAXIMO_OPCIONES} opciones`, abort: true }),
    variantes: listaDeVariantes(EsquemaVariante),
});

export const EsquemaProducto = CamposProducto.superRefine(validarVariantes);

/** Lo que llega de fuera: los ids, del producto y de sus variantes, los pone el sistema (ADR-0006). */
export const EsquemaNuevoProducto = CamposProducto.omit({ id: true })
    .extend({ variantes: listaDeVariantes(EsquemaNuevaVariante) })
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
    return producto.opciones.map(opcion => valorDeOpcion(variante.opciones, opcion.nombre)).join(" / ");
}

export class ProductoNoEncontrado extends Error {
    constructor(mensaje: string) {
        super(mensaje);
        this.name = "ProductoNoEncontrado";
    }
}
