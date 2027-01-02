# Funcionalidades previstas

Qué le falta a la tienda y en qué fase se construye. Aquí va el **qué** y el **cuándo**; cómo se organiza el código para recibirlo está en [`monolito-modular.md`](../arquitectura/monolito-modular.md).

| Funcionalidad | Qué aporta | Fase | Diseño |
| --- | --- | --- | --- |
| Carrito persistente | El carrito se conserva entre visitas, con cuenta o sin ella | 2 | ADR-0012, pendiente |
| Coste e historial de precios | Coste privado de cada variante y sus precios anteriores | 3 | [`beneficio.md`](../propuestas/beneficio.md) |
| Clientes | Cuentas, direcciones y roles | 4 | Pendiente |
| Reservas de stock | Apartar unidades durante el pago y liberarlas si no se paga | 5 | Pendiente |
| Impuestos | IVA por tipo de producto y por destino | 5 | Pendiente |
| Elegir y cobrar el envío | Zonas, perfiles y métodos | 5 | [`envios.md`](../propuestas/envios.md) |
| Límite de usos de un cupón | Contar los pedidos pagados que lo usaron | 5 | Pendiente |
| Pagos | Cobros, reembolsos y avisos del proveedor | 6 | Pendiente |
| Enviar y seguir paquetes | Envíos parciales, proveedores y seguimiento | 6 | [`envios.md`](../propuestas/envios.md) |
| Devoluciones | Solicitud, desistimiento, recepción y reembolso | 6 | Pendiente |
| Notificaciones | Emails de pedido confirmado, pagado y enviado | 6 | Pendiente |
| Imágenes | Del producto y de sus variantes | Antes de la 7 | Pendiente |
| Informes | Ventas, devoluciones y beneficio | 7 | [`beneficio.md`](../propuestas/beneficio.md) |

**En evaluación, sin compromiso:** facturas mediante un programa adaptado a Verifactu, buscador y reseñas.

Una funcionalidad no equivale a un módulo. Algunas amplían uno que ya existe, como los límites de los cupones, y otras necesitan uno nuevo. Se decide al diseñarla.
