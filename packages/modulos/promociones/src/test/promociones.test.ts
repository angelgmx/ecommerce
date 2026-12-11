import { describe, it, expect } from "vitest";
import { RepositorioEnMemoria } from "@openecommerce/compartido";
import {
    aplicarCupon,
    buscarCupon,
    crearCupon,
    CuponNoValido,
    CuponRepetido,
    cuponesDeEjemplo,
    EsquemaNuevoCupon,
    pausarCupon,
    reanudarCupon,
    type Cupon,
    type MotivoCuponNoValido,
} from "../promociones.ts";

const hoy = new Date("2026-12-11T12:00:00Z");

function motivo(accion: () => unknown): MotivoCuponNoValido | undefined {
    try {
        accion();
    } catch (error) {
        if (error instanceof CuponNoValido) return error.motivo;
        throw error;
    }
    return undefined;
}

describe("aplicarCupon", () => {
    it("aplica un porcentaje", () => {
        expect(aplicarCupon(cuponesDeEjemplo, 3980, "VERANO20", hoy)).toBe(3184);
    });

    it("redondea el descuento al céntimo", () => {
        expect(aplicarCupon(cuponesDeEjemplo, 999, "VERANO20", hoy)).toBe(799);
    });

    it("aplica un importe fijo", () => {
        expect(aplicarCupon(cuponesDeEjemplo, 3980, "AHORRA5", hoy)).toBe(3480);
    });

    it("nunca devuelve un importe negativo", () => {
        expect(aplicarCupon(cuponesDeEjemplo, 3980, "MEGADTO", hoy)).toBe(0);
    });

    it("acepta el código con espacios y en minúsculas", () => {
        expect(aplicarCupon(cuponesDeEjemplo, 1000, "  verano20 ", hoy)).toBe(800);
    });

    it("rechaza un cupón que no existe", () => {
        expect(motivo(() => aplicarCupon(cuponesDeEjemplo, 3980, "GRATIS", hoy))).toBe("NO_EXISTE");
    });

    it("rechaza un cupón pausado", () => {
        const pausado: Cupon = { ...cuponesDeEjemplo[0]!, activo: false };

        expect(motivo(() => aplicarCupon([pausado], 3980, "VERANO20", hoy))).toBe("PAUSADO");
    });

    it("vale hasta el momento de su caducidad, incluido", () => {
        const cupon: Cupon = { ...cuponesDeEjemplo[1]!, caducaEl: hoy };

        expect(aplicarCupon([cupon], 3980, "AHORRA5", hoy)).toBe(3480);
    });

    it("rechaza un cupón caducado según la fecha que llega de fuera", () => {
        const cupon: Cupon = { ...cuponesDeEjemplo[1]!, caducaEl: new Date("2026-12-10T23:59:59Z") };

        expect(motivo(() => aplicarCupon([cupon], 3980, "AHORRA5", hoy))).toBe("CADUCADO");
    });

    it("rechaza un subtotal por debajo del mínimo y acepta el justo", () => {
        const cupon: Cupon = { ...cuponesDeEjemplo[1]!, importeMinimo: 3000 };

        expect(motivo(() => aplicarCupon([cupon], 2999, "AHORRA5", hoy))).toBe("IMPORTE_MINIMO");
        expect(aplicarCupon([cupon], 3000, "AHORRA5", hoy)).toBe(2500);
    });
});

describe("buscarCupon", () => {
    it("encuentra el cupón sin distinguir mayúsculas ni espacios", () => {
        expect(buscarCupon(cuponesDeEjemplo, "  verano20 ")?.codigo).toBe("VERANO20");
    });

    it("devuelve undefined si no existe", () => {
        expect(buscarCupon(cuponesDeEjemplo, "GRATIS")).toBeUndefined();
    });
});

describe("crearCupon", () => {
    it("lo guarda con el código normalizado, activo por defecto y el siguiente id", () => {
        const repo = new RepositorioEnMemoria<Cupon>(cuponesDeEjemplo);

        const cupon = crearCupon(repo, { codigo: " navidad10 ", tipo: "porcentaje", valor: 10 });

        expect(cupon).toEqual({ id: 4, codigo: "NAVIDAD10", tipo: "porcentaje", valor: 10, activo: true });
        expect(repo.buscarPorId(4)).toEqual(cupon);
    });

    it("rechaza un código que ya existe, aunque cambien mayúsculas y espacios", () => {
        const repo = new RepositorioEnMemoria<Cupon>(cuponesDeEjemplo);

        expect(() => crearCupon(repo, { codigo: "verano20 ", tipo: "fijo", valor: 100 })).toThrow(CuponRepetido);
    });
});

describe("EsquemaNuevoCupon", () => {
    it.each([
        ["un porcentaje de 0", { tipo: "porcentaje", valor: 0 }],
        ["un porcentaje de 101", { tipo: "porcentaje", valor: 101 }],
        ["un importe fijo de 0", { tipo: "fijo", valor: 0 }],
        ["un importe con decimales", { tipo: "fijo", valor: 4.5 }],
    ])("rechaza %s", (_, cambio) => {
        const resultado = EsquemaNuevoCupon.safeParse({ codigo: "PRUEBA", ...cambio });

        expect(resultado.success).toBe(false);
        expect(resultado.error?.issues[0]?.path).toEqual(["valor"]);
    });

    it("acepta los extremos: 1 %, 100 % y 1 céntimo", () => {
        expect(EsquemaNuevoCupon.safeParse({ codigo: "A", tipo: "porcentaje", valor: 1 }).success).toBe(true);
        expect(EsquemaNuevoCupon.safeParse({ codigo: "A", tipo: "porcentaje", valor: 100 }).success).toBe(true);
        expect(EsquemaNuevoCupon.safeParse({ codigo: "A", tipo: "fijo", valor: 1 }).success).toBe(true);
    });
});

describe("pausarCupon y reanudarCupon", () => {
    it("un cupón pausado deja de valer y vuelve a valer al reanudarlo", () => {
        const repo = new RepositorioEnMemoria<Cupon>(cuponesDeEjemplo);

        pausarCupon(repo, "verano20");
        expect(motivo(() => aplicarCupon(repo.todos(), 1000, "VERANO20", hoy))).toBe("PAUSADO");

        reanudarCupon(repo, "VERANO20");
        expect(aplicarCupon(repo.todos(), 1000, "VERANO20", hoy)).toBe(800);
    });

    it("rechaza pausar un cupón que no existe", () => {
        const repo = new RepositorioEnMemoria<Cupon>(cuponesDeEjemplo);

        expect(motivo(() => pausarCupon(repo, "GRATIS"))).toBe("NO_EXISTE");
    });
});
