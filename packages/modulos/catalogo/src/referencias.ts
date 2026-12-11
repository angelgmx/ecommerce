/**
 * Referencias de variantes: lo que queda de cada variante aunque se retire del catálogo (ADR-0011).
 * Solo crecen: una referencia no se edita ni se borra, y su SKU no se vuelve a usar.
 */

import { describirVariante, type Producto } from "./producto.ts";

export type Referencia = {
    readonly varianteId: number;
    readonly productoId: number;
    readonly sku: string;
    /** El nombre del producto al crear la variante. */
    readonly producto: string;
    /** Sus valores, como «M / Negro». Vacío si el producto no tiene opciones. */
    readonly variante: string;
};

export class SkuOcupado extends Error {
    readonly sku: string;

    constructor(sku: string) {
        super(`El SKU ${sku} ya está en uso o lo usó una variante retirada`);
        this.name = "SkuOcupado";
        this.sku = sku;
    }
}

/** Registro de referencias. No tiene `borrar` ni `editar`: es el contrato el que impide perder historia. */
export interface Referencias {
    todas(): readonly Referencia[];
    buscar(varianteId: number): Referencia | undefined;
    buscarPorSku(sku: string): Referencia | undefined;
    /** Lanza SkuOcupado si el SKU ya tiene referencia, y Error si la variante ya la tiene. */
    anotar(referencia: Referencia): void;
}

export class ReferenciasEnMemoria implements Referencias {
    private readonly porVariante = new Map<number, Referencia>();

    constructor(iniciales: readonly Referencia[] = []) {
        for (const referencia of iniciales) {
            this.anotar(referencia);
        }
    }

    todas(): readonly Referencia[] {
        return [...this.porVariante.values()];
    }

    buscar(varianteId: number): Referencia | undefined {
        return this.porVariante.get(varianteId);
    }

    buscarPorSku(sku: string): Referencia | undefined {
        return this.todas().find(r => r.sku === sku);
    }

    anotar(referencia: Referencia): void {
        if (this.buscarPorSku(referencia.sku) !== undefined) {
            throw new SkuOcupado(referencia.sku);
        }
        if (this.porVariante.has(referencia.varianteId)) {
            throw new Error(`La variante ${referencia.varianteId} ya tiene referencia`);
        }
        this.porVariante.set(referencia.varianteId, referencia);
    }
}

/** Las referencias de todas las variantes de un producto. */
export function referenciasDe(producto: Producto): Referencia[] {
    return producto.variantes.map(variante => ({
        varianteId: variante.id,
        productoId: producto.id,
        sku: variante.sku,
        producto: producto.nombre,
        variante: describirVariante(producto, variante),
    }));
}
