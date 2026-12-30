import { requireEnv } from './required-env';

export const configuration = () => {
  return {
    port: parseInt(process.env.APP_PORT, 10) || 3000,
    environment: process.env.APP_ENV || 'development',

    database: {
      type: process.env.DB_TYPE || 'postgres',
      host: requireEnv('DB_HOST'),
      port: parseInt(process.env.DB_PORT, 10) || 5432,
      username: requireEnv('DB_USERNAME'),
      password: requireEnv('DB_PASSWORD'),
      database: requireEnv('DB_DATABASE'),
      synchronize: process.env.DB_SYNCHRONIZE === 'true',
      logging: process.env.DB_LOGGING === 'true',
      entities: [__dirname + '/../**/*.entity{.ts,.js}'],
      migrations: [__dirname + '/../database/migrations/*{.ts,.js}'],
      ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: true } : false,
      autoLoadEntities: true,
      max: 20,
      connectionTimeout: parseInt(process.env.DB_CONNECTIONS_TIMEOUT, 10) || 5000,
      idleTimeout: parseInt(process.env.DB_IDLE_TIMEOUT, 10) || 30000,
    },

    jwt: {
      secret: requireEnv('JWT_SECRET'),
      expiresIn: process.env.JWT_EXPIRES_IN || '24h',
      refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
    },

    google: {
      clientIds: (process.env.GOOGLE_CLIENT_IDS || '')
        .split(',')
        .map(value => value.trim())
        .filter(Boolean),
    },

    apple: {
      clientIds: (process.env.APPLE_CLIENT_IDS || '')
        .split(',')
        .map(value => value.trim())
        .filter(Boolean),
    },

    throttle: {
      ttl: parseInt(process.env.THROTTLE_TTL, 10) || 300,
      limit: parseInt(process.env.THROTTLE_LIMIT, 10) || 500,
    },

    cors: {
      // Raw CORS_ORIGIN. getCorsConfig parses and validates it.
      origin: process.env.CORS_ORIGIN,
    },

    cache: {
      ttl: parseInt(process.env.CACHE_TTL, 10) || 300, // default 5 minutes
    },

    redis: {
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT, 10) || 6379,
      password: process.env.REDIS_PASSWORD || '',
    },

    frontend: {
      url: process.env.FRONTEND_URL || 'http://localhost:3000',
    },

    swagger: {
      serverUrl: process.env.SWAGGER_SERVER_URL || 'http://localhost:3000',
    },

    sentry: {
      dsn: process.env.SENTRY_DSN || '',
    },
  };
};

export default configuration;
