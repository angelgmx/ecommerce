import { describe, it, expect } from "vitest";
import { RepositorioEnMemoria } from "../repositorio.ts";

type Elemento = { id: number; nombre: string };

const camiseta: Elemento = { id: 1, nombre: "Camiseta" };
const gorra: Elemento = { id: 2, nombre: "Gorra" };

describe("RepositorioEnMemoria", () => {
    it("empieza vacío si no se le da nada", () => {
        expect(new RepositorioEnMemoria<Elemento>().todos()).toEqual([]);
    });

    it("arranca con los elementos iniciales", () => {
        const repo = new RepositorioEnMemoria([camiseta, gorra]);

        expect(repo.todos()).toEqual([camiseta, gorra]);
    });

    it("busca por id", () => {
        const repo = new RepositorioEnMemoria([camiseta, gorra]);

        expect(repo.buscarPorId(2)).toEqual(gorra);
        expect(repo.buscarPorId(99)).toBeUndefined();
    });

    it("guardar crea si no existe", () => {
        const repo = new RepositorioEnMemoria<Elemento>();

        repo.guardar(camiseta);

        expect(repo.todos()).toEqual([camiseta]);
    });

    it("guardar sustituye si ya existe, sin duplicar", () => {
        const repo = new RepositorioEnMemoria([camiseta]);

        repo.guardar({ ...camiseta, nombre: "Camiseta larga" });

        expect(repo.todos()).toEqual([{ ...camiseta, nombre: "Camiseta larga" }]);
    });

    it("borrar devuelve true si existía y lo quita", () => {
        const repo = new RepositorioEnMemoria([camiseta, gorra]);

        expect(repo.borrar(1)).toBe(true);
        expect(repo.todos()).toEqual([gorra]);
    });

    it("borrar devuelve false si no existía", () => {
        const repo = new RepositorioEnMemoria([camiseta]);

        expect(repo.borrar(99)).toBe(false);
    });

    it("vale también para ids de texto", () => {
        const repo = new RepositorioEnMemoria([{ id: "a1", total: 100 }]);

        expect(repo.buscarPorId("a1")).toEqual({ id: "a1", total: 100 });
    });
});
