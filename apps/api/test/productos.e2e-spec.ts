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
});
