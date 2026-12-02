# Monorepo

- **Estado:** vigente · [tarea 2.2](../roadmap/fase-2-api.md#22--monorepo)
- **Fase:** 2
- **Decisiones:** [ADR-0008](../adr/0008-monorepo-con-pnpm-workspaces.md)

Cómo está organizado el repositorio desde la fase 2, qué hace cada fichero y cómo se trabaja con él.

## Estructura

![Estructura del monorepo](../assets/diagramas/estructura-monorepo.png)

Hay dos paquetes con papeles distintos:

| Paquete | Carpeta | Qué es | Depende de |
| --- | --- | --- | --- |
| `@openecommerce/nucleo` | `packages/nucleo` | El dominio: productos, carrito, descuentos y pedidos. TypeScript sin framework | `zod` |
| `@openecommerce/api` | `apps/api` | La API HTTP con NestJS | NestJS y `@openecommerce/nucleo` |

`apps/` contiene lo que se ejecuta y `packages/` las librerías internas. Las dependencias van en un solo sentido: las apps usan los paquetes y nunca al revés.

![Monorepo: la API importa el núcleo, nunca al revés](../assets/diagramas/monorepo.png)

## Qué hace cada fichero

### Raíz

| Fichero | Para qué sirve |
| --- | --- |
| `pnpm-workspace.yaml` | Indica dónde están los paquetes (`packages/*` y `apps/*`) y las reglas de instalación, como `minimumReleaseAge` |
| `package.json` | Datos del proyecto, versión fijada de pnpm (`packageManager`) y scripts que se ejecutan en todos los paquetes. No tiene dependencias propias |
| `pnpm-lock.yaml` | Versiones exactas de todas las dependencias de todos los paquetes. Lo mantiene pnpm; no se edita a mano |

### `packages/nucleo`

| Fichero | Para qué sirve |
| --- | --- |
| `package.json` | Nombre del paquete, sus dependencias y `exports`, que define qué pueden importar los demás |
| `src/index.ts` | La API pública del núcleo: reexporta lo que la API puede usar |
| `tsconfig.json` | Comprueba los tipos de `src/`, tests incluidos, sin generar ficheros |
| `tsconfig.build.json` | Compila `src/` a `dist/`: JavaScript y declaraciones de tipos, sin los tests |
| `vitest.config.ts` | Tests y umbral de cobertura del 80 % |
| `dist/` | Resultado de la compilación. Se genera con `pnpm build:nucleo` y no se sube a git |

### `apps/api`

| Fichero | Para qué sirve |
| --- | --- |
| `package.json` | Dependencias de NestJS y `"@openecommerce/nucleo": "workspace:*"`, que enlaza el núcleo del propio repositorio |
| `src/main.ts` | Arranca la aplicación |
| `src/app.module.ts` | Módulo raíz: registra controladores y servicios |
| `tsconfig.json`, `tsconfig.build.json`, `nest-cli.json` | Configuración generada por Nest |
| `test/` | Tests e2e, que levantan la API y le hacen peticiones HTTP |

## Cómo usa la API el núcleo

La API importa el núcleo por el nombre del paquete, nunca con rutas relativas:

```ts
import { subtotal } from '@openecommerce/nucleo';
```

El núcleo se entrega **compilado**. Su `exports` apunta a `dist/`, no a `src/`:

![La API usa el núcleo compilado](../assets/diagramas/nucleo-compilado.png)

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

Así la API no compila el código fuente del núcleo con su propia configuración. El núcleo importa sus módulos con extensión `.ts` (`allowImportingTsExtensions`), algo que la configuración de Nest no admite; con el paquete compilado, cada uno mantiene su `tsconfig`.

La consecuencia: **un cambio en el núcleo no llega a la API hasta que se vuelve a compilar.** Los scripts `check` y `test` de la raíz lo compilan antes de ejecutarse.

## Reglas

| Regla | Cómo se comprueba |
| --- | --- |
| La API importa el núcleo por su nombre | `exports` solo abre `"."`: cualquier otra ruta da error al resolver el módulo |
| El núcleo no depende de NestJS ni de infraestructura | pnpm solo deja importar lo que el paquete declara. Un `import` de `@nestjs/common` en el núcleo falla con *Cannot find module* |
| No se instalan versiones con menos de un día publicadas | `minimumReleaseAge: 1440` en `pnpm-workspace.yaml` |
| Los scripts de instalación se autorizan uno a uno | pnpm los bloquea por defecto y avisa de cuáles se han omitido |

## Comandos

Desde la raíz:

| Comando | Qué hace |
| --- | --- |
| `pnpm install` | Instala las dependencias de todos los paquetes |
| `pnpm build` | Compila el núcleo y después la API |
| `pnpm build:nucleo` | Compila solo el núcleo a `dist/` |
| `pnpm check` | Compila el núcleo y revisa los tipos de todos los paquetes |
| `pnpm test` | Compila el núcleo y ejecuta los tests de todos los paquetes |
| `pnpm coverage` | Tests con informe de cobertura |
| `pnpm --filter @openecommerce/api start:dev` | Arranca la API en modo desarrollo |
| `pnpm --filter @openecommerce/nucleo build --watch` | Recompila el núcleo en cada cambio, para trabajar en él y en la API a la vez |

Para añadir una dependencia, se ejecuta `pnpm add` **dentro del paquete que la usa**: queda en su `package.json` y no en el de la raíz.

## Cómo se montó

Pasos seguidos en la tarea 2.2, en commits separados para conservar el historial:

1. **Fijar pnpm.** `packageManager` en la raíz, para que todos usen la misma versión.
2. **Mover el núcleo.** `git mv` de `src/`, `tsconfig.json` y `vitest.config.ts` a `packages/nucleo`, en un commit sin otros cambios para que git siga el historial de cada fichero.
3. **Crear el workspace.** `pnpm-workspace.yaml`, `package.json` del núcleo con `pnpm init` y `pnpm add`, `src/index.ts` como API pública, y la raíz sin dependencias. Se borró `package-lock.json` y se reinstaló con pnpm. Los 97 tests del núcleo siguieron en verde.
4. **Crear la API.** `nest new` con `--skip-git` y `--skip-install`. Se retiraron de la plantilla los ficheros duplicados de la raíz, el despliegue en Mau y el agente comercial `@nestjs/observe`.
5. **Conectar la API con el núcleo.** Dependencia `workspace:*`, núcleo compilado a `dist/` y un endpoint de prueba que calcula un subtotal con funciones del núcleo.
6. **Documentación.** Comandos de npm a pnpm en el README, CONTRIBUTING y la plantilla de pull request.
