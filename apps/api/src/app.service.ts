import { Injectable } from '@nestjs/common';
import {anadir, subtotal} from '@openecommerce/nucleo'
import type { Producto } from '@openecommerce/nucleo'

const catalogo: Producto[] = [
  {id: 1, nombre: 'Camiseta básica', precio: 1990, stock: 10, categoria: 'camisetas'},
  { id: 2, nombre: 'Gorra negra', precio: 1500, stock: 5, categoria: 'gorras' },
]
@Injectable()
export class AppService {
  getSubtotal(): number {
    const vacio = anadir([], 1, 2)
    const carrito = anadir(vacio, 2, 1)
    return subtotal(catalogo, carrito)
  }
  getHello(): string {
    return 'Hello World!';
  }
}
