/**
 * Inventario: las existencias de cada variante y el historial de movimientos que las explica (ADR-0010).
 * La cantidad solo cambia con un movimiento, y los movimientos no se editan ni se borran.
 * No conoce el catálogo ni el carrito: los flujos lo combinan con ellos.
 */

import { z } from "zod";

/** Motivos que puede registrar una persona o una integración. `alta` y `retirada` solo los registra el sistema. */
export const MOTIVOS_MANUALES = ["reposicion", "devolucion", "merma", "recuento"] as const;

export const EsquemaMotivo = z.enum(["alta", "retirada", ...MOTIVOS_MANUALES]);

const MOTIVO_NOTA_INVALIDA = "debe tener entre 1 y 200 caracteres";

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
        nota: z.string({ error: MOTIVO_NOTA_INVALIDA }).trim()
            .min(1, { error: MOTIVO_NOTA_INVALIDA })
            .max(200, { error: MOTIVO_NOTA_INVALIDA })
            .optional(),
        referencia: z.string().trim().min(1).max(100).optional(),
    })
    .refine(m => m.motivo === "recuento" || m.cantidad > 0, {
        message: "debe ser mayor que 0 salvo en un recuento",
        path: ["cantidad"],
    });

export type Motivo = z.infer<typeof EsquemaMotivo>;
export type NuevoMovimiento = z.infer<typeof EsquemaNuevoMovimiento>;
/** Como NuevoMovimiento, pero admite también los motivos que solo registra el sistema. */
type EntradaMovimiento = Omit<NuevoMovimiento, "motivo"> & { motivo: Motivo };

export type Existencias = {
    readonly varianteId: number;
    readonly cantidad: number;
    /** Unidades apartadas para pedidos sin pagar. Vale 0 hasta la fase 5. */
    readonly reservada: number;
};

export type Movimiento = {
    readonly id: number;
    readonly varianteId: number;
    readonly motivo: Motivo;
    readonly variacion: number;
    readonly cantidadResultante: number;
    readonly nota?: string;
    readonly referencia?: string;
    readonly fecha: Date;
};

export class StockInsuficiente extends Error {
    readonly varianteId: number;

    constructor(varianteId: number, mensaje: string) {
        super(mensaje);
        this.name = "StockInsuficiente";
        this.varianteId = varianteId;
    }
}

export class ExistenciasNoEncontradas extends Error {
    readonly varianteId: number;

    constructor(varianteId: number) {
        super(`La variante ${varianteId} no tiene existencias`);
        this.name = "ExistenciasNoEncontradas";
        this.varianteId = varianteId;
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
        case "retirada":
            return -cantidadActual;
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
            existencias.varianteId,
            `La variante ${existencias.varianteId} tiene ${disponible(existencias)} unidades disponibles`,
        );
    }

    return { ...existencias, cantidad: nuevaCantidad };
}

/** Puerto del inventario: la versión en memoria y la de base de datos cumplen el mismo contrato. */
export interface Inventario {
    existencias(varianteId: number): Existencias | undefined;
    /** Del más reciente al más antiguo. */
    movimientos(varianteId: number): readonly Movimiento[];
    /** Crea las existencias de una variante nueva con un movimiento `alta`. */
    darDeAlta(varianteId: number, cantidad: number): Movimiento;
    /** Si la referencia ya se registró para esa variante, devuelve el movimiento original sin aplicarlo otra vez. */
    registrar(varianteId: number, entrada: NuevoMovimiento): Movimiento;
    /** Comprueba que hay unidades disponibles para vender. */
    hayDisponible(varianteId: number, cantidad: number): boolean;
    /**
     * Deja a 0 una variante retirada con un movimiento `retirada`, sin borrar nada (ADR-0011).
     * Devuelve undefined si no había stock que retirar: ninguna cantidad cambia sin movimiento.
     */
    retirar(varianteId: number, nota?: string): Movimiento | undefined;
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

    existencias(varianteId: number): Existencias | undefined {
        return this.porProducto.get(varianteId);
    }

    movimientos(varianteId: number): readonly Movimiento[] {
        return [...(this.historial.get(varianteId) ?? [])].reverse();
    }

    darDeAlta(varianteId: number, cantidad: number): Movimiento {
        if (this.porProducto.has(varianteId)) {
            throw new Error(`La variante ${varianteId} ya tiene existencias`);
        }
        const vacias: Existencias = { varianteId, cantidad: 0, reservada: 0 };
        return this.anotar(vacias, { motivo: "alta", cantidad });
    }

    registrar(varianteId: number, entrada: NuevoMovimiento): Movimiento {
        const actuales = this.porProducto.get(varianteId);
        if (!actuales) {
            throw new ExistenciasNoEncontradas(varianteId);
        }

        if (entrada.referencia !== undefined) {
            const repetido = this.historial
                .get(varianteId)
                ?.find(m => m.referencia === entrada.referencia);
            if (repetido) {
                return repetido;
            }
        }

        return this.anotar(actuales, entrada);
    }

    hayDisponible(varianteId: number, cantidad: number): boolean {
        const actuales = this.porProducto.get(varianteId);
        return actuales !== undefined && disponible(actuales) >= cantidad;
    }

    retirar(varianteId: number, nota?: string): Movimiento | undefined {
        const actuales = this.porProducto.get(varianteId);
        if (actuales === undefined || actuales.cantidad === 0) {
            return undefined;
        }
        return this.anotar(actuales, { motivo: "retirada", cantidad: 0, nota });
    }

    private anotar(actuales: Existencias, entrada: EntradaMovimiento): Movimiento {
        const nuevas = aplicar(actuales, entrada.motivo, entrada.cantidad);
        const movimiento: Movimiento = {
            id: this.siguienteId++,
            varianteId: actuales.varianteId,
            motivo: entrada.motivo,
            variacion: nuevas.cantidad - actuales.cantidad,
            cantidadResultante: nuevas.cantidad,
            nota: entrada.nota,
            referencia: entrada.referencia,
            fecha: this.reloj(),
        };

        this.porProducto.set(actuales.varianteId, nuevas);
        this.agregarAlHistorial(movimiento);
        return movimiento;
    }

    private agregarAlHistorial(movimiento: Movimiento): void {
        const anteriores = this.historial.get(movimiento.varianteId) ?? [];
        this.historial.set(movimiento.varianteId, [...anteriores, movimiento]);
    }
}
