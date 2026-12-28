import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { assertRequiredEnv } from '@/config';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        assertRequiredEnv();

        const dbConfig = configService.get('database');

        if (!dbConfig) {
          throw new Error('Database configuration is not defined');
        }

        return {
          ...dbConfig,
          type: 'postgres',
          extra: {
            max: dbConfig.max,
            connectionTimeoutMillis: dbConfig.connectionTimeout,
            idleTimeoutMillis: dbConfig.idleTimeout,
          },
        };
      },
    }),
  ],
})
export class DatabaseModule {}
