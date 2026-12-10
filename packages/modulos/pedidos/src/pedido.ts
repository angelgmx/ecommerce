/**
 * Pedido: el registro de una compra y los estados por los que avanza.
 *
 * El pedido es una foto: copia nombre, SKU y precio en el momento de comprar y ya no cambia.
 * Todos los importes van en céntimos enteros.
 */

/** Ciclo de vida de un pedido. Solo avanza: pendiente → pagado → enviado. */
export type EstadoPedido = "pendiente" | "pagado" | "enviado";

/**
 * Una fila del pedido. Copia los datos de la variante al comprar, para que el pedido
 * siga siendo correcto aunque cambie de precio o se borre del catálogo.
 */
export type LineaPedido = {
    readonly varianteId: number;
    readonly nombre: string;
    /** Los valores elegidos, como «M / Negro». Vacío si el producto no tiene opciones. */
    readonly variante: string;
    readonly sku: string;
    readonly precioUnitario: number;
    readonly cantidad: number;
};

/**
 * Registro de una compra. Todo es readonly, también el array de líneas por dentro:
 * un pedido no se edita, se crea uno nuevo con el cambio.
 */
export type Pedido = {
    readonly id: string;
    readonly lineas: readonly LineaPedido[];
    readonly total: number;
    readonly estado: EstadoPedido;
    readonly fechaCreacion: Date;
};

/** Error propio del pedido: permite distinguir en un catch sus fallos de los del carrito. */
export class ErrorPedido extends Error {
    constructor(mensaje: string) {
        super(mensaje);
        this.name = "ErrorPedido";
    }
}

/** Pasa un pedido pendiente a pagado. Devuelve uno nuevo; el original no cambia. */
export function pagar(pedido: Pedido): Pedido {
    if (pedido.estado !== "pendiente") {
        throw new ErrorPedido(`No se puede pagar un pedido en estado ${pedido.estado}`);
    }
    return { ...pedido, estado: "pagado" };
}

/** Pasa un pedido pagado a enviado. Devuelve uno nuevo; el original no cambia. */
export function enviar(pedido: Pedido): Pedido {
    if (pedido.estado !== "pagado") {
        throw new ErrorPedido(`No se puede enviar un pedido en estado ${pedido.estado}`);
    }
    return { ...pedido, estado: "enviado" };
}

