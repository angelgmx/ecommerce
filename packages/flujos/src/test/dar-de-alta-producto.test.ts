import { describe, it, expect, vi } from "vitest";
import { categoriasDeEjemplo, ErrorCategoria, referenciasDe, ReferenciasEnMemoria, SkuOcupado, type NuevoProducto, type Producto } from "@openecommerce/catalogo";
import { RepositorioEnMemoria } from "@openecommerce/compartido";
import { InventarioEnMemoria } from "@openecommerce/inventario";
import { darDeAltaProducto } from "../dar-de-alta-producto.ts";

const sudadera: Producto = {
    id: 1,
    nombre: "Sudadera",
    categoriaId: 3,
    opciones: [{ nombre: "Talla", valores: ["S", "M"] }],
    variantes: [
        { id: 1, sku: "SUD-S", precio: 3990, opciones: { Talla: "S" } },
        { id: 2, sku: "SUD-M", precio: 3990, opciones: { Talla: "M" } },
    ],
};

const gorra: NuevoProducto = {
    nombre: "Gorra",
    categoriaId: 8,
    opciones: [{ nombre: "Color", valores: ["Negro", "Rojo"] }],
    variantes: [
        { sku: "GOR-NEG", precio: 1500, opciones: { Color: "Negro" } },
        { sku: "GOR-ROJ", precio: 1500, opciones: { Color: "Rojo" } },
    ],
};

/** Una tienda con solo la sudadera. Cada test empieza con una nueva. */
function tienda() {
    const productos = new RepositorioEnMemoria([sudadera]);
    const referencias = new ReferenciasEnMemoria(referenciasDe(sudadera));
    const inventario = new InventarioEnMemoria();
    inventario.darDeAlta(1, 0);
    inventario.darDeAlta(2, 0);
    return { productos, referencias, inventario };
}

describe("darDeAltaProducto", () => {
    it("devuelve el producto con los ids que asigna el sistema", () => {
        const { productos, referencias, inventario } = tienda();

        const creado = darDeAltaProducto(productos, categoriasDeEjemplo, referencias, inventario, gorra);

        expect(creado.id).toBe(2);
        expect(creado.variantes.map(v => v.id)).toEqual([3, 4]);
        expect(productos.buscarPorId(2)).toEqual(creado);
    });

    it("pone las existencias de cada variante a 0", () => {
        const { productos, referencias, inventario } = tienda();

        const creado = darDeAltaProducto(productos, categoriasDeEjemplo, referencias, inventario, gorra);

        expect(inventario.existencias(creado.variantes[0]!.id)).toEqual({ varianteId: 3, cantidad: 0, reservada: 0 });
        expect(inventario.existencias(creado.variantes[1]!.id)).toEqual({ varianteId: 4, cantidad: 0, reservada: 0 });
    });

    it("registra un movimiento alta en cada variante nueva", () => {
        const { productos, referencias, inventario } = tienda();

        const creado = darDeAltaProducto(productos, categoriasDeEjemplo, referencias, inventario, gorra);

        expect(inventario.movimientos(creado.variantes[0]!.id).map(m => m.motivo)).toEqual(["alta"]);
        expect(inventario.movimientos(creado.variantes[1]!.id).map(m => m.motivo)).toEqual(["alta"]);
    });

    it("con una categoría que no existe lanza ErrorCategoria y no guarda nada", () => {
        const { productos, referencias, inventario } = tienda();
        const darDeAlta = vi.spyOn(inventario, "darDeAlta");

        expect(() => darDeAltaProducto(productos, categoriasDeEjemplo, referencias, inventario, { ...gorra, categoriaId: 999 })).toThrow(ErrorCategoria);

        expect(productos.todos()).toEqual([sudadera]);
        expect(referencias.todas()).toEqual(referenciasDe(sudadera));
        expect(darDeAlta).not.toHaveBeenCalled();
    });

    it("con un SKU ya usado lanza SkuOcupado y no guarda nada", () => {
        const { productos, referencias, inventario } = tienda();
        const darDeAlta = vi.spyOn(inventario, "darDeAlta");
        const conSkuUsado: NuevoProducto = { ...gorra, variantes: [{ ...gorra.variantes[0]!, sku: "SUD-S" }] };

        expect(() => darDeAltaProducto(productos, categoriasDeEjemplo, referencias, inventario, conSkuUsado)).toThrow(SkuOcupado);

        expect(productos.todos()).toEqual([sudadera]);
        expect(referencias.todas()).toEqual(referenciasDe(sudadera));
        expect(darDeAlta).not.toHaveBeenCalled();
    });

    it("con dos variantes del mismo SKU en la petición lanza SkuOcupado y no guarda nada", () => {
        const { productos, referencias, inventario } = tienda();
        const darDeAlta = vi.spyOn(inventario, "darDeAlta");
        const repetido: NuevoProducto = { ...gorra, variantes: [gorra.variantes[0]!, { ...gorra.variantes[1]!, sku: "GOR-NEG" }] };

        expect(() => darDeAltaProducto(productos, categoriasDeEjemplo, referencias, inventario, repetido)).toThrow(SkuOcupado);

        expect(productos.todos()).toEqual([sudadera]);
        expect(referencias.todas()).toEqual(referenciasDe(sudadera));
        expect(darDeAlta).not.toHaveBeenCalled();
    });
});
