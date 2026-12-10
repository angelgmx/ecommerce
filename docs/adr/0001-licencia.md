# ADR-0001: Licencia MIT

**Estado:** aceptada · **Fecha:** 2026-11-12 · **Fase:** 0

**En una frase:** el código se publica con licencia MIT para que cualquiera pueda usarlo sin barreras.

## El problema

Sin licencia, el código se puede ver pero nadie puede usarlo legalmente. Es una plantilla para que otros monten su tienda, así que hay que decidir cuánta libertad se da.

## Opciones

| Opción | A favor | En contra |
| --- | --- | --- |
| **MIT** | Corta, conocida y permite cualquier uso | Alguien puede cerrar una copia y venderla |
| Apache 2.0 | Como MIT, con protección frente a patentes | Más larga y compleja |
| GPL o AGPL | Obliga a publicar los cambios | Muchas empresas no pueden usarla |

## Qué decidimos

**MIT.** Lo que más importa es que cualquier tienda o empresa pueda usarla sin revisión legal.

## Qué ganamos y qué perdemos

- ✅ Nadie tiene barreras para usarla, cambiarla o venderla.
- ⚠️ Nadie está obligado a compartir sus mejoras.

## En el código

`LICENSE` en la raíz y `"license": "MIT"` en `package.json`.
