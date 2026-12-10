# ADR-0005: PostgreSQL

**Estado:** aceptada · **Fecha:** 2026-11-12 · **Fase:** 3

**En una frase:** los datos se guardan en PostgreSQL, y las reglas importantes se repiten también en la base de datos.

## El problema

Los datos de una tienda están relacionados: productos, pedidos, líneas y clientes. Crear un pedido y descontar stock tiene que pasar entero o no pasar, y dos compras a la vez de la última unidad no pueden salir bien las dos.

## Opciones

| Opción | A favor | En contra |
| --- | --- | --- |
| **PostgreSQL** | Transacciones sólidas, restricciones (`CHECK`, `UNIQUE`) y bloqueos de fila | Cada cambio de esquema necesita una migración |
| MySQL | Muy extendida | Menos tipos y restricciones |
| MongoDB | Esquema flexible | Los datos son relacionales y encajan peor |

## Qué decidimos

**PostgreSQL.** El ORM se decide en su propio ADR.

1. Las reglas importantes se repiten en la base de datos: `CHECK`, `UNIQUE` (el SKU) y `NOT NULL`. Si el código falla, la base de datos es la última defensa.
2. Los importes se guardan en céntimos, como números enteros, igual que en el código.

## Qué ganamos y qué perdemos

- ✅ Los datos se protegen aunque el código falle, y está disponible en AWS como servicio gestionado.
- ⚠️ Hacen falta migraciones y una base de datos en local (Docker).

## En el código

Fase 3: un esquema de PostgreSQL por módulo ([ADR-0008](0008-monolito-modular.md)).
