import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '@/modules/auth/auth.module';
import { UserService } from './application/services/user.service';
import { AuthIdentityEntity } from './infra/persistence/entities/auth-identity.orm.entity';
import { UserEntity } from './infra/persistence/entities/user.orm.entity';
import { UserController } from './presentation/controller/user.controller';

@Module({
  imports: [TypeOrmModule.forFeature([UserEntity, AuthIdentityEntity]), AuthModule],
  controllers: [UserController],
  providers: [UserService],
  exports: [UserService, TypeOrmModule],
})
export class UserModule {}
