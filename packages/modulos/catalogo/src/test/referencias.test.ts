import { describe, it, expect } from "vitest";
import { ReferenciasEnMemoria, referenciasDe, SkuOcupado, type Referencia } from "../referencias.ts";
import type { Producto } from "../producto.ts";

const camisetaM: Referencia = { varianteId: 1, productoId: 1, sku: "CAM-M", producto: "Camiseta", variante: "M" };

describe("ReferenciasEnMemoria", () => {
    it("busca una referencia por variante y por SKU", () => {
        const referencias = new ReferenciasEnMemoria([camisetaM]);

        expect(referencias.buscar(1)).toEqual(camisetaM);
        expect(referencias.buscarPorSku("CAM-M")).toEqual(camisetaM);
        expect(referencias.buscar(2)).toBeUndefined();
    });

    it("rechaza un SKU que ya tiene referencia", () => {
        const referencias = new ReferenciasEnMemoria([camisetaM]);

        expect(() => referencias.anotar({ ...camisetaM, varianteId: 2 })).toThrow(SkuOcupado);
    });

    it("no sustituye la referencia de una variante: nunca se edita", () => {
        const referencias = new ReferenciasEnMemoria([camisetaM]);

        expect(() => referencias.anotar({ ...camisetaM, sku: "OTRO" })).toThrow(/ya tiene referencia/);
        expect(referencias.buscar(1)).toEqual(camisetaM);
    });
});

describe("referenciasDe", () => {
    it("copia id, producto, SKU y la descripción de cada variante", () => {
        const sudadera: Producto = {
            id: 4,
            nombre: "Sudadera",
            categoriaId: 1,
            opciones: [{ nombre: "Talla", valores: ["S", "M"] }],
            variantes: [
                { id: 7, sku: "SUD-S", precio: 3990, opciones: { Talla: "S" } },
                { id: 8, sku: "SUD-M", precio: 3990, opciones: { Talla: "M" } },
            ],
        };

        expect(referenciasDe(sudadera)).toEqual([
            { varianteId: 7, productoId: 4, sku: "SUD-S", producto: "Sudadera", variante: "S" },
            { varianteId: 8, productoId: 4, sku: "SUD-M", producto: "Sudadera", variante: "M" },
        ]);
    });
});
