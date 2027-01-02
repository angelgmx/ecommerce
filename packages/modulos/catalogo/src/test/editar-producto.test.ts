import { describe, it, expect } from "vitest";
import { editarProducto } from "../editar-producto.ts";
import { ErrorCategoria, type Categoria } from "../categorias.ts";
import { ProductoNoEncontrado, type Producto } from "../producto.ts";
import { RepositorioEnMemoria } from "@openecommerce/compartido";

const categorias: Categoria[] = [
    { id: 1, nombre: "Ropa" },
    { id: 2, nombre: "Camisetas", madreId: 1 },
    { id: 3, nombre: "Sudaderas", madreId: 1 },
    { id: 4, nombre: "Gorras" },
];

const camiseta: Producto = {
    id: 1,
    nombre: "Camiseta",
    categoriaId: 2,
    opciones: [{ nombre: "Talla", valores: ["S", "L"] }],
    variantes: [
        { id: 1, sku: "CAM-L", precio: 2190, opciones: { Talla: "L" } },
        { id: 2, sku: "CAM-S", precio: 1990, opciones: { Talla: "S" } },
    ],
};

describe("editarProducto", () => {
    it("cambia solo los campos indicados y lo guarda", () => {
        const repo = new RepositorioEnMemoria([camiseta]);

        const editado = editarProducto(repo, categorias, 1, { nombre: "Camiseta larga" });

        expect(editado).toEqual({ ...camiseta, nombre: "Camiseta larga" });
        expect(repo.buscarPorId(1)).toEqual(editado);
    });

    it("un campo que llega como undefined no borra el valor actual", () => {
        const repo = new RepositorioEnMemoria([camiseta]);

        const editado = editarProducto(repo, categorias, 1, { nombre: undefined });

        expect(editado.nombre).toBe("Camiseta");
    });

    it("no modifica el producto original", () => {
        const repo = new RepositorioEnMemoria([camiseta]);

        editarProducto(repo, categorias, 1, { nombre: "Otra" });

        expect(camiseta.nombre).toBe("Camiseta");
    });

    it("cambia la categoría a otra que existe", () => {
        const repo = new RepositorioEnMemoria([camiseta]);

        expect(editarProducto(repo, categorias, 1, { categoriaId: 4 }).categoriaId).toBe(4);
    });

    it("rechaza una categoría que no existe y no guarda nada", () => {
        const repo = new RepositorioEnMemoria([camiseta]);

        expect(() => editarProducto(repo, categorias, 1, { categoriaId: 99 })).toThrow(ErrorCategoria);
        expect(repo.buscarPorId(1)).toEqual(camiseta);
    });

    it("lanza ProductoNoEncontrado si el id no existe", () => {
        const repo = new RepositorioEnMemoria([camiseta]);

        expect(() => editarProducto(repo, categorias, 99, { nombre: "Otra" })).toThrow(ProductoNoEncontrado);
    });

    describe("descripcion", () => {
        const conDescripcion: Producto = { ...camiseta, descripcion: "Algodón orgánico" };

        it("si no se envía, conserva la descripción que ya tenía", () => {
            const repo = new RepositorioEnMemoria([conDescripcion]);

            const editado = editarProducto(repo, categorias, 1, { nombre: "Camiseta larga" });

            expect(editado.descripcion).toBe("Algodón orgánico");
        });

        it("con null la borra del producto editado", () => {
            const repo = new RepositorioEnMemoria([conDescripcion]);

            const editado = editarProducto(repo, categorias, 1, { descripcion: null });

            expect(editado).not.toHaveProperty("descripcion");
            expect(repo.buscarPorId(1)).not.toHaveProperty("descripcion");
        });

        it("con null no modifica el producto original", () => {
            const repo = new RepositorioEnMemoria([conDescripcion]);

            editarProducto(repo, categorias, 1, { descripcion: null });

            expect(conDescripcion.descripcion).toBe("Algodón orgánico");
        });

        it("con un texto la sustituye", () => {
            const repo = new RepositorioEnMemoria([conDescripcion]);

            const editado = editarProducto(repo, categorias, 1, { descripcion: "Pesada y suave" });

            expect(editado.descripcion).toBe("Pesada y suave");
            expect(repo.buscarPorId(1)?.descripcion).toBe("Pesada y suave");
        });
    });
});
