import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { TipoMantenimiento } from '../../generated/prisma/client.js';

export class CreateMantenimientoDto {
  @IsInt()
  @Min(1)
  equipoId: number;

  @IsEnum(TipoMantenimiento)
  tipo: TipoMantenimiento;

  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  descripcion: string;
}
