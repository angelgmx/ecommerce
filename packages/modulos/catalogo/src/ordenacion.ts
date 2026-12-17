/**
 * Ordenación del catálogo por id o por precio «desde».
 * Todas las funciones devuelven una copia sin modificar la lista recibida.
 * La API llama a `ordenar` con el criterio elegido.
 */

import { precioDesde } from "./catalogo.ts";
import type { Producto } from "./producto.ts";

/** Criterios de ordenación del catálogo por id o por precio «desde». */
export type CriterioOrden = "id" | "precio-asc" | "precio-desc";

/** Devuelve una copia del catálogo ordenada según el criterio indicado. */
export function ordenar(catalogo: readonly Producto[], criterio: CriterioOrden): Producto[] {
    switch (criterio) {
        case "id":
            return ordenarPorId(catalogo);
        case "precio-asc":
            return ordenarPorPrecio(catalogo, "asc");
        case "precio-desc":
            return ordenarPorPrecio(catalogo, "desc");
    }
}

/** Devuelve una copia del catálogo ordenada por id de menor a mayor. */
export function ordenarPorId(catalogo: readonly Producto[]): Producto[] {
    return catalogo.toSorted((a, b) => a.id - b.id);
}

/**
 * Devuelve una copia ordenada por precio «desde», de más barato a más caro ("asc", por defecto)
 * o de más caro a más barato ("desc"). A igual precio, ordena por id ascendente. No toca el original.
 */
export function ordenarPorPrecio(catalogo: readonly Producto[], direccion: "asc" | "desc" = "asc"): Producto[] {
    return catalogo.toSorted((a, b) => {
        const precioA = precioDesde(a);
        const precioB = precioDesde(b);

        if (precioA !== precioB) {
            if (direccion === "asc") {
                return precioA - precioB;
            }
            return precioB - precioA;
        }

        return a.id - b.id;
    });
}
