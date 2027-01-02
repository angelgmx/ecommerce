# API de inventario y carrito

- **Estado:** 📝 propuesta, sin implementar
- **Fase:** [2 · API REST](../roadmap/fase-2-api.md)
- **Decisiones:** [ADR-0010](../adr/0010-inventario.md) · dónde vive el carrito (pendiente, reservado el ADR-0012)

El contrato acordado para las operaciones que faltan. Las convenciones y el formato de error son los de [`api.md`](../arquitectura/api.md). Cada operación se mueve allí en el mismo pull request que la implementa.

Las reglas ya existen en los módulos `inventario`, `carritos` y `promociones`; lo que falta es ofrecerlas por HTTP.

## Operaciones

| RF  | Operación                        | Método   | Ruta                                 | Query                  | Cuerpo                                       | Éxito          | Errores             |
| --- | -------------------------------- | -------- | ------------------------------------ | ---------------------- | -------------------------------------------- | -------------- | ------------------- |
| 06  | Crear un carrito                 | `POST`   | `/carritos`                          | —                      | —                                            | `201` carrito  | —                   |
| 07  | Consultar un carrito             | `GET`    | `/carritos/{id}`                     | —                      | —                                            | `200` carrito  | `400`, `404`        |
| 08  | Añadir una variante al carrito   | `POST`   | `/carritos/{id}/lineas`              | —                      | `varianteId`, `cantidad`                     | `201` carrito  | `400`, `404`, `409` |
| 09  | Cambiar la cantidad de una línea | `PATCH`  | `/carritos/{id}/lineas/{varianteId}` | —                      | `cantidad`                                   | `200` carrito  | `400`, `404`, `409` |
| 10  | Quitar una línea                 | `DELETE` | `/carritos/{id}/lineas/{varianteId}` | —                      | —                                            | `204`          | `400`, `404`        |
| 11  | Consultar el total               | `GET`    | `/carritos/{id}/total`               | `cupon?`               | —                                            | `200` desglose | `400`, `404`        |
| 12  | Consultar el inventario          | `GET`    | `/variantes/{id}/inventario`         | —                      | —                                            | `200` existencias | `400`, `404`     |
| 13  | Registrar un movimiento          | `POST`   | `/variantes/{id}/inventario/movimientos` | —                  | `motivo`, `cantidad`, `nota?`, `referencia?`              | `201` / `200` movimiento | `400`, `404`, `409` |
| 14  | Listar los movimientos           | `GET`    | `/variantes/{id}/inventario/movimientos` | —                  | —                                            | `200` lista    | `400`, `404`        |

## Errores

| Error                                 | `codigo`                 | HTTP  | Cuándo                                                                                | Por qué ese código                                                                                |
| --- | --- | --- | --- | --- |
| `CuponNoValido`                       | `CUPON_NO_VALIDO`        | `400` | El cupón de la query no existe, está pausado, ha caducado o el subtotal no llega al mínimo; el `motivo` dice cuál | Es un valor no válido de la petición, como un `orden` desconocido; no es el recurso de la ruta    |
| `ErrorCarrito` · `CANTIDAD_NO_VALIDA` | `CANTIDAD_NO_VALIDA`     | `400` | La cantidad no es un entero mayor que 0 al añadir, o mayor o igual que 0 al cambiarla | Es un valor incorrecto de la petición; Zod lo para antes y el núcleo lo repite por seguridad      |
| `ErrorCarrito` · `STOCK_INSUFICIENTE` | `STOCK_INSUFICIENTE`     | `409` | La cantidad del carrito supera el stock                                               | La petición es correcta, pero choca con el estado actual del catálogo; puede funcionar más tarde  |
| Carrito no encontrado *(API)*         | `CARRITO_NO_ENCONTRADO`  | `404` | El carrito de la ruta no existe                                                       | Es el recurso de la ruta; lo detecta el servicio al buscarlo, porque el núcleo no guarda carritos |
| `StockInsuficiente` | `STOCK_INSUFICIENTE` | `409` | Un movimiento dejaría la cantidad por debajo de 0                                     | Mismo hecho que en el carrito: no hay unidades suficientes ahora mismo                            |

