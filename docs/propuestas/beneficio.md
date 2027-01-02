# Beneficio por pedido

- **Estado:** 📝 propuesta, sin implementar
- **Fases:** [5](../roadmap/fase-5-pedidos.md) y [6](../roadmap/fase-6-pagos-y-colas.md) (guardar los datos) · [7](../roadmap/fase-7-tienda-web.md) (mostrarlos)
- **Decisiones:** impuestos (pendiente) · devoluciones (pendiente)

Cuánto gana la tienda con cada pedido después de IVA, producto, envío, comisión y devoluciones. Los informes se hacen al final, pero **los datos se guardan desde la primera venta**: lo que no se anota en el momento no se puede recuperar.

## Cálculo

Ejemplo con una gorra de 24,20 € y costes inventados. El cliente paga el envío, que es lo normal:

| Concepto | Importe |
| --- | --- |
| Gorra | 24,20 € |
| Envío cobrado al cliente | 3,99 € |
| IVA incluido en los dos (21 %) | −4,89 € |
| Coste del producto | −8,00 € |
| Lo que cobra el transportista | −4,50 € |
| Comisión del pago | −0,60 € |
| Embalaje | −0,40 € |
| **Beneficio** | **9,80 €** |

Si la tienda configura el envío a su cargo, el cliente paga solo los 24,20 € y el beneficio baja a **6,50 €**.

Si además el cliente devuelve esa gorra, la tienda le reembolsa 24,20 €, paga otro transporte de 4,50 € y no recupera la comisión. Aunque la gorra vuelva a la venta, el resultado es **−10,00 €**: los dos transportes, la comisión y el embalaje.

Es el beneficio del pedido, no el de la empresa: no incluye alquiler, sueldos ni publicidad.

## Qué se guarda y cuándo

| Dato | Dónde | Momento |
| --- | --- | --- |
| Coste de la variante | Variante y copia en la línea del pedido | Al comprar |
| Tipo de IVA y descuento de cada línea | Línea del pedido | Al comprar |
| Envío: tarifa, cobrado al cliente y coste estimado | Pedido | Al comprar |
| Comisión real | Pago | Al confirmarse el cobro |
| Envío pagado al transportista y embalaje | Envío | Al enviar |
| Reembolso, transporte de vuelta y si se puede revender | Devolución | Al recibirla |
| Precio anterior de cada variante | Historial de precios | En cada cambio de precio |

## Reglas

1. Todo en céntimos enteros. Al repartir un descuento entre líneas, la suma de las partes es exactamente el descuento.
2. El coste es un dato privado: ninguna respuesta pública de la API lo incluye.
3. Si falta un coste, el informe lo indica y no calcula el beneficio de ese pedido. Nunca supone que vale 0.
4. El módulo `informes` solo lee: no cambia pedidos, pagos ni stock.
5. El beneficio usa el coste real del envío. Mientras no se conoce, usa el estimado y se marca como provisional.
6. Lo que la tienda paga en envíos, menos lo cobrado a los clientes, se muestra como un gasto propio con su total del mes.
7. Antes de activar un cupón o el envío gratis, la tienda puede ver el beneficio que dejaría y se le avisa si vende con pérdidas.
8. Cambiar hoy el coste de un producto no altera el beneficio de los pedidos anteriores.

## Pendiente de decidir

- **Impuestos:** si los precios se guardan con el IVA incluido y qué tipo se aplica según el producto y el destino. Canarias, Ceuta y Melilla no aplican IVA. Se decide antes del checkout.
- **Devoluciones:** el recorrido completo, con la función de desistimiento que la UE exige en la venta online a consumidores y los plazos de cada tienda.
- **Facturas:** conectar con un programa adaptado a Verifactu en lugar de desarrollarlo aquí.

Los requisitos legales se revisan con un profesional antes de usar la plantilla en una tienda real.
