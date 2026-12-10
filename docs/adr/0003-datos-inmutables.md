# ADR-0003: Datos inmutables

**Estado:** aceptada · **Fecha:** 2026-11-12 · **Fase:** 1

**En una frase:** ninguna función del dominio modifica lo que recibe: siempre devuelve un dato nuevo.

## El problema

Si una función cambia el array que recibe, cualquier otro código que lo comparta ve el cambio sin esperarlo. Y si falla a mitad, los datos se quedan a medias.

## Opciones

| Opción | A favor | En contra |
| --- | --- | --- |
| Modificar el original (`push`, `sort`…) | Más directo | Efectos que no se ven venir |
| **Devolver siempre un dato nuevo** | Sin sorpresas y fácil de probar | Se crean copias |

## Qué decidimos

**Devolver siempre un dato nuevo.**

1. Se usan `map`, `filter`, `toSorted` y `...` en lugar de `push`, `splice`, `sort` o cambiar propiedades.
2. Los tipos se marcan `readonly`, también sus arrays de dentro.
3. Las copias son superficiales: lo que no cambia se reutiliza.

## Qué ganamos y qué perdemos

- ✅ Si algo falla, el dato anterior sigue intacto, y los tests solo comparan entrada y salida.
- ⚠️ Se crean copias en cada operación (no importa con carritos pequeños), y `readonly` no protege de quien se lo salte a propósito.

## En el código

En todos los paquetes de `packages/`, con tests de inmutabilidad en cada módulo.
