# Monolito modular

- **Estado:** vigente
- **Fase:** 2
- **Decisiones:** [ADR-0008](../adr/0008-monolito-modular.md) · [ADR-0007](../adr/0007-monorepo.md)

Cómo está dividida la tienda por dentro, por qué, y dónde va cada cosa nueva.

## La idea en una frase

**Una sola aplicación, dividida en módulos que no se conocen entre sí.** Lo que necesita varios módulos lo hace un flujo.

| | Monolito clásico | Microservicios | **Monolito modular** |
| --- | --- | --- | --- |
| Aplicaciones que se despliegan | 1 | Una por servicio | **1** |
| Bases de datos | 1 | Una por servicio | **1** |
| Fronteras entre partes | Ninguna: todo usa todo | Por la red | **Por paquetes: el compilador las vigila** |
| Coste de operarlo | Bajo | Alto | **Bajo** |

Nos quedamos con lo bueno de cada lado: un despliegue tan simple como el de un monolito y unas fronteras tan claras como las de los microservicios.

## Las piezas

```
apps/api                  la puerta de entrada (HTTP)
   │
   ▼
packages/flujos           lo que combina módulos
   │
   ▼
packages/modulos/*        catalogo · inventario · carritos · pedidos · promociones
   │
   ▼
packages/compartido       lo mínimo común
```

Cada capa solo puede usar las de debajo, nunca las de arriba ni las de al lado.

| Pieza | Qué es | Ejemplo |
| --- | --- | --- |
| **Módulo** | Una parte del negocio, con sus datos y sus reglas. No sabe que existen los demás | `inventario` sabe sumar y restar existencias, pero no sabe qué es un producto |
| **Flujo** | Una operación que necesita varios módulos y los coordina | `checkout` lee el carrito, comprueba el stock en el inventario, consulta precios en el catálogo y crea el pedido |
| **Compartido** | Lo que de verdad usan todos, y nada más | `Repositorio<T>`, el contrato para guardar y leer datos |
| **API** | Recibe la petición HTTP, la valida y llama a un módulo o a un flujo. No tiene reglas de negocio | `POST /carritos/:id/lineas` llamará a `anadirSeguro` (tarea 2.6) |

## Los módulos

| Módulo | De qué se encarga | Qué no sabe |
| --- | --- | --- |
| `catalogo` | Productos, opciones, variantes, SKU y categorías | Cuántas unidades quedan ni quién las compra |
| `inventario` | Existencias de cada variante y movimientos que las explican | Qué es un producto: solo conoce `varianteId` |
| `carritos` | Las líneas del carrito: añadir, quitar, cambiar cantidad | Precios y stock |
| `pedidos` | El pedido y sus estados: `pendiente → pagado → enviado` | De dónde salieron las líneas |
| `promociones` | Cupones y cómo rebajan un importe | Qué hay en el carrito: recibe el importe ya calculado |

La columna «qué no sabe» es tan importante como la otra: es lo que hace que cada módulo se pueda entender y cambiar solo.

## Las cuatro reglas

### 1. Un módulo no usa otro módulo

```ts
// packages/modulos/catalogo/src/catalogo.ts
import { disponible } from "@openecommerce/inventario"; // ❌ no compila
```

No es una norma que haya que recordar: `catalogo` no declara `inventario` en su `package.json`, así que pnpm no lo encuentra y falla con *Cannot find module*.

### 2. Lo que necesita varios módulos va en `flujos`

Añadir al carrito comprobando el stock necesita tres módulos: el catálogo (¿existe la variante?), el inventario (¿quedan unidades?) y el carrito (añadir la línea). Ninguno de los tres debe saber de los otros dos, así que lo hace un flujo:

```ts
// packages/flujos/src/carrito-seguro.ts
import { buscarVariante } from "@openecommerce/catalogo";
import { anadir } from "@openecommerce/carritos";
import { disponible } from "@openecommerce/inventario";
```

