// Guía, paso 6: prueba apertura y cierre aislados; sin ella faltan comprobaciones de conflictos del negocio.
import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service.js';
import { MantenimientosService } from './mantenimientos.service.js';

// ¡Ojo! El tx simulado comprueba llamadas; no demuestra rollback ni concurrencia real en PostgreSQL.
describe('MantenimientosService', () => {
  let service: MantenimientosService;

  // Cliente de la transacción (tx) falso
  const tx = {
    equipo: { updateMany: vi.fn(), findUnique: vi.fn(), update: vi.fn() },
    mantenimiento: {
      create: vi.fn(),
      findUnique: vi.fn(),
      updateMany: vi.fn(),
      findUniqueOrThrow: vi.fn(),
    },
  };
  // $transaction ejecuta la función que recibe, con el tx falso
  const prisma = { $transaction: vi.fn() };

  // Ejecutar el callback con tx falso permite observar las operaciones de la transacción.
  beforeEach(async () => {
    vi.resetAllMocks();
    prisma.$transaction.mockImplementation((funcion) => funcion(tx));

    const modulo = await Test.createTestingModule({
      providers: [
        MantenimientosService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    service = modulo.get(MantenimientosService);
  });

  // Los casos separan apertura válida, equipo ocupado y equipo inexistente.
  describe('create (abrir)', () => {
    const dto = {
      equipoId: 1,
      tipo: 'PREVENTIVO' as const,
      descripcion: 'Limpieza',
    };

    // count igual a uno representa que la transición condicional pudo realizarse.
    it('pone el equipo EN_MANTENIMIENTO y crea el registro', async () => {
      tx.equipo.updateMany.mockResolvedValue({ count: 1 });
      tx.mantenimiento.create.mockResolvedValue({ id: 10, ...dto });

      const resultado = await service.create(dto);

      // Exigir el estado previo en where protege la regla de apertura única.
      expect(tx.equipo.updateMany).toHaveBeenCalledWith({
        where: { id: 1, estado: 'OPERATIVO' },
        data: { estado: 'EN_MANTENIMIENTO' },
      });
      expect(tx.mantenimiento.create).toHaveBeenCalled();
      expect(resultado).toMatchObject({ id: 10 });
    });

    // Si el equipo existe pero no cambió, no debe crearse otro mantenimiento.
    it('responde 409 si el equipo ya está en mantenimiento', async () => {
      tx.equipo.updateMany.mockResolvedValue({ count: 0 });
      tx.equipo.findUnique.mockResolvedValue({ id: 1 });

      await expect(service.create(dto)).rejects.toThrow(ConflictException);
      expect(tx.mantenimiento.create).not.toHaveBeenCalled();
    });

    // Diferenciar ausencia evita confundirla con equipo ocupado.
    it('responde 404 si el equipo no existe', async () => {
      tx.equipo.updateMany.mockResolvedValue({ count: 0 });
      tx.equipo.findUnique.mockResolvedValue(null);

      await expect(service.create(dto)).rejects.toThrow(NotFoundException);
    });
  });

  // El cierre debe comprobar existencia y evitar liberar dos veces el equipo.
  describe('cerrar', () => {
    // Sin historial encontrado no hay equipo que liberar.
    it('responde 404 si el mantenimiento no existe', async () => {
      tx.mantenimiento.findUnique.mockResolvedValue(null);

      await expect(service.cerrar(5, {})).rejects.toThrow(NotFoundException);
    });

    // count cero representa una transición rechazada aunque el registro exista.
    it('responde 409 si ya estaba cerrado y no toca el equipo', async () => {
      tx.mantenimiento.findUnique.mockResolvedValue({ id: 5, equipoId: 1 });
      tx.mantenimiento.updateMany.mockResolvedValue({ count: 0 });

      await expect(service.cerrar(5, {})).rejects.toThrow(ConflictException);
      expect(tx.equipo.update).not.toHaveBeenCalled();
    });

    // El resultado debe reflejar cierre y el equipo debe volver a estar disponible.
    it('cierra el mantenimiento y devuelve el equipo a OPERATIVO', async () => {
      tx.mantenimiento.findUnique.mockResolvedValue({ id: 5, equipoId: 1 });
      tx.mantenimiento.updateMany.mockResolvedValue({ count: 1 });
      tx.mantenimiento.findUniqueOrThrow.mockResolvedValue({
        id: 5,
        estado: 'CERRADO',
      });

      const resultado = await service.cerrar(5, { costo: 150.5 });

      expect(tx.equipo.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { estado: 'OPERATIVO' },
      });
      expect(resultado).toMatchObject({ estado: 'CERRADO' });
    });
  });
});
