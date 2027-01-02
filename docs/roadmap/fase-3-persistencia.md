# Fase 3 · Persistencia

- **Estado:** pendiente
- **Fechas:** 7 – 21 dic 2026
- **Versión al cerrar:** `v0.3.0`
- **Decisiones:** [ADR-0005 PostgreSQL](../adr/0005-postgresql.md) · ADR previsto: elección de ORM

## Objetivo

> Guardar los datos en PostgreSQL sustituyendo el repositorio en memoria, sin cambiar el núcleo ni el contrato de la API.

## Entregables

> [!NOTE]
> El plan de trabajo, con sus tareas y criterios, se detalla al empezar la fase.

### Modelo de datos

- [ ] Modelo documentado en `docs/arquitectura/modelo-de-datos.md`: relacional, con restricciones en la base de datos (`CHECK`, claves foráneas, `NOT NULL`) e índices justificados por las consultas reales.
- [ ] ADR sobre el ORM.
- [ ] Coste privado de cada variante e historial de precios ([`beneficio.md`](../propuestas/beneficio.md)).
- [ ] Esquema y migraciones versionadas.

### Implementación

- [ ] PostgreSQL en local con Docker.
- [ ] `Repositorio<T>` sobre la base de datos, intercambiable con el de memoria.
- [ ] Datos de ejemplo reproducibles (*seed*).
- [ ] Consultas sin el problema N+1.

### Calidad

- [ ] Tests de integración contra una base de datos de pruebas.

## Criterios de aceptación

- [ ] Los tests e2e de la fase 2 pasan sin cambios usando PostgreSQL.
- [ ] Ninguna consulta se ejecuta dentro de un bucle sobre los resultados de otra.
- [ ] El stock no puede quedar negativo aunque el código lo intente.

---

[← Fase 2 · API REST](fase-2-api.md) · [Hoja de ruta](README.md) · [Fase 4 · Usuarios y seguridad →](fase-4-usuarios-y-seguridad.md)
