import 'reflect-metadata';
import helmet from 'helmet';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import * as express from 'express';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.use(helmet());
  app.enableCors({
    origin: process.env.CORS_ORIGIN?.split(',').map((value) => value.trim()) ?? true,
    credentials: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );
  const localMediaPath = process.env.LOCAL_MEDIA_PATH ?? '/app/uploads';
  app.use('/uploads', express.static(localMediaPath));
  const port = Number(process.env.API_PORT ?? 3001);
  app.enableShutdownHooks();
  await app.listen(port);
}

void bootstrap();
