import { describe, it, expect } from "vitest";
import type { ArgumentMetadata, BadRequestException } from "@nestjs/common";
import { z } from "zod";
import { ValidacionPipe } from "./validacion.pipe.js";

const esquemaProducto = z.object({
    nombre: z.string().trim().min(1),
    variantes: z.array(z.object({ precio: z.number().int().positive() })),
});

/** Los metadatos que Nest pasa al pipe cuando el parámetro declara un esquema. */
function metadatos(schema: z.ZodType): ArgumentMetadata {
    return { type: "body", schema } as ArgumentMetadata;
}

/** Ejecuta el pipe y devuelve el error que lanza, o undefined si no lanza. */
async function errorDe(pipe: ValidacionPipe, valor: unknown, schema: z.ZodType): Promise<BadRequestException | undefined> {
    try {
        await pipe.transform(valor, metadatos(schema));
    } catch (error) {
        return error as BadRequestException;
    }
    return undefined;
}

describe("ValidacionPipe", () => {
    it("un valor correcto se devuelve transformado por el esquema", async () => {
        const pipe = new ValidacionPipe();

        const resultado = await pipe.transform(
            { nombre: "  Camiseta  ", variantes: [{ precio: 1990 }] },
            metadatos(esquemaProducto),
        );

        expect(resultado).toEqual({ nombre: "Camiseta", variantes: [{ precio: 1990 }] });
    });

    it("sin esquema pasa el valor tal cual", async () => {
        const pipe = new ValidacionPipe();
        const valor = { cualquier: "cosa" };

        const resultado = await pipe.transform(valor, { type: "body" } as ArgumentMetadata);

        expect(resultado).toBe(valor);
    });

    it("un fallo en un campo anidado lo nombra con su ruta, como variantes.0.precio", async () => {
        const pipe = new ValidacionPipe();

        const error = await errorDe(pipe, { nombre: "Camiseta", variantes: [{ precio: -5 }] }, esquemaProducto);

        expect(error?.getResponse()).toMatchObject({
            codigo: "VALIDACION_FALLIDA",
            estado: 400,
            detalles: [{ campo: "variantes.0.precio" }],
        });
    });

    it("un fallo del dato entero lo marca con el campo cuerpo", async () => {
        const pipe = new ValidacionPipe();

        const error = await errorDe(pipe, null, esquemaProducto);

        expect(error?.getResponse()).toMatchObject({
            codigo: "VALIDACION_FALLIDA",
            detalles: [{ campo: "cuerpo" }],
        });
    });

    it("con más de 50 fallos devuelve exactamente 50 detalles", async () => {
        const pipe = new ValidacionPipe();
        const esquemaLista = z.array(z.number());
        const valorMalo = Array.from({ length: 60 }, () => "no es un número");

        const error = await errorDe(pipe, valorMalo, esquemaLista);

        const respuesta = error?.getResponse() as { detalles: unknown[] };
        expect(respuesta.detalles).toHaveLength(50);
    });

    it("un motivo generado por Zod sale en español", async () => {
        const pipe = new ValidacionPipe();

        const error = await errorDe(pipe, { nombre: 123, variantes: [] }, esquemaProducto);

        const respuesta = error?.getResponse() as { detalles: { motivo: string }[] };
        expect(respuesta.detalles[0].motivo).toContain("se esperaba");
    });
});
