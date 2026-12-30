import { ApiProperty } from '@nestjs/swagger';
import { UserEntity } from '../../infra/persistence/entities/user.orm.entity';

export class UserResponseDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  id: string;

  @ApiProperty({ example: 'Paulo Henrique', nullable: true })
  name: string | null;

  @ApiProperty({ example: 'paulo@example.com', nullable: true })
  email: string | null;

  static fromEntity(user: UserEntity): UserResponseDto {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
    };
  }
}
