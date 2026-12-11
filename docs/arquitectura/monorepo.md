# Monorepo

- **Estado:** vigente · [tarea 2.2](../roadmap/fase-2-api.md#22--monorepo)
- **Fase:** 2
- **Decisiones:** [ADR-0007](../adr/0007-monorepo.md) · [ADR-0008](../adr/0008-monolito-modular.md)

Cómo está organizado el repositorio desde la fase 2, qué hace cada fichero y cómo se trabaja con él.

## Estructura

![Estructura del monorepo](../assets/diagramas/estructura-monorepo.png)

Las aplicaciones van en `apps/` y las librerías en `packages/`:

| Paquete | Carpeta | Qué es | Depende de |
| --- | --- | --- | --- |
| `@openecommerce/compartido` | `packages/compartido` | Lo mínimo común: `Repositorio<T>` | Nada |
| `@openecommerce/catalogo`, `inventario`, `carritos`, `pedidos`, `promociones` | `packages/modulos/*` | Un módulo del dominio cada uno ([ADR-0008](../adr/0008-monolito-modular.md)) | `zod` y `compartido`, nunca otro módulo |
| `@openecommerce/flujos` | `packages/flujos` | Lo que combina módulos: checkout, carrito con stock y total con cupón | Los módulos |
| `@openecommerce/api` | `apps/api` | La API HTTP con NestJS | NestJS, módulos y flujos |

Las dependencias van en un solo sentido: `apps` → `flujos` → `modulos` → `compartido`.

![Monorepo: la API importa flujos y módulos, nunca al revés](../assets/diagramas/monorepo.png)

## Qué hace cada fichero

### Raíz

| Fichero | Para qué sirve |
| --- | --- |
| `pnpm-workspace.yaml` | Dónde están los paquetes, las reglas de instalación (`minimumReleaseAge`) y el `catalog` con las versiones que comparten todos (`zod`, `typescript`, `vitest`…) |
| `package.json` | Datos del proyecto, versión fijada de pnpm (`packageManager`) y scripts que se ejecutan en todos los paquetes |
| `tsconfig.base.json` | Opciones de TypeScript comunes; cada paquete la extiende |
| `vitest.config.ts` | Cobertura de todos los paquetes juntos, con umbral del 80 % |
| `pnpm-lock.yaml` | Versiones exactas de todas las dependencias. Lo mantiene pnpm; no se edita a mano |

### Cada paquete de `packages/`

Todos tienen la misma forma:

| Fichero | Para qué sirve |
| --- | --- |
| `package.json` | Nombre, dependencias y `exports`, que define qué pueden importar los demás |
| `src/index.ts` | Su API pública: lo único que ven los demás paquetes |
| `src/test/` | Sus tests |
| `tsconfig.json` | Comprueba los tipos de `src/`, tests incluidos, sin generar ficheros |
| `tsconfig.build.json` | Compila `src/` a `dist/`, sin los tests |
| `dist/` | Resultado de la compilación. No se sube a git |

`catalogo` expone además `@openecommerce/catalogo/pruebas`, con datos de ejemplo para los tests de otros paquetes.

### `apps/api`

| Fichero | Para qué sirve |
| --- | --- |
| `package.json` | Dependencias de NestJS y de los paquetes que usa, con `"workspace:*"`, que los enlaza desde el propio repositorio |
| `src/main.ts` | Arranca la aplicación |
| `src/app.module.ts` | Módulo raíz: registra controladores y servicios |
| `tsconfig.json`, `tsconfig.build.json`, `nest-cli.json` | Configuración generada por Nest |
| `test/` | Tests e2e, que levantan la API y le hacen peticiones HTTP |

## Cómo se usan los paquetes

Un paquete importa otro por su nombre, nunca con rutas relativas:

```ts
import { subtotal } from '@openecommerce/flujos';
```

Cada paquete se entrega **compilado**. Su `exports` apunta a `dist/`, no a `src/`:

![La API usa los paquetes compilados](../assets/diagramas/paquete-compilado.png)

```json
"exports": {
  ".": {
    "types": "./dist/index.d.ts",
    "default": "./dist/index.js"
  }
}
```

- TypeScript, al comprobar la API, lee `types`: solo las declaraciones.
- Node, al ejecutar la API, carga `default`: el JavaScript compilado.

Así nadie compila el código fuente de otro paquete con su propia configuración. Los paquetes importan sus archivos con extensión `.ts` (`allowImportingTsExtensions`), algo que la configuración de Nest no admite; con el paquete compilado, cada uno mantiene su `tsconfig`.

La consecuencia: **un cambio en un paquete no llega a quien lo usa hasta que se vuelve a compilar.** Los scripts `check`, `test` y `coverage` de la raíz compilan los paquetes antes, en orden de dependencias.

## Reglas

| Regla | Cómo se comprueba |
| --- | --- |
| Un paquete importa otro por su nombre | `exports` solo abre `"."`: cualquier otra ruta da error al resolver el módulo |
| Un módulo no usa otro módulo, ni NestJS ni infraestructura | pnpm solo deja importar lo que el paquete declara. Un `import` de `@openecommerce/inventario` desde `catalogo` falla con *Cannot find module* |
| No se instalan versiones con menos de un día publicadas | `minimumReleaseAge: 1440` en `pnpm-workspace.yaml` |
| Los scripts de instalación se autorizan uno a uno | pnpm los bloquea por defecto y avisa de cuáles se han omitido |

## Comandos

Desde la raíz:

| Comando | Qué hace |
| --- | --- |
| `pnpm install` | Instala las dependencias de todos los paquetes |
| `pnpm build` | Compila los paquetes y después la API |
| `pnpm build:paquetes` | Compila solo `packages/` a `dist/` |
| `pnpm check` | Compila los paquetes y revisa los tipos de todo |
| `pnpm test` | Compila los paquetes y ejecuta todos los tests |
| `pnpm coverage` | Tests de los paquetes con informe de cobertura |
| `pnpm --filter @openecommerce/api start:dev` | Arranca la API en modo desarrollo |
| `pnpm --filter @openecommerce/catalogo build --watch` | Recompila un paquete en cada cambio, para trabajar en él y en quien lo usa a la vez |

Para añadir una dependencia, se ejecuta `pnpm add` **dentro del paquete que la usa**. Si ya la usan otros paquetes, se pone `"catalog:"` como versión, para que todos compartan la del `pnpm-workspace.yaml`.

## Cómo se montó

En la tarea 2.2 se creó con un solo paquete de dominio, `packages/nucleo`, que después se dividió en módulos ([ADR-0008](../adr/0008-monolito-modular.md)). Pasos de la tarea 2.2, en commits separados para conservar el historial:

1. **Fijar pnpm.** `packageManager` en la raíz, para que todos usen la misma versión.
2. **Mover el núcleo.** `git mv` de `src/`, `tsconfig.json` y `vitest.config.ts` a `packages/nucleo`, en un commit sin otros cambios para que git siga el historial de cada fichero.
3. **Crear el workspace.** `pnpm-workspace.yaml`, `package.json` del núcleo con `pnpm init` y `pnpm add`, `src/index.ts` como API pública, y la raíz sin dependencias. Se borró `package-lock.json` y se reinstaló con pnpm. Los 97 tests del núcleo siguieron en verde.
4. **Crear la API.** `nest new` con `--skip-git` y `--skip-install`. Se retiraron de la plantilla los ficheros duplicados de la raíz, el despliegue en Mau y el agente comercial `@nestjs/observe`.
5. **Conectar la API con el núcleo.** Dependencia `workspace:*`, núcleo compilado a `dist/` y un endpoint de prueba que calcula un subtotal con funciones del núcleo.
6. **Documentación.** Comandos de npm a pnpm en el README, CONTRIBUTING y la plantilla de pull request.
