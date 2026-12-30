import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule } from '@/database';
import { configuration } from '@/config';
import { HealthModule } from './health/health.module';

@Module({
  imports: [
    // Load .env.local before .env. Runtime code reads these values through ConfigService.
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
      load: [configuration],
    }),

    // Postgres connection for the Nest runtime.
    DatabaseModule,
    HealthModule,
  ],
})
export class AppModule {}
