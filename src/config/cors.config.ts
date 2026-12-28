import { ConfigService } from '@nestjs/config';

export const getCorsConfig = (configService: ConfigService) => {
  const configured = configService.get('cors.origin');
  // CORS_ORIGIN="*" com credentials: true aceitaria qualquer site e exporia respostas autenticadas.
  const allowAll = configured === '*' || (Array.isArray(configured) && configured.includes('*'));

  if (allowAll) {
    throw new Error('CORS_ORIGIN=* is not allowed when credentials are enabled');
  }

  return {
    origin: configured,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: [
      'Origin',
      'X-Requested-With',
      'Content-Type',
      'Accept',
      'Authorization',
      'X-API-Key',
    ],
    credentials: true,
    maxAge: 86400, // 24 hours
  };
};
