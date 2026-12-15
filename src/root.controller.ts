import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiProperty, ApiTags } from '@nestjs/swagger';
import { Public } from './common/decorators/public.decorator';

class RootResponseDto {
  @ApiProperty({ example: 'Hearth CMS API' })
  name!: string;

  @ApiProperty({ example: '/api/health' })
  health!: string;

  @ApiProperty({ example: '/api/docs' })
  docs!: string;

  @ApiProperty({ example: '/api/openapi.json' })
  openapi!: string;

  @ApiProperty({ example: '/api/content-types' })
  contentTypes!: string;

  @ApiProperty({ example: '/api/public/entries' })
  publicEntries!: string;
}

@ApiTags('root')
@Public()
@Controller()
export class RootController {
  @Get()
  @ApiOperation({ summary: 'API index' })
  @ApiOkResponse({ type: RootResponseDto })
  index(): RootResponseDto {
    return {
      name: 'Hearth CMS API',
      health: '/api/health',
      docs: '/api/docs',
      openapi: '/api/openapi.json',
      contentTypes: '/api/content-types',
      publicEntries: '/api/public/entries',
    };
  }
}
