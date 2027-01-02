# Contrato de la API

- **Estado:** propuesta · [tarea 2.1](../roadmap/fase-2-api.md#21--contrato-de-la-api)
- **Fase:** 2
- **Decisiones:** [ADR-0004](../adr/0004-nestjs.md) · [ADR-0006](../adr/0006-zod.md) · [ADR-0009](../adr/0009-variantes.md) · [ADR-0010](../adr/0010-inventario.md) · [ADR-0011](../adr/0011-productos-retirados.md)

Qué ofrece la API y cómo responde. Este documento fija el diseño; la implementación lo sigue.
## Convenciones

- **URL base:** `http://localhost:3000` en desarrollo, sin prefijo.
- **Recursos:** sustantivos en plural, en español, en minúsculas y sin tildes (`/productos`, `/carritos/{id}/lineas`).
- **Formato:** las peticiones con cuerpo y todas las respuestas van en JSON, con la cabecera `Content-Type: application/json`. Los campos, en camelCase (`varianteId`).
- **Identificadores:** los productos y las variantes, enteros positivos; los carritos, UUID. En los ejemplos se abrevian (`abc`).
- **Importes:** enteros en céntimos (`1999` son 19,99 €).
- **Fechas:** texto ISO 8601 en UTC (`2026-11-24T10:30:00.000Z`).

## Formato de error

Todas las respuestas de error tienen la misma forma:

- `codigo`: identificador fijo del error, en mayúsculas con guiones bajos (`CUPON_NO_VALIDO`). Es lo que lee el front para decidir qué hacer.
- `mensaje`: qué ha fallado, para una persona.
- `estado`: el código HTTP de la respuesta (por ejemplo, `400`, `404`, `409`, `413`, `415` o `500`).
- `pedidos` *(solo en `PEDIDOS_PENDIENTES`)*: la lista de identificadores de los pedidos pagados sin enviar.
- `detalles` *(opcional)*: en los errores de validación, la lista de campos que fallan y por qué. `campo` vale `cuerpo` cuando falla el cuerpo entero y se devuelven como máximo 50 detalles.

Error de validación:

```json
{
  "codigo": "VALIDACION_FALLIDA",
  "mensaje": "Los datos de la petición no son válidos",
  "estado": 400,
  "detalles": [
    { "campo": "cantidad", "motivo": "debe ser un entero mayor que 0" },
    { "campo": "varianteId", "motivo": "debe ser un entero positivo" }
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

## Códigos de error

Los filtros de excepciones traducen los errores al formato de la API. Los errores HTTP `4xx` sin código específico conservan su estado con `PETICION_NO_VALIDA`. Los fallos inesperados del servidor responden `500` con `ERROR_INTERNO` y sin detalles.

| Error                                 | `codigo`                 | HTTP  | Cuándo                                                                                | Por qué ese código                                                                                |
| ------------------------------------- | ------------------------ | ----- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Validación de Zod                     | `VALIDACION_FALLIDA`     | `400` | Falta un campo o un valor no cumple el esquema                                        | La petición está mal formada; repetirla igual fallará siempre                                     |
| Petición mal formada *(API)*          | `PETICION_MAL_FORMADA`   | `400` | El JSON está roto o la dirección está mal codificada                                  | La API no puede leer la petición                                                                 |
| Ruta no encontrada *(API)*            | `RUTA_NO_ENCONTRADA`    | `404` | La dirección no existe en la API                                                      | Ninguna ruta corresponde a la petición                                                           |
| Cuerpo demasiado grande *(API)*       | `CUERPO_DEMASIADO_GRANDE` | `413` | El cuerpo supera el límite que admite la API                                        | La API rechaza el cuerpo antes de validar sus campos                                             |
| Formato no admitido *(API)* | `FORMATO_NO_ADMITIDO` | `415` | El formato o la codificación de la petición no está admitido | La API no puede leer la petición con ese formato o codificación |
| Otro error de petición *(API)* | `PETICION_NO_VALIDA` | `4xx` original | La petición no se puede procesar | Se conserva el estado HTTP del error |
| `CuponNoValido`                       | `CUPON_NO_VALIDO`        | `400` | El cupón de la query no existe, está pausado, ha caducado o el subtotal no llega al mínimo; el `motivo` dice cuál | Es un valor no válido de la petición, como un `orden` desconocido; no es el recurso de la ruta    |
| `ProductoNoEncontrado`                | `PRODUCTO_NO_ENCONTRADO` | `404` | El producto no existe en el catálogo, o no existe la variante que se pide desde un carrito o el inventario | Es el mismo hecho en todos los casos: un solo error, del catálogo                                   |
| `ErrorCarrito` · `CANTIDAD_NO_VALIDA` | `CANTIDAD_NO_VALIDA`     | `400` | La cantidad no es un entero mayor que 0 al añadir, o mayor o igual que 0 al cambiarla | Es un valor incorrecto de la petición; Zod lo para antes y el núcleo lo repite por seguridad      |
| `ErrorCarrito` · `STOCK_INSUFICIENTE` | `STOCK_INSUFICIENTE`     | `409` | La cantidad del carrito supera el stock                                               | La petición es correcta, pero choca con el estado actual del catálogo; puede funcionar más tarde  |
| Carrito no encontrado *(API)*         | `CARRITO_NO_ENCONTRADO`  | `404` | El carrito de la ruta no existe                                                       | Es el recurso de la ruta; lo detecta el servicio al buscarlo, porque el núcleo no guarda carritos |
| `ErrorInventario` · `STOCK_INSUFICIENTE` | `STOCK_INSUFICIENTE` | `409` | Un movimiento dejaría la cantidad por debajo de 0                                     | Mismo hecho que en el carrito: no hay unidades suficientes ahora mismo                            |
| `ErrorCategoria` · `NO_ENCONTRADA`    | `CATEGORIA_NO_ENCONTRADA` | `404` | La categoría que nombra la petición no existe: al crear o editar un producto, o al filtrar el catálogo | Es un dato que la petición nombra y no está                                                       |
| `SkuOcupado`                          | `SKU_OCUPADO`            | `409` | El SKU ya lo usa otra variante, aunque esté retirada                                  | La petición es correcta, pero choca con lo que ya existe                                          |
| `ProductoConPedidosPendientes`        | `PEDIDOS_PENDIENTES`     | `409` | Se retira un producto que está en pedidos pagados sin enviar                          | Podrá retirarse cuando se envíen; el cuerpo lista los pedidos                                     |

`ErrorCarrito` lleva un campo `motivo` con una unión de literales: el filtro lo trata con un `switch` y TypeScript avisa si aparece un motivo sin traducir. `ErrorPedido` entra en la tabla en la fase 5.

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
| `404`  | La ruta o el recurso no existe                     | `/productos/999`            |
| `409`  | Conflicto con el estado actual                    | Cantidad mayor que el stock |
| `413`  | El cuerpo supera el límite de tamaño              | JSON demasiado grande      |

### Operaciones

Los errores `413` y `415` pueden darse en cualquier petición con cuerpo.

| RF  | Operación                        | Método   | Ruta                                 | Query                  | Cuerpo                                       | Éxito          | Errores             |
| --- | -------------------------------- | -------- | ------------------------------------ | ---------------------- | -------------------------------------------- | -------------- | ------------------- |
| 01  | Listar el catálogo               | `GET`    | `/productos`                         | `categoriaId?`, `orden?` | —                                            | `200` lista de productos | `400`, `404` |
| 02  | Consultar un producto            | `GET`    | `/productos/{id}`                    | —                      | —                                            | `200` producto | `400`, `404`        |
| 03  | Crear un producto                | `POST`   | `/productos`                         | —                      | `nombre`, `descripcion?`, `categoriaId`, `opciones`, `variantes` | `201` producto | `400`, `404`, `409`, `413` |
| 04  | Editar un producto               | `PATCH`  | `/productos/{id}`                    | —                      | `nombre?`, `descripcion?`, `categoriaId?`    | `200` producto | `400`, `404`, `413` |
| 05  | Retirar un producto              | `DELETE` | `/productos/{id}`                    | `nota?`                | —                                            | `204`          | `400`, `404`, `409` |
| 06  | Crear un carrito                 | `POST`   | `/carritos`                          | —                      | —                                            | `201` carrito  | —                   |
| 07  | Consultar un carrito             | `GET`    | `/carritos/{id}`                     | —                      | —                                            | `200` carrito  | `400`, `404`        |
| 08  | Añadir una variante al carrito   | `POST`   | `/carritos/{id}/lineas`              | —                      | `varianteId`, `cantidad`                     | `201` carrito  | `400`, `404`, `409` |
| 09  | Cambiar la cantidad de una línea | `PATCH`  | `/carritos/{id}/lineas/{varianteId}` | —                      | `cantidad`                                   | `200` carrito  | `400`, `404`, `409` |
| 10  | Quitar una línea                 | `DELETE` | `/carritos/{id}/lineas/{varianteId}` | —                      | —                                            | `204`          | `400`, `404`        |
| 11  | Consultar el total               | `GET`    | `/carritos/{id}/total`               | `cupon?`               | —                                            | `200` desglose | `400`, `404`        |
| 12  | Consultar el inventario          | `GET`    | `/variantes/{id}/inventario`         | —                      | —                                            | `200` existencias | `400`, `404`     |
| 13  | Registrar un movimiento          | `POST`   | `/variantes/{id}/inventario/movimientos` | —                  | `motivo`, `cantidad`, `nota?`, `referencia?`              | `201` / `200` movimiento | `400`, `404`, `409` |
| 14  | Listar los movimientos           | `GET`    | `/variantes/{id}/inventario/movimientos` | —                  | —                                            | `200` lista    | `400`, `404`        |

## Productos

Un producto es la ficha, y sus variantes son lo que se vende, cada una con su SKU y su precio ([ADR-0009](../adr/0009-variantes.md)). El producto no tiene precio ni stock propios: el precio está en cada variante y el stock lo lleva el [inventario](#inventario).

```json
{
  "id": 1,
  "nombre": "Camiseta",
  "descripcion": "Algodón orgánico",
  "categoriaId": 2,
  "opciones": [{ "nombre": "Talla", "valores": ["S", "M", "L"] }],
  "variantes": [
    { "id": 1, "sku": "CAM-S", "precio": 1990, "opciones": { "Talla": "S" } },
    { "id": 2, "sku": "CAM-M", "precio": 1990, "opciones": { "Talla": "M" } }
  ]
}
```

`descripcion` solo aparece si el producto la tiene.

- **Listar (RF-01):** devuelve una lista de productos con la misma forma que RF-02. `categoriaId` incluye las subcategorías: «Ropa» devuelve también las camisetas. Una categoría sin productos devuelve `[]`: no encontrar nada no es un error. Una categoría que no existe responde `404` `CATEGORIA_NO_ENCONTRADA`, igual que al crear un producto con ella. `orden` acepta `precio` y `-precio` y ordena por el precio «desde», el de la variante más barata; sin él, por `id`. A igual precio, desempata por `id`.
- **Consultar (RF-02):** devuelve el producto con sus opciones y sus variantes. El `id` con formato no válido responde `400`; si no existe, `404`.
- **Crear (RF-03):** los `id` del producto y de las variantes los asigna el sistema, y nunca se reutilizan ([ADR-0011](../adr/0011-productos-retirados.md)). `nombre` admite de 1 a 200 caracteres y `descripcion`, si se envía, de 1 a 5000. Si `categoriaId` no existe, responde `404`. Puede tener hasta 3 opciones y de 1 a 100 variantes, con las reglas del [ADR-0009](../adr/0009-variantes.md): cada variante da un valor de la lista a cada opción y no hay dos con la misma combinación. El nombre y cada valor de una opción admiten de 1 a 50 caracteres, con hasta 100 valores por opción. Tras quitar los espacios de los extremos, los nombres de opción no pueden repetirse en el producto ni los valores dentro de una opción. `precio` es un entero de 1 a 100.000.000 céntimos. El SKU admite hasta 64 caracteres. Un SKU que ya se usó, aunque sea en un producto retirado, responde `409`. Cada variante se da de alta con stock inicial `0`.
- **Editar (RF-04):** cambia solo los campos enviados, con las mismas reglas que al crear, incluidos los máximos de 200 caracteres para `nombre` y 5000 para `descripcion`. Enviar `descripcion: null` borra la descripción y el producto devuelto omite ese campo. Las opciones y las variantes no se editan aquí. Un cuerpo vacío responde `400`.
- **Retirar (RF-05):** borra el producto del catálogo; su historial y las referencias de sus variantes se quedan ([ADR-0011](../adr/0011-productos-retirados.md)). El stock que queda en cada variante sale con un movimiento `retirada`, con la `nota` si llega. La nota admite de 1 a 200 caracteres tras quitar los espacios de los extremos. Si el producto está en un pedido pagado sin enviar, responde `409` con `PEDIDOS_PENDIENTES` y la lista `pedidos`. Si alguna variante tiene unidades reservadas, responde `409` con `STOCK_INSUFICIENTE`. Los carritos que lo tenían no lo suman en el total, y el checkout los rechaza.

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
