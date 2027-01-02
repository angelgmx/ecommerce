# Fase 7 · Tienda web

- **Estado:** pendiente
- **Fechas:** 29 ene – 12 feb 2027
- **Versión al cerrar:** `v0.7.0`

## Objetivo

> La tienda que usa el cliente y el panel de administración, consumiendo la API.

## Entregables

> [!NOTE]
> El plan de trabajo, con sus tareas y criterios, se detalla al empezar la fase.

### Tienda

- [ ] Aplicación Next.js en `apps/web`, dentro del monorepo.
- [ ] Catálogo, ficha de producto con imágenes, carrito, envío y pago.
- [ ] Sesión de usuario.

### Administración

- [ ] Panel de gestión del catálogo, los pedidos, los envíos y las devoluciones.
- [ ] Gasto mensual en envíos que paga la tienda y aviso si un cupón o el envío gratis dejan un pedido en pérdidas.
- [ ] Informes de ventas, devoluciones y beneficio por pedido, producto y mes ([`beneficio.md`](../propuestas/beneficio.md)).

### Interfaz

- [ ] Componentes con shadcn/ui, accesibles y adaptados a móvil.

## Criterios de aceptación

- [ ] El flujo de compra completo funciona contra la API real.
- [ ] Un pedido sin coste conocido se muestra como incompleto, no con un beneficio inventado.
- [ ] Las páginas del catálogo se renderizan en el servidor.
- [ ] Puntuación de accesibilidad de Lighthouse de 90 o más.

---

[← Fase 6 · Pagos y colas](fase-6-pagos-y-colas.md) · [Hoja de ruta](README.md) · [Fase 8 · Calidad y entrega →](fase-8-calidad-y-entrega.md)
