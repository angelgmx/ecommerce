import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, Logger } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { AppModule } from './../src/app.module.js';
import { ProductosService } from './../src/productos/productos.service.js';

const ERROR_PETICION_MAL_FORMADA = {
    codigo: 'PETICION_MAL_FORMADA',
    mensaje: 'La petición está mal escrita: revisa el JSON o la dirección',
    estado: 400,
};

const ERROR_RUTA_NO_ENCONTRADA = {
    codigo: 'RUTA_NO_ENCONTRADA',
    mensaje: 'Esta dirección no existe en la API',
    estado: 404,
};

const ERROR_CUERPO_DEMASIADO_GRANDE = {
    codigo: 'CUERPO_DEMASIADO_GRANDE',
    mensaje: 'La petición es demasiado grande',
    estado: 413,
};

const ERROR_FORMATO_NO_ADMITIDO = {
    codigo: 'FORMATO_NO_ADMITIDO',
    mensaje: 'El formato o la codificación de la petición no está admitido',
    estado: 415,
};

const ERROR_INTERNO = {
    codigo: 'ERROR_INTERNO',
    mensaje: 'Ha ocurrido un error inesperado. Inténtalo de nuevo más tarde.',
    estado: 500,
};

describe('Errores de la API (e2e)', () => {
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

    it('un JSON roto en el cuerpo responde 400 PETICION_MAL_FORMADA', async () => {
        const respuesta = await request(app.getHttpServer())
            .patch('/productos/2')
            .set('Content-Type', 'application/json')
            .send('{"nombre":')
            .expect(400);

        expect(respuesta.body).toEqual(ERROR_PETICION_MAL_FORMADA);
    });

    it('una dirección mal codificada responde 400 PETICION_MAL_FORMADA', async () => {
        const respuesta = await request(app.getHttpServer())
            .patch('/productos/%E0%A4%A')
            .send({ nombre: 'Nombre nuevo' })
            .expect(400);

        expect(respuesta.body).toEqual(ERROR_PETICION_MAL_FORMADA);
    });

    it('una ruta que no existe responde 404 RUTA_NO_ENCONTRADA', async () => {
        const respuesta = await request(app.getHttpServer())
            .get('/patata')
            .expect(404);

        expect(respuesta.body).toEqual(ERROR_RUTA_NO_ENCONTRADA);
    });

    it('un cuerpo de 200.000 letras responde 413 CUERPO_DEMASIADO_GRANDE', async () => {
        const respuesta = await request(app.getHttpServer())
            .patch('/productos/2')
            .send({ nombre: 'a'.repeat(200_000) })
            .expect(413);

        expect(respuesta.body).toEqual(ERROR_CUERPO_DEMASIADO_GRANDE);
    });

    it('un charset no admitido en el Content-Type responde 415 FORMATO_NO_ADMITIDO', async () => {
        const respuesta = await request(app.getHttpServer())
            .post('/productos')
            .set('Content-Type', 'application/json; charset=iso-8859-1')
            .send('{"nombre":"Gorra"}')
            .expect(415);

        expect(respuesta.body).toEqual(ERROR_FORMATO_NO_ADMITIDO);
    });

    it('un error inesperado responde 500 ERROR_INTERNO sin mostrar el detalle y lo registra', async () => {
        const registro = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
        vi.spyOn(app.get(ProductosService), 'listar').mockImplementation(() => {
            throw new Error('detalle secreto');
        });

        const respuesta = await request(app.getHttpServer())
            .get('/productos')
            .expect(500);

        expect(respuesta.body).toEqual(ERROR_INTERNO);
        expect(respuesta.text).not.toContain('detalle secreto');
        expect(registro).toHaveBeenCalledTimes(1);
        expect(registro).toHaveBeenCalledWith('detalle secreto', expect.any(String));
    });
});
