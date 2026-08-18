import { ExecutionContext, ForbiddenException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { AuthenticatedUser } from "../interfaces/authenticated-user.interface";
import { RolesGuard } from "./roles.guard";

function buildContext(user: AuthenticatedUser | undefined): ExecutionContext {
  return {
    getHandler: () => ({}),
    getClass: () => ({}),
    switchToHttp: () => ({
      getRequest: () => ({ user }),
    }),
  } as unknown as ExecutionContext;
}

describe("RolesGuard", () => {
  let reflector: { getAllAndOverride: jest.Mock };
  let guard: RolesGuard;

  beforeEach(() => {
    reflector = { getAllAndOverride: jest.fn() };
    guard = new RolesGuard(reflector as unknown as Reflector);
  });

  it("allows the request through when no roles are declared on the route", () => {
    reflector.getAllAndOverride.mockReturnValue(undefined);
    const context = buildContext({
      id: "u1",
      email: "a@example.com",
      type: "INTERNAL",
      role: "AGENT",
      customerId: null,
    });
    expect(guard.canActivate(context)).toBe(true);
  });

  it("allows the request through when the user's role is in the required list", () => {
    reflector.getAllAndOverride.mockReturnValue(["SUPER_ADMIN", "MANAGER"]);
    const context = buildContext({
      id: "u1",
      email: "a@example.com",
      type: "INTERNAL",
      role: "MANAGER",
      customerId: null,
    });
    expect(guard.canActivate(context)).toBe(true);
  });

  it("throws ForbiddenException when the user's role is not in the required list", () => {
    reflector.getAllAndOverride.mockReturnValue(["SUPER_ADMIN", "MANAGER"]);
    const context = buildContext({
      id: "u1",
      email: "a@example.com",
      type: "INTERNAL",
      role: "AGENT",
      customerId: null,
    });
    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });

  it("throws ForbiddenException when there is no authenticated user at all", () => {
    reflector.getAllAndOverride.mockReturnValue(["SUPER_ADMIN"]);
    const context = buildContext(undefined);
    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });
});
