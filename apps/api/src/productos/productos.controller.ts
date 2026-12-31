import { Controller, Get, Param, Query, UseFilters } from '@nestjs/common';
import { ErroresCatalogoFilter } from './errores-catalogo.filter.js';
import { type Producto } from "@openecommerce/catalogo";
import { ProductosService } from './productos.service.js';

@Controller('productos')
@UseFilters(ErroresCatalogoFilter)
export class ProductosController {
    //1. Propiedad: un sitio dentro del objeto para guardar el servicio
    private readonly productoService: ProductosService;

    //2. el constructor: Nest le pasa el servicio al crear el controlador
    constructor(productoService: ProductosService) {
        //3. Lo guarda en la propiedad para usarlo después
        this.productoService = productoService;
    }

  @Get()
  listar(@Query("orden") orden?: string,
         @Query("categoriaId") categoriaId?: string,
  ): Producto[] {
      if (categoriaId === undefined) {
          return this.productoService.listar(orden);
      }
    return this.productoService.listar(orden, Number(categoriaId));
  }

  @Get(":id")
  buscarPorId(@Param("id") id: string): Producto  {
      return this.productoService.buscarPorId(Number(id))
  }
}
