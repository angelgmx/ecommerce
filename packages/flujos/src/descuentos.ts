/**
 * Subtotal del carrito y total con cupón: une el catálogo y el carrito con las promociones.
 * Todos los importes van en céntimos enteros.
 */

import { buscarVariante, type Producto } from "@openecommerce/catalogo";
import type { Carrito } from "@openecommerce/carritos";
import { aplicarCupon, type Cupon } from "@openecommerce/promociones";

// Si una línea apunta a una variante que ya no está en el catálogo, no suma nada.
export function subtotal(catalogo: Producto[], carrito: Carrito): number {
    const total = carrito.reduce((acc, linea) => {
        const encontrada = buscarVariante(catalogo, linea.varianteId);
        if (encontrada === undefined) return acc;
        return acc + encontrada.variante.precio * linea.cantidad;
    }, 0);

    return total;
}

/**
 * Subtotal del carrito con el cupón aplicado. `ahora` decide si el cupón ha caducado.
 * Lanza CuponNoValido si el cupón no vale. Nunca devuelve un total negativo.
 */
export function totalConCupon(catalogo: Producto[], carrito: Carrito, cupones: readonly Cupon[], codigo: string, ahora: Date): number {
    return aplicarCupon(cupones, subtotal(catalogo, carrito), codigo, ahora);
}
