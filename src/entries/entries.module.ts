import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EntriesController } from './entries.controller';
import { EntriesService } from './entries.service';
import { Entry } from './entry.entity';
import { PublicEntriesController } from './public-entries.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Entry])],
  controllers: [EntriesController, PublicEntriesController],
  providers: [EntriesService],
})
export class EntriesModule {}
