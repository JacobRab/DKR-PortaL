import { describe, expect, it } from "vitest";
import { isCustomerRole, isInternalRole } from "../enums";
import { loginSchema, registerSchema } from "./auth";

describe("loginSchema", () => {
  it("accepts a valid email/password payload", () => {
    const result = loginSchema.safeParse({ email: "agent@dkr.example", password: "Password123!" });
    expect(result.success).toBe(true);
  });

  it("rejects an invalid email", () => {
    const result = loginSchema.safeParse({ email: "not-an-email", password: "Password123!" });
    expect(result.success).toBe(false);
  });

  it("rejects a too-short password", () => {
    const result = loginSchema.safeParse({ email: "agent@dkr.example", password: "short" });
    expect(result.success).toBe(false);
  });
});

describe("registerSchema", () => {
  it("requires customerId when type is CUSTOMER", () => {
    const result = registerSchema.safeParse({
      email: "contact@acme.example",
      password: "Password123!",
      firstName: "Jane",
      lastName: "Doe",
      type: "CUSTOMER",
      role: "CUSTOMER_USER",
    });
    expect(result.success).toBe(false);
  });

  it("allows an INTERNAL user without customerId", () => {
    const result = registerSchema.safeParse({
      email: "agent@dkr.example",
      password: "Password123!",
      firstName: "Alex",
      lastName: "Agent",
      type: "INTERNAL",
      role: "AGENT",
    });
    expect(result.success).toBe(true);
  });
});

describe("role helpers", () => {
  it("classifies internal vs customer roles", () => {
    expect(isInternalRole("SUPER_ADMIN")).toBe(true);
    expect(isInternalRole("CUSTOMER_ADMIN")).toBe(false);
    expect(isCustomerRole("CUSTOMER_USER")).toBe(true);
    expect(isCustomerRole("AGENT")).toBe(false);
  });
});
