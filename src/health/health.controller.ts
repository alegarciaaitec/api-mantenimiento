import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { Public } from '../auth/public.decorator.js';
import { ApiTags } from '@nestjs/swagger';

@Public()
@ApiTags('Salud')
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async check() {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      throw new ServiceUnavailableException(
        'No hay conexión con la base de datos',
      );
    }
    return { status: 'ok', db: 'ok', timestamp: new Date().toISOString() };
  }
}
