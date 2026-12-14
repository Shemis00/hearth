import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { EntryStatus } from '../common/enums/entry-status.enum';
import { CONTENT_TYPE_KEYS, ContentTypeKey } from '../content-types/content-types';

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export class CreateEntryDto {
  @ApiProperty({ enum: CONTENT_TYPE_KEYS, example: 'page' })
  @IsIn(CONTENT_TYPE_KEYS)
  type!: ContentTypeKey;

  @ApiProperty({ example: 'About' })
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  title!: string;

  @ApiProperty({ example: 'about' })
  @IsString()
  @Matches(SLUG_PATTERN)
  @MaxLength(160)
  slug!: string;

  @ApiPropertyOptional({ example: 'Hello from Hearth.' })
  @IsOptional()
  @IsString()
  @MaxLength(100_000)
  body?: string;
}

export class UpdateEntryDto {
  @ApiPropertyOptional({ enum: CONTENT_TYPE_KEYS, example: 'page' })
  @IsOptional()
  @IsIn(CONTENT_TYPE_KEYS)
  type?: ContentTypeKey;

  @ApiPropertyOptional({ example: 'About us' })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  title?: string;

  @ApiPropertyOptional({ example: 'about-us' })
  @IsOptional()
  @IsString()
  @Matches(SLUG_PATTERN)
  @MaxLength(160)
  slug?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100_000)
  body?: string;
}

export class ListEntriesQueryDto {
  @ApiPropertyOptional({ enum: CONTENT_TYPE_KEYS })
  @IsOptional()
  @IsIn(CONTENT_TYPE_KEYS)
  type?: ContentTypeKey;

  @ApiPropertyOptional({ enum: EntryStatus })
  @IsOptional()
  @IsEnum(EntryStatus)
  status?: EntryStatus;

  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: 20, minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number;
}

export class PublicListQueryDto {
  @ApiPropertyOptional({ enum: CONTENT_TYPE_KEYS })
  @IsOptional()
  @IsIn(CONTENT_TYPE_KEYS)
  type?: ContentTypeKey;

  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: 20, minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number;
}

export class EntryOwnerDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'admin@hearth.local' })
  email!: string;
}

export class EntryResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'page' })
  type!: string;

  @ApiProperty({ example: 'About' })
  title!: string;

  @ApiProperty({ example: 'about' })
  slug!: string;

  @ApiProperty()
  body!: string;

  @ApiProperty({ enum: EntryStatus })
  status!: EntryStatus;

  @ApiProperty({ type: EntryOwnerDto })
  owner!: EntryOwnerDto;

  @ApiProperty({ format: 'date-time' })
  createdAt!: Date;

  @ApiProperty({ format: 'date-time' })
  updatedAt!: Date;

  @ApiProperty({ format: 'date-time', nullable: true })
  publishedAt!: Date | null;
}

export class EntryListResponseDto {
  @ApiProperty({ type: [EntryResponseDto] })
  items!: EntryResponseDto[];

  @ApiProperty()
  page!: number;

  @ApiProperty()
  pageSize!: number;

  @ApiProperty()
  total!: number;
}
