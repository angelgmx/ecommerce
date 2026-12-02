# Fase 8 · Calidad y entrega

- **Estado:** pendiente
- **Fechas:** 15 – 24 feb 2027
- **Versión al cerrar:** `v0.8.0`

## Objetivo

> Poder cambiar el código sin miedo y que la tienda arranque igual en cualquier máquina.

## Entregables

> [!NOTE]
> El plan de trabajo, con sus tareas y criterios, se detalla al empezar la fase.

### Tests

- [ ] Estrategia de tests por niveles revisada, con el flujo de compra cubierto de extremo a extremo.

### Contenedores

- [ ] Imágenes Docker de producción: multietapa, sin dependencias de desarrollo y con usuario sin privilegios.
- [ ] `docker compose` con API, web, PostgreSQL y Redis.

### Integración continua

- [ ] GitHub Actions en cada pull request: tipos, lint, tests y cobertura.
- [ ] Protección de `main`: no se fusiona con la CI en rojo.

## Criterios de aceptación

- [ ] `docker compose up` levanta la tienda completa desde un clon limpio.
- [ ] Un pull request con un test roto no se puede fusionar.

---

[← Fase 7 · Tienda web](fase-7-tienda-web.md) · [Hoja de ruta](README.md) · [Fase 9 · Despliegue y plantilla →](fase-9-despliegue-y-plantilla.md)
