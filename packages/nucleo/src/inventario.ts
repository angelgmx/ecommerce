/**
 * Inventario: las existencias de cada producto y el historial de movimientos que las explica (ADR-0011).
 * La cantidad solo cambia con un movimiento, y los movimientos no se editan ni se borran.
 * No conoce el catálogo ni el carrito: los flujos lo combinan con ellos.
 */

import { z } from "zod";

/** Motivos que puede registrar una persona o una integración. `alta` solo lo registra el sistema. */
export const MOTIVOS_MANUALES = ["reposicion", "devolucion", "merma", "recuento"] as const;

export const EsquemaMotivo = z.enum(["alta", ...MOTIVOS_MANUALES]);

/**
 * Lo que llega de fuera para registrar un movimiento.
 * `cantidad` nunca lleva signo: el motivo decide si suma, resta o fija.
 * `referencia` identifica el movimiento en el sistema que lo envía (albarán, id del proveedor…):
 * si llega dos veces, no se aplica dos veces.
 */
export const EsquemaNuevoMovimiento = z
    .object({
        motivo: z.enum(MOTIVOS_MANUALES),
        cantidad: z.number().int().nonnegative(),
        nota: z.string().trim().min(1).max(200).optional(),
        referencia: z.string().trim().min(1).max(100).optional(),
    })
    .refine(m => m.motivo === "recuento" || m.cantidad > 0, {
        message: "debe ser mayor que 0 salvo en un recuento",
        path: ["cantidad"],
    });

export type Motivo = z.infer<typeof EsquemaMotivo>;
export type NuevoMovimiento = z.infer<typeof EsquemaNuevoMovimiento>;
/** Como NuevoMovimiento, pero admite también `alta`, que solo registra el sistema. */
type EntradaMovimiento = Omit<NuevoMovimiento, "motivo"> & { motivo: Motivo };

export type Existencias = {
    readonly productoId: number;
    readonly cantidad: number;
    /** Unidades apartadas para pedidos sin pagar. Vale 0 hasta la fase 5. */
    readonly reservada: number;
};

export type Movimiento = {
    readonly id: number;
    readonly productoId: number;
    readonly motivo: Motivo;
    readonly variacion: number;
    readonly cantidadResultante: number;
    readonly nota?: string;
    readonly referencia?: string;
    readonly fecha: Date;
};

export class StockInsuficiente extends Error {
    readonly productoId: number;

    constructor(productoId: number, mensaje: string) {
        super(mensaje);
        this.name = "StockInsuficiente";
        this.productoId = productoId;
    }
}

export class ExistenciasNoEncontradas extends Error {
    readonly productoId: number;

    constructor(productoId: number) {
        super(`El producto ${productoId} no tiene existencias`);
        this.name = "ExistenciasNoEncontradas";
        this.productoId = productoId;
    }
}

export function disponible(existencias: Existencias): number {
    return existencias.cantidad - existencias.reservada;
}

/** Unidades que suma (positivo) o resta (negativo) un movimiento sobre la cantidad actual. */
export function variacion(cantidadActual: number, motivo: Motivo, cantidad: number): number {
    switch (motivo) {
        case "reposicion":
        case "devolucion":
            return cantidad;
        case "merma":
            return -cantidad;
        case "alta":
        case "recuento":
            return cantidad - cantidadActual;
    }
}

/**
 * Calcula las existencias tras un movimiento, sin modificar las que recibe.
 * Rechaza el movimiento si la cantidad quedaría por debajo de lo reservado.
 */
export function aplicar(existencias: Existencias, motivo: Motivo, cantidad: number): Existencias {
    const nuevaCantidad = existencias.cantidad + variacion(existencias.cantidad, motivo, cantidad);

    if (nuevaCantidad < existencias.reservada) {
        throw new StockInsuficiente(
            existencias.productoId,
            `El producto ${existencias.productoId} tiene ${disponible(existencias)} unidades disponibles`,
        );
    }

    return { ...existencias, cantidad: nuevaCantidad };
}

/** Puerto del inventario: la versión en memoria y la de base de datos cumplen el mismo contrato. */
export interface Inventario {
    existencias(productoId: number): Existencias | undefined;
    /** Del más reciente al más antiguo. */
    movimientos(productoId: number): readonly Movimiento[];
    /** Crea las existencias de un producto nuevo con un movimiento `alta`. */
    darDeAlta(productoId: number, cantidad: number): Movimiento;
    /** Si la referencia ya se registró para ese producto, devuelve el movimiento original sin aplicarlo otra vez. */
    registrar(productoId: number, entrada: NuevoMovimiento): Movimiento;
    /** Comprueba que hay unidades disponibles para vender. */
    hayDisponible(productoId: number, cantidad: number): boolean;
    /** Borra las existencias y el historial de un producto retirado. */
    retirar(productoId: number): void;
}

/** Inventario mientras no hay base de datos. El reloj se inyecta para que los tests controlen la fecha. */
export class InventarioEnMemoria implements Inventario {
    private readonly porProducto = new Map<number, Existencias>();
    private readonly historial = new Map<number, Movimiento[]>();
    private readonly reloj: () => Date;
    private siguienteId = 1;

    constructor(reloj: () => Date = () => new Date()) {
        this.reloj = reloj;
    }

    existencias(productoId: number): Existencias | undefined {
        return this.porProducto.get(productoId);
    }

    movimientos(productoId: number): readonly Movimiento[] {
        return [...(this.historial.get(productoId) ?? [])].reverse();
    }

    darDeAlta(productoId: number, cantidad: number): Movimiento {
        if (this.porProducto.has(productoId)) {
            throw new Error(`El producto ${productoId} ya tiene existencias`);
        }
        const vacias: Existencias = { productoId, cantidad: 0, reservada: 0 };
        return this.anotar(vacias, { motivo: "alta", cantidad });
    }

    registrar(productoId: number, entrada: NuevoMovimiento): Movimiento {
        const actuales = this.porProducto.get(productoId);
        if (!actuales) {
            throw new ExistenciasNoEncontradas(productoId);
        }

        if (entrada.referencia !== undefined) {
            const repetido = this.historial
                .get(productoId)
                ?.find(m => m.referencia === entrada.referencia);
            if (repetido) {
                return repetido;
            }
        }

        return this.anotar(actuales, entrada);
    }

    hayDisponible(productoId: number, cantidad: number): boolean {
        const actuales = this.porProducto.get(productoId);
        return actuales !== undefined && disponible(actuales) >= cantidad;
    }

    retirar(productoId: number): void {
        this.porProducto.delete(productoId);
        this.historial.delete(productoId);
    }

    private anotar(actuales: Existencias, entrada: EntradaMovimiento): Movimiento {
        const nuevas = aplicar(actuales, entrada.motivo, entrada.cantidad);
        const movimiento: Movimiento = {
            id: this.siguienteId++,
            productoId: actuales.productoId,
            motivo: entrada.motivo,
            variacion: nuevas.cantidad - actuales.cantidad,
            cantidadResultante: nuevas.cantidad,
            nota: entrada.nota,
            referencia: entrada.referencia,
            fecha: this.reloj(),
        };

        this.porProducto.set(actuales.productoId, nuevas);
        this.agregarAlHistorial(movimiento);
        return movimiento;
    }

    private agregarAlHistorial(movimiento: Movimiento): void {
        const anteriores = this.historial.get(movimiento.productoId) ?? [];
        this.historial.set(movimiento.productoId, [...anteriores, movimiento]);
    }
}
