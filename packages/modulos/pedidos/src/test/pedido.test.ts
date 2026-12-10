import { describe, it, expect } from "vitest";
import { checkout, pagar, enviar, ErrorPedido } from "../pedido.ts";
import { ErrorCarrito } from "../carrito-seguro.ts";
import type { Carrito } from "../carrito.ts";
import type { Producto } from "../producto.ts";
import { inventarioCon, productoSimple } from "./ayudas-de-prueba.ts";

const productos = [
    productoSimple(1, "Camiseta", "camisetas", 1990),
    productoSimple(2, "Gorra", "gorras", 999),
];
const inventario = inventarioCon({ 1: 10, 2: 2 });

const carrito: Carrito = [
    { varianteId: 1, cantidad: 2 },
    { varianteId: 2, cantidad: 1 },
];

describe("checkout", () => {
    it("crea un pedido pendiente con el total del carrito", () => {
        const pedido = checkout(productos, inventario, carrito);

        expect(pedido.estado).toBe("pendiente");
        expect(pedido.total).toBe(4979);
    });

    it("copia nombre, SKU y precio de cada variante en sus líneas", () => {
        const pedido = checkout(productos, inventario, carrito);

        expect(pedido.lineas).toEqual([
            { varianteId: 1, nombre: "Camiseta", variante: "", sku: "SKU-1", precioUnitario: 1990, cantidad: 2 },
            { varianteId: 2, nombre: "Gorra", variante: "", sku: "SKU-2", precioUnitario: 999, cantidad: 1 },
        ]);
    });

    it("describe la variante con sus valores en el orden de las opciones", () => {
        const camiseta: Producto = {
            id: 3,
            nombre: "Camiseta",
            categoria: "camisetas",
            opciones: [
                { nombre: "Talla", valores: ["M"] },
                { nombre: "Color", valores: ["Negro"] },
            ],
            variantes: [{ id: 3, sku: "CAM-NEG-M", precio: 1990, opciones: { Color: "Negro", Talla: "M" } }],
        };

        const pedido = checkout([camiseta], inventarioCon({ 3: 1 }), [{ varianteId: 3, cantidad: 1 }]);

        expect(pedido.lineas[0]?.variante).toBe("M / Negro");
    });

    it("da a cada pedido un id distinto", () => {
        expect(checkout(productos, inventario, carrito).id).not.toBe(checkout(productos, inventario, carrito).id);
    });

    it("el pedido no cambia si después cambia el precio en el catálogo", () => {
        const pedido = checkout(productos, inventario, carrito);
        const catalogoNuevo = productos.map(p => ({ ...p, variantes: p.variantes.map(v => ({ ...v, precio: v.precio * 2 })) }));

        checkout(catalogoNuevo, inventario, carrito);

        expect(pedido.lineas[0]?.precioUnitario).toBe(1990);
    });

    it("rechaza el carrito vacío", () => {
        expect(() => checkout(productos, inventario, [])).toThrow("El carrito está vacío");
    });

    it("rechaza una variante que ya no existe", () => {
        expect(() => checkout(productos, inventario, [{ varianteId: 99, cantidad: 1 }])).toThrow(ErrorCarrito);
    });

    it("rechaza si falta stock", () => {
        expect(() => checkout(productos, inventario, [{ varianteId: 2, cantidad: 3 }])).toThrow(/pides 3, quedan 2/);
    });
});

describe("pagar y enviar", () => {
    it("un pedido pendiente pasa a pagado", () => {
        const pedido = checkout(productos, inventario, carrito);

        expect(pagar(pedido).estado).toBe("pagado");
    });

    it("un pedido pagado pasa a enviado", () => {
        const pagado = pagar(checkout(productos, inventario, carrito));

        expect(enviar(pagado).estado).toBe("enviado");
    });

    it("no modifica el pedido original", () => {
        const pedido = checkout(productos, inventario, carrito);

        const pagado = pagar(pedido);

        expect(pagado).not.toBe(pedido);
        expect(pedido.estado).toBe("pendiente");
    });

    it("no deja pagar dos veces", () => {
        const pagado = pagar(checkout(productos, inventario, carrito));

        expect(() => pagar(pagado)).toThrow(ErrorPedido);
    });

    it("no deja enviar un pedido sin pagar", () => {
        const pedido = checkout(productos, inventario, carrito);

        expect(() => enviar(pedido)).toThrow(ErrorPedido);
    });

    it("no deja enviar dos veces", () => {
        const enviado = enviar(pagar(checkout(productos, inventario, carrito)));

        expect(() => enviar(enviado)).toThrow(ErrorPedido);
    });
});
