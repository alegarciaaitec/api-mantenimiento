import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, Max, Min } from 'class-validator';
import {
  EstadoMantenimiento,
  TipoMantenimiento,
} from '../../generated/prisma/enums.js';

export class QueryMantenimientoDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 10;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  equipoId?: number;

  @IsOptional()
  @IsEnum(EstadoMantenimiento)
  estado?: EstadoMantenimiento;

  @IsOptional()
  @IsEnum(TipoMantenimiento)
  tipo?: TipoMantenimiento;
}
