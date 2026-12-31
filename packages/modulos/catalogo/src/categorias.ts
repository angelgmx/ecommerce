/**
 * Categorías: un árbol que crea y reorganiza la tienda.
 * Las reglas que piden conocer otras categorías o los productos no caben en el esquema de Zod:
 * son funciones que reciben esos datos y lanzan ErrorCategoria con el motivo.
 */

import { z } from "zod";
import type { Repositorio } from "@openecommerce/compartido";
import type { Producto } from "./producto.ts";

export const EsquemaNuevaCategoria = z.object({
    nombre: z.string().trim().min(1).max(60),
    madreId: z.number().int().positive().optional(),
});

export type NuevaCategoria = z.input<typeof EsquemaNuevaCategoria>;

export type Categoria = {
    readonly id: number;
    readonly nombre: string;
    /** La categoría que la contiene. Sin ella, está en la raíz del árbol. */
    readonly madreId?: number;
};

export type MotivoErrorCategoria =
    | "NO_ENCONTRADA"
    | "NOMBRE_REPETIDO"
    | "CIRCULAR"
    | "CON_PRODUCTOS"
    | "CON_SUBCATEGORIAS";

export class ErrorCategoria extends Error {
    readonly motivo: MotivoErrorCategoria;

    constructor(motivo: MotivoErrorCategoria, mensaje: string) {
        super(mensaje);
        this.name = "ErrorCategoria";
        this.motivo = motivo;
    }
}

/** Devuelve la categoría con ese id. Lanza ErrorCategoria si no existe. */
export function comprobarCategoria(categorias: readonly Categoria[], id: number): Categoria {
    const categoria = categorias.find(c => c.id === id);
    if (categoria === undefined) {
        throw new ErrorCategoria("NO_ENCONTRADA", `La categoría ${id} no existe`);
    }
    return categoria;
}

/** El id de la categoría y los de todas las que tiene debajo, a cualquier profundidad. */
export function idsDeLaRama(categorias: readonly Categoria[], id: number): number[] {
    const rama = [id];
    for (let i = 0; i < rama.length; i++) {
        for (const hija of categorias.filter(c => c.madreId === rama[i])) {
            rama.push(hija.id);
        }
    }
    return rama;
}

function normalizar(nombre: string): string {
    return nombre.trim().toLowerCase();
}

/** Dos hermanas no se llaman igual; en ramas distintas, sí. `excepto` es la propia categoría al renombrarla o moverla. */
function comprobarNombreLibre(categorias: readonly Categoria[], nombre: string, madreId: number | undefined, excepto?: number): void {
    const ocupado = categorias.some(
        c => c.id !== excepto && c.madreId === madreId && normalizar(c.nombre) === normalizar(nombre),
    );
    if (ocupado) {
        throw new ErrorCategoria("NOMBRE_REPETIDO", `Ya hay una categoría «${nombre}» en ese nivel`);
    }
}

function siguienteId(categorias: readonly Categoria[]): number {
    return Math.max(0, ...categorias.map(c => c.id)) + 1;
}

export function crearCategoria(repo: Repositorio<Categoria>, entrada: NuevaCategoria): Categoria {
    const { nombre, madreId } = EsquemaNuevaCategoria.parse(entrada);
    const categorias = repo.todos();

    if (madreId !== undefined) {
        comprobarCategoria(categorias, madreId);
    }
    comprobarNombreLibre(categorias, nombre, madreId);

    const categoria: Categoria = { id: siguienteId(categorias), nombre, ...(madreId !== undefined && { madreId }) };
    repo.guardar(categoria);
    return categoria;
}

export function renombrarCategoria(repo: Repositorio<Categoria>, id: number, nombreNuevo: string): Categoria {
    const { nombre } = EsquemaNuevaCategoria.pick({ nombre: true }).parse({ nombre: nombreNuevo });
    const categorias = repo.todos();
    const categoria = comprobarCategoria(categorias, id);
    comprobarNombreLibre(categorias, nombre, categoria.madreId, id);

    const renombrada: Categoria = { ...categoria, nombre };
    repo.guardar(renombrada);
    return renombrada;
}

/** Mueve la categoría, con todo lo que tiene debajo, dentro de `madreId`, o a la raíz si no se indica. */
export function moverCategoria(repo: Repositorio<Categoria>, id: number, madreId?: number): Categoria {
    const categorias = repo.todos();
    const categoria = comprobarCategoria(categorias, id);

    if (madreId !== undefined) {
        comprobarCategoria(categorias, madreId);
        if (idsDeLaRama(categorias, id).includes(madreId)) {
            throw new ErrorCategoria("CIRCULAR", `La categoría ${id} no puede quedar dentro de sí misma ni de una de sus subcategorías`);
        }
    }
    comprobarNombreLibre(categorias, categoria.nombre, madreId, id);

    const { madreId: _anterior, ...sinMadre } = categoria;
    const movida: Categoria = madreId === undefined ? sinMadre : { ...sinMadre, madreId };
    repo.guardar(movida);
    return movida;
}

/** Solo se borra una categoría vacía, sin productos ni subcategorías. */
export function borrarCategoria(repo: Repositorio<Categoria>, productos: readonly Producto[], id: number): void {
    const categorias = repo.todos();
    comprobarCategoria(categorias, id);

    const conProductos = productos.filter(p => p.categoriaId === id).length;
    if (conProductos > 0) {
        throw new ErrorCategoria("CON_PRODUCTOS", `La categoría ${id} tiene ${conProductos} productos: muévelos antes de borrarla`);
    }
    if (categorias.some(c => c.madreId === id)) {
        throw new ErrorCategoria("CON_SUBCATEGORIAS", `La categoría ${id} tiene subcategorías: muévelas antes de borrarla`);
    }

    repo.borrar(id);
}
