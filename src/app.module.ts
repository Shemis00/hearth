import { Module, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { validateEnv } from './config/env.validation';
import { AuthModule } from './auth/auth.module';
import { ContentTypesModule } from './content-types/content-types.module';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { DatabaseModule } from './database/database.module';
import { EntriesModule } from './entries/entries.module';
import { HealthModule } from './health/health.module';
import { RootController } from './root.controller';
import { SeedModule } from './seed/seed.module';
import { SeedService } from './seed/seed.service';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
      validate: validateEnv,
    }),
    DatabaseModule,
    UsersModule,
    AuthModule,
    EntriesModule,
    ContentTypesModule,
    HealthModule,
    SeedModule,
  ],
  controllers: [RootController],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule implements OnApplicationBootstrap {
  constructor(private readonly seed: SeedService) {}

  onApplicationBootstrap(): Promise<void> {
    return this.seed.run();
  }
}
