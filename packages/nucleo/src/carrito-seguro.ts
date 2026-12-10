import type { Producto } from "./producto.ts";
import { buscarVariante } from "./catalogo.ts";
import type { Carrito } from "./carrito.ts";
import { anadir, cambiarCantidad } from "./carrito.ts";
import { disponible, type Inventario } from "./inventario.ts";

// Comprueba cada operación contra el catálogo y el inventario antes de llamar a carrito.ts.

// Error propio del carrito: permite distinguir en un catch los fallos del carrito de cualquier otro.
export class ErrorCarrito extends Error {
    constructor(mensaje: string) {
        super(mensaje);
        this.name = "ErrorCarrito";
    }
}

/** Lanza ErrorCarrito si el inventario no tiene `cantidad` unidades disponibles de la variante. */
export function exigirDisponible(inventario: Inventario, varianteId: number, nombre: string, cantidad: number): void {
    if (!inventario.hayDisponible(varianteId, cantidad)) {
        const existencias = inventario.existencias(varianteId);
        const quedan = existencias === undefined ? 0 : disponible(existencias);
        throw new ErrorCarrito(`No hay stock suficiente de "${nombre}": pides ${cantidad}, quedan ${quedan}`);
    }
}

/** Busca la variante en el catálogo y devuelve el nombre de su producto. Lanza ErrorCarrito si no existe. */
function nombreDeVariante(catalogo: Producto[], varianteId: number): string {
    const encontrada = buscarVariante(catalogo, varianteId);
    if (encontrada === undefined) {
        throw new ErrorCarrito(`La variante ${varianteId} no existe`);
    }
    return encontrada.producto.nombre;
}

// Añade unidades de una variante al carrito si la cantidad es válida, la variante existe
// y hay stock para lo que ya había más lo nuevo. Si no, lanza un ErrorCarrito.
export function anadirSeguro(catalogo: Producto[], inventario: Inventario, carrito: Carrito, varianteId: number, cantidad: number): Carrito {
    if (!Number.isInteger(cantidad) || cantidad <= 0) {
        throw new ErrorCarrito(`La cantidad debe ser un número entero mayor que 0 (recibido: ${cantidad})`);
    }

    const nombre = nombreDeVariante(catalogo, varianteId);
    const yaEnCarrito = carrito.find(linea => linea.varianteId === varianteId)?.cantidad ?? 0;
    exigirDisponible(inventario, varianteId, nombre, yaEnCarrito + cantidad);

    return anadir(carrito, varianteId, cantidad);
}

// Sustituye la cantidad de una variante del carrito (0 la quita) si la cantidad es válida,
// la variante existe y hay stock para la cantidad nueva. Si no, lanza un ErrorCarrito.
export function cambiarCantidadSeguro(catalogo: Producto[], inventario: Inventario, carrito: Carrito, varianteId: number, cantidad: number): Carrito {
    if (!Number.isInteger(cantidad) || cantidad < 0) {
        throw new ErrorCarrito(`La cantidad debe ser un número entero mayor o igual que 0 (recibido: ${cantidad})`);
    }

    const nombre = nombreDeVariante(catalogo, varianteId);
    if (cantidad > 0) {
        exigirDisponible(inventario, varianteId, nombre, cantidad);
    }

    return cambiarCantidad(carrito, varianteId, cantidad);
}
