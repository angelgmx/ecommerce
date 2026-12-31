/**
 * Promociones: los cupones que crea la tienda y cómo rebajan un importe.
 * No conoce el catálogo ni el carrito: recibe el importe ya calculado, en céntimos enteros.
 */

import { z } from "zod";
import type { Repositorio } from "@openecommerce/compartido";

export const EsquemaNuevoCupon = z
    .object({
        /** Sin espacios y en mayúsculas: «verano20 » y «VERANO20» son el mismo cupón. */
        codigo: z.string().trim().toUpperCase().min(1).max(32).regex(/^[A-Z0-9]+(-[A-Z0-9]+)*$/),
        tipo: z.enum(["porcentaje", "fijo"]),
        /** Porcentaje de 1 a 100, o importe fijo en céntimos. */
        valor: z.number().int(),
        activo: z.boolean().default(true),
        /** El cupón vale hasta este momento, incluido. */
        caducaEl: z.date().optional(),
        /** Subtotal mínimo, en céntimos, para poder usarlo. */
        importeMinimo: z.number().int().positive().optional(),
    })
    .superRefine((cupon, ctx) => {
        if (cupon.tipo === "porcentaje" && (cupon.valor < 1 || cupon.valor > 100)) {
            ctx.addIssue({ code: "custom", message: "un porcentaje va de 1 a 100", path: ["valor"] });
        }
        if (cupon.tipo === "fijo" && cupon.valor <= 0) {
            ctx.addIssue({ code: "custom", message: "un importe fijo es mayor que 0", path: ["valor"] });
        }
    });

export type NuevoCupon = z.input<typeof EsquemaNuevoCupon>;
export type Cupon = Readonly<{ id: number } & z.output<typeof EsquemaNuevoCupon>>;
export type TipoCupon = Cupon["tipo"];

/** Datos de ejemplo, como el catálogo: con ellos arranca el repositorio en memoria. */
export const cuponesDeEjemplo: Cupon[] = [
    { id: 1, codigo: "VERANO20", tipo: "porcentaje", valor: 20, activo: true },
    { id: 2, codigo: "AHORRA5", tipo: "fijo", valor: 500, activo: true },
    { id: 3, codigo: "MEGADTO", tipo: "fijo", valor: 10000, activo: true },
];

export type MotivoCuponNoValido = "NO_EXISTE" | "PAUSADO" | "CADUCADO" | "IMPORTE_MINIMO";

export class CuponNoValido extends Error {
    readonly motivo: MotivoCuponNoValido;

    constructor(motivo: MotivoCuponNoValido, mensaje: string) {
        super(mensaje);
        this.name = "CuponNoValido";
        this.motivo = motivo;
    }
}

export class CuponRepetido extends Error {
    constructor(codigo: string) {
        super(`Ya existe un cupón con el código ${codigo}`);
        this.name = "CuponRepetido";
    }
}

function normalizarCodigo(codigo: string): string {
    return codigo.trim().toUpperCase();
}

export function buscarCupon(cupones: readonly Cupon[], codigo: string): Cupon | undefined {
    const buscado = normalizarCodigo(codigo);
    return cupones.find(c => c.codigo === buscado);
}

function obtenerCupon(cupones: readonly Cupon[], codigo: string): Cupon {
    const cupon = buscarCupon(cupones, codigo);
    if (cupon === undefined) {
        throw new CuponNoValido("NO_EXISTE", `El cupón ${normalizarCodigo(codigo)} no existe`);
    }
    return cupon;
}

export function crearCupon(repo: Repositorio<Cupon>, entrada: NuevoCupon): Cupon {
    const datos = EsquemaNuevoCupon.parse(entrada);
    const cupones = repo.todos();
    if (buscarCupon(cupones, datos.codigo) !== undefined) {
        throw new CuponRepetido(datos.codigo);
    }

    const cupon: Cupon = { id: Math.max(0, ...cupones.map(c => c.id)) + 1, ...datos };
    repo.guardar(cupon);
    return cupon;
}

function cambiarActivo(repo: Repositorio<Cupon>, codigo: string, activo: boolean): Cupon {
    const cambiado: Cupon = { ...obtenerCupon(repo.todos(), codigo), activo };
    repo.guardar(cambiado);
    return cambiado;
}

export function pausarCupon(repo: Repositorio<Cupon>, codigo: string): Cupon {
    return cambiarActivo(repo, codigo, false);
}

export function reanudarCupon(repo: Repositorio<Cupon>, codigo: string): Cupon {
    return cambiarActivo(repo, codigo, true);
}

/**
 * Devuelve el cupón si vale ahora para ese importe.
 * Lanza CuponNoValido con el motivo: no existe, pausado, caducado o importe por debajo del mínimo.
 */
export function comprobarCupon(cupones: readonly Cupon[], codigo: string, importe: number, ahora: Date): Cupon {
    const cupon = obtenerCupon(cupones, codigo);

    if (!cupon.activo) {
        throw new CuponNoValido("PAUSADO", `El cupón ${cupon.codigo} está pausado`);
    }
    if (cupon.caducaEl !== undefined && ahora > cupon.caducaEl) {
        throw new CuponNoValido("CADUCADO", `El cupón ${cupon.codigo} caducó el ${cupon.caducaEl.toISOString().slice(0, 10)}`);
    }
    if (cupon.importeMinimo !== undefined && importe < cupon.importeMinimo) {
        throw new CuponNoValido("IMPORTE_MINIMO", `El cupón ${cupon.codigo} necesita un subtotal de al menos ${cupon.importeMinimo} céntimos`);
    }
    return cupon;
}

/** El importe con el cupón aplicado. Lanza CuponNoValido si no vale. Nunca devuelve un importe negativo. */
export function aplicarCupon(cupones: readonly Cupon[], importe: number, codigo: string, ahora: Date): number {
    const cupon = comprobarCupon(cupones, codigo, importe, ahora);

    switch (cupon.tipo) {
        case "porcentaje":
            return importe - Math.round((importe * cupon.valor) / 100);
        case "fijo":
            return Math.max(0, importe - cupon.valor);
    }
}
