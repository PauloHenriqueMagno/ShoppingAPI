import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';
import { getCorsConfig } from './config/cors.config';
import { getSwaggerConfig } from './config/swagger.config';
import { assertRequiredEnv } from './config/required-env';

async function bootstrap() {
  // Fail early if DB_HOST, DB_USERNAME, DB_PASSWORD, DB_DATABASE, JWT_SECRET, GOOGLE_CLIENT_IDS, or APPLE_CLIENT_IDS is missing.
  assertRequiredEnv();

  const app = await NestFactory.create(AppModule);

  // The ingress forwards the original client IP in X-Forwarded-For.
  app.getHttpAdapter().getInstance().set('trust proxy', true);

  const configService = app.get(ConfigService);

  // CORS
  const corsConfig = getCorsConfig(configService);
  app.enableCors(corsConfig);

  // Global validation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Swagger
  const config = getSwaggerConfig(
    configService.get('swagger.serverUrl') || 'http://localhost:3000',
  );

  const document = SwaggerModule.createDocument(app, config);

  // Swagger UI is served at /api.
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

  console.log(`Application is running on: http://localhost:${port}`);
  console.log(`Swagger: http://localhost:${port}/api`);
}
bootstrap();
