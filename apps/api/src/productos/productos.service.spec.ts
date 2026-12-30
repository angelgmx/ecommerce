import { describe, it, expect } from "vitest";
import { catalogo } from "@openecommerce/catalogo";
import { RepositorioEnMemoria } from "@openecommerce/compartido";
import { ProductosService } from "./productos.service.js";

describe("ProductosService", () => {
    it("listar devuelve los productos ordenados por id", () => {
        //1. prepraramos el servicio
        const repositorio = new RepositorioEnMemoria(catalogo)
        const servicio = new ProductosService(repositorio)

        //2. Ejecutar
        const productos = servicio.listar();

        //3. Comprobar
        const ids = productos.map(p => p.id)
        const idsOrdenados = ids.toSorted((a, b) => a - b)
        expect(ids).toEqual(idsOrdenados);

    })
})
