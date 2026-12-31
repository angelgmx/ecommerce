import { describe, it, expect } from "vitest";
import { ordenar, ordenarPorId, ordenarPorPrecio } from "../ordenacion.ts";
import { precioDesde } from "../catalogo.ts";
import type { Producto } from "../producto.ts";
import { productoSimple } from "../pruebas.ts";

const productos: Producto[] = [
    productoSimple(1, "Camiseta", 1990, 2),
    productoSimple(2, "Sudadera", 3990, 3),
    productoSimple(3, "Camiseta básica", 1290, 2),
];

describe("ordenarPorPrecio", () => {
    it("ordena de más barato a más caro", () => {
        const ordenados = ordenarPorPrecio(productos);

        expect(ordenados.map(precioDesde)).toEqual([1290, 1990, 3990]);
    });

    it("no modifica el catálogo original", () => {
        const ordenados = ordenarPorPrecio(productos);

        expect(ordenados).not.toBe(productos);
        expect(productos.map(p => p.id)).toEqual([1, 2, 3]);
    });

    it("con el catálogo vacío devuelve una lista vacía", () => {
        expect(ordenarPorPrecio([])).toEqual([]);
    });

    it("a igual precio, va primero el id menor", () => {
        // 1. Preparar: una lista con dos productos al MISMO precio,
        //    poniendo primero el de id mayor
        const lista = [
            productoSimple(2, "Gorra roja", 900),
            productoSimple(1, "Gorra azul", 900),
        ];

        // 2. Ejecutar
        const ordenados = ordenarPorPrecio(lista);

        // 3. Comprobar: el orden de los ids que esperas
        expect(ordenados.map(p => p.id)).toEqual([1, 2]);
    });

    it("de mayor a menor, y a igual precio va primero el id menor", () => {
        const lista = [
            productoSimple(3, "Gorra roja", 900),
            productoSimple(5, "Sudadera", 900),
            productoSimple(1, "Gorra azul", 600),
        ];
        const ordenados = ordenarPorPrecio(lista, "desc");

        // 3. Comprobar el orden de los ids que esperas
        expect(ordenados.map(p => p.id)).toEqual([3, 5, 1]);
    });
});

describe("ordenarPorId", () => {
    it("ordena de id menor a mayor aunque lleguen desordenados", () => {
        // 1. Preparar: ids desordenados a propósito
        const lista = [productoSimple(3, "Gorra", 900), productoSimple(1, "Camiseta", 1990), productoSimple(2, "Sudadera", 3990)];

        // 2. Ejecutar
        const ordenados = ordenarPorId(lista);

        // 3. Comprobar
        expect(ordenados.map(p => p.id)).toEqual([1, 2, 3]);
    });

    it("ordena los ids de varias cifras como números, no como texto", () => {
        // Como texto, "10" iría antes que "2"
        const lista = [productoSimple(10, "Pantalón", 4990), productoSimple(2, "Camiseta", 1990), productoSimple(1, "Gorra", 900)];

        const ordenados = ordenarPorId(lista);

        expect(ordenados.map(p => p.id)).toEqual([1, 2, 10]);
    });

    it("no modifica la lista original", () => {
        const lista = [productoSimple(3, "Gorra", 900), productoSimple(1, "Camiseta", 1990)];

        ordenarPorId(lista);

        expect(lista.map(p => p.id)).toEqual([3, 1]);
    });

    it("devuelve una lista nueva, no la misma que recibe", () => {
        const lista = [productoSimple(1, "Camiseta", 1990)];

        expect(ordenarPorId(lista)).not.toBe(lista);
    });

    it("con la lista vacía devuelve una lista vacía", () => {
        expect(ordenarPorId([])).toEqual([]);
    });

    it("con un solo producto devuelve ese producto", () => {
        const unico = productoSimple(7, "Gorra", 900);

        expect(ordenarPorId([unico])).toEqual([unico]);
    });
});