Cuando un flujo cambia varias cosas y un paso falla, deshace los anteriores. Así ninguna operación se queda a medias. Esto cobra importancia en la fase 5, con las reservas y el pago.

### 3. Entre módulos solo viajan ids

El inventario guarda `varianteId`, no la variante entera. El carrito guarda `varianteId` y `cantidad`, no el precio.

Cuando hace falta recordar cómo era algo en un momento dado, se guarda **una copia**:

| Dato | ¿Copia o id? | Por qué |
| --- | --- | --- |
| Precio en el carrito | **Id**: se consulta siempre al catálogo | El cliente tiene que pagar el precio actual |
| Precio en el pedido | **Copia** | Lo que se cobró no puede cambiar aunque el producto cambie de precio o se retire |
| Nombre y SKU en el pedido | **Copia** | El pedido tiene que poder leerse dentro de cinco años |

En la base de datos (fase 3) esto significa que **no hay claves foráneas entre tablas de módulos distintos**. Dentro de un módulo, sí.

### 4. Cada módulo enseña solo su `index.ts`

Lo que no exporta `index.ts` es privado del módulo. Desde fuera solo se puede importar el nombre del paquete:

```ts
import { aplicarCupon } from "@openecommerce/promociones";             // ✅
import { aplicarCupon } from "@openecommerce/promociones/src/promociones.ts"; // ❌ no resuelve
```

Así un módulo puede reorganizarse por dentro sin romper a nadie.

## Recorrido de una compra

```
POST /pedidos            (fase 5)
   │
   ▼  apps/api            valida el cuerpo con Zod y llama al flujo
checkout(...)
   │
   ▼  packages/flujos     coordina:
   ├─ carritos            ¿el carrito tiene líneas?
   ├─ catalogo            ¿existe cada variante? ¿a qué precio?
   ├─ inventario          ¿hay unidades?
   └─ pedidos             crea el pedido con la copia de nombre, SKU y precio
```

Ningún módulo llama a otro: todos responden al flujo.

## ¿Dónde pongo esto?

Antes de escribir código nuevo:

1. **¿Usa datos o reglas de un solo módulo?** Va en ese módulo. Ejemplo: «un cupón caduca en una fecha» va en `promociones`.
2. **¿Necesita dos módulos o más?** Va en `flujos`. Ejemplo: «retirar un producto deja sus existencias a 0» toca catálogo e inventario.
3. **¿Es HTTP: rutas, códigos de estado o cabeceras?** Va en `apps/api`.
4. **¿Lo van a usar todos los módulos de verdad, hoy?** Solo entonces va en `compartido`. Ante la duda, no.
5. **¿No encaja en ningún módulo?** Quizá es un módulo nuevo: pasa a la sección siguiente.

## Añadir un módulo

Por ejemplo, `envios` en la fase 6:

1. Se escribe su ADR: qué hace, qué no sabe y con qué módulos se coordina.
2. Se crea `packages/modulos/envios` con la misma forma que los demás: `package.json`, `tsconfig.json`, `tsconfig.build.json` y `src/index.ts`. La forma más rápida es copiar `promociones`, que es el más pequeño.
3. Sus dependencias son solo `compartido` y librerías externas, con `"catalog:"` como versión si otro paquete ya las usa.
4. Lo que lo combine con otros módulos va en `flujos`.

## Lo que viene

| Fase | Cambio | Dónde |
| --- | --- | --- |
| 3 | Cada módulo guarda sus datos en su propio esquema de PostgreSQL, sin claves foráneas hacia otros | `infra/` dentro de cada módulo |
| 5 | Reservas de stock y checkout que deshace sus pasos si algo falla | `flujos` |
| 6 | Pagos, y eventos entre módulos («pedido pagado») para no acoplarlos | `modulos/pagos` y `flujos` |

Cuando un módulo crezca, se divide por dentro en `dominio/` (reglas puras), `aplicacion/` (lo que se puede hacer con él) e `infra/` (cómo se guarda). Hoy cada uno tiene pocos archivos y no hace falta.
