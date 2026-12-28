import { DataSource, DataSourceOptions } from 'typeorm';

const dataSourceOptions: DataSourceOptions = {
  type: 'postgres',
  host: process.env.DB_HOST || process.env.DATABASE_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || process.env.DATABASE_PORT || '5432', 10),
  username: process.env.DB_USERNAME || process.env.DATABASE_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || process.env.DATABASE_PASSWORD || 'password',
  database: process.env.DB_DATABASE || process.env.DATABASE_NAME || 'shopping_api',
  entities: [],
  migrations: [],
  synchronize: false,
  logging: true,
  ssl: false,
};

export const dataSource = new DataSource(dataSourceOptions);

export const createDataSource = (): DataSource => {
  return dataSource;
};
