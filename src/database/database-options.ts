import { DataSourceOptions } from 'typeorm';

export type DatabaseConfig = {
  type?: string;
  host: string;
  port: number;
  username: string;
  password: string;
  database: string;
  synchronize: boolean;
  logging: boolean;
  entities: string[];
  migrations: string[];
  ssl: boolean | { rejectUnauthorized: boolean };
  autoLoadEntities?: boolean;
  max: number;
  connectionTimeout: number;
  idleTimeout: number;
};

// Shared TypeORM options for the Nest runtime and the CLI DataSource.
export const toTypeOrmOptions = (dbConfig: DatabaseConfig): DataSourceOptions => {
  return {
    type: 'postgres',
    host: dbConfig.host,
    port: dbConfig.port,
    username: dbConfig.username,
    password: dbConfig.password,
    database: dbConfig.database,
    synchronize: dbConfig.synchronize,
    logging: dbConfig.logging,
    entities: dbConfig.entities,
    migrations: dbConfig.migrations,
    ssl: dbConfig.ssl,
    extra: {
      max: dbConfig.max,
      connectionTimeoutMillis: dbConfig.connectionTimeout,
      idleTimeoutMillis: dbConfig.idleTimeout,
    },
  };
};
