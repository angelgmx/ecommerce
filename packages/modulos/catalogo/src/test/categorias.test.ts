import { describe, it, expect } from "vitest";
import { RepositorioEnMemoria } from "@openecommerce/compartido";
import {
    borrarCategoria,
    crearCategoria,
    ErrorCategoria,
    idsDeLaRama,
    moverCategoria,
    renombrarCategoria,
    type Categoria,
    type MotivoErrorCategoria,
} from "../categorias.ts";
import { productoSimple } from "../pruebas.ts";

/** Ropa (1) → Camisetas (2) → Manga larga (3); Calzado (4). */
function arbol(): RepositorioEnMemoria<Categoria> {
    return new RepositorioEnMemoria<Categoria>([
        { id: 1, nombre: "Ropa" },
        { id: 2, nombre: "Camisetas", madreId: 1 },
        { id: 3, nombre: "Manga larga", madreId: 2 },
        { id: 4, nombre: "Calzado" },
    ]);
}

function motivo(accion: () => unknown): MotivoErrorCategoria | undefined {
    try {
        accion();
    } catch (error) {
        if (error instanceof ErrorCategoria) return error.motivo;
        throw error;
    }
    return undefined;
}

describe("crearCategoria", () => {
    it("crea una categoría en la raíz con el siguiente id y el nombre sin espacios", () => {
        const repo = arbol();

        const categoria = crearCategoria(repo, { nombre: "  Hogar " });

        expect(categoria).toEqual({ id: 5, nombre: "Hogar" });
        expect(repo.buscarPorId(5)).toEqual(categoria);
    });

    it("crea una subcategoría dentro de una que existe", () => {
        expect(crearCategoria(arbol(), { nombre: "Botas", madreId: 4 })).toEqual({ id: 5, nombre: "Botas", madreId: 4 });
    });

    it("rechaza un nombre en blanco", () => {
        expect(() => crearCategoria(arbol(), { nombre: "   " })).toThrow();
    });

    it("rechaza una madre que no existe", () => {
        expect(motivo(() => crearCategoria(arbol(), { nombre: "Botas", madreId: 99 }))).toBe("NO_ENCONTRADA");
    });

    it("rechaza un nombre repetido entre hermanas, sin distinguir mayúsculas", () => {
        expect(motivo(() => crearCategoria(arbol(), { nombre: "camisetas", madreId: 1 }))).toBe("NOMBRE_REPETIDO");
    });

    it("admite el mismo nombre en otra rama", () => {
        expect(crearCategoria(arbol(), { nombre: "Camisetas", madreId: 4 }).id).toBe(5);
    });
});

describe("renombrarCategoria", () => {
    it("cambia el nombre y lo guarda", () => {
        const repo = arbol();

        renombrarCategoria(repo, 4, "Zapatos");

        expect(repo.buscarPorId(4)?.nombre).toBe("Zapatos");
    });

    it("puede cambiar solo las mayúsculas de su propio nombre", () => {
        expect(renombrarCategoria(arbol(), 1, "ROPA").nombre).toBe("ROPA");
    });

    it("rechaza el nombre de una hermana", () => {
        expect(motivo(() => renombrarCategoria(arbol(), 4, "Ropa"))).toBe("NOMBRE_REPETIDO");
    });

    it("rechaza una categoría que no existe", () => {
        expect(motivo(() => renombrarCategoria(arbol(), 99, "Otra"))).toBe("NO_ENCONTRADA");
    });
});

describe("moverCategoria", () => {
    it("la mueve dentro de otra con todo lo que tiene debajo", () => {
        const repo = arbol();

        moverCategoria(repo, 2, 4);

        expect(repo.buscarPorId(2)?.madreId).toBe(4);
        expect(idsDeLaRama(repo.todos(), 4)).toEqual([4, 2, 3]);
    });

    it("sin madre, la lleva a la raíz", () => {
        expect(moverCategoria(arbol(), 3)).toEqual({ id: 3, nombre: "Manga larga" });
    });

    it("rechaza meterla dentro de sí misma", () => {
        expect(motivo(() => moverCategoria(arbol(), 2, 2))).toBe("CIRCULAR");
    });

    it("rechaza meterla dentro de una descendiente: el árbol no forma círculos", () => {
        const repo = arbol();

        expect(motivo(() => moverCategoria(repo, 1, 3))).toBe("CIRCULAR");
        expect(repo.buscarPorId(1)?.madreId).toBeUndefined();
    });

    it("rechaza una madre que no existe", () => {
        expect(motivo(() => moverCategoria(arbol(), 2, 99))).toBe("NO_ENCONTRADA");
    });

    it("rechaza el destino si allí ya hay una con su nombre", () => {
        const repo = arbol();
        crearCategoria(repo, { nombre: "Manga larga", madreId: 1 });

        expect(motivo(() => moverCategoria(repo, 3, 1))).toBe("NOMBRE_REPETIDO");
    });
});

describe("borrarCategoria", () => {
    it("borra una categoría vacía", () => {
        const repo = arbol();

        borrarCategoria(repo, [], 4);

        expect(repo.buscarPorId(4)).toBeUndefined();
    });

    it("rechaza una categoría con productos y dice cuántos tiene", () => {
        const repo = arbol();
        const productos = [productoSimple(1, "Zapatilla", 5990, 4)];

        expect(() => borrarCategoria(repo, productos, 4)).toThrow(/tiene 1 productos/);
        expect(motivo(() => borrarCategoria(repo, productos, 4))).toBe("CON_PRODUCTOS");
        expect(repo.buscarPorId(4)).toBeDefined();
    });

    it("rechaza una categoría con subcategorías", () => {
        expect(motivo(() => borrarCategoria(arbol(), [], 1))).toBe("CON_SUBCATEGORIAS");
    });

    it("rechaza una categoría que no existe", () => {
        expect(motivo(() => borrarCategoria(arbol(), [], 99))).toBe("NO_ENCONTRADA");
    });
});
