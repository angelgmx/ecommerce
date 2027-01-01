import { describe, it, expect } from "vitest";
import {
    aplicar,
    disponible,
    EsquemaNuevoMovimiento,
    ExistenciasNoEncontradas,
    InventarioEnMemoria,
    StockInsuficiente,
    variacion,
    type Existencias,
} from "../inventario.ts";

const FECHA = new Date("2026-12-02T18:30:00.000Z");
const conStock = (cantidad: number, reservada = 0): Existencias => ({ varianteId: 1, cantidad, reservada });
const nuevoInventario = () => new InventarioEnMemoria(() => FECHA);

describe("variacion", () => {
    it("suma en reposiciones y devoluciones", () => {
        expect(variacion(5, "reposicion", 3)).toBe(3);
        expect(variacion(5, "devolucion", 1)).toBe(1);
    });

    it("resta en mermas", () => {
        expect(variacion(5, "merma", 2)).toBe(-2);
    });

    it("en un recuento es la diferencia con lo contado", () => {
        expect(variacion(5, "recuento", 8)).toBe(3);
        expect(variacion(5, "recuento", 2)).toBe(-3);
        expect(variacion(5, "recuento", 5)).toBe(0);
    });
});

describe("aplicar", () => {
    it("devuelve existencias nuevas sin tocar las originales", () => {
        const antes = conStock(5);

        const despues = aplicar(antes, "reposicion", 3);

        expect(despues.cantidad).toBe(8);
        expect(antes.cantidad).toBe(5);
    });

    it("rechaza una merma que deja la cantidad en negativo", () => {
        expect(() => aplicar(conStock(2), "merma", 3)).toThrow(StockInsuficiente);
    });

    it("no deja bajar la cantidad por debajo de lo reservado", () => {
        expect(() => aplicar(conStock(5, 4), "merma", 2)).toThrow(StockInsuficiente);
        expect(() => aplicar(conStock(5, 4), "recuento", 3)).toThrow(StockInsuficiente);
    });

    it("permite dejar la cantidad justo en 0", () => {
        expect(aplicar(conStock(2), "merma", 2).cantidad).toBe(0);
    });
});

describe("disponible", () => {
    it("es la cantidad menos lo reservado", () => {
        expect(disponible(conStock(10, 3))).toBe(7);
    });
});

describe("EsquemaNuevoMovimiento", () => {
    it("acepta un recuento a 0", () => {
        expect(EsquemaNuevoMovimiento.safeParse({ motivo: "recuento", cantidad: 0 }).success).toBe(true);
    });

    it("rechaza cantidad 0 fuera de un recuento", () => {
        expect(EsquemaNuevoMovimiento.safeParse({ motivo: "reposicion", cantidad: 0 }).success).toBe(false);
    });

    it("rechaza cantidades con signo o decimales", () => {
        expect(EsquemaNuevoMovimiento.safeParse({ motivo: "merma", cantidad: -2 }).success).toBe(false);
        expect(EsquemaNuevoMovimiento.safeParse({ motivo: "merma", cantidad: 1.5 }).success).toBe(false);
    });

    it("no deja registrar un alta desde fuera", () => {
        expect(EsquemaNuevoMovimiento.safeParse({ motivo: "alta", cantidad: 5 }).success).toBe(false);
        expect(EsquemaNuevoMovimiento.safeParse({ motivo: "retirada", cantidad: 5 }).success).toBe(false);
    });

    it("rechaza notas de más de 200 caracteres", () => {
        const nota = "a".repeat(201);
        expect(EsquemaNuevoMovimiento.safeParse({ motivo: "merma", cantidad: 1, nota }).success).toBe(false);
    });

    it("rechaza una nota vacía con el motivo de longitud", () => {
        const resultado = EsquemaNuevoMovimiento.safeParse({ motivo: "merma", cantidad: 1, nota: "" });

        expect(resultado.error?.issues.map(issue => issue.message)).toEqual(["debe tener entre 1 y 200 caracteres"]);
    });

    it("rechaza una nota de 201 caracteres con el motivo de longitud", () => {
        const resultado = EsquemaNuevoMovimiento.safeParse({ motivo: "merma", cantidad: 1, nota: "a".repeat(201) });

        expect(resultado.error?.issues.map(issue => issue.message)).toEqual(["debe tener entre 1 y 200 caracteres"]);
    });
});

