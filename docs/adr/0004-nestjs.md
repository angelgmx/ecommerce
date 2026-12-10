# ADR-0004: NestJS para la API

**Estado:** aceptada · **Fecha:** 2026-11-12 · **Fase:** 2

**En una frase:** la API se hace con NestJS, pero las reglas de negocio se quedan fuera de él.

## El problema

El dominio tiene que exponerse por HTTP con validación, errores coherentes, autenticación, documentación y tests. Hacerlo a mano es repetitivo, y cada proyecto acaba con una estructura distinta.

## Opciones

| Opción | A favor | En contra |
| --- | --- | --- |
| Express | Mínimo y muy conocido | Toda la estructura hay que montarla a mano |
| Fastify o Hono | Rápidos y modernos | Igual de libres que Express |
| **NestJS** | Módulos, inyección de dependencias, validación, OpenAPI y tests incluidos | Más piezas y decoradores que aprender |

## Qué decidimos

**NestJS.** Da una estructura que aguanta cuando el proyecto crece, y es habitual en equipos de backend con Node.

Sus servicios llaman al dominio, pero no lo contienen: NestJS es la puerta de entrada, no los cimientos.

## Qué ganamos y qué perdemos

- ✅ Estructura conocida, y validación y documentación casi sin código.
- ⚠️ Más cosas implícitas (decoradores, inyección) que hay que entender para depurar.

## En el código

`apps/api`.
