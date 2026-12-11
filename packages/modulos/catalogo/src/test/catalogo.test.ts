import { describe, it, expect } from "vitest";
import { buscarPorId, crearProducto, editarProducto, filtrarPorCategoria, listarResumen, ordenarPorPrecio, precioDesde } from "../catalogo.ts";
import { ProductoNoEncontrado, type NuevoProducto, type Producto } from "../producto.ts";
import { ErrorCategoria, type Categoria } from "../categorias.ts";
import { ReferenciasEnMemoria, SkuOcupado } from "../referencias.ts";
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

describe("editarProducto", () => {
    it("cambia solo los campos indicados y lo guarda", () => {
        const repo = new RepositorioEnMemoria([camiseta]);

        const editado = editarProducto(repo, categorias, 1, { nombre: "Camiseta larga" });

        expect(editado).toEqual({ ...camiseta, nombre: "Camiseta larga" });
        expect(repo.buscarPorId(1)).toEqual(editado);
    });

    it("un campo que llega como undefined no borra el valor actual", () => {
        const repo = new RepositorioEnMemoria([camiseta]);

        const editado = editarProducto(repo, categorias, 1, { nombre: undefined });

        expect(editado.nombre).toBe("Camiseta");
    });

    it("no modifica el producto original", () => {
        const repo = new RepositorioEnMemoria([camiseta]);

        editarProducto(repo, categorias, 1, { nombre: "Otra" });

        expect(camiseta.nombre).toBe("Camiseta");
    });

    it("cambia la categoría a otra que existe", () => {
        const repo = new RepositorioEnMemoria([camiseta]);

        expect(editarProducto(repo, categorias, 1, { categoriaId: 4 }).categoriaId).toBe(4);
    });

    it("rechaza una categoría que no existe y no guarda nada", () => {
        const repo = new RepositorioEnMemoria([camiseta]);

        expect(() => editarProducto(repo, categorias, 1, { categoriaId: 99 })).toThrow(ErrorCategoria);
        expect(repo.buscarPorId(1)).toEqual(camiseta);
    });

    it("lanza ProductoNoEncontrado si el id no existe", () => {
        const repo = new RepositorioEnMemoria([camiseta]);

        expect(() => editarProducto(repo, categorias, 99, { nombre: "Otra" })).toThrow(ProductoNoEncontrado);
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

describe("crearProducto", () => {
    const nuevaGorra: NuevoProducto = {
        nombre: "Gorra",
        categoriaId: 4,
        opciones: [{ nombre: "Color", valores: ["Negro", "Rojo"] }],
        variantes: [
            { sku: "GOR-NEG", precio: 1500, opciones: { Color: "Negro" } },
            { sku: "GOR-ROJ", precio: 1500, opciones: { Color: "Rojo" } },
        ],
    };

    function preparar() {
        const productos = new RepositorioEnMemoria([camiseta]);
        const referencias = new ReferenciasEnMemoria([
            { varianteId: 1, productoId: 1, sku: "CAM-L", producto: "Camiseta", variante: "L" },
            { varianteId: 2, productoId: 1, sku: "CAM-S", producto: "Camiseta", variante: "S" },
            { varianteId: 7, productoId: 5, sku: "VIEJO", producto: "Retirado", variante: "" },
        ]);
        return { productos, referencias };
    }

    it("lo guarda con ids que no han usado ni los productos retirados", () => {
        const { productos, referencias } = preparar();

        const gorra = crearProducto(productos, categorias, referencias, nuevaGorra);

        expect(gorra.id).toBe(6);
        expect(gorra.variantes.map(v => v.id)).toEqual([8, 9]);
        expect(productos.buscarPorId(6)).toEqual(gorra);
    });

    it("anota la referencia de cada variante", () => {
        const { productos, referencias } = preparar();

        crearProducto(productos, categorias, referencias, nuevaGorra);

        expect(referencias.buscar(9)).toEqual({ varianteId: 9, productoId: 6, sku: "GOR-ROJ", producto: "Gorra", variante: "Rojo" });
    });

    it("rechaza una categoría que no existe", () => {
        const { productos, referencias } = preparar();

        expect(() => crearProducto(productos, categorias, referencias, { ...nuevaGorra, categoriaId: 99 })).toThrow(ErrorCategoria);
    });

    it("rechaza un SKU que usó una variante retirada y dice cuál", () => {
        const { productos, referencias } = preparar();
        const conSkuViejo = { ...nuevaGorra, variantes: [{ ...nuevaGorra.variantes[0]!, sku: "VIEJO" }] };

        expect(() => crearProducto(productos, categorias, referencias, conSkuViejo)).toThrow(new SkuOcupado("VIEJO"));
        expect(productos.todos()).toHaveLength(1);
    });

    it("rechaza dos variantes del mismo producto con el mismo SKU", () => {
        const { productos, referencias } = preparar();
        const repetido = { ...nuevaGorra, variantes: [nuevaGorra.variantes[0]!, { ...nuevaGorra.variantes[1]!, sku: "GOR-NEG" }] };

        expect(() => crearProducto(productos, categorias, referencias, repetido)).toThrow(SkuOcupado);
    });
});
