import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

const trimString = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

const trimAndLowercase = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

export class AppleLoginDto {
  @ApiProperty({ description: 'Apple identity token from the app' })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  identityToken: string;

  // Apple sends the name only on the first authorization.
  @ApiPropertyOptional({ example: 'Paulo Henrique' })
  @Transform(trimString)
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name?: string;

  // Apple sends the email only on the first authorization.
  @ApiPropertyOptional({ example: 'paulo@example.com' })
  @Transform(trimAndLowercase)
  @IsOptional()
  @IsEmail()
  @MaxLength(255)
  email?: string;
}
