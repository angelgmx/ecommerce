import { describe, it, expect } from "vitest";
import { ProductosService } from "./productos.service.js";

describe("ProductosService", () => {
    it("listar devuelve los productos ordenados por id", () => {
        //1. prepraramos el servicio
        const servicio = new ProductosService

        //2. Ejecutar
        const productos = servicio.listar();

        //3. Comprobar
        const ids = productos.map(p => p.id)
        const idsOrdenados = ids.toSorted((a, b) => a - b)
        expect(ids).toEqual(idsOrdenados);

    })
})
