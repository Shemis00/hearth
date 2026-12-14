import { Module } from '@nestjs/common';
import { ContentTypesController } from './content-types.controller';

@Module({
  controllers: [ContentTypesController],
})
export class ContentTypesModule {}
