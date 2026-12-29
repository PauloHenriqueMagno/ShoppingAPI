import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';
import { getCorsConfig } from './config/cors.config';
import { getSwaggerConfig } from './config/swagger.config';
import { assertRequiredEnv } from './config/required-env';

async function bootstrap() {
  // Falha cedo se faltar DB_HOST, DB_USERNAME, DB_PASSWORD, DB_DATABASE ou JWT_SECRET.
  assertRequiredEnv();

  const app = await NestFactory.create(AppModule);

  // O Ingress encaminha o IP original em X-Forwarded-For.
  app.getHttpAdapter().getInstance().set('trust proxy', true);

  const configService = app.get(ConfigService);

  // Configuração de CORS
  const corsConfig = getCorsConfig(configService);
  app.enableCors(corsConfig);

  // Configuração de validação global
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Configuração do Swagger
  const config = getSwaggerConfig(
    configService.get('swagger.serverUrl') || 'http://localhost:3000',
  );

  const document = SwaggerModule.createDocument(app, config);

  // Swagger — /api
  SwaggerModule.setup('api', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
      docExpansion: 'none',
      filter: true,
      showRequestDuration: true,
    },
  });

  const port = configService.get('port') || 3000;
  await app.listen(port);

  console.log(`🚀 Application is running on: http://localhost:${port}`);
  console.log(`📚 Swagger: http://localhost:${port}/api`);
}
bootstrap();
