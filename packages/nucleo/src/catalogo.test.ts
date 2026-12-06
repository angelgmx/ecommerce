import { describe, it, expect } from "vitest";
import { buscarPorId, editarProducto, filtrarPorCategoria, listarResumen, ordenarPorPrecio, precioDesde } from "./catalogo.ts";
import { ProductoNoEncontrado, type Producto } from "./producto.ts";
import { RepositorioEnMemoria } from "./repositorio.ts";

/** Producto sin opciones, con una sola variante: lo justo para las consultas del catálogo. */
function simple(id: number, nombre: string, categoria: Producto["categoria"], precio: number): Producto {
    return { id, nombre, categoria, opciones: [], variantes: [{ id, sku: `SKU-${id}`, precio, opciones: {} }] };
}

const productos: Producto[] = [
    simple(1, "Camiseta", "camisetas", 1990),
    simple(2, "Sudadera", "sudaderas", 3990),
    simple(3, "Camiseta básica", "camisetas", 1290),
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
        const camisetas = filtrarPorCategoria(productos, "camisetas");

        expect(camisetas.map(p => p.id)).toEqual([1, 3]);
    });

    it("devuelve una lista vacía si no hay productos de esa categoría", () => {
        expect(filtrarPorCategoria(productos, "gorras")).toEqual([]);
    });
});

describe("ordenarPorPrecio", () => {
    it("ordena de más barato a más caro", () => {
        const ordenados = ordenarPorPrecio(productos);

        expect(ordenados.map(precioDesde)).toEqual([1290, 1990, 3990]);
    });

    it("no modifica el catálogo original", () => {
        const ordenados = ordenarPorPrecio(productos);

        expect(ordenados).not.toBe(productos);
        expect(productos.map(p => p.id)).toEqual([1, 2, 3]);
    });

    it("con el catálogo vacío devuelve una lista vacía", () => {
        expect(ordenarPorPrecio([])).toEqual([]);
    });
});

const camiseta: Producto = {
    id: 1,
    nombre: "Camiseta",
    categoria: "camisetas",
    opciones: [{ nombre: "Talla", valores: ["S", "L"] }],
    variantes: [
        { id: 1, sku: "CAM-L", precio: 2190, opciones: { Talla: "L" } },
        { id: 2, sku: "CAM-S", precio: 1990, opciones: { Talla: "S" } },
    ],
};
const gorra: Producto = {
    id: 2,
    nombre: "Gorra",
    categoria: "gorras",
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

describe("editarProducto", () => {
    it("cambia solo los campos indicados y lo guarda", () => {
        const repo = new RepositorioEnMemoria([camiseta]);

        const editado = editarProducto(repo, 1, { nombre: "Camiseta larga" });

        expect(editado).toEqual({ ...camiseta, nombre: "Camiseta larga" });
        expect(repo.buscarPorId(1)).toEqual(editado);
    });

    it("un campo que llega como undefined no borra el valor actual", () => {
        const repo = new RepositorioEnMemoria([camiseta]);

        const editado = editarProducto(repo, 1, { nombre: undefined });

        expect(editado.nombre).toBe("Camiseta");
    });

    it("no modifica el producto original", () => {
        const repo = new RepositorioEnMemoria([camiseta]);

        editarProducto(repo, 1, { nombre: "Otra" });

        expect(camiseta.nombre).toBe("Camiseta");
    });

    it("lanza ProductoNoEncontrado si el id no existe", () => {
        const repo = new RepositorioEnMemoria([camiseta]);

        expect(() => editarProducto(repo, 99, { nombre: "Otra" })).toThrow(ProductoNoEncontrado);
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
