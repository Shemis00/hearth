import { Request } from 'express';
import { Role } from './enums/role.enum';

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: Role;
  createdAt: Date;
  updatedAt: Date;
}

export type RequestWithUser = Request & { user: AuthenticatedUser };
