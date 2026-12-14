import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { RequestWithUser } from '../common/authenticated-user';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/role.enum';
import {
  CreateEntryDto,
  EntryListResponseDto,
  EntryResponseDto,
  ListEntriesQueryDto,
  UpdateEntryDto,
} from './entries.dto';
import { EntriesService } from './entries.service';

@ApiTags('entries')
@ApiBearerAuth()
@Roles(Role.Admin, Role.ContentManager)
@Controller('entries')
export class EntriesController {
  constructor(private readonly entries: EntriesService) {}

  @Get()
  @ApiOperation({ summary: 'List entries, including drafts' })
  @ApiOkResponse({ type: EntryListResponseDto })
  list(@Query() query: ListEntriesQueryDto): Promise<EntryListResponseDto> {
    return this.entries.list(query);
  }

  @Post()
  @ApiOperation({
    summary: 'Create a draft entry',
    description: 'New entries are always drafts. Publish is a separate action.',
  })
  @ApiCreatedResponse({ type: EntryResponseDto })
  create(
    @Req() request: RequestWithUser,
    @Body() dto: CreateEntryDto,
  ): Promise<EntryResponseDto> {
    return this.entries.create(request.user.id, dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an entry, including a draft' })
  @ApiOkResponse({ type: EntryResponseDto })
  get(@Param('id', ParseUUIDPipe) id: string): Promise<EntryResponseDto> {
    return this.entries.get(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Edit any entry' })
  @ApiOkResponse({ type: EntryResponseDto })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateEntryDto,
  ): Promise<EntryResponseDto> {
    return this.entries.update(id, dto);
  }

  @Post(':id/publish')
  @HttpCode(200)
  @ApiOperation({ summary: 'Publish an entry' })
  @ApiOkResponse({ type: EntryResponseDto })
  publish(@Param('id', ParseUUIDPipe) id: string): Promise<EntryResponseDto> {
    return this.entries.publish(id);
  }

  @Post(':id/unpublish')
  @HttpCode(200)
  @ApiOperation({ summary: 'Unpublish an entry' })
  @ApiOkResponse({ type: EntryResponseDto })
  unpublish(@Param('id', ParseUUIDPipe) id: string): Promise<EntryResponseDto> {
    return this.entries.unpublish(id);
  }

  @Delete(':id')
  @Roles(Role.Admin)
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete an entry' })
  @ApiNoContentResponse()
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.entries.remove(id);
  }
}
