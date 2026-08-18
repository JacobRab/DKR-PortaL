import { Injectable } from "@nestjs/common";
import type { User } from "@prisma/client";
import type { UserRole, UserType } from "@dkr/shared";
import { PrismaService } from "../prisma/prisma.service";

export interface CreateUserData {
  email: string;
  passwordHash: string;
  firstName: string;
  lastName: string;
  type: UserType;
  role: UserRole;
  customerId?: string | null;
}

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { email } });
  }

  findById(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { id } });
  }

  create(data: CreateUserData): Promise<User> {
    return this.prisma.user.create({ data });
  }

  /** Strips `passwordHash` before the user record ever leaves the service layer. */
  toSafeUser(user: User): Omit<User, "passwordHash"> {
    const { passwordHash: _passwordHash, ...safeUser } = user;
    return safeUser;
  }
}
