import { describe, it, expect } from "vitest";
import { pagar, enviar, ErrorPedido, type Pedido } from "../pedido.ts";

const pendiente: Pedido = {
    id: "pedido-1",
    lineas: [{ varianteId: 1, nombre: "Camiseta", variante: "", sku: "SKU-1", precioUnitario: 1990, cantidad: 2 }],
    total: 3980,
    estado: "pendiente",
    fechaCreacion: new Date(),
};

describe("pagar y enviar", () => {
    it("un pedido pendiente pasa a pagado", () => {
        expect(pagar(pendiente).estado).toBe("pagado");
    });

    it("un pedido pagado pasa a enviado", () => {
        const pagado = pagar(pendiente);

        expect(enviar(pagado).estado).toBe("enviado");
    });

    it("no modifica el pedido original", () => {
        const pagado = pagar(pendiente);

        expect(pagado).not.toBe(pendiente);
        expect(pendiente.estado).toBe("pendiente");
    });

    it("no deja pagar dos veces", () => {
        const pagado = pagar(pendiente);

        expect(() => pagar(pagado)).toThrow(ErrorPedido);
    });

    it("no deja enviar un pedido sin pagar", () => {
        expect(() => enviar(pendiente)).toThrow(ErrorPedido);
    });

    it("no deja enviar dos veces", () => {
        const enviado = enviar(pagar(pendiente));

        expect(() => enviar(enviado)).toThrow(ErrorPedido);
    });
});
