import { Body, Controller, Get, Param, Patch, Query, UseFilters } from "@nestjs/common";
import type { Producto } from "@openecommerce/catalogo";
import { ErroresCatalogoFilter } from "./errores-catalogo.filter.js";
import { EsquemaConsultaProductos, EsquemaCuerpoEdicion, EsquemaParametrosProducto } from "./productos.esquemas.js";
import type { ConsultaProductos, CuerpoEdicion, ParametrosProducto } from "./productos.esquemas.js";
import { ProductosService } from "./productos.service.js";

/** Expone las consultas y la edición del catálogo de productos. */
@Controller("productos")
@UseFilters(ErroresCatalogoFilter)
export class ProductosController {
    //1. Propiedad: un sitio dentro del objeto para guardar el servicio
    private readonly productoService: ProductosService;

    //2. el constructor: Nest le pasa el servicio al crear el controlador
    constructor(productoService: ProductosService) {
        //3. Lo guarda en la propiedad para usarlo después
        this.productoService = productoService;
    }

    /** Devuelve los productos con el filtro y el orden solicitados. */
    @Get()
    listar(@Query({ schema: EsquemaConsultaProductos }) consulta: ConsultaProductos): Producto[] {
        return this.productoService.listar(consulta.orden, consulta.categoriaId);
    }

    /** Devuelve la ficha del producto o responde 404 si no existe. */
    @Get(":id")
    buscarPorId(@Param({ schema: EsquemaParametrosProducto }) parametros: ParametrosProducto): Producto {
        return this.productoService.buscarPorId(parametros.id);
    }

    /** Devuelve el producto tras actualizar los campos enviados. */
    @Patch(":id")
    editar(
        @Param({ schema: EsquemaParametrosProducto }) parametros: ParametrosProducto,
        @Body({ schema: EsquemaCuerpoEdicion }) cuerpo: CuerpoEdicion,
    ): Producto {
        return this.productoService.editar(parametros.id, cuerpo);
    }
}
