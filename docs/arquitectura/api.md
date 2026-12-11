# Contrato de la API

- **Estado:** propuesta · [tarea 2.1](../roadmap/fase-2-api.md#21--contrato-de-la-api)
- **Fase:** 2
- **Decisiones:** [ADR-0004](../adr/0004-nestjs.md) · [ADR-0006](../adr/0006-zod.md) · [ADR-0009](../adr/0009-variantes.md) · [ADR-0010](../adr/0010-inventario.md)

Qué ofrece la API y cómo responde. Este documento fija el diseño; la implementación lo sigue.
## Convenciones

- **URL base:** `http://localhost:3000` en desarrollo, sin prefijo.
- **Recursos:** sustantivos en plural, en español, en minúsculas y sin tildes (`/productos`, `/carritos/{id}/lineas`).
- **Formato:** las peticiones con cuerpo y todas las respuestas van en JSON, con la cabecera `Content-Type: application/json`. Los campos, en camelCase (`productoId`).
- **Identificadores:** los productos, enteros positivos; los carritos, UUID. En los ejemplos se abrevian (`abc`).
- **Importes:** enteros en céntimos (`1999` son 19,99 €).
- **Fechas:** texto ISO 8601 en UTC (`2026-11-24T10:30:00.000Z`).

## Formato de error

Todas las respuestas de error tienen la misma forma:

- `codigo`: identificador fijo del error, en mayúsculas con guiones bajos (`CUPON_NO_VALIDO`). Es lo que lee el front para decidir qué hacer.
- `mensaje`: qué ha fallado, para una persona.
- `estado`: el código HTTP de la respuesta (`400`, `404`, `409` o `500`).
- `detalles` *(opcional)*: en los errores de validación, la lista de campos que fallan y por qué.

Error de validación:

```json
{
  "codigo": "VALIDACION_FALLIDA",
  "mensaje": "Los datos de la petición no son válidos",
  "estado": 400,
  "detalles": [
    { "campo": "cantidad", "motivo": "debe ser un entero mayor que 0" },
    { "campo": "productoId", "motivo": "debe ser un entero positivo" }
  ]
}
```

Error del dominio:

```json
{
  "codigo": "CUPON_NO_VALIDO",
  "mensaje": "El cupón GRATIS no existe",
  "estado": 400
}
```

## Errores del dominio

Cada error de los módulos y los flujos se traduce a un código HTTP en un solo sitio, el filtro de excepciones. Cualquier error que no esté en esta tabla responde `500` con el código `ERROR_INTERNO` y sin detalles.

| Error                                 | `codigo`                 | HTTP  | Cuándo                                                                                | Por qué ese código                                                                                |
| ------------------------------------- | ------------------------ | ----- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Validación de Zod                     | `VALIDACION_FALLIDA`     | `400` | Falta un campo o un valor no cumple el esquema                                        | La petición está mal formada; repetirla igual fallará siempre                                     |
| `CuponNoValido`                       | `CUPON_NO_VALIDO`        | `400` | El cupón de la query no existe, está pausado, ha caducado o el subtotal no llega al mínimo; el `motivo` dice cuál | Es un valor no válido de la petición, como un `orden` desconocido; no es el recurso de la ruta    |
| `ProductoNoEncontrado`                | `PRODUCTO_NO_ENCONTRADO` | `404` | El producto no existe en el catálogo, se pida desde `/productos` o desde un carrito   | Es el mismo hecho en los dos casos: un solo error, del catálogo                                   |
| `ErrorCarrito` · `CANTIDAD_NO_VALIDA` | `CANTIDAD_NO_VALIDA`     | `400` | La cantidad no es un entero mayor que 0 al añadir, o mayor o igual que 0 al cambiarla | Es un valor incorrecto de la petición; Zod lo para antes y el núcleo lo repite por seguridad      |
| `ErrorCarrito` · `STOCK_INSUFICIENTE` | `STOCK_INSUFICIENTE`     | `409` | La cantidad del carrito supera el stock                                               | La petición es correcta, pero choca con el estado actual del catálogo; puede funcionar más tarde  |
| Carrito no encontrado *(API)*         | `CARRITO_NO_ENCONTRADO`  | `404` | El carrito de la ruta no existe                                                       | Es el recurso de la ruta; lo detecta el servicio al buscarlo, porque el núcleo no guarda carritos |
| `ErrorInventario` · `STOCK_INSUFICIENTE` | `STOCK_INSUFICIENTE` | `409` | Un movimiento dejaría la cantidad por debajo de 0                                     | Mismo hecho que en el carrito: no hay unidades suficientes ahora mismo                            |
| `ErrorCategoria` · `NO_ENCONTRADA`    | `CATEGORIA_NO_ENCONTRADA` | `404` | La categoría de un producto no existe                                              | Es un dato que la petición nombra y no está                                                       |
| `SkuOcupado`                          | `SKU_OCUPADO`            | `409` | El SKU ya lo usa otra variante, aunque esté retirada                                  | La petición es correcta, pero choca con lo que ya existe                                          |
| `ProductoConPedidosPendientes`        | `PEDIDOS_PENDIENTES`     | `409` | Se retira un producto que está en pedidos pagados sin enviar                          | Podrá retirarse cuando se envíen; el cuerpo lista los pedidos                                     |

Todos salen de los módulos o los flujos salvo el marcado *(API)*. `ErrorCarrito` lleva un campo `motivo` con una unión de literales: el filtro lo trata con un `switch` y TypeScript avisa si aparece un motivo sin traducir. `ErrorPedido` entra en la tabla en la fase 5.

## Endpoints

El detalle de cada endpoint (tipos, esquemas y ejemplos) se genera con OpenAPI y se consulta en `/docs`. Aquí se fija el diseño.

Los parámetros con `?` son opcionales. Los de ruta van entre llaves en la propia ruta.

### Códigos de estado

| Código | Significado                                       | Ejemplo                     |
| ------ | ------------------------------------------------- | --------------------------- |
| `200`  | Correcto, con respuesta                           | Consultar un producto       |
| `201`  | Creado                                            | Crear un carrito            |
| `204`  | Correcto, sin respuesta                           | Retirar un producto         |
| `400`  | Petición no válida: formato o valores incorrectos | Añadir con `cantidad` `0`   |
| `404`  | El recurso no existe                              | `/productos/999`            |
| `409`  | Conflicto con el estado actual                    | Cantidad mayor que el stock |

### Operaciones

| RF  | Operación                        | Método   | Ruta                                 | Query                  | Cuerpo                                       | Éxito          | Errores             |
| --- | -------------------------------- | -------- | ------------------------------------ | ---------------------- | -------------------------------------------- | -------------- | ------------------- |
| 01  | Listar el catálogo               | `GET`    | `/productos`                         | `categoriaId?`, `orden?` | —                                            | `200` lista    | `400`               |
| 02  | Consultar un producto            | `GET`    | `/productos/{id}`                    | —                      | —                                            | `200` producto | `400`, `404`        |
| 03  | Crear un producto                | `POST`   | `/productos`                         | —                      | `nombre`, `precio`, `stock`, `categoriaId`   | `201` producto | `400`               |
| 04  | Editar un producto               | `PATCH`  | `/productos/{id}`                    | —                      | `nombre?`, `precio?`, `stock?`, `categoriaId?` | `200` producto | `400`, `404`        |
| 05  | Retirar un producto              | `DELETE` | `/productos/{id}`                    | `nota?`                | —                                            | `204`          | `400`, `404`, `409` |
| 06  | Crear un carrito                 | `POST`   | `/carritos`                          | —                      | —                                            | `201` carrito  | —                   |
| 07  | Consultar un carrito             | `GET`    | `/carritos/{id}`                     | —                      | —                                            | `200` carrito  | `400`, `404`        |
| 08  | Añadir un producto al carrito    | `POST`   | `/carritos/{id}/lineas`              | —                      | `productoId`, `cantidad`                     | `201` carrito  | `400`, `404`, `409` |
| 09  | Cambiar la cantidad de una línea | `PATCH`  | `/carritos/{id}/lineas/{productoId}` | —                      | `cantidad`                                   | `200` carrito  | `400`, `404`, `409` |
| 10  | Quitar una línea                 | `DELETE` | `/carritos/{id}/lineas/{productoId}` | —                      | —                                            | `204`          | `400`, `404`        |
| 11  | Consultar el total               | `GET`    | `/carritos/{id}/total`               | `cupon?`               | —                                            | `200` desglose | `400`, `404`        |
| 12  | Consultar el inventario          | `GET`    | `/productos/{id}/inventario`         | —                      | —                                            | `200` existencias | `400`, `404`     |
| 13  | Registrar un movimiento          | `POST`   | `/productos/{id}/inventario/movimientos` | —                  | `motivo`, `cantidad`, `nota?`, `referencia?`              | `201` / `200` movimiento | `400`, `404`, `409` |
| 14  | Listar los movimientos           | `GET`    | `/productos/{id}/inventario/movimientos` | —                  | —                                            | `200` lista    | `400`, `404`        |

## Productos

- **Listar (RF-01):** `categoriaId` incluye las subcategorías: «Ropa» devuelve también las camisetas. `orden` acepta `precio` y `-precio`; sin él, por `id`. A igual precio, desempata por `id`.
- **Consultar (RF-02):** devuelve el producto. El `id` con formato no válido responde `400`; si no existe, `404`.
- **Stock:** el campo `stock` de un producto son sus unidades **disponibles**. Lo gestiona el [inventario](#inventario): crear un producto registra un movimiento `alta`, y editar `stock` registra un `recuento`.
- **Crear (RF-03):** el `id` lo asigna el sistema. `nombre` no puede estar vacío; `precio` es un entero en céntimos mayor que 0; `stock`, un entero mayor o igual que 0; `categoriaId`, una categoría que exista; si no, `404`. Un SKU que ya se usó, aunque sea en un producto retirado, responde `409` ([ADR-0011](../adr/0011-productos-retirados.md)).
- **Editar (RF-04):** cambia solo los campos enviados, con las mismas reglas que al crear. Un cuerpo vacío responde `400`.
- **Retirar (RF-05):** borra el producto del catálogo; su historial y las referencias de sus variantes se quedan ([ADR-0011](../adr/0011-productos-retirados.md)). El stock que queda sale con un movimiento `retirada`, con la `nota` si llega. Si el producto está en un pedido pagado sin enviar, `409`. Los carritos que lo tenían no lo suman en el total, y el checkout los rechaza.

## Inventario

Las existencias y los movimientos de cada producto ([ADR-0010](../adr/0010-inventario.md)). Las existencias se devuelven como `{ productoId, cantidad, reservada, disponible }`; `reservada` vale `0` hasta la fase 5.

- **Consultar (RF-12):** devuelve las existencias del producto. Si el producto no existe, `404`.
- **Registrar un movimiento (RF-13):** `motivo` es `reposicion`, `devolucion`, `merma` o `recuento`; `alta` y `retirada` los registra solo el sistema al crear y al retirar el producto. `cantidad` es un entero: las unidades que entran o salen, mayor que 0, o en un `recuento` las unidades contadas, mayor o igual que 0. Nunca lleva signo: el motivo decide si suma o resta. `nota` es texto opcional de hasta 200 caracteres. `referencia` es el identificador opcional del sistema que lo envía (hasta 100 caracteres): si ya se registró para ese producto, devuelve `200` con el movimiento original y no lo aplica otra vez. Si el movimiento dejaría la cantidad por debajo de lo reservado, `409`. Devuelve el movimiento creado y las existencias resultantes.
- **Listar los movimientos (RF-14):** del más reciente al más antiguo, sin paginación hasta la fase 5.

Ejemplo: llegan 20 unidades del producto `104`.

```bash
curl -X POST http://localhost:3000/productos/104/inventario/movimientos \
  -H "Content-Type: application/json" \
  -d '{"motivo": "reposicion", "cantidad": 20, "nota": "Pedido al proveedor", "referencia": "ALB-2026-118"}'
```

Respuesta `201`:

```json
{
  "movimiento": {
    "id": 31,
    "productoId": 104,
    "motivo": "reposicion",
    "variacion": 20,
    "cantidadResultante": 25,
    "nota": "Pedido al proveedor",
    "referencia": "ALB-2026-118",
    "fecha": "2026-12-02T18:30:00.000Z"
  },
  "existencias": { "productoId": 104, "cantidad": 25, "reservada": 0, "disponible": 25 }
}
```

## Carritos

Un carrito se devuelve como `{ id, lineas }`, y cada línea como `{ productoId, cantidad }`.

- **Crear (RF-06):** crea un carrito vacío con un `id` único y devuelve el carrito completo.
- **Consultar (RF-07):** devuelve el carrito con sus líneas. El `id` con formato no válido responde `400`; si no existe, `404`.
- **Añadir (RF-08):** si el producto ya está en el carrito, suma la cantidad a la de la línea; no crea una línea nueva. `cantidad` es un entero mayor que 0. Si el producto no existe en el catálogo responde `404`; si la cantidad total supera el stock, `409`.
- **Cambiar cantidad (RF-09):** sustituye la cantidad de la línea, no la suma. `cantidad` es un entero mayor o igual que 0; con `0` se quita la línea y se devuelve el carrito sin ella. Si el carrito o la línea no existen responde `404`; si la cantidad supera el stock, `409`.
- **Quitar (RF-10):** elimina la línea del producto y responde sin cuerpo. Si el producto no estaba en el carrito también responde `204`: el resultado es el mismo. Solo responde `404` si el carrito no existe.
- **Consultar el total (RF-11):** devuelve `subtotal`, `descuento` y `total`, en céntimos. Sin `cupon`, `descuento` vale `0` y `total` es igual a `subtotal`. El `total` nunca es negativo. El código del cupón no distingue mayúsculas ni espacios. Un cupón que no existe responde `400`.

### Ejemplo

Añadir dos unidades del producto `104` a un carrito vacío:

```bash
curl -X POST http://localhost:3000/carritos/abc/lineas \
  -H "Content-Type: application/json" \
  -d '{"productoId": 104, "cantidad": 2}'
```

Respuesta `201`:

```json
{
  "id": "abc",
  "lineas": [{ "productoId": 104, "cantidad": 2 }]
}
```