`ErrorCarrito` lleva un campo `motivo` con una unión de literales: el filtro lo tratará con un `switch` y TypeScript avisará si falta uno. Un producto o una variante que no existen responden `404` con `PRODUCTO_NO_ENCONTRADO`.

Los carritos usan un UUID como `id`; en los ejemplos se abrevia (`abc`). Si se retira un producto, los carritos que lo tenían no lo suman en el total.

## Inventario

Las existencias y los movimientos de cada variante ([ADR-0010](../adr/0010-inventario.md)). Las existencias se devuelven como `{ varianteId, cantidad, reservada, disponible }`; `reservada` vale `0` hasta la fase 5.

- **Consultar (RF-12):** devuelve las existencias de la variante. Si la variante no existe, `404`.
- **Registrar un movimiento (RF-13):** `motivo` es `reposicion`, `devolucion`, `merma` o `recuento`; `alta` y `retirada` los registra solo el sistema al crear y al retirar el producto. `cantidad` es un entero: las unidades que entran o salen, mayor que 0, o en un `recuento` las unidades contadas, mayor o igual que 0. Nunca lleva signo: el motivo decide si suma o resta. `nota` es texto opcional de hasta 200 caracteres. `referencia` es el identificador opcional del sistema que lo envía (hasta 100 caracteres): si ya se registró para esa variante, devuelve `200` con el movimiento original y no lo aplica otra vez. Si el movimiento dejaría la cantidad por debajo de lo reservado, `409`. Devuelve el movimiento creado y las existencias resultantes.
- **Listar los movimientos (RF-14):** del más reciente al más antiguo, sin paginación hasta la fase 5.

Ejemplo: llegan 20 unidades de la variante `104`.

```bash
curl -X POST http://localhost:3000/variantes/104/inventario/movimientos \
  -H "Content-Type: application/json" \
  -d '{"motivo": "reposicion", "cantidad": 20, "nota": "Pedido al proveedor", "referencia": "ALB-2026-118"}'
```

Respuesta `201`:

```json
{
  "movimiento": {
    "id": 31,
    "varianteId": 104,
    "motivo": "reposicion",
    "variacion": 20,
    "cantidadResultante": 25,
    "nota": "Pedido al proveedor",
    "referencia": "ALB-2026-118",
    "fecha": "2026-12-02T18:30:00.000Z"
  },
  "existencias": { "varianteId": 104, "cantidad": 25, "reservada": 0, "disponible": 25 }
}
```

## Carritos

Un carrito se devuelve como `{ id, lineas }`, y cada línea como `{ varianteId, cantidad }`.

- **Crear (RF-06):** crea un carrito vacío con un `id` único y devuelve el carrito completo.
- **Consultar (RF-07):** devuelve el carrito con sus líneas. El `id` con formato no válido responde `400`; si no existe, `404`.
- **Añadir (RF-08):** si la variante ya está en el carrito, suma la cantidad a la de la línea; no crea una línea nueva. `cantidad` es un entero mayor que 0. Si la variante no existe en el catálogo responde `404`; si la cantidad total supera el stock, `409`.
- **Cambiar cantidad (RF-09):** sustituye la cantidad de la línea, no la suma. `cantidad` es un entero mayor o igual que 0; con `0` se quita la línea y se devuelve el carrito sin ella. Si el carrito o la línea no existen responde `404`; si la cantidad supera el stock, `409`.
- **Quitar (RF-10):** elimina la línea de la variante y responde sin cuerpo. Si la variante no estaba en el carrito también responde `204`: el resultado es el mismo. Solo responde `404` si el carrito no existe.
- **Consultar el total (RF-11):** devuelve `subtotal`, `descuento` y `total`, en céntimos. Sin `cupon`, `descuento` vale `0` y `total` es igual a `subtotal`. El `total` nunca es negativo. El código del cupón no distingue mayúsculas ni espacios. Un cupón que no existe responde `400`.

### Ejemplo

Añadir dos unidades de la variante `104` a un carrito vacío:

```bash
curl -X POST http://localhost:3000/carritos/abc/lineas \
  -H "Content-Type: application/json" \
  -d '{"varianteId": 104, "cantidad": 2}'
```

Respuesta `201`:

```json
{
  "id": "abc",
  "lineas": [{ "varianteId": 104, "cantidad": 2 }]
}
```
