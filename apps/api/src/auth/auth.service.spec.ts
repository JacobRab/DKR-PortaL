import { BadRequestException, ConflictException, ForbiddenException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { Test } from "@nestjs/testing";
import * as bcrypt from "bcryptjs";
import type { User } from "@prisma/client";
import type { RegisterDto } from "@dkr/shared";
import { PrismaService } from "../prisma/prisma.service";
import { UsersService } from "../users/users.service";
import { AuthService } from "./auth.service";
import type { AuthenticatedUser } from "../common/interfaces/authenticated-user.interface";

function buildUser(overrides: Partial<User> = {}): User {
  return {
    id: "user-1",
    email: "agent@dkr-portal.example",
    passwordHash: "hashed",
    firstName: "Alex",
    lastName: "Agent",
    type: "INTERNAL",
    role: "AGENT",
    isActive: true,
    customerId: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

function buildRegisterDto(overrides: Partial<RegisterDto> = {}): RegisterDto {
  return {
    email: "new-user@example.com",
    password: "Password123!",
    firstName: "New",
    lastName: "User",
    type: "INTERNAL",
    role: "AGENT",
    ...overrides,
  } as RegisterDto;
}

function buildActingUser(overrides: Partial<AuthenticatedUser> = {}): AuthenticatedUser {
  return {
    id: "acting-user-1",
    email: "actor@dkr-portal.example",
    type: "INTERNAL",
    role: "SUPER_ADMIN",
    customerId: null,
    ...overrides,
  };
}

describe("AuthService", () => {
  let service: AuthService;
  let usersService: { findByEmail: jest.Mock; create: jest.Mock; toSafeUser: jest.Mock };
  let prisma: { customer: { findUnique: jest.Mock }; refreshToken: Record<string, jest.Mock> };

  const CONFIG_VALUES: Record<string, string | number> = {
    JWT_ACCESS_SECRET: "test-access-secret-at-least-16-chars",
    JWT_ACCESS_EXPIRES_IN: "15m",
    JWT_REFRESH_SECRET: "test-refresh-secret-at-least-16-chars",
    JWT_REFRESH_EXPIRES_IN_DAYS: 7,
  };

  beforeEach(async () => {
    usersService = {
      findByEmail: jest.fn(),
      create: jest.fn(),
      toSafeUser: jest.fn((user: User) => {
        const { passwordHash: _passwordHash, ...safe } = user;
        return safe;
      }),
    };

    prisma = {
      customer: { findUnique: jest.fn() },
      refreshToken: {
        create: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
      },
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: UsersService, useValue: usersService },
        { provide: JwtService, useValue: { sign: jest.fn(() => "signed.jwt.token") } },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string) => CONFIG_VALUES[key]),
            getOrThrow: jest.fn((key: string) => {
              const value = CONFIG_VALUES[key];
              if (value === undefined) {
                throw new Error(`Missing config value: ${key}`);
              }
              return value;
            }),
          },
        },
      ],
    }).compile();

    service = moduleRef.get(AuthService);
  });

  describe("validateCredentials", () => {
    it("returns null when no user exists with that email", async () => {
      usersService.findByEmail.mockResolvedValue(null);
      const result = await service.validateCredentials("nobody@example.com", "whatever");
      expect(result).toBeNull();
    });

    it("returns null when the user is inactive", async () => {
      usersService.findByEmail.mockResolvedValue(buildUser({ isActive: false }));
      const result = await service.validateCredentials("agent@dkr-portal.example", "whatever");
      expect(result).toBeNull();
    });

    it("returns null when the password does not match", async () => {
      const hash = await bcrypt.hash("correct-password", 4);
      usersService.findByEmail.mockResolvedValue(buildUser({ passwordHash: hash }));
      const result = await service.validateCredentials("agent@dkr-portal.example", "wrong-password");
      expect(result).toBeNull();
    });

    it("returns the user when the password matches", async () => {
      const hash = await bcrypt.hash("correct-password", 4);
      const user = buildUser({ passwordHash: hash });
      usersService.findByEmail.mockResolvedValue(user);
      const result = await service.validateCredentials("agent@dkr-portal.example", "correct-password");
      expect(result).toEqual(user);
    });
  });

  describe("issueTokens", () => {
    it("creates a refresh token record and returns an access token + safe user", async () => {
      const user = buildUser();
      prisma.refreshToken.create.mockResolvedValue({});

      const result = await service.issueTokens(user);

      expect(result.accessToken).toBe("signed.jwt.token");
      expect(result.refreshToken).toEqual(expect.any(String));
      expect(result.refreshToken.length).toBeGreaterThan(0);
      expect(result.user).not.toHaveProperty("passwordHash");
      expect(prisma.refreshToken.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ userId: user.id }),
        }),
      );
    });
  });

  describe("register / assertCanRegister RBAC", () => {
    beforeEach(() => {
      usersService.findByEmail.mockResolvedValue(null);
      usersService.create.mockImplementation((data) => Promise.resolve(buildUser(data)));
    });

    it("allows SUPER_ADMIN to create an INTERNAL user", async () => {
      const dto = buildRegisterDto({ type: "INTERNAL", role: "AGENT" });
      const actingUser = buildActingUser({ role: "SUPER_ADMIN" });
      await expect(service.register(dto, actingUser)).resolves.toMatchObject({ email: dto.email });
    });

    it("allows MANAGER to create a CUSTOMER user for any customer", async () => {
      prisma.customer.findUnique.mockResolvedValue({ id: "customer-x" });
      const dto = buildRegisterDto({ type: "CUSTOMER", role: "CUSTOMER_USER", customerId: "customer-x" });
      const actingUser = buildActingUser({ role: "MANAGER" });
      await expect(service.register(dto, actingUser)).resolves.toMatchObject({ email: dto.email });
    });

    it("forbids a CUSTOMER_ADMIN from creating an INTERNAL user", async () => {
      const dto = buildRegisterDto({ type: "INTERNAL", role: "SUPER_ADMIN" });
      const actingUser = buildActingUser({ role: "CUSTOMER_ADMIN", customerId: "customer-a" });
      await expect(service.register(dto, actingUser)).rejects.toBeInstanceOf(ForbiddenException);
    });

    it("forbids a CUSTOMER_ADMIN from creating a CUSTOMER user under a different tenant", async () => {
      const dto = buildRegisterDto({
        type: "CUSTOMER",
        role: "CUSTOMER_USER",
        customerId: "customer-b",
      });
      const actingUser = buildActingUser({ role: "CUSTOMER_ADMIN", customerId: "customer-a" });
      await expect(service.register(dto, actingUser)).rejects.toBeInstanceOf(ForbiddenException);
    });

    it("allows a CUSTOMER_ADMIN to create a CUSTOMER user under their own tenant", async () => {
      prisma.customer.findUnique.mockResolvedValue({ id: "customer-a" });
      const dto = buildRegisterDto({
        type: "CUSTOMER",
        role: "CUSTOMER_USER",
        customerId: "customer-a",
      });
      const actingUser = buildActingUser({ role: "CUSTOMER_ADMIN", customerId: "customer-a" });
      await expect(service.register(dto, actingUser)).resolves.toMatchObject({ email: dto.email });
    });

    it("forbids an AGENT from creating any account", async () => {
      const dto = buildRegisterDto({ type: "INTERNAL", role: "AGENT" });
      const actingUser = buildActingUser({ role: "AGENT" });
      await expect(service.register(dto, actingUser)).rejects.toBeInstanceOf(ForbiddenException);
    });

    it("throws ConflictException when the email is already taken", async () => {
      usersService.findByEmail.mockResolvedValue(buildUser());
      const dto = buildRegisterDto();
      const actingUser = buildActingUser({ role: "SUPER_ADMIN" });
      await expect(service.register(dto, actingUser)).rejects.toBeInstanceOf(ConflictException);
    });

    it("throws BadRequestException when customerId does not reference an existing customer", async () => {
      prisma.customer.findUnique.mockResolvedValue(null);
      const dto = buildRegisterDto({
        type: "CUSTOMER",
        role: "CUSTOMER_USER",
        customerId: "does-not-exist",
      });
      const actingUser = buildActingUser({ role: "SUPER_ADMIN" });
      await expect(service.register(dto, actingUser)).rejects.toBeInstanceOf(BadRequestException);
    });
  });
});
