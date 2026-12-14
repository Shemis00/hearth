import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuthenticatedUser } from '../common/authenticated-user';
import { Role } from '../common/enums/role.enum';
import { isUniqueViolation } from '../common/unique-violation';
import { isUuid } from '../common/uuid';
import { User } from './user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly users: Repository<User>,
  ) {}

  async create(input: {
    email: string;
    passwordHash: string;
    role: Role;
  }): Promise<AuthenticatedUser> {
    const user = this.users.create(input);
    try {
      const saved = await this.users.save(user);
      return this.toResponse(saved);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException('Email is already registered');
      }
      throw error;
    }
  }

  async findById(id: string): Promise<AuthenticatedUser | null> {
    if (!isUuid(id)) {
      return null;
    }
    const user = await this.users.findOne({ where: { id } });
    return user ? this.toResponse(user) : null;
  }

  async findByEmail(email: string): Promise<AuthenticatedUser | null> {
    const user = await this.users.findOne({ where: { email } });
    return user ? this.toResponse(user) : null;
  }

  async findWithPassword(email: string): Promise<User | null> {
    return this.users
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.email = :email', { email })
      .getOne();
  }

  async list(): Promise<AuthenticatedUser[]> {
    const users = await this.users.find({ order: { createdAt: 'ASC' } });
    return users.map((user) => this.toResponse(user));
  }

  async updateRole(id: string, role: Role): Promise<AuthenticatedUser> {
    const user = await this.users.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    user.role = role;
    const saved = await this.users.save(user);
    return this.toResponse(saved);
  }

  private toResponse(user: User): AuthenticatedUser {
    return {
      id: user.id,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }
}
