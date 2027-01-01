import { describe, it, expect } from "vitest";
import { crearProducto } from "../crear-producto.ts";
import { ErrorCategoria, type Categoria } from "../categorias.ts";
import { ReferenciasEnMemoria, SkuOcupado } from "../referencias.ts";
import { type NuevoProducto, type Producto } from "../producto.ts";
import { RepositorioEnMemoria } from "@openecommerce/compartido";

const categorias: Categoria[] = [
    { id: 1, nombre: "Ropa" },
    { id: 2, nombre: "Camisetas", madreId: 1 },
    { id: 3, nombre: "Sudaderas", madreId: 1 },
    { id: 4, nombre: "Gorras" },
];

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
