import { DataSource, DataSourceOptions } from 'typeorm';
import { assertRequiredEnv, requireEnv } from '../config/required-env';

assertRequiredEnv();

const dataSourceOptions: DataSourceOptions = {
  type: (process.env.DB_TYPE as 'postgres') || 'postgres',
  host: requireEnv('DB_HOST'),
  port: parseInt(process.env.DB_PORT || '5432', 10),
  username: requireEnv('DB_USERNAME'),
  password: requireEnv('DB_PASSWORD'),
  database: requireEnv('DB_DATABASE'),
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
