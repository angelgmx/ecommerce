import { describe, it, expect } from "vitest";
import { buscarPorId, filtrarPorCategoria, listarResumen, precioDesde } from "../catalogo.ts";
import { type Producto } from "../producto.ts";
import { type Categoria } from "../categorias.ts";
import { RepositorioEnMemoria } from "@openecommerce/compartido";
import { productoSimple } from "../pruebas.ts";

const categorias: Categoria[] = [
    { id: 1, nombre: "Ropa" },
    { id: 2, nombre: "Camisetas", madreId: 1 },
    { id: 3, nombre: "Sudaderas", madreId: 1 },
    { id: 4, nombre: "Gorras" },
];

const productos: Producto[] = [
    productoSimple(1, "Camiseta", 1990, 2),
    productoSimple(2, "Sudadera", 3990, 3),
    productoSimple(3, "Camiseta básica", 1290, 2),
];

describe("buscarPorId", () => {
    it("devuelve el producto con ese id", () => {
        const producto = buscarPorId(productos, 2);

        expect(producto?.nombre).toBe("Sudadera");
    });

    it("devuelve undefined si el id no existe", () => {
        expect(buscarPorId(productos, 99)).toBeUndefined();
    });

    it("devuelve undefined con el catálogo vacío", () => {
        expect(buscarPorId([], 1)).toBeUndefined();
    });
});

describe("filtrarPorCategoria", () => {
    it("devuelve solo los productos de esa categoría", () => {
        const camisetas = filtrarPorCategoria(productos, categorias, 2);

        expect(camisetas.map(p => p.id)).toEqual([1, 3]);
    });

    it("incluye los productos de las subcategorías", () => {
        const ropa = filtrarPorCategoria(productos, categorias, 1);

        expect(ropa.map(p => p.id)).toEqual([1, 2, 3]);
    });

    it("devuelve una lista vacía si no hay productos de esa categoría", () => {
        expect(filtrarPorCategoria(productos, categorias, 4)).toEqual([]);
    });
});

const camiseta: Producto = {
    id: 1,
    nombre: "Camiseta",
    categoriaId: 2,
    opciones: [{ nombre: "Talla", valores: ["S", "L"] }],
    variantes: [
        { id: 1, sku: "CAM-L", precio: 2190, opciones: { Talla: "L" } },
        { id: 2, sku: "CAM-S", precio: 1990, opciones: { Talla: "S" } },
    ],
};
const gorra: Producto = {
    id: 2,
    nombre: "Gorra",
    categoriaId: 4,
    opciones: [],
    variantes: [{ id: 3, sku: "GOR", precio: 999, opciones: {} }],
};

describe("precioDesde", () => {
    it("es el precio de la variante más barata", () => {
        expect(precioDesde(camiseta)).toBe(1990);
    });

    it("con una sola variante es su precio", () => {
        expect(precioDesde(gorra)).toBe(999);
    });
});

describe("listarResumen", () => {
    it("devuelve id, nombre y el precio de la variante más barata", () => {
        const repo = new RepositorioEnMemoria([camiseta, gorra]);

        expect(listarResumen(repo)).toEqual([
            { id: 1, nombre: "Camiseta", precioDesde: 1990 },
            { id: 2, nombre: "Gorra", precioDesde: 999 },
        ]);
    });
});
