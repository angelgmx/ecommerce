import { describe, it, expect } from "vitest";
import { anadirSeguro, cambiarCantidadSeguro, ErrorCarrito } from "../carrito-seguro.ts";
import type { Carrito } from "@openecommerce/carritos";
import { productoSimple } from "@openecommerce/catalogo/pruebas";
import { inventarioCon } from "./ayudas-de-prueba.ts";

const productos = [
    productoSimple(1, "Camiseta", "camisetas", 1990),
    productoSimple(2, "Zapatillas", "zapatillas", 5990),
];
const inventario = inventarioCon({ 1: 10, 2: 3 });

describe("anadirSeguro", () => {
    it("añade si la cantidad es válida, la variante existe y hay stock", () => {
        const nuevo = anadirSeguro(productos, inventario, [], 1, 2);

        expect(nuevo).toEqual([{ varianteId: 1, cantidad: 2 }]);
    });

    it("deja llegar justo al stock", () => {
        const nuevo = anadirSeguro(productos, inventario, [], 2, 3);

        expect(nuevo).toEqual([{ varianteId: 2, cantidad: 3 }]);
    });

    it.each([
        ["0", 0],
        ["negativa", -1],
        ["con decimales", 1.5],
        ["NaN", Number.NaN],
    ])("rechaza una cantidad %s", (_, cantidad) => {
        expect(() => anadirSeguro(productos, inventario, [], 1, cantidad)).toThrow(ErrorCarrito);
    });

    it("rechaza una variante que no existe", () => {
        expect(() => anadirSeguro(productos, inventario, [], 99, 1)).toThrow("La variante 99 no existe");
    });

    it("rechaza una variante sin existencias en el inventario", () => {
        expect(() => anadirSeguro(productos, inventarioCon({}), [], 1, 1)).toThrow(/quedan 0/);
    });

    it("rechaza pasar del stock", () => {
        expect(() => anadirSeguro(productos, inventario, [], 2, 4)).toThrow(/stock suficiente/);
    });

    it("cuenta lo que ya había en el carrito para el stock", () => {
        const carrito: Carrito = [{ varianteId: 2, cantidad: 2 }];

        expect(() => anadirSeguro(productos, inventario, carrito, 2, 2)).toThrow(/stock suficiente/);
    });

    it("si falla, el carrito original no cambia", () => {
        const carrito: Carrito = [{ varianteId: 2, cantidad: 2 }];

        expect(() => anadirSeguro(productos, inventario, carrito, 2, 5)).toThrow(ErrorCarrito);
        expect(carrito).toEqual([{ varianteId: 2, cantidad: 2 }]);
    });
});

describe("cambiarCantidadSeguro", () => {
    it("sustituye la cantidad", () => {
        const carrito: Carrito = [{ varianteId: 1, cantidad: 2 }];

        const nuevo = cambiarCantidadSeguro(productos, inventario, carrito, 1, 7);

        expect(nuevo).toEqual([{ varianteId: 1, cantidad: 7 }]);
    });

    it("con 0 quita la línea en vez de dar error", () => {
        const carrito: Carrito = [{ varianteId: 1, cantidad: 2 }];

        const nuevo = cambiarCantidadSeguro(productos, inventario, carrito, 1, 0);

        expect(nuevo).toEqual([]);
    });

    it("no suma lo que ya había: el stock se compara con la cantidad nueva", () => {
        const carrito: Carrito = [{ varianteId: 2, cantidad: 2 }];

        const nuevo = cambiarCantidadSeguro(productos, inventario, carrito, 2, 3);

        expect(nuevo).toEqual([{ varianteId: 2, cantidad: 3 }]);
    });

    it.each([
        ["negativa", -1],
        ["con decimales", 2.5],
    ])("rechaza una cantidad %s", (_, cantidad) => {
        expect(() => cambiarCantidadSeguro(productos, inventario, [], 1, cantidad)).toThrow(ErrorCarrito);
    });

    it("rechaza una variante que no existe", () => {
        expect(() => cambiarCantidadSeguro(productos, inventario, [], 99, 1)).toThrow(/no existe/);
    });

    it("rechaza pasar del stock", () => {
        expect(() => cambiarCantidadSeguro(productos, inventario, [], 2, 4)).toThrow(/pides 4, quedan 3/);
    });
});
