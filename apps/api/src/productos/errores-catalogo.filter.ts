import { Catch, Logger, type ArgumentsHost, type ExceptionFilter } from "@nestjs/common";
import type { Response } from "express";
import { ProductoNoEncontrado, ErrorCategoria, SkuOcupado } from "@openecommerce/catalogo";
import { ProductoConPedidosPendientes } from "@openecommerce/flujos";
import { StockInsuficiente } from "@openecommerce/inventario";

type ErrorCatalogo = ProductoNoEncontrado | ErrorCategoria | SkuOcupado | ProductoConPedidosPendientes | StockInsuficiente;

/** Traduce los errores de las rutas de productos a HTTP, incluidos los de inventario y retirada. */
@Catch(ProductoNoEncontrado, ErrorCategoria, SkuOcupado, ProductoConPedidosPendientes, StockInsuficiente) // qué error recoge
export class ErroresCatalogoFilter implements ExceptionFilter {
    // Identifica este filtro en los registros del servidor.
    private readonly logger = new Logger(ErroresCatalogoFilter.name);

    /** Envía al cliente el estado y el cuerpo de la respuesta de error. */
    catch(error: ErrorCatalogo, host: ArgumentsHost): void {
        // la respuesta que se va a enviar al cliente
        const respuesta = host.switchToHttp().getResponse<Response>();

        // El producto solicitado por id no existe.
        if (error instanceof ProductoNoEncontrado) {
            respuesta.status(404).json({
                codigo: "PRODUCTO_NO_ENCONTRADO",
                mensaje: error.message, // el texto que pusiste al lanzarlo
                estado: 404,
            });
            return;
        }

        if (error instanceof SkuOcupado) {
            respuesta.status(409).json({
                codigo: "SKU_OCUPADO",
                mensaje: `El SKU ${error.sku} está repetido en la petición o ya se ha usado en el catálogo`,
                estado: 409,
            });
            return;
        }

        if (error instanceof ProductoConPedidosPendientes) {
            respuesta.status(409).json({
                codigo: "PEDIDOS_PENDIENTES",
                mensaje: error.message,
                estado: 409,
                pedidos: error.pedidos,
            });
            return;
        }

        if (error instanceof StockInsuficiente) {
            respuesta.status(409).json({
                codigo: "STOCK_INSUFICIENTE",
                mensaje: error.message,
                estado: 409,
            });
            return;
        }

        // La categoría indicada no existe.
        if (error.motivo === "NO_ENCONTRADA") {
            respuesta.status(404).json({
                codigo: "CATEGORIA_NO_ENCONTRADA",
                mensaje: error.message,
                estado: 404,
            });
            return;
        }

        // Guardamos el detalle del error inesperado en el servidor sin enviarlo al cliente.
        this.logger.error(error.message, error.stack);

        respuesta.status(500).json({
            codigo: "ERROR_INTERNO",
            mensaje: "Ha ocurrido un error inesperado. Inténtalo de nuevo más tarde.",
            estado: 500,
        });
    }

}
