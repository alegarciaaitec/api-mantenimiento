import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  ParseIntPipe,
  Query,
} from '@nestjs/common';
import { MantenimientosService } from './mantenimientos.service.js';
import { CreateMantenimientoDto } from './dto/create-mantenimiento.dto.js';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { QueryMantenimientoDto } from './dto/query-mantenimiento.dto.js';
import { CerrarMantenimientoDto } from './dto/cerrar-mantenimiento.dto.js';

@ApiBearerAuth()
@ApiTags('Mantenimientos')
@Controller('mantenimientos')
export class MantenimientosController {
  constructor(private readonly mantenimientosService: MantenimientosService) {}

  @Post()
  create(@Body() dto: CreateMantenimientoDto) {
    return this.mantenimientosService.create(dto);
  }

  @Get()
  findAll(@Query() query: QueryMantenimientoDto) {
    return this.mantenimientosService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.mantenimientosService.findOne(id);
  }

  @Patch(':id/cerrar')
  cerrar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CerrarMantenimientoDto,
  ) {
    return this.mantenimientosService.cerrar(id, dto);
  }
}
