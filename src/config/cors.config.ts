import { ConfigService } from '@nestjs/config';

export const getCorsConfig = (configService: ConfigService) => {
  const configured = configService.get('cors.origin');
  // CORS_ORIGIN="*" libera qualquer origem. Usamos `origin: true` (reflete a origem
  // da requisição), que é compatível com `credentials: true` — diferente de "*" literal.
  const allowAll = configured === '*' || (Array.isArray(configured) && configured.includes('*'));

  return {
    origin: allowAll ? true : configured,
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
