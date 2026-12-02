# Fase 4 · Usuarios y seguridad

- **Estado:** pendiente
- **Fechas:** 22 dic 2026 – 5 ene 2027
- **Versión al cerrar:** `v0.4.0`
- **Decisiones:** ADR previsto: almacenamiento del token de sesión

## Objetivo

> Que solo pueda hacer cada operación quien debe, y que la API resista los ataques habituales.

## Entregables

> [!NOTE]
> El plan de trabajo, con sus tareas y criterios, se detalla al empezar la fase.

### Identidad

- [ ] Registro y login, con contraseñas guardadas mediante un algoritmo de *hash* adecuado.
- [ ] Autenticación con JWT y renovación de sesión.
- [ ] ADR sobre dónde se guarda el token.
- [ ] Roles `cliente` y `admin`: la gestión del catálogo pasa a requerir `admin`.

### Seguridad

- [ ] Revisión frente al OWASP Top 10 en [`seguridad.md`](../arquitectura/seguridad.md): intento de explotación, corrección y test que lo impide.
- [ ] Limitación de peticiones en login y registro.
- [ ] Política de seguridad en `SECURITY.md`: cómo informar de una vulnerabilidad.

## Criterios de aceptación

- [ ] Ninguna operación de escritura del catálogo es accesible sin rol `admin`.
- [ ] Las contraseñas no aparecen en respuestas, logs ni errores.
- [ ] Cada vulnerabilidad revisada tiene un test que falla si se reintroduce.

---

[← Fase 3 · Persistencia](fase-3-persistencia.md) · [Hoja de ruta](README.md) · [Fase 5 · Pedidos →](fase-5-pedidos.md)