describe("ordenar", () => {
    describe("con el criterio id", () => {
        it("ordena por id ascendente con ids de varias cifras", () => {
            const lista = [productoSimple(10, "Pantalón", 4990), productoSimple(2, "Camiseta", 1990), productoSimple(1, "Gorra", 900)];

            const ordenados = ordenar(lista, "id");

            expect(ordenados.map(p => p.id)).toEqual([1, 2, 10]);
        });

        it("no modifica la lista original", () => {
            const lista = [productoSimple(3, "Gorra", 900), productoSimple(1, "Camiseta", 1990)];

            ordenar(lista, "id");

            expect(lista.map(p => p.id)).toEqual([3, 1]);
        });
    });

    describe("con el criterio precio-asc", () => {
        it("ordena de más barato a más caro", () => {
            // 1. Preparar: precios desordenados a propósito
            const lista = [productoSimple(1, "Sudadera", 3990), productoSimple(2, "Gorra", 900), productoSimple(3, "Camiseta", 1990)];

            // 2. Ejecutar
            const ordenados = ordenar(lista, "precio-asc");

            // 3. Comprobar
            expect(ordenados.map(p => p.id)).toEqual([2, 3, 1]);
        });

        it("con varias variantes usa el precio de la más barata", () => {
            // El producto 1 cuesta 5000 en una variante y 900 en otra: su «desde» es 900
            const conVariantes: Producto = {
                id: 1,
                nombre: "Zapatillas",
                categoriaId: 6,
                opciones: [{ nombre: "Talla", valores: ["42", "43"] }],
                variantes: [
                    { id: 10, sku: "ZAP-42", precio: 5000, opciones: { Talla: "42" } },
                    { id: 11, sku: "ZAP-43", precio: 900, opciones: { Talla: "43" } },
                ],
            };
            const simple = productoSimple(2, "Gorra", 1500);

            const ordenados = ordenar([simple, conVariantes], "precio-asc");

            expect(ordenados.map(p => p.id)).toEqual([1, 2]);
        });

        it("a igual precio, va primero el id menor aunque llegue después", () => {
            const lista = [productoSimple(4, "Gorra roja", 900), productoSimple(2, "Gorra azul", 900), productoSimple(3, "Gorra verde", 900)];

            const ordenados = ordenar(lista, "precio-asc");

            expect(ordenados.map(p => p.id)).toEqual([2, 3, 4]);
        });

        it("no modifica la lista original", () => {
            const lista = [productoSimple(1, "Sudadera", 3990), productoSimple(2, "Gorra", 900)];

            ordenar(lista, "precio-asc");

            expect(lista.map(p => p.id)).toEqual([1, 2]);
        });

        it("con la lista vacía devuelve una lista vacía", () => {
            expect(ordenar([], "precio-asc")).toEqual([]);
        });
    });

    describe("con el criterio precio-desc", () => {
        it("ordena de más caro a más barato", () => {
            const lista = [productoSimple(1, "Gorra", 900), productoSimple(2, "Sudadera", 3990), productoSimple(3, "Camiseta", 1990)];

            const ordenados = ordenar(lista, "precio-desc");

            expect(ordenados.map(p => p.id)).toEqual([2, 3, 1]);
        });

        it("a igual precio, va primero el id menor (no se invierte)", () => {
            const lista = [productoSimple(4, "Gorra roja", 900), productoSimple(2, "Gorra azul", 900), productoSimple(3, "Gorra verde", 900)];

            const ordenados = ordenar(lista, "precio-desc");

            expect(ordenados.map(p => p.id)).toEqual([2, 3, 4]);
        });

        it("con la lista vacía devuelve una lista vacía", () => {
            expect(ordenar([], "precio-desc")).toEqual([]);
        });
    });

    it("cada criterio da un orden distinto con los mismos productos", () => {
        const lista = [
            productoSimple(1, "Sudadera", 2000),
            productoSimple(2, "Gorra", 500),
            productoSimple(3, "Camiseta", 1000),
        ];

        expect(ordenar(lista, "id").map(p => p.id)).toEqual([1, 2, 3]);
        expect(ordenar(lista, "precio-asc").map(p => p.id)).toEqual([2, 3, 1]);
        expect(ordenar(lista, "precio-desc").map(p => p.id)).toEqual([1, 3, 2]);
    });

    it("con un solo producto devuelve ese producto con cualquier criterio", () => {
        const unico = productoSimple(7, "Gorra", 900);

        expect(ordenar([unico], "id")).toEqual([unico]);
        expect(ordenar([unico], "precio-asc")).toEqual([unico]);
        expect(ordenar([unico], "precio-desc")).toEqual([unico]);
    });
});
