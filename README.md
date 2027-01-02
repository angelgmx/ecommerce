<div align="center">

<img src="docs/assets/portada.png" alt="openecommerce: plantilla open source para montar tu propia tienda online" width="100%">

<br>

**Plantilla open source para montar una tienda online propia: tu código, tus datos y tus clientes.**

![Estado](https://img.shields.io/badge/estado-fase%202-2747D6?style=flat-square&labelColor=1B1916)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-2747D6?style=flat-square&logo=typescript&logoColor=white&labelColor=1B1916)
![NestJS](https://img.shields.io/badge/NestJS-API-E0533A?style=flat-square&logo=nestjs&logoColor=white&labelColor=1B1916)
![Licencia](https://img.shields.io/badge/licencia-MIT-B9A7F2?style=flat-square&labelColor=1B1916)

[Documentación](docs/README.md) · [Hoja de ruta](docs/roadmap/README.md) · [Decisiones](docs/adr/README.md)

</div>

## Qué es

**openecommerce** es el backend de una tienda online que puedes descargar, configurar y desplegar sin depender de una plataforma cerrada. Está en desarrollo: todavía no sirve para vender.

**Ya funciona:**

- **Importes exactos:** todos los precios van en céntimos enteros.
- **Pedidos que no cambian:** cada pedido guarda el nombre y el precio del momento de la compra.
- **Catálogo por HTTP:** listar, consultar, crear, editar y retirar productos. Los datos viven en memoria.

**Lo que viene:** carrito por HTTP, base de datos, usuarios, pagos y tienda web, en la [hoja de ruta](docs/roadmap/README.md).

## Estado

El proyecto avanza por fases, cada una con su entregable probado y documentado.

| Fase | Estado |
| --- | --- |
| 1 · Núcleo del dominio en TypeScript | ✅ v0.1.0 |
| 2 · API REST con NestJS | 🚧 en curso |
| 3 – 9 · Persistencia, usuarios, pedidos, pagos, tienda web y despliegue | pendiente |

Detalle de cada fase en la [hoja de ruta](docs/roadmap/README.md).

## Empezar

Requisitos: Node.js 24 o superior y pnpm 12.

```bash
git clone https://github.com/angelgmx/ecommerce.git
cd ecommerce
pnpm install
pnpm test
```

| Comando | Qué hace |
| --- | --- |
| `pnpm build` | Compila todos los paquetes |
| `pnpm check` | Revisa los tipos |
| `pnpm test` | Ejecuta los tests |
| `pnpm --filter @openecommerce/api start:dev` | Arranca la API en `localhost:3000` |

## Estructura

```text
apps/api              API REST con NestJS
packages/modulos/*    Un paquete por módulo: catálogo, inventario, carritos, pedidos y promociones
packages/flujos       Lo que combina módulos: checkout, total con cupón
packages/compartido   Lo mínimo común a todos
docs                  Arquitectura, decisiones, hoja de ruta y propuestas
```

Los módulos no dependen de ningún framework ni base de datos, ni unos de otros; la API los usa como librerías. Más detalle en la [arquitectura](docs/arquitectura/README.md) y en el [monorepo](docs/arquitectura/monorepo.md).

**Stack:** TypeScript · NestJS · Zod · Vitest · pnpm

**Previsto:** PostgreSQL · Stripe · Redis · Next.js · Docker · AWS

## Contribuir

Las ideas y los fallos encontrados son bienvenidos: abre un *issue* contando qué esperabas y qué pasó. Para cambios de código, lee la [guía de contribución](CONTRIBUTING.md).

## Licencia

[MIT](LICENSE)

<br>

<div align="center">

Hecho por **[Ángel Gómez](https://github.com/angelgmx)**

</div>
