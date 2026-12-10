/**
 * Checkout: convierte el carrito en un pedido.
 *
 * El carrito está vivo (guarda solo ids y siempre usa el precio actual del catálogo).
 * El pedido es una foto: copia nombre, SKU y precio en el momento de comprar.
 */

import { buscarVariante, describirVariante, type Producto } from "@openecommerce/catalogo";
import type { Carrito } from "@openecommerce/carritos";
import type { Inventario } from "@openecommerce/inventario";
import type { LineaPedido, Pedido } from "@openecommerce/pedidos";
import { ErrorCarrito, exigirDisponible } from "./carrito-seguro.ts";
import { subtotal } from "./descuentos.ts";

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
