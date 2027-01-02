# Envíos

- **Estado:** 📝 propuesta, sin implementar
- **Fases:** [5 · Pedidos](../roadmap/fase-5-pedidos.md) (elegir y cobrar) · [6 · Pagos y colas](../roadmap/fase-6-pagos-y-colas.md) (enviar y seguir)
- **ADR:** se escribe al empezar la fase 5, a partir de la sección [Decisión](#decisión)

Cómo se calcula lo que cuesta un envío, cómo se cobra y cómo sale el paquete. Los endpoints se añadirán a [`api.md`](../arquitectura/api.md) al empezar la fase 5, cuando existan los clientes y sus direcciones.

## Decisión

### El problema

El pedido pasa de `pagado` a `enviado` de una vez, y el total solo suma productos. Con eso no se puede cobrar el envío, ni mandar una gorra hoy y unas zapatillas mañana, ni conectar un transportista. Hay que decidirlo antes del checkout de la fase 5: añadirlo después obligaría a cambiar pedidos y pagos.

### Opciones

| Opción | A favor | En contra |
| --- | --- | --- |
| `enviado` como estado del pedido, como hasta ahora | Sencillo | Un solo paquete por pedido |
| Programar directamente un transportista | Rápido para una tienda concreta | Cambiar de empresa obliga a tocar los pedidos |
| **Módulo `envios` con varios envíos por pedido y proveedores intercambiables** | Sirve igual para quien lleva los paquetes a mano que para un almacén externo | Más piezas, y el estado de envío del pedido hay que calcularlo |

### Qué se propone

1. El módulo `envios` es dueño de las **zonas**, los **perfiles**, los **métodos** y los **envíos**. No conoce el catálogo, el carrito ni los cobros: un flujo lo coordina con ellos.
2. El precio del envío lo calcula **siempre el servidor**. La petición solo dice qué método se elige, y el checkout vuelve a comprobar que sigue disponible para esa dirección.
3. El pedido **copia** la dirección, el método y sus importes: la tarifa, lo cobrado al cliente y el coste estimado. Un cambio de tarifa no altera pedidos anteriores.
4. Un pedido tiene cero, uno o varios envíos. Entre todos no pueden sumar más unidades de una línea que las compradas.
5. El estado del pedido solo habla del pago. Si está sin enviar, enviado en parte o enviado del todo **se calcula** a partir de sus envíos.
6. Un envío que ya ha salido no se cancela: se devuelve.
7. Crear un envío es idempotente: repetir la petición no genera dos paquetes.
8. **El envío lo paga el cliente por defecto.** La tienda puede asumirlo según el importe, el perfil del producto o un cupón, y aun así se guarda lo que le cuesta.
9. Cada proveedor cumple el mismo contrato. El primero es `manual`, que no llama a nadie.

### Qué ganamos y qué perdemos

- ✅ Envíos parciales y cambio de transportista sin tocar los pedidos.
- ✅ Si un proveedor externo no responde, la venta sigue adelante y el envío se reintenta.
- ⚠️ Desaparece el estado `enviado` del pedido: hay que cambiar `pedido.ts` y el flujo `retirarProducto`, que lo usa para saber si quedan unidades por enviar ([ADR-0011](../adr/0011-productos-retirados.md), regla 5).
- ⚠️ Zonas y métodos son configuración que cada tienda tiene que rellenar.

## Piezas

| Pieza | Qué es | Ejemplo |
| --- | --- | --- |
| **Zona** | A dónde se envía: un país y, si hace falta, los primeros dígitos del código postal | Baleares: España, `07` |
| **Perfil** | Un grupo de productos que se envían igual | Estándar, Voluminoso, Digital |
| **Método** | Una forma de envío para una zona y un perfil, con su tarifa | Estándar en Península: 3,99 € |
| **Envío** | Un paquete real: qué unidades lleva, a dónde va y su seguimiento | 1 gorra, enviada el 4 de febrero |
| **Proveedor** | Quién prepara o mueve el paquete | `manual` |

Si una dirección encaja en dos zonas, gana la más concreta: Baleares antes que España. Si no encaja en ninguna, la tienda no envía allí y el checkout lo dice.

## Recorrido de una compra

1. El cliente indica su dirección.
2. La API devuelve los métodos disponibles para esa dirección y ese carrito, con su precio.
3. El cliente elige un método, o uno por perfil si los productos se envían de formas distintas. La petición lleva su identificador, nunca el precio.
4. El checkout comprueba de nuevo el método, calcula el total y crea el pedido con una copia de la dirección, el método y el precio.
5. Con el pedido pagado, la tienda crea uno o varios envíos.
6. El proveedor los prepara. Cada cambio actualiza el envío, no el pedido.

## Quién paga el envío

**Por defecto lo paga el cliente**: la tarifa del método se suma al total. La tienda puede cambiarlo, y siempre es una decisión que toma ella:

| Configuración | Dónde | Ejemplo |
| --- | --- | --- |
| **Lo paga el cliente** (por defecto) | Tarifa del método | Estándar: 3,99 € |
| **Depende del importe** | Condición en la tarifa del método | 3,99 €, y 0 € desde 50 € |
| **Depende del producto** | Perfil de envío del producto | Las gorras, con el envío incluido; los muebles, 29 € |
| **Depende de un cupón** | Cupón que se aplica al envío | `ENVIOGRATIS` |

Sin ninguna condición configurada no hay envío gratis.

### Tarifas

- Importes en céntimos enteros y con impuestos incluidos, como el resto de precios mostrados al cliente.
- El importe de la condición se compara con los productos **después** de aplicar los cupones, sin contar el envío.

Calcular la tarifa por peso o pedirla al transportista queda para más adelante. Necesita el peso de cada variante.

### Perfiles de envío

Un perfil agrupa productos que se envían igual, y cada método pertenece a uno. El producto guarda el identificador de su perfil; si no se indica, usa «Estándar».

- Si el carrito mezcla perfiles, se elige un método para cada uno y se suman sus tarifas.
- Un producto digital usa un perfil sin envío: no pide dirección ni método.

### Cuando lo paga la tienda

Que el cliente pague 0 € no significa que el envío no cueste nada. Por eso se guardan cuatro importes:

| Importe | Qué es | Cliente paga | Tienda paga | Cuándo se sabe |
| --- | --- | --- | --- | --- |
| **Tarifa** | El precio normal del método | 3,99 € | 3,99 € | Al comprar |
| **Cobrado** | Lo que paga el cliente | 3,99 € | 0,00 € | Al comprar |
| **Coste estimado** | Lo que se espera pagar al transportista | 4,50 € | 4,50 € | Al comprar |
| **Coste real** | Lo que cobra de verdad | 4,72 € | 4,72 € | Después de enviar |

- El pedido copia los tres primeros. El coste real se guarda en cada envío.
- El coste importa también cuando paga el cliente: aquí la tarifa no llega a cubrirlo.
- Un método no puede ofrecer el envío a cargo de la tienda sin un coste estimado.
- Si un pedido sale en dos paquetes, el cliente no paga más, pero la tienda paga los dos.

## Estados de un envío

`preparando → enviado → entregado`, solo hacia delante. Desde `preparando` también puede pasar a `cancelado`, y sus unidades vuelven a estar pendientes de enviar. Cada paso guarda su fecha.

Lo que se ve en el pedido se calcula:

| Unidades en envíos que ya han salido | Se muestra |
| --- | --- |
| Ninguna | Sin enviar |
| Algunas | Enviado en parte |
| Todas | Enviado |

## Proveedores

Todos cumplen el mismo contrato: crear un envío, cancelarlo y, si sabe hacerlo, dar la etiqueta y el seguimiento.

| Proveedor | Quién embala | Cuándo |
| --- | --- | --- |
| `manual` | La tienda. Una persona marca el envío y escribe el número de seguimiento | Fase 6 |
| Agregador de transportistas, como Sendcloud | La tienda, con la etiqueta generada | Después de la 1.0 |
| Operador logístico (3PL) | Un almacén externo | Cuando una tienda lo necesite |
| Fabricante que envía directamente | El fabricante | Cuando una tienda lo necesite |

Reglas para un proveedor externo:

- Se le llama en segundo plano y con reintentos. Un fallo suyo no anula la venta.
- Sus avisos (*webhooks*) se aceptan solo con la firma comprobada.
- Un aviso repetido o que llega tarde no cambia el estado dos veces ni lo hace retroceder.
- Se guarda lo que cobra por cada envío: hace falta para calcular el [beneficio](beneficio.md).

## Fuera de alcance por ahora

Recogida en tienda, varios almacenes propios, envíos internacionales con aduanas y seguros.
