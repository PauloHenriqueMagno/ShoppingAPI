import { ConfigService } from '@nestjs/config';

const DEFAULT_CORS_ORIGINS = [
  'http://localhost:3000',
  'http://localhost:3001',
  'http://localhost:3003',
];

export const parseCorsOrigin = (rawOrigin: string | undefined): string | string[] => {
  const raw = rawOrigin?.trim();

  if (!raw) {
    return DEFAULT_CORS_ORIGINS;
  }

  if (raw === '*') {
    return '*';
  }

  return raw
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean);
};

export const getCorsConfig = (configService: ConfigService) => {
  const configured = parseCorsOrigin(configService.get<string>('cors.origin'));
  // CORS_ORIGIN="*" with credentials: true would accept any site and expose authenticated responses.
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
