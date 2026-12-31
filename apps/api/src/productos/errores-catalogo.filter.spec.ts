import { describe, it, expect, vi, afterEach } from "vitest";
import { Logger, type ArgumentsHost } from "@nestjs/common";
import { ErrorCategoria, ProductoNoEncontrado } from "@openecommerce/catalogo";
import { ErroresCatalogoFilter } from "./errores-catalogo.filter.js";

/**
 * Crea un ArgumentsHost falso con lo mínimo que usa el filtro: una respuesta
 * con status() y json() espiables. Devuelve el host y la respuesta para comprobar qué se envía.
 */
function crearHostFalso() {
    const respuesta = {
        status: vi.fn(),
        json: vi.fn(),
    };
    // Como Express, status() devuelve la propia respuesta, para poder encadenar .json()
    respuesta.status.mockReturnValue(respuesta);

    const host = {
        switchToHttp: () => ({ getResponse: () => respuesta }),
    } as unknown as ArgumentsHost;

    return { host, respuesta };
}

afterEach(() => {
    // Quita los espías y silenciadores, para que cada test empiece limpio
    vi.restoreAllMocks();
});

describe("ErroresCatalogoFilter", () => {
    it("un ProductoNoEncontrado responde 404 PRODUCTO_NO_ENCONTRADO y no registra nada", () => {
        // 1. Preparar: el filtro, un host falso y un logger silenciado que vigilamos
        const registro = vi.spyOn(Logger.prototype, "error").mockImplementation(() => {});
        const filtro = new ErroresCatalogoFilter();
        const { host, respuesta } = crearHostFalso();
        const error = new ProductoNoEncontrado("El producto 999 no ha sido encontrado");

        // 2. Ejecutar: el filtro recibe el error
        filtro.catch(error, host);

        // 3. Comprobar: se responde una sola vez, con 404 y el cuerpo exacto, y no se registra nada
        expect(respuesta.status).toHaveBeenCalledTimes(1);
        expect(respuesta.status).toHaveBeenCalledWith(404);
        expect(respuesta.json).toHaveBeenCalledTimes(1);
        expect(respuesta.json).toHaveBeenCalledWith({
            codigo: "PRODUCTO_NO_ENCONTRADO",
            mensaje: "El producto 999 no ha sido encontrado",
            estado: 404,
        });
        expect(registro).not.toHaveBeenCalled();
    });

    it("un ErrorCategoria NO_ENCONTRADA responde 404 CATEGORIA_NO_ENCONTRADA y no registra nada", () => {
        // 1. Preparar: el filtro, un host falso y un logger silenciado que vigilamos
        const registro = vi.spyOn(Logger.prototype, "error").mockImplementation(() => {});
        const filtro = new ErroresCatalogoFilter();
        const { host, respuesta } = crearHostFalso();
        const error = new ErrorCategoria("NO_ENCONTRADA", "La categoría 999 no existe");

        // 2. Ejecutar: el filtro recibe el error
        filtro.catch(error, host);

        // 3. Comprobar: se responde una sola vez, con 404 y el cuerpo exacto, y no se registra nada
        expect(respuesta.status).toHaveBeenCalledTimes(1);
        expect(respuesta.status).toHaveBeenCalledWith(404);
        expect(respuesta.json).toHaveBeenCalledTimes(1);
        expect(respuesta.json).toHaveBeenCalledWith({
            codigo: "CATEGORIA_NO_ENCONTRADA",
            mensaje: "La categoría 999 no existe",
            estado: 404,
        });
        expect(registro).not.toHaveBeenCalled();
    });

    it("un ErrorCategoria de otro motivo responde 500 ERROR_INTERNO sin detalles y registra el error", () => {
        // 1. Preparar: el filtro, un host falso y un logger silenciado que vigilamos
        const registro = vi.spyOn(Logger.prototype, "error").mockImplementation(() => {});
        const filtro = new ErroresCatalogoFilter();
        const { host, respuesta } = crearHostFalso();
        const error = new ErrorCategoria("NOMBRE_REPETIDO", "Ya hay una categoría «Ropa» en ese nivel");

        // 2. Ejecutar: el filtro recibe el error
        filtro.catch(error, host);

        // 3. Comprobar: se responde una sola vez, con 500 y el mensaje genérico, sin el mensaje original,
        //    y el error se registra una vez con su mensaje y su stack
        expect(respuesta.status).toHaveBeenCalledTimes(1);
        expect(respuesta.status).toHaveBeenCalledWith(500);
        expect(respuesta.json).toHaveBeenCalledTimes(1);
        expect(respuesta.json).toHaveBeenCalledWith({
            codigo: "ERROR_INTERNO",
            mensaje: "Ha ocurrido un error inesperado. Inténtalo de nuevo más tarde.",
            estado: 500,
        });
        expect(JSON.stringify(respuesta.json.mock.calls)).not.toContain(error.message);
        expect(registro).toHaveBeenCalledTimes(1);
        expect(registro).toHaveBeenCalledWith(error.message, error.stack);
    });
});
