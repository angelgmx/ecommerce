import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query, UseFilters } from "@nestjs/common";
import { EsquemaNuevoProducto } from "@openecommerce/catalogo";
import type { NuevoProducto, Producto } from "@openecommerce/catalogo";
import { ErroresCatalogoFilter } from "./errores-catalogo.filter.js";
import {
    EsquemaConsultaProductos,
    EsquemaConsultaRetirada,
    EsquemaCuerpoEdicion,
    EsquemaParametrosProducto,
} from "./productos.esquemas.js";
import type { ConsultaProductos, ConsultaRetirada, CuerpoEdicion, ParametrosProducto } from "./productos.esquemas.js";
import { ProductosService } from "./productos.service.js";

/** Expone las rutas de lectura y escritura del catálogo de productos. */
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

    /** Devuelve el producto creado con los identificadores asignados. */
    @Post()
    crear(@Body({ schema: EsquemaNuevoProducto }) cuerpo: NuevoProducto): Producto {
        return this.productoService.crear(cuerpo);
    }

    /** Devuelve el producto tras actualizar los campos enviados. */
    @Patch(":id")
    editar(
        @Param({ schema: EsquemaParametrosProducto }) parametros: ParametrosProducto,
        @Body({ schema: EsquemaCuerpoEdicion }) cuerpo: CuerpoEdicion,
    ): Producto {
        return this.productoService.editar(parametros.id, cuerpo);
    }

    /** Retira el producto y responde sin cuerpo. */
    @Delete(":id")
    @HttpCode(204)
    retirar(
        @Param({ schema: EsquemaParametrosProducto }) parametros: ParametrosProducto,
        @Query({ schema: EsquemaConsultaRetirada }) consulta: ConsultaRetirada,
    ): void {
        this.productoService.retirar(parametros.id, consulta.nota);
    }
}
