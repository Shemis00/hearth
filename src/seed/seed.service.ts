import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Role } from '../common/enums/role.enum';
import { PasswordService } from '../password/password.service';
import { UsersService } from '../users/users.service';

@Injectable()
export class SeedService {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    private readonly config: ConfigService,
    private readonly users: UsersService,
    private readonly passwords: PasswordService,
  ) {}

  async run(): Promise<void> {
    const email = this.config.getOrThrow<string>('SEED_ADMIN_EMAIL').toLowerCase();
    const password = this.config.getOrThrow<string>('SEED_ADMIN_PASSWORD');
    const existing = await this.users.findByEmail(email);

    if (!existing) {
      await this.users.create({
        email,
        passwordHash: await this.passwords.hash(password),
        role: Role.Admin,
      });
      this.logger.log(`Seeded admin ${email}`);
      return;
    }

    if (existing.role !== Role.Admin) {
      await this.users.updateRole(existing.id, Role.Admin);
      this.logger.log(`Promoted ${email} to admin`);
    }
  }
}
