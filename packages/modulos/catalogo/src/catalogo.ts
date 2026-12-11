/**
 * Catálogo de la tienda: consultas sobre los productos y datos de ejemplo.
 * Los productos de verdad viven en un Repositorio<Producto>; `catalogo` solo sirve para arrancar con algo.
 * Las funciones reciben los productos por parámetro y nunca los modifican.
 */

import { ProductoNoEncontrado, type NuevoProducto, type Producto, type Variante } from "./producto.ts";
import { exigirCategoria, idsDeLaRama, type Categoria } from "./categorias.ts";
import { referenciasDe, SkuOcupado, type Referencias } from "./referencias.ts";
import type { Repositorio } from "@openecommerce/compartido";

/** Árbol de ejemplo: Ropa (Camisetas, Sudaderas, Pantalones), Calzado (Zapatillas) y Accesorios (Gorras). */
export const categoriasDeEjemplo: Categoria[] = [
    { id: 1, nombre: "Ropa" },
    { id: 2, nombre: "Camisetas", madreId: 1 },
    { id: 3, nombre: "Sudaderas", madreId: 1 },
    { id: 4, nombre: "Pantalones", madreId: 1 },
    { id: 5, nombre: "Calzado" },
    { id: 6, nombre: "Zapatillas", madreId: 5 },
    { id: 7, nombre: "Accesorios" },
    { id: 8, nombre: "Gorras", madreId: 7 },
];

/** Datos de ejemplo: con ellos arranca el repositorio en memoria y, en la fase 3, el seed de la base de datos. */
export const catalogo: Producto[] = [
    {
        id: 1,
        nombre: "Camiseta",
        categoriaId: 2,
        opciones: [{ nombre: "Talla", valores: ["S", "M", "L"] }],
        variantes: [
            { id: 1, sku: "CAM-S", precio: 1990, opciones: { Talla: "S" } },
            { id: 2, sku: "CAM-M", precio: 1990, opciones: { Talla: "M" } },
            { id: 3, sku: "CAM-L", precio: 1990, opciones: { Talla: "L" } },
        ],
    },
    {
        id: 2,
        nombre: "Sudadera",
        categoriaId: 3,
        opciones: [],
        variantes: [{ id: 4, sku: "SUD", precio: 3990, opciones: {} }],
    },
    {
        id: 3,
        nombre: "Vaqueros",
        categoriaId: 4,
        opciones: [{ nombre: "Talla", valores: ["40", "42"] }],
        variantes: [
            { id: 5, sku: "VAQ-40", precio: 4990, opciones: { Talla: "40" } },
            { id: 6, sku: "VAQ-42", precio: 4990, opciones: { Talla: "42" } },
        ],
    },
    {
        id: 4,
        nombre: "Zapatillas",
        categoriaId: 6,
        opciones: [{ nombre: "Talla", valores: ["42", "43"] }],
        variantes: [
            { id: 7, sku: "ZAP-42", precio: 5990, opciones: { Talla: "42" } },
            { id: 8, sku: "ZAP-43", precio: 5990, opciones: { Talla: "43" } },
        ],
    },
    {
        id: 5,
        nombre: "Camiseta básica",
        categoriaId: 2,
        opciones: [],
        variantes: [{ id: 9, sku: "CAM-BAS", precio: 1290, opciones: {} }],
    },
];

/** El precio de la variante más barata, en céntimos: el «desde» que se enseña en los listados. */
export function precioDesde(producto: Producto): number {
    return Math.min(...producto.variantes.map(variante => variante.precio));
}

/** Devuelve el producto con ese id, o `undefined` si no existe. */
export function buscarPorId(catalogo: Producto[], id: number): Producto | undefined {
    return catalogo.find(p => p.id === id);
}

/** Devuelve la variante con ese id junto a su producto, o `undefined` si no existe. */
export function buscarVariante(catalogo: Producto[], varianteId: number): { producto: Producto; variante: Variante } | undefined {
    for (const producto of catalogo) {
        const variante = producto.variantes.find(v => v.id === varianteId);
        if (variante !== undefined) {
            return { producto, variante };
        }
    }
    return undefined;
}

