import { DataSource } from 'typeorm';
import { configuration } from '../config/configuration';
import { toTypeOrmOptions } from './database-options';

// CLI DataSource uses the same database mapping as the Nest runtime.
const dataSourceOptions = toTypeOrmOptions(configuration().database);

export const dataSource = new DataSource(dataSourceOptions);

export const createDataSource = (): DataSource => {
  return dataSource;
};
