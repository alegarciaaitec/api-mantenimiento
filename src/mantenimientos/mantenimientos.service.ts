import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateMantenimientoDto } from './dto/create-mantenimiento.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  EstadoEquipo,
  EstadoMantenimiento,
} from '../generated/prisma/enums.js';
import { CerrarMantenimientoDto } from './dto/cerrar-mantenimiento.dto.js';
import { QueryMantenimientoDto } from './dto/query-mantenimiento.dto.js';
import { Prisma } from '../generated/prisma/client.js';

const INCLUIR_EQUIPO = {
  equipo: { select: { id: true, codigo: true, nombre: true, estado: true } },
};

@Injectable()
export class MantenimientosService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateMantenimientoDto) {
    return this.prisma.$transaction(async (tx) => {
      const { count } = await tx.equipo.updateMany({
        where: { id: dto.equipoId, estado: EstadoEquipo.OPERATIVO },
        data: { estado: EstadoEquipo.EN_MANTENIMIENTO },
      });

      if (count === 0) {
        const equipo = await tx.equipo.findUnique({
          where: { id: dto.equipoId },
        });

        if (!equipo) {
          throw new NotFoundException(`El equipo ${dto.equipoId} no existe`);
        }
        throw new ConflictException('El equipo ya está en mantenimiento');
      }

      return tx.mantenimiento.create({ data: dto, include: INCLUIR_EQUIPO });
    });
  }

  cerrar(id: number, dto: CerrarMantenimientoDto) {
    return this.prisma.$transaction(async (tx) => {
      const mantenimiento = await tx.mantenimiento.findUnique({
        where: { id },
      });

      if (!mantenimiento) {
        throw new NotFoundException(`El mantenimiento ${id} no existe`);
      }

      const { count } = await tx.mantenimiento.updateMany({
        where: { id, estado: EstadoMantenimiento.ABIERTO },
        data: {
          costo: dto.costo,
          observaciones: dto.observaciones,
          estado: EstadoMantenimiento.CERRADO,
          fechaCierre: new Date(),
        },
      });

      if (count === 0) {
        throw new ConflictException('El mantenimiento ya está cerrado');
      }

      await tx.equipo.update({
        where: { id: mantenimiento.equipoId },
        data: { estado: EstadoEquipo.OPERATIVO },
      });

      return tx.mantenimiento.findUniqueOrThrow({
        where: { id },
        include: INCLUIR_EQUIPO,
      });
    });
  }

  async findAll(query: QueryMantenimientoDto) {
    const { page = 1, limit = 10, equipoId, estado, tipo } = query;

    const where: Prisma.MantenimientoWhereInput = {
      ...(equipoId && { equipoId }),
      ...(estado && { estado }),
      ...(tipo && { tipo }),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.mantenimiento.findMany({
        where,
        include: INCLUIR_EQUIPO,
        orderBy: { id: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.mantenimiento.count({ where }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: number) {
    const mantenimiento = await this.prisma.mantenimiento.findUnique({
      where: { id },
      include: INCLUIR_EQUIPO,
    });

    if (!mantenimiento) {
      throw new NotFoundException(`El manteimiento ${id} no existe`);
    }

    return mantenimiento;
  }
}
