import { ApiProperty } from '@nestjs/swagger';
import { UserResponseDto } from '@/modules/user/presentation/dto/user-response.dto';

export class AuthResponseDto {
  @ApiProperty()
  accessToken: string;

  @ApiProperty()
  refreshToken: string;

  @ApiProperty({ type: UserResponseDto })
  user: UserResponseDto;
}
