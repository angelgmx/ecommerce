# Fase 5 · Pedidos

- **Estado:** pendiente
- **Fechas:** 7 – 18 ene 2027
- **Versión al cerrar:** `v0.5.0`
- **Decisiones:** [propuesta de envíos](../propuestas/envios.md) · ADR previstos: estrategia contra la sobreventa · impuestos

## Objetivo

> Convertir el carrito en pedido sin vender nunca más unidades de las que hay, incluso con compras simultáneas.

## Entregables

> [!NOTE]
> El plan de trabajo, con sus tareas y criterios, se detalla al empezar la fase.

### Checkout

- [ ] Checkout por HTTP que crea el pedido y descuenta el stock en una sola transacción.
- [ ] Control de concurrencia y ADR sobre la estrategia: bloqueo de fila, reserva temporal u otra.
- [ ] Reserva de stock con caducidad durante el pago.
- [ ] Claves de idempotencia en la creación de pedidos.

### Envío e importes

- [ ] Zonas, perfiles y métodos de envío. Paga el cliente por defecto; la tienda puede asumirlo por importe, producto o cupón ([`envios.md`](../propuestas/envios.md)).
- [ ] El pedido copia la dirección, el método, la tarifa, lo cobrado y el coste estimado, y suma al total lo cobrado.
- [ ] ADR de impuestos y desglose del IVA en el pedido.
- [ ] Cada línea guarda su coste, su IVA y su parte del descuento ([`beneficio.md`](../propuestas/beneficio.md)).

### API

- [ ] Historial de pedidos del usuario con paginación por cursor.
- [ ] Formato de error estándar ([RFC 9457](https://www.rfc-editor.org/rfc/rfc9457)).

## Criterios de aceptación

- [ ] Un test con compras concurrentes de la última unidad crea exactamente un pedido.
- [ ] Un fallo a mitad del checkout no deja ni pedido ni stock modificado.
- [ ] Repetir una petición con la misma clave de idempotencia no crea un segundo pedido.
- [ ] El precio del envío no se puede fijar ni cambiar desde la petición.
- [ ] La suma de líneas, descuento y envío coincide con el total al céntimo.
- [ ] Ninguna respuesta pública incluye el coste.

---

[← Fase 4 · Usuarios y seguridad](fase-4-usuarios-y-seguridad.md) · [Hoja de ruta](README.md) · [Fase 6 · Pagos y colas →](fase-6-pagos-y-colas.md)