/** Los productos de una categoría y de todas las que tiene debajo: «Ropa» incluye las camisetas. */
export function filtrarPorCategoria(catalogo: readonly Producto[], categorias: readonly Categoria[], categoriaId: number): Producto[] {
    const rama = idsDeLaRama(categorias, categoriaId);
    return catalogo.filter(p => rama.includes(p.categoriaId));
}

/** Devuelve una copia ordenada por precio desde, de más barato a más caro, sin tocar el original. */
export function ordenarPorPrecio(catalogo: Producto[]): Producto[] {
    return catalogo.toSorted((a, b) => precioDesde(a) - precioDesde(b));
}

/** Lo que se puede editar de la ficha. Las opciones y las variantes se editan aparte. */
type EdicionProducto = Partial<Pick<NuevoProducto, "nombre" | "descripcion" | "categoriaId">>;

type ResumenProducto = {
    id: number;
    nombre: string;
    precioDesde: number;
};

/**
 * Devuelve un producto nuevo con los cambios aplicados y lo guarda.
 * Un campo que llega como undefined no borra el valor actual.
 * Lanza ProductoNoEncontrado si el id no existe y ErrorCategoria si la categoría nueva no existe.
 */
export function editarProducto(repo: Repositorio<Producto>, categorias: readonly Categoria[], id: number, cambios: EdicionProducto): Producto {
    const producto = repo.buscarPorId(id);
    if (producto === undefined) {
        throw new ProductoNoEncontrado(`El producto ${id} no ha sido encontrado`);
    }
    if (cambios.categoriaId !== undefined) {
        exigirCategoria(categorias, cambios.categoriaId);
    }

    const productoEditado: Producto = {
        ...producto,
        nombre: cambios.nombre ?? producto.nombre,
        descripcion: cambios.descripcion ?? producto.descripcion,
        categoriaId: cambios.categoriaId ?? producto.categoriaId,
    };
    repo.guardar(productoEditado);
    return productoEditado;
}

/** Lista todos los productos con su id, su nombre y el precio desde el que se venden. */
export function listarResumen(repo: Repositorio<Producto>): ResumenProducto[] {
    return repo.todos().map(producto => ({
        id: producto.id,
        nombre: producto.nombre,
        precioDesde: precioDesde(producto),
    }));
}

/**
 * Da de alta un producto ya validado: le pone ids nuevos, lo guarda y anota la referencia de cada variante.
 * Los ids salen de las referencias, que guardan también los de lo retirado: nunca se reutilizan (ADR-0011).
 * Lanza ErrorCategoria si la categoría no existe y SkuOcupado si un SKU ya se usó, aunque sea en lo retirado.
 */
export function crearProducto(
    productos: Repositorio<Producto>,
    categorias: readonly Categoria[],
    referencias: Referencias,
    nuevo: NuevoProducto,
): Producto {
    exigirCategoria(categorias, nuevo.categoriaId);

    const skus = new Set<string>();
    for (const { sku } of nuevo.variantes) {
        if (skus.has(sku) || referencias.buscarPorSku(sku) !== undefined) {
            throw new SkuOcupado(sku);
        }
        skus.add(sku);
    }

    const anotadas = referencias.todas();
    const productoId = Math.max(0, ...productos.todos().map(p => p.id), ...anotadas.map(r => r.productoId)) + 1;
    const primeraVariante = Math.max(0, ...anotadas.map(r => r.varianteId)) + 1;

    const producto: Producto = {
        ...nuevo,
        id: productoId,
        variantes: nuevo.variantes.map((variante, i) => ({ ...variante, id: primeraVariante + i })),
    };
    productos.guardar(producto);
    for (const referencia of referenciasDe(producto)) {
        referencias.anotar(referencia);
    }
    return producto;
}
