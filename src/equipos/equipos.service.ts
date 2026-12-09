import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateEquipoDto } from './dto/create-equipo.dto.js';
import { UpdateEquipoDto } from './dto/update-equipo.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { QueryEquipoDto } from './dto/query-equipo.dto.js';
import { Prisma } from '../generated/prisma/client.js';

const INCLUIR_CATEGORIA = {
  categoria: { select: { id: true, nombre: true } },
};

@Injectable()
export class EquiposService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateEquipoDto) {
    return this.prisma.equipo.create({ data: dto, include: INCLUIR_CATEGORIA });
  }

  async findAll(query: QueryEquipoDto) {
    const { page = 1, limit = 10, search, categoriaId, estado } = query;

    const where: Prisma.EquipoWhereInput = {
      ...(categoriaId && { categoriaId }),
      ...(estado && { estado }),
      ...(search && {
        OR: [
          { nombre: { contains: search, mode: 'insensitive' } },
          { codigo: { contains: search, mode: 'insensitive' } },
        ],
      }),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.equipo.findMany({
        where,
        include: INCLUIR_CATEGORIA,
        orderBy: { id: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.equipo.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: number) {
    const equipo = await this.prisma.equipo.findUnique({
      where: { id },
      include: INCLUIR_CATEGORIA,
    });

    if (!equipo) {
      throw new NotFoundException(`El equipo ${id} no existe`);
    }

    return equipo;
  }

  async update(id: number, dto: UpdateEquipoDto) {
    await this.findOne(id);
    return this.prisma.equipo.update({
      where: { id },
      data: dto,
      include: INCLUIR_CATEGORIA,
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.equipo.delete({ where: { id } });
  }
}
