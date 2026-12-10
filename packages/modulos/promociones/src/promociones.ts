/**
 * Promociones: los cupones que escribe el cliente y cómo rebajan un importe.
 * No conoce el catálogo ni el carrito: recibe el importe ya calculado, en céntimos enteros.
 */

export type TipoCupon = "porcentaje" | "fijo";

export type Cupon = { codigo: string; tipo: TipoCupon; valor: number };

export const CUPONES: readonly Cupon[] = [
    { codigo: "VERANO20", tipo: "porcentaje", valor: 20 },
    { codigo: "AHORRA5",  tipo: "fijo",       valor: 500   }, // -5 €
    { codigo: "MEGADTO",  tipo: "fijo",       valor: 10000 }, // -100 € (mayor que un carrito barato)
];

export class CuponNoValido extends Error {
    constructor(mensaje: string) {
        super(mensaje);
        this.name = "CuponNoValido";
    }
}

/** Normaliza un código de cupón: quita espacios y pasa a mayúsculas. */
function normalizarCodigo(codigo: string): string {
    return codigo.trim().toUpperCase();
}

export function buscarCupon(codigo: string): Cupon | undefined {
    const buscado = normalizarCodigo(codigo);
    return CUPONES.find(c => normalizarCodigo(c.codigo) === buscado);
}

function aplicarDescuento(totalCentimos: number, porcentaje: number): number {
    if(porcentaje < 0 || porcentaje > 100) {
        throw new Error(`El porcentaje debe estar entre 0 y 100 (recibido: ${porcentaje})`)
    }
    const descuento = Math.round(totalCentimos / 100 * porcentaje);
    return totalCentimos - descuento;
}

/**
 * El importe con el cupón aplicado.
 * Lanza CuponNoValido si el código no existe. Nunca devuelve un importe negativo.
 */
export function aplicarCupon(importe: number, codigo: string): number {
    const cupon = buscarCupon(codigo);
    if(cupon === undefined) {
        throw new CuponNoValido(`El cupón ${codigo} no existe`);
    }

    switch (cupon.tipo) {
        case "porcentaje":
            return aplicarDescuento(importe, cupon.valor);
        case "fijo":
            return Math.max(0, importe - cupon.valor);
    }
}
