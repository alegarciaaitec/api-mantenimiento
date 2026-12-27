import {
  CallHandler,
  ExecutionContext,
  HttpException,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { Observable, tap } from 'rxjs';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const { method, originalUrl } = http.getRequest<Request>();
    const inicio = Date.now();

    return next.handle().pipe(
      tap({
        next: () =>
          this.registrar(
            method,
            originalUrl,
            http.getResponse<Response>().statusCode,
            inicio,
          ),
        error: (error: unknown) =>
          this.registrar(
            method,
            originalUrl,
            error instanceof HttpException ? error.getStatus() : 500,
            inicio,
          ),
      }),
    );
  }

  private registrar(
    metodo: string,
    url: string,
    estado: number,
    inicio: number,
  ) {
    this.logger.log(`${metodo} ${url} ${estado} ${Date.now() - inicio}ms`);
  }
}
