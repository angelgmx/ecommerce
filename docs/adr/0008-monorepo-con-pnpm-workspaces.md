# ADR-0008: Monorepo con pnpm workspaces

- **Estado:** aceptada
- **Fecha:** 2026-12-02
- **Fase:** 2

> El núcleo y la API viven en el mismo repositorio como dos paquetes gestionados con pnpm. La API usa el núcleo como una librería más; el núcleo no sabe que la API existe.

## Contexto

Hasta ahora el repositorio solo tenía el núcleo, en `src/`. Con NestJS llega una segunda aplicación con sus propias dependencias, su configuración y sus scripts. Necesitamos que convivan sin que el núcleo acabe dependiendo del framework.

## Decisión

Un monorepo con **pnpm workspaces**:

```
ecommerce/
├── pnpm-workspace.yaml
├── packages/nucleo/   @openecommerce/nucleo
└── apps/api/          @openecommerce/api
```

Usamos pnpm porque cada paquete solo puede importar lo que declara en su `package.json`. Si alguien importa NestJS desde el núcleo, falla. Además, no ejecuta scripts de instalación que no hayamos autorizado y puede retrasar la instalación de versiones recién publicadas.

Reglas:

1. La API importa el núcleo por su nombre (`@openecommerce/nucleo`), nunca con rutas relativas. Lo que el núcleo expone se define en su `exports`.
2. El núcleo no depende de NestJS ni de nada de infraestructura.
3. Los scripts de instalación se autorizan uno a uno.
4. No se instalan versiones con menos de un día publicadas.

Descartamos **npm workspaces** porque permite importar dependencias no declaradas, y **dos repositorios** porque cada cambio en el núcleo obligaría a publicarlo.

## Consecuencias

- La separación entre núcleo y API la comprueba pnpm, no hay que acordarse.
- Los comandos de la documentación pasan de `npm` a `pnpm`.
- El núcleo se compila a `dist/` (JavaScript y tipos) y la API usa esa versión, no el código fuente. Hay que compilarlo antes de usar la API (`pnpm build:nucleo`).
