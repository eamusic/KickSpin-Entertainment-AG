import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { ValidationPipe } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Habilitar CORS para permitir peticiones del frontend
  app.enableCors({
    origin: '*', // En producción puedes restringirlo a tu dominio específico
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    credentials: true,
  });

  // Habilitar validación global con class-validator
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // Elimina propiedades que no estén en el DTO
      forbidNonWhitelisted: true, // Rechaza la petición si envían propiedades extrañas
      transform: true, // Transforma los tipos automáticamente (ej. string a número)
    }),
  );

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();