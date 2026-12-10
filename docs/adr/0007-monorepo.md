# ADR-0007: Monorepo con pnpm

**Estado:** aceptada · **Fecha:** 2026-12-02 · **Fase:** 2

**En una frase:** todo el código vive en un repositorio, dividido en paquetes con pnpm.

## El problema

Con NestJS el repositorio tiene dos partes, el dominio y la API, cada una con sus dependencias. Tienen que convivir sin que el dominio acabe dependiendo de la API.

## Opciones

| Opción | A favor | En contra |
| --- | --- | --- |
| **pnpm workspaces** | Un paquete solo puede usar lo que declara | Hay que aprender pnpm |
| npm workspaces | Viene con Node | Deja usar dependencias sin declararlas |
| Un repositorio por paquete | Independencia total | Cada cambio del dominio obliga a publicarlo |

## Qué decidimos

**pnpm workspaces.** Las aplicaciones van en `apps/` y las librerías en `packages/`.

1. Un paquete usa otro por su nombre (`@openecommerce/catalogo`), nunca con rutas relativas.
2. El dominio no depende de NestJS.
3. Los scripts de instalación de las dependencias se autorizan uno a uno.
4. No se instalan versiones con menos de un día publicadas.

## Qué ganamos y qué perdemos

- ✅ pnpm comprueba la separación por nosotros.
- ⚠️ Un paquete se compila antes de que otro pueda usarlo (`pnpm build:paquetes`).

## En el código

`pnpm-workspace.yaml`. Cómo se trabaja con él, en [`monorepo.md`](../arquitectura/monorepo.md).
