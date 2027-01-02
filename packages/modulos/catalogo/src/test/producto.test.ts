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

/** Ruta y motivo de cada fallo de un producto completo, como «nombre: debe tener como máximo 200 caracteres». */
function motivosDeProducto(datos: unknown): string[] {
    const resultado = EsquemaNuevoProducto.safeParse(datos);
    return resultado.success ? [] : resultado.error.issues.map(issue => `${issue.path.join(".")}: ${issue.message}`);
}

/** Igual que motivosDeProducto, pero para la edición de un producto. */
function motivosDeEdicion(datos: unknown): string[] {
    const resultado = EsquemaEdicionProducto.safeParse(datos);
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

describe("EsquemaNuevoProducto con opciones y valores repetidos", () => {
    it("rechaza dos opciones con el mismo nombre", () => {
        expect(motivosDeProducto({
            ...camiseta,
            opciones: [
                { nombre: "Talla", valores: ["S", "M"] },
                { nombre: "Talla", valores: ["S", "M"] },
            ],
            variantes: [{ sku: "CAM-S", precio: 1990, opciones: { Talla: "S" } }],
        })).toEqual(["opciones.1.nombre: la opción Talla está repetida"]);
    });

    it("rechaza dos opciones con el mismo nombre aunque difieran en espacios de los bordes", () => {
        expect(motivosDeProducto({
            ...camiseta,
            opciones: [
                { nombre: "Talla", valores: ["S", "M"] },
                { nombre: " Talla ", valores: ["S", "M"] },
            ],
            variantes: [{ sku: "CAM-S", precio: 1990, opciones: { Talla: "S" } }],
        })).toEqual(["opciones.1.nombre: la opción Talla está repetida"]);
    });

    it("rechaza un valor repetido dentro de una opción", () => {
        expect(motivosDeProducto({
            ...camiseta,
            opciones: [
                { nombre: "Talla", valores: ["S", "M", "S"] },
                { nombre: "Color", valores: ["Negro"] },
            ],
            variantes: [{ sku: "CAM-S", precio: 1990, opciones: { Talla: "S", Color: "Negro" } }],
        })).toEqual(["opciones.0.valores.2: el valor S está repetido en la opción Talla"]);
    });

    it("acepta el mismo valor en dos opciones distintas", () => {
        expect(motivosDeProducto({
            ...camiseta,
            opciones: [
                { nombre: "Talla", valores: ["S", "M"] },
                { nombre: "Color", valores: ["S"] },
            ],
            variantes: [{ sku: "CAM-S", precio: 1990, opciones: { Talla: "S", Color: "S" } }],
        })).toEqual([]);
    });
});

describe("EsquemaNuevoProducto en sus límites", () => {
    const variantes = [{ sku: "CAM-S", precio: 1990, opciones: { Talla: "S", Color: "Negro" } }];

    it("acepta un nombre de 200 caracteres", () => {
        expect(motivosDeProducto({ ...camiseta, nombre: "a".repeat(200), variantes })).toEqual([]);
    });

    it("rechaza un nombre de 201 caracteres", () => {
        expect(motivosDeProducto({ ...camiseta, nombre: "a".repeat(201), variantes }))
            .toEqual(["nombre: debe tener como máximo 200 caracteres"]);
    });

    it("acepta una descripción de 5000 caracteres", () => {
        expect(motivosDeProducto({ ...camiseta, descripcion: "a".repeat(5000), variantes })).toEqual([]);
    });

    it("rechaza una descripción de 5001 caracteres", () => {
        expect(motivosDeProducto({ ...camiseta, descripcion: "a".repeat(5001), variantes }))
            .toEqual(["descripcion: debe tener como máximo 5000 caracteres"]);
    });

    it("acepta un nombre de opción de 50 caracteres", () => {
        const nombre = "n".repeat(50);

        expect(motivosDeProducto({
            ...camiseta,
            opciones: [{ nombre, valores: ["S"] }],
            variantes: [{ sku: "CAM-S", precio: 1990, opciones: { [nombre]: "S" } }],
        })).toEqual([]);
    });

    it("rechaza un nombre de opción de 51 caracteres", () => {
        const nombre = "n".repeat(51);

        expect(motivosDeProducto({
            ...camiseta,
            opciones: [{ nombre, valores: ["S"] }],
            variantes: [{ sku: "CAM-S", precio: 1990, opciones: { [nombre]: "S" } }],
        })).toContain("opciones.0.nombre: debe tener como máximo 50 caracteres");
    });

    it("acepta un valor de opción de 50 caracteres", () => {
        expect(motivosDeProducto({
            ...camiseta,
            opciones: [{ nombre: "Talla", valores: ["S", "x".repeat(50)] }],
            variantes: [{ sku: "CAM-S", precio: 1990, opciones: { Talla: "S" } }],
        })).toEqual([]);
    });

    it("rechaza un valor de opción de 51 caracteres", () => {
        expect(motivosDeProducto({
            ...camiseta,
            opciones: [{ nombre: "Talla", valores: ["S", "x".repeat(51)] }],
            variantes: [{ sku: "CAM-S", precio: 1990, opciones: { Talla: "S" } }],
        })).toEqual(["opciones.0.valores.1: debe tener como máximo 50 caracteres"]);
    });

    it("acepta 100 valores en una opción", () => {
        const valores = Array.from({ length: 100 }, (_, i) => `V${i + 1}`);

        expect(motivosDeProducto({
            ...camiseta,
            opciones: [{ nombre: "Talla", valores }],
            variantes: [{ sku: "CAM-V1", precio: 1990, opciones: { Talla: "V1" } }],
        })).toEqual([]);
    });

    it("rechaza 101 valores en una opción", () => {
        const valores = Array.from({ length: 101 }, (_, i) => `V${i + 1}`);

        expect(motivosDeProducto({
            ...camiseta,
            opciones: [{ nombre: "Talla", valores }],
            variantes: [{ sku: "CAM-V1", precio: 1990, opciones: { Talla: "V1" } }],
        })).toEqual(["opciones.0.valores: debe contener como máximo 100 valores"]);
    });

    it("acepta un precio de 100.000.000 céntimos", () => {
        expect(motivosDeProducto({
            ...camiseta,
            variantes: [{ sku: "CAM-S", precio: 100_000_000, opciones: { Talla: "S", Color: "Negro" } }],
        })).toEqual([]);
    });

    it("rechaza un precio de 100.000.001 céntimos", () => {
        expect(motivosDeProducto({
            ...camiseta,
            variantes: [{ sku: "CAM-S", precio: 100_000_001, opciones: { Talla: "S", Color: "Negro" } }],
        })).toEqual(["variantes.0.precio: debe ser como máximo 100000000 céntimos"]);
    });
});

describe("EsquemaNuevoProducto con una opción llamada toString", () => {
    const bolsa = { nombre: "Bolsa", categoriaId: 4, opciones: [{ nombre: "toString", valores: ["Sí"] }] };

    it("rechaza una variante sin valor para toString", () => {
        expect(motivosDeProducto({
            ...bolsa,
            variantes: [{ sku: "BOL", precio: 1500, opciones: {} }],
        })).toEqual(["variantes.0.opciones: falta un valor para toString"]);
    });

    it("acepta una variante con su valor para toString", () => {
        expect(motivosDeProducto({
            ...bolsa,
            variantes: [{ sku: "BOL", precio: 1500, opciones: { toString: "Sí" } }],
        })).toEqual([]);
    });
});

describe("EsquemaEdicionProducto en sus límites", () => {
    it("acepta un nombre de 200 caracteres", () => {
        expect(motivosDeEdicion({ nombre: "a".repeat(200) })).toEqual([]);
    });

    it("rechaza un nombre de 201 caracteres", () => {
        expect(motivosDeEdicion({ nombre: "a".repeat(201) }))
            .toEqual(["nombre: debe tener como máximo 200 caracteres"]);
    });

    it("acepta una descripción de 5000 caracteres", () => {
        expect(motivosDeEdicion({ descripcion: "a".repeat(5000) })).toEqual([]);
    });

    it("rechaza una descripción de 5001 caracteres", () => {
        expect(motivosDeEdicion({ descripcion: "a".repeat(5001) }))
            .toEqual(["descripcion: debe tener como máximo 5000 caracteres"]);
    });
});
