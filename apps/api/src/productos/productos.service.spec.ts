import { describe, it, expect } from "vitest";
import { catalogo, categoriasDeEjemplo, precioDesde } from "@openecommerce/catalogo";
import { RepositorioEnMemoria } from "@openecommerce/compartido";
import { ProductosService } from "./productos.service.js";

function crearServicio(): ProductosService {
    const productos = new RepositorioEnMemoria(catalogo);
    const categorias = new RepositorioEnMemoria(categoriasDeEjemplo);
    return new ProductosService(productos, categorias);
}

describe("ProductosService", () => {
    it("listar devuelve los productos ordenados por id", () => {
        //1. prepraramos el servicio
        const servicio = crearServicio();

        //2. Ejecutar
        const productos = servicio.listar();

        //3. Comprobar
        const ids = productos.map(p => p.id)
        const idsOrdenados = ids.toSorted((a, b) => a - b)
        expect(ids).toEqual(idsOrdenados);

    })
    it("con orden precio devuelve más barato al más caro", () => {
        // 1. Preparar: llenar la despensa y dársela al servicio
        const servicio = crearServicio();

        // 2. Ejecutar: pedir la lista por precio
        const productos = servicio.listar("precio");

        // 3. Comprobar: los precios salen de menor a mayor
        const precios = productos.map(p => precioDesde(p));
        const preciosOrdenados = precios.toSorted((a, b) => a - b);
        expect(precios).toEqual(preciosOrdenados);
    });
    it("con orden -precio devuelve del más caro al más barato", () => {
        // 1. Preparar: llenar la despensa y dársela al servicio
        const servicio = crearServicio();

        // 2. Ejecutar: pedir la lista por precio
        const productos = servicio.listar("-precio");

        // 3. Comprobar: los precios salen de mayor a menor
        const precios = productos.map(p => precioDesde(p));
        const preciosOrdenados = precios.toSorted((a, b) => b - a);
        expect(precios).toEqual(preciosOrdenados);
    });
})
