import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { AuthenticatedUser } from '../common/authenticated-user';
import { Role } from '../common/enums/role.enum';
import { PasswordService } from '../password/password.service';
import { UsersService } from '../users/users.service';
import { AuthResponseDto, LoginDto, RegisterDto } from './auth.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly passwords: PasswordService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResponseDto> {
    const email = dto.email.toLowerCase();
    const reserved = this.config.getOrThrow<string>('SEED_ADMIN_EMAIL').toLowerCase();
    if (email === reserved) {
      throw new ConflictException('Email is already registered');
    }

    const existing = await this.users.findByEmail(email);
    if (existing) {
      throw new ConflictException('Email is already registered');
    }

    const user = await this.users.create({
      email,
      passwordHash: await this.passwords.hash(dto.password),
      role: Role.User,
    });
    return this.issue(user);
  }

  async login(dto: LoginDto): Promise<AuthResponseDto> {
    const email = dto.email.toLowerCase();
    const user = await this.users.findWithPassword(email);
    const passwordOk = user
      ? await this.passwords.verify(dto.password, user.passwordHash)
      : false;
    if (!user || !passwordOk) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return this.issue({
      id: user.id,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    });
  }

  private issue(user: AuthenticatedUser): AuthResponseDto {
    return {
      accessToken: this.jwt.sign({ sub: user.id }),
      user,
    };
  }
}
