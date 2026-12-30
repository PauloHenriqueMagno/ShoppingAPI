import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DatabaseConfig, toTypeOrmOptions } from './database-options';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const dbConfig = configService.get<DatabaseConfig>('database');

        if (!dbConfig) {
          throw new Error('Database configuration is not defined');
        }

        return {
          ...toTypeOrmOptions(dbConfig),
          autoLoadEntities: dbConfig.autoLoadEntities,
        };
      },
    }),
  ],
})
export class DatabaseModule {}
