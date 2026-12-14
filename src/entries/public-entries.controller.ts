import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../common/decorators/public.decorator';
import {
  EntryListResponseDto,
  EntryResponseDto,
  PublicListQueryDto,
} from './entries.dto';
import { EntriesService } from './entries.service';

@ApiTags('public')
@Public()
@Controller('public/entries')
export class PublicEntriesController {
  constructor(private readonly entries: EntriesService) {}

  @Get()
  @ApiOperation({
    summary: 'List published entries',
    description: 'No token required. Drafts are omitted.',
  })
  @ApiOkResponse({ type: EntryListResponseDto })
  list(@Query() query: PublicListQueryDto): Promise<EntryListResponseDto> {
    return this.entries.listPublished(query);
  }

  @Get(':type/:slug')
  @ApiOperation({
    summary: 'Read one published entry',
    description: 'Drafts and unknown entries respond as not found.',
  })
  @ApiOkResponse({ type: EntryResponseDto })
  get(
    @Param('type') type: string,
    @Param('slug') slug: string,
  ): Promise<EntryResponseDto> {
    return this.entries.getPublished(type, slug);
  }
}
