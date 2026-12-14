import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import { Role } from '../common/enums/role.enum';

export class UserResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'admin@hearth.local' })
  email!: string;

  @ApiProperty({ enum: Role, example: Role.Admin })
  role!: Role;

  @ApiProperty({ format: 'date-time' })
  createdAt!: Date;

  @ApiProperty({ format: 'date-time' })
  updatedAt!: Date;
}

export class UserListResponseDto {
  @ApiProperty({ type: [UserResponseDto] })
  items!: UserResponseDto[];
}

export class UpdateRoleDto {
  @ApiProperty({ enum: Role, example: Role.ContentManager })
  @IsEnum(Role)
  role!: Role;
}
