/**
 * Catálogo de la tienda: consultas sobre los productos y datos de ejemplo.
 * Los productos de verdad viven en un Repositorio<Producto>; `catalogo` solo sirve para arrancar con algo.
 * Las funciones reciben los productos por parámetro y nunca los modifican.
 */

import { ProductoNoEncontrado, type Categoria, type NuevoProducto, type Producto, type Variante } from "./producto.ts";
import type { Repositorio } from "@openecommerce/compartido";

/** Datos de ejemplo: con ellos arranca el repositorio en memoria y, en la fase 3, el seed de la base de datos. */
export const catalogo: Producto[] = [
    {
        id: 1,
        nombre: "Camiseta",
        categoria: "camisetas",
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
        categoria: "sudaderas",
        opciones: [],
        variantes: [{ id: 4, sku: "SUD", precio: 3990, opciones: {} }],
    },
    {
        id: 3,
        nombre: "Vaqueros",
        categoria: "pantalones",
        opciones: [{ nombre: "Talla", valores: ["40", "42"] }],
        variantes: [
            { id: 5, sku: "VAQ-40", precio: 4990, opciones: { Talla: "40" } },
            { id: 6, sku: "VAQ-42", precio: 4990, opciones: { Talla: "42" } },
        ],
    },
    {
        id: 4,
        nombre: "Zapatillas",
        categoria: "zapatillas",
        opciones: [{ nombre: "Talla", valores: ["42", "43"] }],
        variantes: [
            { id: 7, sku: "ZAP-42", precio: 5990, opciones: { Talla: "42" } },
            { id: 8, sku: "ZAP-43", precio: 5990, opciones: { Talla: "43" } },
        ],
    },
    {
        id: 5,
        nombre: "Camiseta básica",
        categoria: "camisetas",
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

/** Devuelve los productos de una categoría; lista vacía si no hay ninguno. */
export function filtrarPorCategoria(catalogo: Producto[], categoria: Categoria): Producto[] {
    return catalogo.filter(p => p.categoria === categoria);
}

/** Devuelve una copia ordenada por precio desde, de más barato a más caro, sin tocar el original. */
export function ordenarPorPrecio(catalogo: Producto[]): Producto[] {
    return catalogo.toSorted((a, b) => precioDesde(a) - precioDesde(b));
}

/** Lo que se puede editar de la ficha. Las opciones y las variantes se editan aparte. */
type EdicionProducto = Partial<Pick<NuevoProducto, "nombre" | "descripcion" | "categoria">>;

type ResumenProducto = {
    id: number;
    nombre: string;
    precioDesde: number;
};

/**
 * Devuelve un producto nuevo con los cambios aplicados y lo guarda.
 * Un campo que llega como undefined no borra el valor actual.
 * Lanza ProductoNoEncontrado si el id no existe.
 */
export function editarProducto(repo: Repositorio<Producto>, id: number, cambios: EdicionProducto): Producto {
    const producto = repo.buscarPorId(id);
    if (producto === undefined) {
        throw new ProductoNoEncontrado(`El producto ${id} no ha sido encontrado`);
    }

    const productoEditado: Producto = {
        ...producto,
        nombre: cambios.nombre ?? producto.nombre,
        descripcion: cambios.descripcion ?? producto.descripcion,
        categoria: cambios.categoria ?? producto.categoria,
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
