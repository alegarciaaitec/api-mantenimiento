// Guía, paso 4: prueba decisiones del servicio sin PostgreSQL; sin ella faltan comprobaciones de existencia y escritura.
import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service.js';
import { CategoriasService } from './categorias.service.js';

// Sustituir Prisma aísla la lógica propia del recurso.
describe('CategoriasService', () => {
  let service: CategoriasService;

  // Prisma falso: cada método es una función que controlamos en la prueba
  const prisma = {
    categoria: {
      create: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  };

  // ¡Ojo! resetAllMocks también borra respuestas simuladas de pruebas anteriores.
  beforeEach(async () => {
    vi.resetAllMocks();
    const modulo = await Test.createTestingModule({
      providers: [
        CategoriasService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    service = modulo.get(CategoriasService);
  });

  // Comprobar llamada y resultado verifica tanto la entrada a Prisma como la salida del servicio.
  it('crea una categoría con los datos recibidos', async () => {
    prisma.categoria.create.mockResolvedValue({ id: 1, nombre: 'Frío' });

    const resultado = await service.create({ nombre: 'Frío' });

    expect(prisma.categoria.create).toHaveBeenCalledWith({
      data: { nombre: 'Frío' },
    });
    expect(resultado).toEqual({ id: 1, nombre: 'Frío' });
  });

  // El caso existente debe conservar el registro devuelto por Prisma.
  it('findOne devuelve la categoría si existe', async () => {
    prisma.categoria.findUnique.mockResolvedValue({ id: 1, nombre: 'Frío' });

    await expect(service.findOne(1)).resolves.toEqual({
      id: 1,
      nombre: 'Frío',
    });
  });

  // null representa una búsqueda válida sin coincidencias, no un fallo de conexión.
  it('findOne lanza NotFoundException si no existe', async () => {
    prisma.categoria.findUnique.mockResolvedValue(null);

    await expect(service.findOne(99)).rejects.toThrow(NotFoundException);
  });

  // Verificar que no hubo escritura impide modificar datos después de detectar ausencia.
  it('update no modifica nada si la categoría no existe', async () => {
    prisma.categoria.findUnique.mockResolvedValue(null);

    await expect(service.update(99, { nombre: 'X' })).rejects.toThrow(
      NotFoundException,
    );
    expect(prisma.categoria.update).not.toHaveBeenCalled();
  });

  // El identificador de borrado debe coincidir con el recurso previamente encontrado.
  it('remove elimina la categoría existente', async () => {
    prisma.categoria.findUnique.mockResolvedValue({ id: 1, nombre: 'Frío' });
    prisma.categoria.delete.mockResolvedValue({ id: 1, nombre: 'Frío' });

    await service.remove(1);

    expect(prisma.categoria.delete).toHaveBeenCalledWith({ where: { id: 1 } });
  });
});
