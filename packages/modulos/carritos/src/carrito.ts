/**
 * Carrito de la compra: una lista de líneas con la variante y sus unidades.
 * Las funciones nunca modifican el carrito que reciben: devuelven uno nuevo.
 */

/** Una línea del carrito. Guarda solo el id: el nombre y el precio ya están en el catálogo. */
export type LineaCarrito = {
    varianteId: number;
    cantidad: number;
};

/** Alias de tipo: Carrito es otro nombre para «array de LineaCarrito». */
export type Carrito = LineaCarrito[];

/**
 * Mete unidades de una variante en el carrito.
 * Si no estaba, crea una línea nueva al final; si ya estaba, suma la cantidad.
 */
export function anadir(carrito: Carrito, varianteId: number, cantidad: number): Carrito {
    // some: ¿hay alguna línea con esta variante? Devuelve true o false.
    const estaEnCarrito = carrito.some(linea => linea.varianteId === varianteId);

    if (!estaEnCarrito) {
        // Spread de array: copia todas las líneas y añade la nueva al final.
        return [...carrito, { varianteId, cantidad }];
    }

    // map: recorre todas las líneas y devuelve un array nuevo del mismo tamaño.
    return carrito.map(linea => {
        if (linea.varianteId === varianteId) {
            // Spread de objeto: copia la línea y pisa la cantidad con la suma.
            return { ...linea, cantidad: linea.cantidad + cantidad };
        }
        // Las demás salen tal cual: son las mismas, no copias.
        return linea;
    });
}

/**
 * Saca una variante del carrito.
 * filter se queda con las líneas que NO son esa variante; si no estaba, el carrito sale igual.
 */
export function quitar(carrito: Carrito, varianteId: number): Carrito {
    return carrito.filter(linea => linea.varianteId !== varianteId);
}

/**
 * Pone la cantidad exacta de una variante (sustituye, no suma).
 * Con 0 o menos, quita la línea. Si la variante no está, el carrito sale igual.
 */
export function cambiarCantidad(carrito: Carrito, varianteId: number, cantidad: number): Carrito {
    if (cantidad <= 0) {
        return quitar(carrito, varianteId);
    }

    return carrito.map(linea => {
        if (linea.varianteId === varianteId) {
            return { ...linea, cantidad };
        }
        return linea;
    });
}

