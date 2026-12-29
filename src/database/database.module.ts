import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { assertRequiredEnv, configuration } from '@/config';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (_configService: ConfigService) => {
        assertRequiredEnv();

        const config = configuration();
        const { database: dbConfig } = config;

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
