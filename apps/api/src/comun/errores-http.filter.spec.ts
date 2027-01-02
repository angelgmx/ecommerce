import { describe, it, expect, vi, afterEach } from "vitest";
import { HttpException, HttpStatus, Logger, type ArgumentsHost } from "@nestjs/common";
import { ErroresHttpFilter } from "./errores-http.filter.js";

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

describe("ErroresHttpFilter", () => {
    it("un HttpException 405 conserva su estado con PETICION_NO_VALIDA y no registra nada", () => {
        // 1. Preparar: el filtro, un host falso y un logger silenciado que vigilamos
        const registro = vi.spyOn(Logger.prototype, "error").mockImplementation(() => {});
        const filtro = new ErroresHttpFilter();
        const { host, respuesta } = crearHostFalso();
        const error = new HttpException("Método no permitido", HttpStatus.METHOD_NOT_ALLOWED);

        // 2. Ejecutar: el filtro recibe el error
        filtro.catch(error, host);

        // 3. Comprobar: se responde una sola vez, con 405 y el cuerpo exacto, y no se registra nada
        expect(respuesta.status).toHaveBeenCalledTimes(1);
        expect(respuesta.status).toHaveBeenCalledWith(405);
        expect(respuesta.json).toHaveBeenCalledTimes(1);
        expect(respuesta.json).toHaveBeenCalledWith({
            codigo: "PETICION_NO_VALIDA",
            mensaje: "La petición no se puede procesar",
            estado: 405,
        });
        expect(registro).not.toHaveBeenCalled();
    });

    it("un error plano con status 408 conserva el estado con PETICION_NO_VALIDA y no registra nada", () => {
        // 1. Preparar: el filtro, un host falso, un logger silenciado y un error con status 408
        const registro = vi.spyOn(Logger.prototype, "error").mockImplementation(() => {});
        const filtro = new ErroresHttpFilter();
        const { host, respuesta } = crearHostFalso();
        const error = Object.assign(new Error("Tiempo agotado"), { status: 408 });

        // 2. Ejecutar: el filtro recibe el error
        filtro.catch(error, host);

        // 3. Comprobar: se responde 408 con el cuerpo exacto, y no se registra nada
        expect(respuesta.status).toHaveBeenCalledWith(408);
        expect(respuesta.json).toHaveBeenCalledWith({
            codigo: "PETICION_NO_VALIDA",
            mensaje: "La petición no se puede procesar",
            estado: 408,
        });
        expect(registro).not.toHaveBeenCalled();
    });

    it("un error plano con statusCode 408 conserva el estado con PETICION_NO_VALIDA y no registra nada", () => {
        // 1. Preparar: el filtro, un host falso, un logger silenciado y un error con statusCode 408
        const registro = vi.spyOn(Logger.prototype, "error").mockImplementation(() => {});
        const filtro = new ErroresHttpFilter();
        const { host, respuesta } = crearHostFalso();
        const error = Object.assign(new Error("Tiempo agotado"), { statusCode: 408 });

        // 2. Ejecutar: el filtro recibe el error
        filtro.catch(error, host);

        // 3. Comprobar: se responde 408 con el cuerpo exacto, y no se registra nada
        expect(respuesta.status).toHaveBeenCalledWith(408);
        expect(respuesta.json).toHaveBeenCalledWith({
            codigo: "PETICION_NO_VALIDA",
            mensaje: "La petición no se puede procesar",
            estado: 408,
        });
        expect(registro).not.toHaveBeenCalled();
    });

    it("un error plano con status 503 responde 500 ERROR_INTERNO y lo registra", () => {
        // 1. Preparar: el filtro, un host falso y un logger silenciado que vigilamos
        const registro = vi.spyOn(Logger.prototype, "error").mockImplementation(() => {});
        const filtro = new ErroresHttpFilter();
        const { host, respuesta } = crearHostFalso();
        const error = Object.assign(new Error("Servicio no disponible"), { status: 503 });

        // 2. Ejecutar: el filtro recibe el error
        filtro.catch(error, host);

        // 3. Comprobar: se responde 500 con el mensaje genérico, y el error se registra una vez
        expect(respuesta.status).toHaveBeenCalledWith(500);
        expect(respuesta.json).toHaveBeenCalledWith({
            codigo: "ERROR_INTERNO",
            mensaje: "Ha ocurrido un error inesperado. Inténtalo de nuevo más tarde.",
            estado: 500,
        });
        expect(registro).toHaveBeenCalledTimes(1);
        expect(registro).toHaveBeenCalledWith(error.message, error.stack);
    });

    it("un error plano sin status responde 500 ERROR_INTERNO y lo registra", () => {
        // 1. Preparar: el filtro, un host falso y un logger silenciado que vigilamos
        const registro = vi.spyOn(Logger.prototype, "error").mockImplementation(() => {});
        const filtro = new ErroresHttpFilter();
        const { host, respuesta } = crearHostFalso();
        const error = new Error("Fallo sin estado");

        // 2. Ejecutar: el filtro recibe el error
        filtro.catch(error, host);

        // 3. Comprobar: se responde 500 con el mensaje genérico, y el error se registra una vez
        expect(respuesta.status).toHaveBeenCalledWith(500);
        expect(respuesta.json).toHaveBeenCalledWith({
            codigo: "ERROR_INTERNO",
            mensaje: "Ha ocurrido un error inesperado. Inténtalo de nuevo más tarde.",
            estado: 500,
        });
        expect(registro).toHaveBeenCalledTimes(1);
        expect(registro).toHaveBeenCalledWith(error.message, error.stack);
    });
});
