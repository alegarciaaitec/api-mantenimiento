import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import compression from 'compression';
import { PrismaExceptionFilter } from './prisma-exception/prisma-exception.filter.js';

// Configuración común de la API: la usan main.ts y las pruebas e2e,
// así se prueba la API con las mismas reglas con las que se ejecuta.
export function configurarApp(app: NestExpressApplication) {
  const origenes = (app.get(ConfigService).get<string>('CORS_ORIGIN') ?? '')
    .split(',')
    .map((origen) => origen.trim())
    .filter(Boolean);

  app.set('trust proxy', 1);

  app.useSecurityHeaders();

  app.enableCors({
    origin: origenes.length ? origenes : false,
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
  });

  app.enableCsrfProtection({ trustedOrigins: origenes });

  app.use(compression());

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.useGlobalFilters(new PrismaExceptionFilter());
}
