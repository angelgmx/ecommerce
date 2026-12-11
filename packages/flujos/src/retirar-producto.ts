/**
 * Retirar un producto: lo quita del catálogo sin borrar su historia (ADR-0011).
 * Toca el catálogo, el inventario y los pedidos; las referencias de sus variantes se quedan.
 */

import { ProductoNoEncontrado, type Producto } from "@openecommerce/catalogo";
import type { Repositorio } from "@openecommerce/compartido";
import { StockInsuficiente, type Inventario } from "@openecommerce/inventario";
import type { Pedido } from "@openecommerce/pedidos";

export class ProductoConPedidosPendientes extends Error {
    readonly pedidos: readonly string[];

    constructor(productoId: number, pedidos: readonly string[]) {
        super(`El producto ${productoId} está en pedidos pagados sin enviar: ${pedidos.join(", ")}`);
        this.name = "ProductoConPedidosPendientes";
        this.pedidos = pedidos;
    }
}

/**
 * Comprueba todo antes de cambiar nada, para no dejar la retirada a medias:
 * lanza ProductoNoEncontrado, ProductoConPedidosPendientes o StockInsuficiente si hay unidades reservadas.
 * Después deja a 0 el stock de cada variante con un movimiento `retirada` y borra el producto del catálogo.
 */
export function retirarProducto(
    productos: Repositorio<Producto>,
    inventario: Inventario,
    pedidos: readonly Pedido[],
    productoId: number,
    nota?: string,
): void {
    const producto = productos.buscarPorId(productoId);
    if (producto === undefined) {
        throw new ProductoNoEncontrado(`El producto ${productoId} no existe en el catálogo`);
    }

    const variantes = producto.variantes.map(v => v.id);
    const pendientes = pedidos
        .filter(p => p.estado === "pagado" && p.lineas.some(l => variantes.includes(l.varianteId)))
        .map(p => p.id);
    if (pendientes.length > 0) {
        throw new ProductoConPedidosPendientes(productoId, pendientes);
    }

    for (const varianteId of variantes) {
        const reservada = inventario.existencias(varianteId)?.reservada ?? 0;
        if (reservada > 0) {
            throw new StockInsuficiente(varianteId, `La variante ${varianteId} tiene ${reservada} unidades reservadas`);
        }
    }

    for (const varianteId of variantes) {
        inventario.retirar(varianteId, nota);
    }
    productos.borrar(productoId);
}
