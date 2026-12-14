import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsOrder, FindOptionsWhere, Repository } from 'typeorm';
import { EntryStatus } from '../common/enums/entry-status.enum';
import { isUniqueViolation } from '../common/unique-violation';
import {
  isKnownContentType,
} from '../content-types/content-types';
import { User } from '../users/user.entity';
import {
  CreateEntryDto,
  EntryListResponseDto,
  EntryResponseDto,
  ListEntriesQueryDto,
  PublicListQueryDto,
  UpdateEntryDto,
} from './entries.dto';
import { Entry } from './entry.entity';

@Injectable()
export class EntriesService {
  constructor(
    @InjectRepository(Entry)
    private readonly entries: Repository<Entry>,
  ) {}

  async create(ownerId: string, dto: CreateEntryDto): Promise<EntryResponseDto> {
    const entry = this.entries.create({
      type: dto.type,
      title: dto.title,
      slug: dto.slug,
      body: dto.body ?? '',
      status: EntryStatus.Draft,
      publishedAt: null,
      owner: { id: ownerId } as User,
    });

    try {
      const saved = await this.entries.save(entry);
      return this.toResponse(await this.findEntity(saved.id));
    } catch (error) {
      this.rethrowConflict(error);
    }
  }

  async list(query: ListEntriesQueryDto): Promise<EntryListResponseDto> {
    const where: FindOptionsWhere<Entry> = {};
    if (query.type) {
      where.type = query.type;
    }
    if (query.status) {
      where.status = query.status;
    }
    return this.page(where, query.page, query.pageSize, { updatedAt: 'DESC' });
  }

  async get(id: string): Promise<EntryResponseDto> {
    return this.toResponse(await this.findEntity(id));
  }

  async update(id: string, dto: UpdateEntryDto): Promise<EntryResponseDto> {
    const entry = await this.findEntity(id);
    if (dto.type !== undefined) {
      entry.type = dto.type;
    }
    if (dto.title !== undefined) {
      entry.title = dto.title;
    }
    if (dto.slug !== undefined) {
      entry.slug = dto.slug;
    }
    if (dto.body !== undefined) {
      entry.body = dto.body;
    }

    try {
      await this.entries.save(entry);
    } catch (error) {
      this.rethrowConflict(error);
    }

    return this.toResponse(await this.findEntity(id));
  }

  async publish(id: string): Promise<EntryResponseDto> {
    const entry = await this.findEntity(id);
    entry.status = EntryStatus.Published;
    entry.publishedAt = new Date();
    await this.entries.save(entry);
    return this.toResponse(await this.findEntity(id));
  }

  async unpublish(id: string): Promise<EntryResponseDto> {
    const entry = await this.findEntity(id);
    entry.status = EntryStatus.Draft;
    entry.publishedAt = null;
    await this.entries.save(entry);
    return this.toResponse(await this.findEntity(id));
  }

  async remove(id: string): Promise<void> {
    const result = await this.entries.delete(id);
    if (!result.affected) {
      throw new NotFoundException('Entry not found');
    }
  }

  async listPublished(query: PublicListQueryDto): Promise<EntryListResponseDto> {
    const where: FindOptionsWhere<Entry> = { status: EntryStatus.Published };
    if (query.type) {
      where.type = query.type;
    }
    return this.page(where, query.page, query.pageSize, {
      publishedAt: 'DESC',
      createdAt: 'DESC',
    });
  }

  async getPublished(type: string, slug: string): Promise<EntryResponseDto> {
    if (!isKnownContentType(type)) {
      throw new NotFoundException('Entry not found');
    }

    const entry = await this.entries.findOne({
      where: { type, slug, status: EntryStatus.Published },
      relations: { owner: true },
    });
    if (!entry) {
      throw new NotFoundException('Entry not found');
    }
    return this.toResponse(entry);
  }

  private async page(
    where: FindOptionsWhere<Entry>,
    pageInput: number | undefined,
    pageSizeInput: number | undefined,
    order: FindOptionsOrder<Entry>,
  ): Promise<EntryListResponseDto> {
    const page = pageInput ?? 1;
    const pageSize = pageSizeInput ?? 20;
    const [items, total] = await this.entries.findAndCount({
      where,
      relations: { owner: true },
      order,
      skip: (page - 1) * pageSize,
      take: pageSize,
    });

    return {
      items: items.map((entry) => this.toResponse(entry)),
      page,
      pageSize,
      total,
    };
  }

  private async findEntity(id: string): Promise<Entry> {
    const entry = await this.entries.findOne({
      where: { id },
      relations: { owner: true },
    });
    if (!entry) {
      throw new NotFoundException('Entry not found');
    }
    return entry;
  }

  private toResponse(entry: Entry): EntryResponseDto {
    if (!entry.owner) {
      throw new Error(`Entry ${entry.id} is missing its owner`);
    }

    return {
      id: entry.id,
      type: entry.type,
      title: entry.title,
      slug: entry.slug,
      body: entry.body,
      status: entry.status,
      owner: { id: entry.owner.id, email: entry.owner.email },
      createdAt: entry.createdAt,
      updatedAt: entry.updatedAt,
      publishedAt: entry.publishedAt,
    };
  }

  private rethrowConflict(error: unknown): never {
    if (isUniqueViolation(error)) {
      throw new ConflictException('An entry with this type and slug already exists');
    }
    throw error;
  }
}
