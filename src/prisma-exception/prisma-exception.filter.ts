import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { Response } from 'express';

const ERRORES: Record<string, { status: number; message: string }> = {
  P2002: {
    status: HttpStatus.CONFLICT,
    message: 'Ya existe un registro con ese valor único',
  },
  P2003: {
    status: HttpStatus.CONFLICT,
    message:
      'Operación no permitida: hay registros relacionados o la referencia no existe',
  },
  P2025: {
    status: HttpStatus.NOT_FOUND,
    message: 'Registro no encontrado',
  },
};

@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(PrismaExceptionFilter.name);

  catch(exception: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    const error = ERRORES[exception.code];

    if (!error) {
      this.logger.error(exception.name);
      response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        message: 'Error de base de datos',
      });
      return;
    }

    response.status(error.status).json({
      statusCode: error.status,
      message: error.message,
    });
  }
}
