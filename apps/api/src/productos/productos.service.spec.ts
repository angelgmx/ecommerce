import { describe, it, expect } from "vitest";
import { catalogo, categoriasDeEjemplo, ErrorCategoria, precioDesde, ProductoNoEncontrado, referenciasDe, ReferenciasEnMemoria } from "@openecommerce/catalogo";
import type { NuevoProducto } from "@openecommerce/catalogo";
import { RepositorioEnMemoria } from "@openecommerce/compartido";
import { InventarioEnMemoria } from "@openecommerce/inventario";
import { ProductosService } from "./productos.service.js";

/** Un servicio con los datos de ejemplo y el inventario que usa, para poder mirar sus existencias. */
function crearServicioConInventario() {
    const productos = new RepositorioEnMemoria(catalogo);
    const categorias = new RepositorioEnMemoria(categoriasDeEjemplo);
    const referencias = new ReferenciasEnMemoria(catalogo.flatMap(referenciasDe));
    const inventario = new InventarioEnMemoria();
    for (const producto of catalogo) {
        for (const variante of producto.variantes) {
            inventario.darDeAlta(variante.id, 0);
        }
    }
    const servicio = new ProductosService(productos, categorias, referencias, inventario);
    return { servicio, inventario };
}

function crearServicio(): ProductosService {
    return crearServicioConInventario().servicio;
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
    it("con una categoría devuelve sus productos y los de sus subcategorías", () => {
        const servicio = crearServicio();

        const productos = servicio.listar(undefined, 1);

        const ids = productos.map(p => p.id);
        expect(ids).toEqual([1,2,3,5]);
    });
    it("con categoría y orden aplica los dos", () => {
        // 1. Preparar: el servicio con los datos de ejemplo
        const servicio = crearServicio();

        // 2. Ejecutar: pedir la categoría 1 (Ropa) ordenada por precio, en los dos sentidos
        const ascendente = servicio.listar("precio", 1);
        const descendente = servicio.listar("-precio", 1);

        // 3. Comprobar: solo salen los productos de Ropa, ordenados por su precio
        expect(ascendente.map(p => p.id)).toEqual([5, 1, 2, 3]);
        expect(descendente.map(p => p.id)).toEqual([3, 2, 1, 5]);
    });
    it("el producto buscado por id existe", () => {
        const servicio = crearServicio();

        const producto = servicio.buscarPorId(2);

        expect(producto.nombre).toBe("Sudadera");
    });
    it("el producto no existe", () => {
        const servicio = crearServicio();
        expect(() => servicio.buscarPorId(999)).toThrow("999");
    })
    it("con una categoría que no existe lanza ErrorCategoria con motivo NO_ENCONTRADA", () => {
        // 1. Preparar: el servicio con los datos de ejemplo
        const servicio = crearServicio();

        // 2. Ejecutar: pedir una categoría que no existe (999), guardando el error que salga
        let error: unknown;
        try {
            servicio.listar(undefined, 999);
        } catch (e) {
            error = e;
        }

        // 3. Comprobar: es un ErrorCategoria y su motivo es NO_ENCONTRADA
        expect(error).toBeInstanceOf(ErrorCategoria);
        expect((error as ErrorCategoria).motivo).toBe("NO_ENCONTRADA");
    });
    it("con una categoría sin productos devuelve una lista vacía", () => {
        // 1. Preparar: el servicio con los datos de ejemplo
        const servicio = crearServicio();

        // 2. Ejecutar: pedir Gorras (8), que existe pero no tiene productos
        const productos = servicio.listar(undefined, 8);

        // 3. Comprobar: la lista sale vacía
        expect(productos).toEqual([]);
    });
    it("editar cambia el campo enviado y conserva el resto del producto", () => {
        const servicio = crearServicio();
        const antes = servicio.buscarPorId(2);

        const editado = servicio.editar(2, { nombre: "Sudadera polar" });

        expect(editado.nombre).toBe("Sudadera polar");
        expect(editado.categoriaId).toBe(antes.categoriaId);
        expect(editado.variantes).toEqual(antes.variantes);
        expect(servicio.buscarPorId(2).nombre).toBe("Sudadera polar");
    });
    it("editar un producto que no existe lanza ProductoNoEncontrado", () => {
        const servicio = crearServicio();

        expect(() => servicio.editar(999, { nombre: "Fantasma" })).toThrow(ProductoNoEncontrado);
    });
    it("crear guarda el producto y da de alta cada variante con stock 0", () => {
        // 1. Preparar: el servicio y una gorra con dos variantes
        const { servicio, inventario } = crearServicioConInventario();
        const nuevo: NuevoProducto = {
            nombre: "Gorra",
            categoriaId: 8,
            opciones: [{ nombre: "Color", valores: ["Negro", "Rojo"] }],
            variantes: [
                { sku: "GOR-NEG", precio: 1500, opciones: { Color: "Negro" } },
                { sku: "GOR-ROJ", precio: 1500, opciones: { Color: "Rojo" } },
            ],
        };

        // 2. Ejecutar: dar de alta la gorra
        const creado = servicio.crear(nuevo);

        // 3. Comprobar: el producto se puede buscar y cada variante tiene existencias a 0
        expect(servicio.buscarPorId(creado.id)).toEqual(creado);
        for (const variante of creado.variantes) {
            expect(inventario.existencias(variante.id)).toEqual({ varianteId: variante.id, cantidad: 0, reservada: 0 });
        }
    });
    it("retirar quita el producto del catálogo", () => {
        const servicio = crearServicio();

        servicio.retirar(2);

        expect(() => servicio.buscarPorId(2)).toThrow(ProductoNoEncontrado);
    });
    it("retirar con stock deja el inventario a 0 con un movimiento retirada que lleva la nota", () => {
        // 1. Preparar: la sudadera (variante 4) tiene 3 unidades
        const { servicio, inventario } = crearServicioConInventario();
        inventario.registrar(4, { motivo: "reposicion", cantidad: 3 });

        // 2. Ejecutar: retirar la sudadera con una nota
        servicio.retirar(2, "fin de temporada");

        // 3. Comprobar: el stock queda a 0 y el último movimiento es la retirada con la nota
        expect(inventario.existencias(4)?.cantidad).toBe(0);
        expect(inventario.movimientos(4)[0]).toMatchObject({ motivo: "retirada", variacion: -3, nota: "fin de temporada" });
    });
})
