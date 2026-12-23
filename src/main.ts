import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ValidationPipe } from '@nestjs/common';
import { PrismaExceptionFilter } from './prisma-exception/prisma-exception.filter.js';
import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import compression from 'compression';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.enableShutdownHooks();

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

  const config = new DocumentBuilder()
    .setTitle('API de Mantenimiento de Equipos')
    .setDescription('API del curso de Frameworks')
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  SwaggerModule.setup('docs', app, () =>
    SwaggerModule.createDocument(app, config),
  );

  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
