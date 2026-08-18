import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import type { JwtSignOptions } from "@nestjs/jwt";
import * as bcrypt from "bcryptjs";
import { createHmac, randomBytes } from "crypto";
import type { User } from "@prisma/client";
import type { RegisterDto } from "@dkr/shared";
import { PrismaService } from "../prisma/prisma.service";
import { UsersService } from "../users/users.service";
import type { AccessTokenPayload } from "./strategies/jwt.strategy";
import type { AuthenticatedUser } from "../common/interfaces/authenticated-user.interface";

const PASSWORD_SALT_ROUNDS = 12;
const REFRESH_TOKEN_BYTES = 48;

export interface AuthResult {
  accessToken: string;
  refreshToken: string;
  refreshTokenExpiresAt: Date;
  user: Omit<User, "passwordHash">;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  /** Returns the user if the credentials are valid and the account is active, otherwise null. */
  async validateCredentials(email: string, password: string): Promise<User | null> {
    const user = await this.usersService.findByEmail(email);
    if (!user || !user.isActive) {
      return null;
    }
    const isMatch = await bcrypt.compare(password, user.passwordHash);
    return isMatch ? user : null;
  }

  /** Issues a fresh access token + rotating opaque refresh token for the given user. */
  async issueTokens(user: User): Promise<AuthResult> {
    const payload: AccessTokenPayload = {
      sub: user.id,
      email: user.email,
      type: user.type,
      role: user.role,
      customerId: user.customerId,
    };

    const accessToken = this.jwtService.sign(payload, {
      secret: this.config.getOrThrow<string>("JWT_ACCESS_SECRET"),
      expiresIn: this.config.getOrThrow<string>("JWT_ACCESS_EXPIRES_IN") as JwtSignOptions["expiresIn"],
    });

    const rawRefreshToken = randomBytes(REFRESH_TOKEN_BYTES).toString("hex");
    const refreshTokenExpiresAt = this.computeRefreshExpiry();

    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: this.hashRefreshToken(rawRefreshToken),
        expiresAt: refreshTokenExpiresAt,
      },
    });

    return {
      accessToken,
      refreshToken: rawRefreshToken,
      refreshTokenExpiresAt,
      user: this.usersService.toSafeUser(user),
    };
  }

  /** Validates + rotates a refresh token (old one revoked, new pair issued). */
  async refresh(rawRefreshToken: string): Promise<AuthResult> {
    const tokenHash = this.hashRefreshToken(rawRefreshToken);
    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
      throw new UnauthorizedException("Invalid or expired refresh token");
    }
    if (!stored.user.isActive) {
      throw new UnauthorizedException("Account is disabled");
    }

    await this.prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    });

    return this.issueTokens(stored.user);
  }

  async logout(rawRefreshToken: string): Promise<void> {
    const tokenHash = this.hashRefreshToken(rawRefreshToken);
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async register(dto: RegisterDto, actingUser: AuthenticatedUser): Promise<Omit<User, "passwordHash">> {
    this.assertCanRegister(dto, actingUser);

    const existing = await this.usersService.findByEmail(dto.email);
    if (existing) {
      throw new ConflictException("A user with this email already exists");
    }

    if (dto.type === "CUSTOMER") {
      const customer = await this.prisma.customer.findUnique({ where: { id: dto.customerId } });
      if (!customer) {
        throw new BadRequestException("customerId does not reference an existing customer");
      }
    }

    const passwordHash = await bcrypt.hash(dto.password, PASSWORD_SALT_ROUNDS);
    const user = await this.usersService.create({
      email: dto.email,
      passwordHash,
      firstName: dto.firstName,
      lastName: dto.lastName,
      type: dto.type,
      role: dto.role,
      customerId: dto.type === "CUSTOMER" ? dto.customerId : null,
    });

    return this.usersService.toSafeUser(user);
  }

  /**
   * RBAC rules for who may provision which kind of account:
   * - SUPER_ADMIN / MANAGER may create any INTERNAL or CUSTOMER user.
   * - CUSTOMER_ADMIN may only create CUSTOMER users scoped to their own customer.
   * - Nobody else may reach this (the controller's @Roles guard is the first line of defense;
   *   this is the second, since @Roles can't express "only within your own customer").
   */
  private assertCanRegister(dto: RegisterDto, actingUser: AuthenticatedUser): void {
    if (actingUser.role === "SUPER_ADMIN" || actingUser.role === "MANAGER") {
      return;
    }
    if (
      actingUser.role === "CUSTOMER_ADMIN" &&
      dto.type === "CUSTOMER" &&
      dto.customerId === actingUser.customerId
    ) {
      return;
    }
    throw new ForbiddenException("You do not have permission to create this account");
  }

  private hashRefreshToken(rawToken: string): string {
    return createHmac("sha256", this.config.getOrThrow<string>("JWT_REFRESH_SECRET"))
      .update(rawToken)
      .digest("hex");
  }

  private computeRefreshExpiry(): Date {
    const days = this.config.get<number>("JWT_REFRESH_EXPIRES_IN_DAYS") ?? 7;
    return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  }
}
