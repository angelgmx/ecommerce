import { describe, it, expect } from "vitest";
import { subtotal, totalConCupon } from "../descuentos.ts";
import { CuponNoValido } from "@openecommerce/promociones";
import type { Carrito } from "@openecommerce/carritos";
import { productoSimple } from "@openecommerce/catalogo/pruebas";

const productos = [
    productoSimple(1, "Camiseta", "camisetas", 1990),
    productoSimple(2, "Gorra", "gorras", 999),
];

describe("subtotal", () => {
    it("suma precio por cantidad de cada línea", () => {
        const carrito: Carrito = [
            { varianteId: 1, cantidad: 2 },
            { varianteId: 2, cantidad: 1 },
        ];

        expect(subtotal(productos, carrito)).toBe(4979);
    });

    it("el carrito vacío vale 0", () => {
        expect(subtotal(productos, [])).toBe(0);
    });

    it("ignora una variante que ya no está en el catálogo", () => {
        const carrito: Carrito = [
            { varianteId: 1, cantidad: 1 },
            { varianteId: 99, cantidad: 3 },
        ];

        expect(subtotal(productos, carrito)).toBe(1990);
    });
});

describe("totalConCupon", () => {
    const dosCamisetas: Carrito = [{ varianteId: 1, cantidad: 2 }];

    it("aplica el cupón al subtotal del carrito", () => {
        expect(totalConCupon(productos, dosCamisetas, "VERANO20")).toBe(3184);
    });

    it("con el carrito vacío el total es 0", () => {
        expect(totalConCupon(productos, [], "AHORRA5")).toBe(0);
    });

    it("rechaza un cupón que no existe", () => {
        expect(() => totalConCupon(productos, dosCamisetas, "GRATIS")).toThrow(CuponNoValido);
    });
});
