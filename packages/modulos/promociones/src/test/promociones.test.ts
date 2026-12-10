import { describe, it, expect } from "vitest";
import { aplicarCupon, buscarCupon, CuponNoValido } from "../promociones.ts";

describe("aplicarCupon", () => {
    it("aplica un cupón de porcentaje", () => {
        expect(aplicarCupon(3980, "VERANO20")).toBe(3184);
    });

    it("redondea el descuento al céntimo", () => {
        expect(aplicarCupon(999, "VERANO20")).toBe(799);
    });

    it("aplica un cupón fijo", () => {
        expect(aplicarCupon(3980, "AHORRA5")).toBe(3480);
    });

    it("un cupón fijo mayor que el importe lo deja en 0, nunca negativo", () => {
        expect(aplicarCupon(3980, "MEGADTO")).toBe(0);
    });

    it("con un importe de 0 devuelve 0", () => {
        expect(aplicarCupon(0, "AHORRA5")).toBe(0);
    });

    it("rechaza un cupón que no existe", () => {
        expect(() => aplicarCupon(3980, "GRATIS")).toThrow(CuponNoValido);
    });
});

describe("buscarCupon", () => {
    it("acepta el código en minúsculas y con espacios", () => {
        expect(buscarCupon("  verano20 ")?.codigo).toBe("VERANO20");
    });

    it("devuelve undefined si el código no existe", () => {
        expect(buscarCupon("GRATIS")).toBeUndefined();
    });
});
