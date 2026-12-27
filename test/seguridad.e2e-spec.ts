// Guía, paso 7: prueba seguridad por HTTP; sin esta suite falta verificar guards y pipes integrados.
import type { NestExpressApplication } from '@nestjs/platform-express';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { AppModule } from './../src/app.module.js';
import { configurarApp } from './../src/app.setup.js';
import { PrismaService } from './../src/prisma/prisma.service.js';

// ¡Ojo! Se usa Nest real con Prisma simulado; no se prueba la conexión ni las restricciones de PostgreSQL.
describe('Seguridad y validación (e2e)', () => {
  let app: NestExpressApplication;
  let tokenAdmin: string;
  let tokenTecnico: string;

  // Prisma falso: estas pruebas no necesitan una base de datos real
  const prisma = {
    $queryRaw: vi.fn(),
    categoria: { findMany: vi.fn(), create: vi.fn() },
    usuario: { findUnique: vi.fn(), create: vi.fn() },
  };

  // Reemplazar el proveedor antes de compilar evita conectar a Supabase.
  beforeAll(async () => {
    const modulo = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .compile();

    app = modulo.createNestApplication<NestExpressApplication>();
    // Reutilizar la configuración permite detectar validaciones ausentes en el arranque.
    configurarApp(app); // las mismas reglas que en producción
    await app.init();

    // Firmar con el servicio de la aplicación permite probar roles sin depender del login.
    const jwt = app.get(JwtService);
    tokenAdmin = await jwt.signAsync({
      sub: 1,
      email: 'a@a.com',
      rol: 'ADMIN',
    });
    tokenTecnico = await jwt.signAsync({
      sub: 2,
      email: 't@t.com',
      rol: 'TECNICO',
    });
  });

  // Limpiar llamadas permite saber qué operaciones pertenecen a cada caso.
  beforeEach(() => vi.clearAllMocks());

  // Cerrar Nest libera recursos usados por la suite.
  afterAll(async () => {
    await app.close();
  });

  // El 401 señala falta de identidad verificada, antes de evaluar permisos.
  describe('autenticación (401)', () => {
    // La supervisión de salud debe funcionar sin una sesión.
    it('GET /health es pública', () => {
      return request(app.getHttpServer()).get('/health').expect(200);
    });

    // Una ruta protegida no debe aceptar una petición anónima.
    it('GET /categorias sin token responde 401', () => {
      return request(app.getHttpServer()).get('/categorias').expect(401);
    });

    // Alterar la firma comprueba que el guard verifica el token y no solo lo decodifica.
    it('un token con la firma alterada responde 401', () => {
      return request(app.getHttpServer())
        .get('/categorias')
        .set('Authorization', `Bearer ${tokenAdmin.slice(0, -3)}abc`)
        .expect(401);
    });

    // Un técnico autenticado conserva acceso a las lecturas.
    it('GET /categorias con token válido responde 200', async () => {
      prisma.categoria.findMany.mockResolvedValue([]);

      await request(app.getHttpServer())
        .get('/categorias')
        .set('Authorization', `Bearer ${tokenTecnico}`)
        .expect(200, []);
    });
  });

  // El 403 corresponde a identidad válida con permisos insuficientes.
  describe('roles (403)', () => {
    // Además del estado HTTP, se exige que la petición no llegue a escribir.
    it('un TECNICO no puede crear categorías', async () => {
      await request(app.getHttpServer())
        .post('/categorias')
        .set('Authorization', `Bearer ${tokenTecnico}`)
        .send({ nombre: 'Frío' })
        .expect(403);

      expect(prisma.categoria.create).not.toHaveBeenCalled();
    });

    // El caso permitido evita una protección que bloquee a todos por igual.
    it('un ADMIN sí puede crear categorías', async () => {
      prisma.categoria.create.mockResolvedValue({ id: 1, nombre: 'Frío' });

      await request(app.getHttpServer())
        .post('/categorias')
        .set('Authorization', `Bearer ${tokenAdmin}`)
        .send({ nombre: 'Frío' })
        .expect(201);

      expect(prisma.categoria.create).toHaveBeenCalledWith({
        data: { nombre: 'Frío' },
      });
    });
  });

  // Una sesión válida permite llegar al pipe y observar sus errores 400.
  describe('validación de datos (400)', () => {
    // Los campos obligatorios deben rechazarse antes de llamar a Prisma.
    it('rechaza un cuerpo vacío', async () => {
      await request(app.getHttpServer())
        .post('/categorias')
        .set('Authorization', `Bearer ${tokenAdmin}`)
        .send({})
        .expect(400);

      expect(prisma.categoria.create).not.toHaveBeenCalled();
    });

    // El campo extra comprueba que el contrato no acepta propiedades arbitrarias.
    it('rechaza campos que no existen en el DTO', () => {
      return request(app.getHttpServer())
        .post('/categorias')
        .set('Authorization', `Bearer ${tokenAdmin}`)
        .send({ nombre: 'Frío', precio: 5 })
        .expect(400);
    });

    // ParseIntPipe debe responder antes de ejecutar una consulta con id inválido.
    it('un id que no es número responde 400', () => {
      return request(app.getHttpServer())
        .get('/categorias/abc')
        .set('Authorization', `Bearer ${tokenAdmin}`)
        .expect(400);
    });
  });

  // Aquí sí se recorre el login HTTP completo, con datos de usuario simulados.
  describe('login', () => {
    // El POST conserva el estado 201 por defecto de Nest y entrega un token.
    it('con la contraseña correcta devuelve un token', async () => {
      prisma.usuario.findUnique.mockResolvedValue({
        id: 3,
        email: 'a@b.com',
        rol: 'TECNICO',
        passwordHash: await bcrypt.hash('Clave12345', 4),
      });

      const respuesta = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'a@b.com', password: 'Clave12345' })
        .expect(201);

      expect(respuesta.body.accessToken).toEqual(expect.any(String));
    });

    // El rechazo debe propagarse desde el servicio hasta la respuesta HTTP.
    it('con una contraseña incorrecta responde 401', async () => {
      prisma.usuario.findUnique.mockResolvedValue({
        id: 3,
        email: 'a@b.com',
        rol: 'TECNICO',
        passwordHash: await bcrypt.hash('Clave12345', 4),
      });

      await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'a@b.com', password: 'incorrecta1' })
        .expect(401);
    });
  });
});
