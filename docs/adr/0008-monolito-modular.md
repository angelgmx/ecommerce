# ADR-0008: Monolito modular

**Estado:** aceptada · **Fecha:** 2026-12-10 · **Fase:** 2

**En una frase:** la tienda es una sola aplicación, dividida por dentro en módulos que no se conocen entre sí.

## El problema

Todo el dominio está en un solo paquete y cualquier archivo puede usar cualquier otro. Ya se nota: los cupones acabaron en `producto.ts`, y `descuentos.ts` mezcla catálogo, carrito y cupones. No está claro de quién es cada regla, y con cada fase irá a peor.

## Opciones

| Opción | A favor | En contra |
| --- | --- | --- |
| Seguir con un solo paquete | Nada que hacer | Todo acaba dependiendo de todo |
| Microservicios | Cada parte es independiente | Red, varios despliegues y datos repartidos: demasiado para una tienda |
| Módulos como carpetas | Fácil de montar | Nada impide saltarse la frontera |
| **Un paquete por módulo** | No se puede saltar la frontera | Más paquetes que configurar |

## Qué decidimos

**Una aplicación y una base de datos, con un paquete por módulo.**

```
packages/
├─ modulos/
│  ├─ catalogo/      productos, variantes y categorías
│  ├─ inventario/    existencias y movimientos
│  ├─ carritos/      el carrito y sus líneas
│  ├─ pedidos/       pedidos
│  ├─ promociones/   cupones
│  └─ pagos/         cobros y devoluciones (fase 6)
├─ flujos/           lo que combina módulos: checkout, total con cupón, retirar un producto
└─ compartido/       lo mínimo común: errores, Repositorio<T>
apps/
└─ api/
```

1. **Un módulo no usa otro módulo.** Solo puede usar `compartido`.
2. **Lo que necesita varios módulos va en `flujos`.** Si un paso falla, el flujo deshace los anteriores.
3. **Entre módulos solo se guardan ids.** Si hace falta recordar un dato tal como era, se guarda una copia, como el precio en el pedido.
4. **Cada módulo enseña solo su `index.ts`.**

## Qué ganamos y qué perdemos

- ✅ Cada módulo se entiende y se prueba solo, y todos tienen la misma forma.
- ✅ El checkout y las reservas de fases posteriores ya tienen sitio: `flujos`.
- ⚠️ Más paquetes, y algunas operaciones que hoy son una función pasan a ser un flujo.

## En el código

`packages/modulos/*`, `packages/flujos` y `packages/compartido`. `checkout` salió de `pedido.ts` a `flujos`, porque combina catálogo, carrito, inventario y pedido.
