import { Injectable } from '@nestjs/common';
import { anadir } from '@openecommerce/carritos'
import type { Producto } from '@openecommerce/catalogo'
import { subtotal } from '@openecommerce/flujos'

const catalogo: Producto[] = [
  { id: 1, nombre: 'Camiseta básica', categoria: 'camisetas', opciones: [], variantes: [{ id: 1, sku: 'CAM-BAS', precio: 1990, opciones: {} }] },
  { id: 2, nombre: 'Gorra negra', categoria: 'gorras', opciones: [], variantes: [{ id: 2, sku: 'GOR-NEG', precio: 1500, opciones: {} }] },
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
