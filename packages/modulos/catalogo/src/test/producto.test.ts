import { describe, it, expect } from "vitest";
import { describirVariante, EsquemaEdicionProducto, EsquemaNuevoProducto, type Producto } from "../producto.ts";

const camiseta = {
    nombre: "Camiseta",
    categoriaId: 2,
    opciones: [
        { nombre: "Talla", valores: ["S", "M"] },
        { nombre: "Color", valores: ["Negro"] },
    ],
};

function errores(variantes: { sku: string; precio: number; opciones: Record<string, string> }[]): string[] {
    const resultado = EsquemaNuevoProducto.safeParse({ ...camiseta, variantes });
    return resultado.success ? [] : resultado.error.issues.map(issue => `${issue.path.join(".")}: ${issue.message}`);
}

describe("EsquemaNuevoProducto", () => {
    it("acepta variantes con un valor del menú para cada opción, en cualquier orden", () => {
        expect(errores([
            { sku: "CAM-S", precio: 1990, opciones: { Talla: "S", Color: "Negro" } },
            { sku: "CAM-M", precio: 1990, opciones: { Color: "Negro", Talla: "M" } },
        ])).toEqual([]);
    });

    it("pasa el SKU a mayúsculas y le quita los espacios de los bordes", () => {
        const resultado = EsquemaNuevoProducto.parse({
            ...camiseta,
            variantes: [{ sku: " cam-s ", precio: 1990, opciones: { Talla: "S", Color: "Negro" } }],
        });

        expect(resultado.variantes[0]?.sku).toBe("CAM-S");
    });

    it("acepta un producto sin opciones con una sola variante", () => {
        const resultado = EsquemaNuevoProducto.safeParse({
            nombre: "Póster",
            categoriaId: 4,
            opciones: [],
            variantes: [{ sku: "POS", precio: 1500, opciones: {} }],
        });

        expect(resultado.success).toBe(true);
    });

    it("rechaza un valor que no está en la opción", () => {
        expect(errores([{ sku: "CAM-XL", precio: 1990, opciones: { Talla: "XL", Color: "Negro" } }]))
            .toEqual(["variantes.0.opciones: XL no es un valor de Talla"]);
    });

    it("rechaza una opción que el producto no tiene", () => {
        expect(errores([{ sku: "CAM-S", precio: 1990, opciones: { Talla: "S", Color: "Negro", Manga: "Larga" } }]))
            .toEqual(["variantes.0.opciones: el producto no tiene la opción Manga"]);
    });

    it("rechaza una variante a la que le falta una opción", () => {
        expect(errores([{ sku: "CAM-S", precio: 1990, opciones: { Talla: "S" } }]))
            .toEqual(["variantes.0.opciones: falta un valor para Color"]);
    });

    it("rechaza dos variantes con la misma combinación aunque cambie el orden", () => {
        expect(errores([
            { sku: "CAM-S", precio: 1990, opciones: { Talla: "S", Color: "Negro" } },
            { sku: "CAM-S2", precio: 1990, opciones: { Color: "Negro", Talla: "S" } },
        ])).toEqual(["variantes.1.opciones: otra variante ya tiene esta combinación"]);
    });

    it("rechaza un nombre de solo espacios", () => {
        const resultado = EsquemaNuevoProducto.safeParse({
            ...camiseta,
            nombre: "   ",
            variantes: [{ sku: "CAM-S", precio: 1990, opciones: { Talla: "S", Color: "Negro" } }],
        });

        expect(resultado.success).toBe(false);
    });

    it("guarda el nombre recortado de los espacios de los bordes", () => {
        const resultado = EsquemaNuevoProducto.parse({
            ...camiseta,
            nombre: "  Camiseta  ",
            variantes: [{ sku: "CAM-S", precio: 1990, opciones: { Talla: "S", Color: "Negro" } }],
        });

        expect(resultado.nombre).toBe("Camiseta");
    });
});

describe("EsquemaEdicionProducto", () => {
    it("acepta un solo campo", () => {
        expect(EsquemaEdicionProducto.safeParse({ nombre: "Camiseta larga" }).success).toBe(true);
    });

    it("rechaza un nombre de solo espacios", () => {
        expect(EsquemaEdicionProducto.safeParse({ nombre: "   " }).success).toBe(false);
    });

    it("descarta id, opciones, variantes y los campos desconocidos", () => {
        const resultado = EsquemaEdicionProducto.parse({
            nombre: "Camiseta larga",
            id: 9,
            opciones: [{ nombre: "Color", valores: ["Negro"] }],
            variantes: [{ sku: "CAM-S", precio: 1990, opciones: { Color: "Negro" } }],
            color: "rojo",
        });

        expect(resultado).toEqual({ nombre: "Camiseta larga" });
    });

    it("rechaza un categoriaId que no es un entero positivo", () => {
        for (const categoriaId of [0, -1, 1.5]) {
            expect(EsquemaEdicionProducto.safeParse({ categoriaId }).success).toBe(false);
        }
    });

    it("acepta descripcion null para borrarla", () => {
        const resultado = EsquemaEdicionProducto.safeParse({ descripcion: null });

        expect(resultado.success).toBe(true);
        expect(resultado.data).toEqual({ descripcion: null });
    });

    it("acepta una descripcion de texto", () => {
        expect(EsquemaEdicionProducto.safeParse({ descripcion: "Algodón orgánico" }).success).toBe(true);
    });
});

describe("EsquemaNuevoProducto con descripcion", () => {
    it("rechaza descripcion null, porque al crear no hay nada que borrar", () => {
        const resultado = EsquemaNuevoProducto.safeParse({
            ...camiseta,
            descripcion: null,
            variantes: [{ sku: "CAM-S", precio: 1990, opciones: { Talla: "S", Color: "Negro" } }],
        });

        expect(resultado.success).toBe(false);
    });
});

describe("describirVariante", () => {
    it("une los valores en el orden de las opciones del producto", () => {
        const producto: Producto = {
            id: 1,
            ...camiseta,
            categoriaId: 2,
            variantes: [{ id: 1, sku: "CAM-S", precio: 1990, opciones: { Color: "Negro", Talla: "S" } }],
        };

        expect(describirVariante(producto, producto.variantes[0]!)).toBe("S / Negro");
    });
});
