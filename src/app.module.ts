import { Module } from '@nestjs/common';
import { HealthController } from './health/health.controller.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { ConfigModule } from '@nestjs/config';
import { CategoriasModule } from './categorias/categorias.module.js';
import { EquiposModule } from './equipos/equipos.module.js';
import { MantenimientosModule } from './mantenimientos/mantenimientos.module.js';
import { AuthModule } from './auth/auth.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    CategoriasModule,
    EquiposModule,
    MantenimientosModule,
    AuthModule,
  ],
  controllers: [HealthController],
  providers: [],
})
export class AppModule {}
