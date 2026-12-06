/**
 * Pedido: convierte el carrito en un registro de la compra y lo hace avanzar por sus estados.
 *
 * El carrito está vivo (guarda solo ids y siempre usa el precio actual del catálogo).
 * El pedido es una foto: copia nombre, SKU y precio en el momento de comprar y ya no cambia.
 * Todos los importes van en céntimos enteros.
 */

import { describirVariante, type Producto } from "./producto.ts";
import type { Carrito } from "./carrito.ts";
import { buscarVariante } from "./catalogo.ts";
import { ErrorCarrito, exigirDisponible } from "./carrito-seguro.ts";
import { subtotal } from "./descuentos.ts";
import type { Inventario } from "./inventario.ts";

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

/**
 * Convierte el carrito en un pedido pendiente.
 * Si algo falla, lanza antes de devolver nada: no se crea ningún pedido a medias.
 * No descuenta stock; las reservas llegarán en la fase 5.
 * Lanza ErrorCarrito si el carrito está vacío, una variante no existe o falta stock.
 */
export function checkout(catalogo: Producto[], inventario: Inventario, carrito: Carrito): Pedido {
    if (carrito.length === 0) {
        throw new ErrorCarrito("El carrito está vacío");
    }

    // A diferencia de subtotal, aquí una variante inexistente no se ignora:
    // no se puede cobrar algo que ya no se vende.
    const lineas = carrito.map((linea): LineaPedido => {
        const encontrada = buscarVariante(catalogo, linea.varianteId);
        if (encontrada === undefined) {
            throw new ErrorCarrito(`La variante ${linea.varianteId} no existe`);
        }
        const { producto, variante } = encontrada;
        exigirDisponible(inventario, variante.id, producto.nombre, linea.cantidad);

        return {
            varianteId: variante.id,
            nombre: producto.nombre,
            variante: describirVariante(producto, variante),
            sku: variante.sku,
            precioUnitario: variante.precio,
            cantidad: linea.cantidad,
        };
    });

    return {
        id: crypto.randomUUID(),
        lineas,
        total: subtotal(catalogo, carrito),
        estado: "pendiente",
        fechaCreacion: new Date(),
    };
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

