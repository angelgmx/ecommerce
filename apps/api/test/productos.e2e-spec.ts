import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { AppModule } from './../src/app.module.js';
import { ProductosService } from './../src/productos/productos.service.js';

const ERROR_CATEGORIA_INVALIDA = {
    codigo: 'VALIDACION_FALLIDA',
    mensaje: 'Los datos de la petición no son válidos',
    estado: 400,
    detalles: [{ campo: 'categoriaId', motivo: 'debe ser un entero positivo' }],
};

describe('Productos (e2e)', () => {
    let app: INestApplication<App>;

    beforeEach(async () => {
        const moduleFixture: TestingModule = await Test.createTestingModule({
            imports: [AppModule],
        }).compile();

        app = moduleFixture.createNestApplication();
        await app.init();
    });

    afterEach(async () => {
        vi.restoreAllMocks();
        await app.close();
    });

    describe('GET /productos', () => {
        it('sin parámetros devuelve todos los productos ordenados por id', async () => {
            const respuesta = await request(app.getHttpServer())
                .get('/productos')
                .expect(200);

            const ids = respuesta.body.map((p: { id: number }) => p.id);
            expect(ids).toEqual([1, 2, 3, 4, 5]);
        });

        it('con orden=precio devuelve los productos del más barato al más caro', async () => {
            const respuesta = await request(app.getHttpServer())
                .get('/productos?orden=precio')
                .expect(200);

            const ids = respuesta.body.map((p: { id: number }) => p.id);
            expect(ids).toEqual([5, 1, 2, 3, 4]);
        });

        it('con orden=-precio devuelve los productos del más caro al más barato', async () => {
            const respuesta = await request(app.getHttpServer())
                .get('/productos?orden=-precio')
                .expect(200);

            const ids = respuesta.body.map((p: { id: number }) => p.id);
            expect(ids).toEqual([4, 3, 2, 1, 5]);
        });

        it('con categoriaId=1 devuelve los productos de Ropa y sus subcategorías', async () => {
            const respuesta = await request(app.getHttpServer())
                .get('/productos?categoriaId=1')
                .expect(200);

            const ids = respuesta.body.map((p: { id: number }) => p.id);
            expect(ids).toEqual([1, 2, 3, 5]);
        });

        it('con categoriaId=1 y orden=precio aplica los dos', async () => {
            const respuesta = await request(app.getHttpServer())
                .get('/productos?categoriaId=1&orden=precio')
                .expect(200);

            const ids = respuesta.body.map((p: { id: number }) => p.id);
            expect(ids).toEqual([5, 1, 2, 3]);
        });

        it('con una categoría sin productos devuelve una lista vacía', async () => {
            const respuesta = await request(app.getHttpServer())
                .get('/productos?categoriaId=8')
                .expect(200);

            expect(respuesta.body).toEqual([]);
        });

        it('con una categoría que no existe responde 404 CATEGORIA_NO_ENCONTRADA', async () => {
            const respuesta = await request(app.getHttpServer())
                .get('/productos?categoriaId=999')
                .expect(404);

            expect(respuesta.body.codigo).toBe('CATEGORIA_NO_ENCONTRADA');
            expect(respuesta.body.estado).toBe(404);
        });

        it.each([
            ['abc', 'letras'],
            ['0', 'cero'],
            ['-1', 'negativo'],
            ['1.5', 'decimal'],
            ['', 'vacío'],
            ['9007199254740993', 'mayor que el entero seguro'],
        ])('con categoriaId=%s (%s) responde 400 VALIDACION_FALLIDA', async (valor) => {
            const respuesta = await request(app.getHttpServer())
                .get(`/productos?categoriaId=${valor}`)
                .expect(400);

            expect(respuesta.body).toEqual(ERROR_CATEGORIA_INVALIDA);
        });

        it('con categoriaId repetido responde 400 VALIDACION_FALLIDA', async () => {
            const respuesta = await request(app.getHttpServer())
                .get('/productos?categoriaId=1&categoriaId=2')
                .expect(400);

            expect(respuesta.body).toEqual(ERROR_CATEGORIA_INVALIDA);
        });

        it.each([
            ['nombre'],
            ['PRECIO'],
        ])('con orden=%s responde 400 con un detalle para orden', async (valor) => {
            const respuesta = await request(app.getHttpServer())
                .get(`/productos?orden=${valor}`)
                .expect(400);

            expect(respuesta.body.codigo).toBe('VALIDACION_FALLIDA');
            expect(respuesta.body.detalles).toEqual([
                { campo: 'orden', motivo: 'debe ser precio o -precio' },
            ]);
        });

        it('con categoriaId y orden inválidos a la vez devuelve los dos detalles', async () => {
            const respuesta = await request(app.getHttpServer())
                .get('/productos?categoriaId=abc&orden=nombre')
                .expect(400);

            expect(respuesta.body.detalles).toHaveLength(2);
            expect(respuesta.body.detalles).toEqual(expect.arrayContaining([
                { campo: 'categoriaId', motivo: 'debe ser un entero positivo' },
                { campo: 'orden', motivo: 'debe ser precio o -precio' },
            ]));
        });

        it('con un parámetro desconocido lo ignora y responde 200', async () => {
            const respuesta = await request(app.getHttpServer())
                .get('/productos?color=rojo')
                .expect(200);

            const ids = respuesta.body.map((p: { id: number }) => p.id);
            expect(ids).toEqual([1, 2, 3, 4, 5]);
        });

        it('con categoriaId inválido no llama al servicio', async () => {
            const servicio = app.get(ProductosService);
            const espia = vi.spyOn(servicio, 'listar');

            await request(app.getHttpServer())
                .get('/productos?categoriaId=abc')
                .expect(400);

            expect(espia).not.toHaveBeenCalled();
        });
    });

    describe('GET /productos/:id', () => {
        it('devuelve el producto completo si existe', async () => {
            const respuesta = await request(app.getHttpServer())
                .get('/productos/2')
                .expect(200);

            expect(respuesta.body).toEqual({
                id: 2,
                nombre: 'Sudadera',
                categoriaId: 3,
                opciones: [],
                variantes: [{ id: 4, sku: 'SUD', precio: 3990, opciones: {} }],
            });
        });

        it('si el producto no existe responde 404 PRODUCTO_NO_ENCONTRADO', async () => {
            const respuesta = await request(app.getHttpServer())
                .get('/productos/999')
                .expect(404);

            expect(respuesta.body.codigo).toBe('PRODUCTO_NO_ENCONTRADO');
            expect(respuesta.body.estado).toBe(404);
        });

        it.each([
            ['abc'],
            ['0'],
            ['-1'],
            ['1.5'],
            ['1e2'],
            ['9007199254740993'],
        ])('con id=%s responde 400 con un detalle para id', async (valor) => {
            const respuesta = await request(app.getHttpServer())
                .get(`/productos/${valor}`)
                .expect(400);

            expect(respuesta.body.codigo).toBe('VALIDACION_FALLIDA');
            expect(respuesta.body.detalles).toEqual([
                { campo: 'id', motivo: 'debe ser un entero positivo' },
            ]);
        });

        it('con id inválido no llama al servicio', async () => {
            const servicio = app.get(ProductosService);
            const espia = vi.spyOn(servicio, 'buscarPorId');

            await request(app.getHttpServer())
                .get('/productos/abc')
                .expect(400);

            expect(espia).not.toHaveBeenCalled();
        });
    });

    describe('PATCH /productos/:id', () => {
        it('cambia solo el nombre del producto 2 y devuelve el resto igual', async () => {
            const antes = (await request(app.getHttpServer()).get('/productos/2').expect(200)).body;

            const respuesta = await request(app.getHttpServer())
                .patch('/productos/2')
                .send({ nombre: 'Sudadera premium' })
                .expect(200);

            expect(respuesta.body).toEqual({ ...antes, nombre: 'Sudadera premium' });
        });

        it('el cambio de nombre se guarda y un GET posterior lo devuelve', async () => {
            await request(app.getHttpServer())
                .patch('/productos/2')
                .send({ nombre: 'Sudadera guardada' })
                .expect(200);

            const respuesta = await request(app.getHttpServer())
                .get('/productos/2')
                .expect(200);

            expect(respuesta.body.nombre).toBe('Sudadera guardada');
        });

        it('guarda el nombre sin los espacios de alrededor', async () => {
            const respuesta = await request(app.getHttpServer())
                .patch('/productos/2')
                .send({ nombre: '  Sudadera corta  ' })
                .expect(200);

            expect(respuesta.body.nombre).toBe('Sudadera corta');
        });

        it('cambia la categoría y el producto sale al filtrar por ella', async () => {
            await request(app.getHttpServer())
                .patch('/productos/1')
                .send({ categoriaId: 8 })
                .expect(200);

            const respuesta = await request(app.getHttpServer())
                .get('/productos?categoriaId=8')
                .expect(200);

            const ids = respuesta.body.map((p: { id: number }) => p.id);
            expect(ids).toEqual([1]);
        });

        it('ignora id y variantes enviados junto a un nombre', async () => {
            const antes = (await request(app.getHttpServer()).get('/productos/2').expect(200)).body;

            const respuesta = await request(app.getHttpServer())
                .patch('/productos/2')
                .send({ nombre: 'Sudadera con extras', id: 99, variantes: [] })
                .expect(200);

            expect(respuesta.body.id).toBe(2);
            expect(respuesta.body.variantes).toEqual(antes.variantes);
        });

        it('con un producto que no existe responde 404 PRODUCTO_NO_ENCONTRADO', async () => {
            const respuesta = await request(app.getHttpServer())
                .patch('/productos/999')
                .send({ nombre: 'Fantasma' })
                .expect(404);

            expect(respuesta.body.codigo).toBe('PRODUCTO_NO_ENCONTRADO');
            expect(respuesta.body.estado).toBe(404);
        });

        it('con una categoría que no existe responde 404 CATEGORIA_NO_ENCONTRADA', async () => {
            const respuesta = await request(app.getHttpServer())
                .patch('/productos/3')
                .send({ categoriaId: 999 })
                .expect(404);

            expect(respuesta.body.codigo).toBe('CATEGORIA_NO_ENCONTRADA');
            expect(respuesta.body.estado).toBe(404);
        });

        it('con una categoría que no existe el producto no cambia', async () => {
            const antes = (await request(app.getHttpServer()).get('/productos/3').expect(200)).body;

            await request(app.getHttpServer())
                .patch('/productos/3')
                .send({ categoriaId: 999 })
                .expect(404);

            const despues = (await request(app.getHttpServer()).get('/productos/3').expect(200)).body;
            expect(despues).toEqual(antes);
        });

        it('con un id con formato no válido responde 400 con un detalle para id', async () => {
            const respuesta = await request(app.getHttpServer())
                .patch('/productos/abc')
                .send({ nombre: 'Nombre nuevo' })
                .expect(400);

            expect(respuesta.body.codigo).toBe('VALIDACION_FALLIDA');
            expect(respuesta.body.detalles.map((d: { campo: string }) => d.campo)).toEqual(['id']);
        });

        it('con un cuerpo vacío responde 400 con el motivo de que falta un campo', async () => {
            const respuesta = await request(app.getHttpServer())
                .patch('/productos/2')
                .send({})
                .expect(400);

            expect(respuesta.body.codigo).toBe('VALIDACION_FALLIDA');
            expect(respuesta.body.detalles).toEqual([
                { campo: 'cuerpo', motivo: 'indica al menos un campo para editar' },
            ]);
        });

        it('sin cuerpo responde 400 con un detalle para cuerpo', async () => {
            const respuesta = await request(app.getHttpServer())
                .patch('/productos/2')
                .expect(400);

            expect(respuesta.body.codigo).toBe('VALIDACION_FALLIDA');
            expect(respuesta.body.detalles.map((d: { campo: string }) => d.campo)).toEqual(['cuerpo']);
        });

        it('con solo campos desconocidos responde 400 con un detalle para cuerpo', async () => {
            const respuesta = await request(app.getHttpServer())
                .patch('/productos/2')
                .send({ color: 'rojo' })
                .expect(400);

            expect(respuesta.body.codigo).toBe('VALIDACION_FALLIDA');
            expect(respuesta.body.detalles.map((d: { campo: string }) => d.campo)).toEqual(['cuerpo']);
        });

        it('con un nombre de solo espacios responde 400 con un detalle para nombre', async () => {
            const respuesta = await request(app.getHttpServer())
                .patch('/productos/2')
                .send({ nombre: '   ' })
                .expect(400);

            expect(respuesta.body.codigo).toBe('VALIDACION_FALLIDA');
            expect(respuesta.body.detalles.map((d: { campo: string }) => d.campo)).toEqual(['nombre']);
        });

        it('con un nombre numérico responde 400 con un detalle para nombre', async () => {
            const respuesta = await request(app.getHttpServer())
                .patch('/productos/2')
                .send({ nombre: 123 })
                .expect(400);

            expect(respuesta.body.codigo).toBe('VALIDACION_FALLIDA');
            expect(respuesta.body.detalles.map((d: { campo: string }) => d.campo)).toEqual(['nombre']);
        });

        it.each([
            [0, 'cero'],
            [-1, 'negativo'],
            [1.5, 'decimal'],
            ['2', 'texto'],
        ])('con categoriaId=%s (%s) responde 400 con un detalle para categoriaId', async (valor, _descripcion: string) => {
            const respuesta = await request(app.getHttpServer())
                .patch('/productos/2')
                .send({ categoriaId: valor })
                .expect(400);

            expect(respuesta.body.codigo).toBe('VALIDACION_FALLIDA');
            expect(respuesta.body.detalles.map((d: { campo: string }) => d.campo)).toEqual(['categoriaId']);
        });

        it('con dos campos mal devuelve los dos detalles', async () => {
            const respuesta = await request(app.getHttpServer())
                .patch('/productos/2')
                .send({ nombre: '   ', categoriaId: 0 })
                .expect(400);

            expect(respuesta.body.detalles).toHaveLength(2);
            expect(respuesta.body.detalles.map((d: { campo: string }) => d.campo).sort()).toEqual(['categoriaId', 'nombre']);
        });

        it('con un cuerpo inválido no llama al servicio', async () => {
            const servicio = app.get(ProductosService);
            const espia = vi.spyOn(servicio, 'editar');

            await request(app.getHttpServer())
                .patch('/productos/2')
                .send({ categoriaId: 0 })
                .expect(400);

            expect(espia).not.toHaveBeenCalled();
        });

        it('con una descripción de texto la pone en el producto', async () => {
            const respuesta = await request(app.getHttpServer())
                .patch('/productos/2')
                .send({ descripcion: 'Con capucha y bolsillo' })
                .expect(200);

            expect(respuesta.body.descripcion).toBe('Con capucha y bolsillo');
        });

        it('con descripción null la borra y el campo desaparece también en un GET posterior', async () => {
            await request(app.getHttpServer())
                .patch('/productos/2')
                .send({ descripcion: 'Con capucha' })
                .expect(200);

            const respuesta = await request(app.getHttpServer())
                .patch('/productos/2')
                .send({ descripcion: null })
                .expect(200);

            expect(respuesta.body).not.toHaveProperty('descripcion');

            const consulta = await request(app.getHttpServer())
                .get('/productos/2')
                .expect(200);

            expect(consulta.body).not.toHaveProperty('descripcion');
        });

        it('editar solo el nombre conserva la descripción', async () => {
            await request(app.getHttpServer())
                .patch('/productos/2')
                .send({ descripcion: 'Con capucha' })
                .expect(200);

            const respuesta = await request(app.getHttpServer())
                .patch('/productos/2')
                .send({ nombre: 'Sudadera nueva' })
                .expect(200);

            expect(respuesta.body.descripcion).toBe('Con capucha');
        });

        it.each([
            ['una cadena vacía', ''],
            ['solo espacios', '   '],
            ['un número', 123],
        ])('con un nombre que es %s responde 400 con el motivo de texto no vacío', async (_, valor) => {
            const respuesta = await request(app.getHttpServer())
                .patch('/productos/2')
                .send({ nombre: valor })
                .expect(400);

            expect(respuesta.body.detalles).toEqual([
                { campo: 'nombre', motivo: 'debe ser un texto no vacío' },
            ]);
        });

        it.each([
            [0, 'cero'],
            [-1, 'negativo'],
            [1.5, 'decimal'],
            ['2', 'texto'],
        ])('con categoriaId=%s (%s) responde 400 con el motivo de entero positivo', async (valor, _descripcion: string) => {
            const respuesta = await request(app.getHttpServer())
                .patch('/productos/2')
                .send({ categoriaId: valor })
                .expect(400);

            expect(respuesta.body.detalles).toEqual([
                { campo: 'categoriaId', motivo: 'debe ser un entero positivo' },
            ]);
        });

        it('un campo mal escrito da un solo detalle aunque falle más de una regla', async () => {
            const respuesta = await request(app.getHttpServer())
                .patch('/productos/2')
                .send({ categoriaId: 1.5 })
                .expect(400);

            expect(respuesta.body.detalles).toHaveLength(1);
        });

        it('una aplicación nueva no ve los cambios que se hicieron en otra', async () => {
            await request(app.getHttpServer())
                .patch('/productos/2')
                .send({ nombre: 'Cambio solo en esta aplicación' })
                .expect(200);

            const moduloOtraApp = await Test.createTestingModule({
                imports: [AppModule],
            }).compile();
            const otraApp = moduloOtraApp.createNestApplication();
            await otraApp.init();

            try {
                const respuesta = await request(otraApp.getHttpServer())
                    .get('/productos/2')
                    .expect(200);

                expect(respuesta.body.nombre).toBe('Sudadera');
            } finally {
                await otraApp.close();
            }
        });
    });
});
