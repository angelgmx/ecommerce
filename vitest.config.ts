import { defineConfig } from "vitest/config";

export default defineConfig({
    test: {
        projects: ["packages/compartido", "packages/flujos", "packages/modulos/*"],
        coverage: {
            include: ["packages/**/src/**/*.ts"],
            exclude: ["packages/**/src/test/**", "packages/**/src/index.ts", "packages/**/src/pruebas.ts"],
            thresholds: {
                lines: 80,
                branches: 80,
                functions: 80,
                statements: 80,
            },
        },
    },
});
