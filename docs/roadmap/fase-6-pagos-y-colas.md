# Fase 6 · Pagos y colas

- **Estado:** pendiente
- **Fechas:** 19 – 28 ene 2027
- **Versión al cerrar:** `v0.6.0`
- **Decisiones:** [propuesta de envíos](../propuestas/envios.md) · ADR previstos: flujo de pago · devoluciones · procesamiento síncrono o con colas

## Objetivo

> Cobrar con Stripe de forma fiable y sacar de la petición el trabajo lento.

## Entregables

> [!NOTE]
> El plan de trabajo, con sus tareas y criterios, se detalla al empezar la fase.

### Pagos

- [ ] Pago con Stripe Checkout, con el flujo documentado en `docs/arquitectura/pagos.md`.
- [ ] Confirmación del pago por webhook, con verificación de firma.
- [ ] Webhooks idempotentes: un evento repetido no cambia el estado dos veces.
- [ ] Gestión de pagos fallidos y reembolsos.
- [ ] Comisión real de cada cobro guardada con el pago.

### Envíos y devoluciones

- [ ] Envíos parciales con el proveedor `manual`, número de seguimiento y fechas ([`envios.md`](../propuestas/envios.md)).
- [ ] Coste real de cada envío.
- [ ] Devoluciones: solicitud del cliente, recepción, vuelta al stock y reembolso.

### Rendimiento y desacoplamiento

- [ ] Caché del catálogo con Redis y estrategia de invalidación.
- [ ] Cola para tareas en segundo plano, como los emails de confirmación, con reintentos.
- [ ] Eventos de dominio para desacoplar módulos.

## Criterios de aceptación

- [ ] El pedido solo pasa a `pagado` por el webhook, nunca por la redirección del navegador.
- [ ] Reenviar el mismo evento de Stripe no produce efectos duplicados.
- [ ] Los envíos de un pedido nunca suman más unidades que las compradas.
- [ ] Un reembolso nunca supera lo cobrado.
- [ ] Un cambio de producto invalida su entrada de caché.

---

[← Fase 5 · Pedidos](fase-5-pedidos.md) · [Hoja de ruta](README.md) · [Fase 7 · Tienda web →](fase-7-tienda-web.md)
