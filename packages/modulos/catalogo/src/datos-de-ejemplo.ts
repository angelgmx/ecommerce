/** Datos de ejemplo para arrancar el catálogo y sus categorías. */

import type { Producto } from "./producto.ts";
import type { Categoria } from "./categorias.ts";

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

/**
 * Datos de ejemplo: con ellos arranca el repositorio en memoria y, en la fase 3, el seed de la base de datos.
 * Los productos de verdad viven en un Repositorio<Producto>; `catalogo` solo sirve para arrancar con algo.
 */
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
