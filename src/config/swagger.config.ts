import { DocumentBuilder } from '@nestjs/swagger';

export const getSwaggerConfig = (serverUrl = 'http://localhost:3000') => {
  return new DocumentBuilder()
    .setTitle('Shopping API')
    .setDescription('API for the shopping app')
    .setVersion('1.0')
    .addServer(serverUrl, 'Current')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'Authorization',
        description: 'Enter JWT token (without Bearer prefix)',
        in: 'header',
      },
      'JWT-auth',
    )
    .addTag('health', 'Application status')
    .addTag('users', 'Signed-in user profile')
    .addTag('auth', 'Google and Apple login')
    .build();
};
