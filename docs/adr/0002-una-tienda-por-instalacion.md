# ADR-0002: Una tienda por instalación

**Estado:** aceptada · **Fecha:** 2026-11-12 · **Fase:** 1

**En una frase:** cada tienda despliega su propia instalación con su propia base de datos.

## El problema

Una instalación puede servir a una sola tienda o a muchas a la vez, como Shopify (multi-inquilino). La decisión afecta a todo: usuarios, pagos, caché y cada consulta a la base de datos. Con muchas tiendas juntas, un fallo en un filtro enseña los datos de una tienda a otra.

## Opciones

| Opción | A favor | En contra |
| --- | --- | --- |
| **Una tienda por instalación** | Simple; imposible mezclar datos | Cada tienda mantiene su despliegue |
| Muchas tiendas con una columna `tiendaId` | Una instalación para todas | Una consulta sin filtro expone datos ajenos |
| Una base de datos por tienda | Buen aislamiento | Migraciones y costes multiplicados |

## Qué decidimos

**Una tienda por instalación.** Muchas tiendas juntas solo compensa si vendes tiendas como servicio, y este proyecto no lo hace.

Para poder cambiarlo algún día sin rehacerlo todo:

1. Todo acceso a datos pasa por un repositorio (`Repositorio<T>`), así que un filtro por tienda se pondría en un solo sitio.
2. La configuración de la tienda se lee de fuera del código.
3. El dominio no tiene estado global.

## Qué ganamos y qué perdemos

- ✅ Datos, pagos y caché más sencillos, y ningún riesgo de mezclar tiendas.
- ⚠️ No se puede ofrecer como servicio a varias tiendas desde un solo despliegue.

## En el código

`Repositorio<T>` en `packages/compartido`.
