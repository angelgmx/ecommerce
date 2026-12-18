import { Injectable } from "@nestjs/common";
import { catalogo, ordenar, type Producto } from "@openecommerce/catalogo";

@Injectable()
export class ProductosService {
    listar(): Producto[] {
        return ordenar(catalogo, "id")
    }
}
