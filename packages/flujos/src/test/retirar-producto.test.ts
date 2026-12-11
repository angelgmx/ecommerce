import { describe, it, expect } from "vitest";
import { ProductoNoEncontrado, ReferenciasEnMemoria, referenciasDe, type Producto } from "@openecommerce/catalogo";
import { productoSimple } from "@openecommerce/catalogo/pruebas";
import { RepositorioEnMemoria } from "@openecommerce/compartido";
import type { Pedido } from "@openecommerce/pedidos";
import { ProductoConPedidosPendientes, retirarProducto } from "../retirar-producto.ts";
import { subtotal } from "../descuentos.ts";
import { checkout } from "../checkout.ts";
import { ErrorCarrito } from "../carrito-seguro.ts";
import { inventarioCon } from "./ayudas-de-prueba.ts";

const sudadera: Producto = {
    id: 1,
    nombre: "Sudadera",
    categoriaId: 1,
    opciones: [{ nombre: "Talla", valores: ["S", "M"] }],
    variantes: [
        { id: 1, sku: "SUD-S", precio: 3990, opciones: { Talla: "S" } },
        { id: 2, sku: "SUD-M", precio: 3990, opciones: { Talla: "M" } },
    ],
};
const gorra = productoSimple(3, "Gorra", 1500);

function pedido(id: string, estado: Pedido["estado"], varianteId: number): Pedido {
    return {
        id,
        estado,
        total: 3990,
        fechaCreacion: new Date("2026-12-01"),
        lineas: [{ varianteId, nombre: "Sudadera", variante: "S", sku: "SUD-S", precioUnitario: 3990, cantidad: 1 }],
    };
}

function tienda() {
    const productos = new RepositorioEnMemoria([sudadera, gorra]);
    const inventario = inventarioCon({ 1: 4, 2: 0 });
    const referencias = new ReferenciasEnMemoria([...referenciasDe(sudadera), ...referenciasDe(gorra)]);
    return { productos, inventario, referencias };
}

describe("retirarProducto", () => {
    it("lo borra del catálogo con todas sus variantes", () => {
        const { productos, inventario } = tienda();

        retirarProducto(productos, inventario, [], 1);

        expect(productos.buscarPorId(1)).toBeUndefined();
        expect(productos.buscarPorId(3)).toEqual(gorra);
    });

    it("saca el stock que queda con un movimiento «retirada» y deja las existencias a 0", () => {
        const { productos, inventario } = tienda();

        retirarProducto(productos, inventario, [], 1, "fin de temporada");

        expect(inventario.existencias(1)).toEqual({ varianteId: 1, cantidad: 0, reservada: 0 });
        expect(inventario.movimientos(1)[0]).toMatchObject({ motivo: "retirada", variacion: -4, nota: "fin de temporada" });
    });

    it("no registra movimiento en una variante que ya estaba a 0", () => {
        const { productos, inventario } = tienda();

        retirarProducto(productos, inventario, [], 1);

        expect(inventario.movimientos(2).map(m => m.motivo)).toEqual(["alta"]);
    });

    it("no borra ningún movimiento y la suma sigue siendo la cantidad", () => {
        const { productos, inventario } = tienda();
        inventario.registrar(1, { motivo: "merma", cantidad: 1 });

        retirarProducto(productos, inventario, [], 1);

        const movimientos = inventario.movimientos(1);
        expect(movimientos.map(m => m.motivo)).toEqual(["retirada", "merma", "alta"]);
        expect(movimientos.reduce((suma, m) => suma + m.variacion, 0)).toBe(inventario.existencias(1)?.cantidad);
    });

    it("el historial sigue diciendo de qué SKU y de qué producto era", () => {
        const { productos, inventario, referencias } = tienda();

        retirarProducto(productos, inventario, [], 1);

        const { varianteId } = inventario.movimientos(1)[0]!;
        expect(referencias.buscar(varianteId)).toMatchObject({ sku: "SUD-S", producto: "Sudadera", variante: "S" });
    });

    it("rechaza retirar con un pedido pagado sin enviar y dice cuál", () => {
        const { productos, inventario } = tienda();
        const pedidos = [pedido("p-1", "pagado", 1), pedido("p-2", "enviado", 1), pedido("p-3", "pendiente", 2)];

        expect(() => retirarProducto(productos, inventario, pedidos, 1)).toThrow(new ProductoConPedidosPendientes(1, ["p-1"]));
        expect(productos.buscarPorId(1)).toBeDefined();
        expect(inventario.existencias(1)?.cantidad).toBe(4);
    });

    it("rechaza un producto que no existe", () => {
        const { productos, inventario } = tienda();

        expect(() => retirarProducto(productos, inventario, [], 99)).toThrow(ProductoNoEncontrado);
    });

    it("un carrito con la variante retirada no la suma y el checkout la rechaza", () => {
        const { productos, inventario } = tienda();
        const carrito = [{ varianteId: 1, cantidad: 1 }];
        retirarProducto(productos, inventario, [], 1);

        const catalogo = [...productos.todos()];
        expect(subtotal(catalogo, carrito)).toBe(0);
        expect(() => checkout(catalogo, inventario, carrito)).toThrow(ErrorCarrito);
    });

    it("un pedido ya creado no cambia al retirar el producto", () => {
        const { productos, inventario } = tienda();
        const pagado = pedido("p-1", "enviado", 1);
        const copia = structuredClone(pagado);

        retirarProducto(productos, inventario, [pagado], 1);

        expect(pagado).toEqual(copia);
    });
});
