



1. ¿Dónde va el stock? Hoy es un campo de Producto. Medusa lo separa en un módulo inventario. ¿Lo separas ya o en la fase 5, con las reservas?
	
El stock ahora mismo es un campo dentro de producto.ts,  pero ralmente habría que seprarlo en un módulo llamado inventario.
Mejor hacerlo ahora que en la fase 5 
2. ¿El carrito guarda el precio? Hoy subtotal consulta el catálogo. En Medusa, cada línea guarda una copia del nombre y el precio al añadirse, y así el carrito no depende del catálogo. ¿Qué pasa si el precio cambia mientras el producto está en el carrito?

No se que hacer aquí
1. ¿Dónde va carrito-seguro.ts? Comprueba el stock, que es del catálogo, sobre el carrito. Pista: mira la regla 2.


2. ¿Dónde va catalogo-remoto.ts? Es una caché asíncrona: ¿es negocio o infraestructura?
es de infra porrque se encarga de llamar a la base de datos para realizar las consultas