import { Module } from '@nestjs/common';
import { EquiposService } from './equipos.service.js';
import { EquiposController } from './equipos.controller.js';

@Module({
  controllers: [EquiposController],
  providers: [EquiposService],
})
export class EquiposModule {}
