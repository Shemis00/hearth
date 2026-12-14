import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';
import { UserResponseDto } from '../users/users.dto';

function trimLower(value: unknown): unknown {
  return typeof value === 'string' ? value.trim().toLowerCase() : value;
}

export class RegisterDto {
  @ApiProperty({ example: 'reader@example.com' })
  @Transform(({ value }: { value: unknown }) => trimLower(value))
  @IsEmail()
  @MaxLength(320)
  email!: string;

  @ApiProperty({ minLength: 8, maxLength: 72, example: 'reader-password' })
  @IsString()
  @MinLength(8)
  @MaxLength(72)
  password!: string;
}

export class LoginDto {
  @ApiProperty({ example: 'admin@hearth.local' })
  @Transform(({ value }: { value: unknown }) => trimLower(value))
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'local-admin-pass' })
  @IsString()
  @MinLength(1)
  @MaxLength(72)
  password!: string;
}

export class AuthResponseDto {
  @ApiProperty({
    description: 'Bearer token. Send it as Authorization: Bearer <token>.',
  })
  accessToken!: string;

  @ApiProperty({ type: UserResponseDto })
  user!: UserResponseDto;
}
