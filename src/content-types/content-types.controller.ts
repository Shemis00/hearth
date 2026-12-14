import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiProperty, ApiTags } from '@nestjs/swagger';
import { Public } from '../common/decorators/public.decorator';
import { CONTENT_TYPES } from './content-types';

class ContentTypeDto {
  @ApiProperty({ example: 'page' })
  key!: string;

  @ApiProperty({ example: 'Page' })
  label!: string;

  @ApiProperty()
  description!: string;
}

class ContentTypeListDto {
  @ApiProperty({ type: [ContentTypeDto] })
  items!: ContentTypeDto[];
}

@ApiTags('content-types')
@Public()
@Controller('content-types')
export class ContentTypesController {
  @Get()
  @ApiOperation({ summary: 'List content types' })
  @ApiOkResponse({ type: ContentTypeListDto })
  list(): { items: readonly (typeof CONTENT_TYPES)[number][] } {
    return { items: CONTENT_TYPES };
  }
}