describe("InventarioEnMemoria", () => {
    it("da de alta una variante con su movimiento inicial", () => {
        const inventario = nuevoInventario();

        const alta = inventario.darDeAlta(1, 5);

        expect(alta).toEqual({
            id: 1, varianteId: 1, motivo: "alta", variacion: 5, cantidadResultante: 5, fecha: FECHA,
        });
        expect(inventario.existencias(1)).toEqual({ varianteId: 1, cantidad: 5, reservada: 0 });
    });

    it("no da de alta dos veces la misma variante", () => {
        const inventario = nuevoInventario();
        inventario.darDeAlta(1, 5);

        expect(() => inventario.darDeAlta(1, 3)).toThrow();
    });

    it("registra un movimiento y actualiza las existencias", () => {
        const inventario = nuevoInventario();
        inventario.darDeAlta(1, 5);

        const movimiento = inventario.registrar(1, { motivo: "reposicion", cantidad: 20, nota: "Proveedor" });

        expect(movimiento).toMatchObject({ id: 2, variacion: 20, cantidadResultante: 25, nota: "Proveedor" });
        expect(inventario.existencias(1)?.cantidad).toBe(25);
    });

    it("lista los movimientos del más reciente al más antiguo", () => {
        const inventario = nuevoInventario();
        inventario.darDeAlta(1, 5);
        inventario.registrar(1, { motivo: "merma", cantidad: 1 });

        expect(inventario.movimientos(1).map(m => m.motivo)).toEqual(["merma", "alta"]);
    });

    it("no aplica dos veces un movimiento con la misma referencia", () => {
        const inventario = nuevoInventario();
        inventario.darDeAlta(1, 5);

        const primero = inventario.registrar(1, { motivo: "reposicion", cantidad: 10, referencia: "ALB-118" });
        const repetido = inventario.registrar(1, { motivo: "reposicion", cantidad: 10, referencia: "ALB-118" });

        expect(repetido).toBe(primero);
        expect(inventario.existencias(1)?.cantidad).toBe(15);
        expect(inventario.movimientos(1)).toHaveLength(2);
    });

    it("no guarda nada si el movimiento se rechaza", () => {
        const inventario = nuevoInventario();
        inventario.darDeAlta(1, 2);

        expect(() => inventario.registrar(1, { motivo: "merma", cantidad: 3 })).toThrow(StockInsuficiente);
        expect(inventario.existencias(1)?.cantidad).toBe(2);
        expect(inventario.movimientos(1)).toHaveLength(1);
    });

    it("avisa si la variante no tiene existencias", () => {
        expect(() => nuevoInventario().registrar(9, { motivo: "merma", cantidad: 1 })).toThrow(ExistenciasNoEncontradas);
    });

    it("comprueba si hay unidades disponibles", () => {
        const inventario = nuevoInventario();
        inventario.darDeAlta(1, 3);

        expect(inventario.hayDisponible(1, 3)).toBe(true);
        expect(inventario.hayDisponible(1, 4)).toBe(false);
        expect(inventario.hayDisponible(9, 1)).toBe(false);
    });

    it("al retirar deja la variante a 0 con un movimiento y conserva el historial", () => {
        const inventario = nuevoInventario();
        inventario.darDeAlta(1, 3);
        inventario.registrar(1, { motivo: "merma", cantidad: 1 });

        const retirada = inventario.retirar(1, "fin de temporada");

        expect(retirada).toMatchObject({ motivo: "retirada", variacion: -2, cantidadResultante: 0, nota: "fin de temporada" });
        expect(inventario.existencias(1)).toEqual({ varianteId: 1, cantidad: 0, reservada: 0 });
        expect(inventario.movimientos(1).map(m => m.motivo)).toEqual(["retirada", "merma", "alta"]);
    });

    it("al retirar sin stock no registra ningún movimiento", () => {
        const inventario = nuevoInventario();
        inventario.darDeAlta(1, 0);

        expect(inventario.retirar(1)).toBeUndefined();
        expect(inventario.retirar(9)).toBeUndefined();
        expect(inventario.movimientos(1)).toHaveLength(1);
    });

    it("la suma de los movimientos es siempre la cantidad, también después de retirar", () => {
        const inventario = nuevoInventario();
        inventario.darDeAlta(1, 10);
        inventario.registrar(1, { motivo: "merma", cantidad: 3 });
        inventario.registrar(1, { motivo: "recuento", cantidad: 9 });
        inventario.registrar(1, { motivo: "reposicion", cantidad: 4 });
        inventario.retirar(1);

        const suma = inventario.movimientos(1).reduce((total, m) => total + m.variacion, 0);
        expect(suma).toBe(inventario.existencias(1)?.cantidad);
    });
});
