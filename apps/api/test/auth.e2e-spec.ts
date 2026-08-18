import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import { PrismaClient } from "@prisma/client";
import { cleanDatabase, seedFixtures, TEST_PASSWORD, type TestFixtures } from "./utils/fixtures";
import { createTestApp } from "./utils/test-app";

describe("Auth + row-level tenant scoping (e2e)", () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  let fixtures: TestFixtures;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = new PrismaClient();
  });

  afterAll(async () => {
    await prisma.$disconnect();
    await app.close();
  });

  beforeEach(async () => {
    await cleanDatabase(prisma);
    fixtures = await seedFixtures(prisma);
  });

  const http = () => request(app.getHttpServer());

  async function loginAs(email: string) {
    const response = await http().post("/api/auth/login").send({ email, password: TEST_PASSWORD });
    expect(response.status).toBe(200);
    const refreshCookie = response.headers["set-cookie"][0] as string;
    return { accessToken: response.body.accessToken as string, refreshCookie };
  }

  describe("login / me / refresh / logout", () => {
    it("rejects an unknown email", async () => {
      const response = await http()
        .post("/api/auth/login")
        .send({ email: "nobody@example.com", password: TEST_PASSWORD });
      expect(response.status).toBe(401);
    });

    it("rejects a wrong password", async () => {
      const response = await http()
        .post("/api/auth/login")
        .send({ email: fixtures.superAdmin.email, password: "totallyWrongPassword" });
      expect(response.status).toBe(401);
    });

    it("logs in with valid credentials and sets an httpOnly refresh cookie", async () => {
      const response = await http()
        .post("/api/auth/login")
        .send({ email: fixtures.superAdmin.email, password: TEST_PASSWORD });

      expect(response.status).toBe(200);
      expect(response.body.accessToken).toEqual(expect.any(String));
      expect(response.body.user.email).toBe(fixtures.superAdmin.email);
      expect(response.body.user.passwordHash).toBeUndefined();

      const setCookie = response.headers["set-cookie"][0] as string;
      expect(setCookie).toContain("refreshToken=");
      expect(setCookie).toContain("HttpOnly");
    });

    it("rejects requests to protected routes without a token", async () => {
      const response = await http().get("/api/auth/me");
      expect(response.status).toBe(401);
    });

    it("returns the current user's profile for a valid access token", async () => {
      const { accessToken } = await loginAs(fixtures.superAdmin.email);
      const response = await http().get("/api/auth/me").set("Authorization", `Bearer ${accessToken}`);
      expect(response.status).toBe(200);
      expect(response.body.email).toBe(fixtures.superAdmin.email);
    });

    it("rotates the refresh token: old cookie stops working after a refresh", async () => {
      const { refreshCookie } = await loginAs(fixtures.superAdmin.email);

      const firstRefresh = await http().post("/api/auth/refresh").set("Cookie", refreshCookie);
      expect(firstRefresh.status).toBe(200);

      // The original refresh token was revoked when it was exchanged above.
      const reuseOldToken = await http().post("/api/auth/refresh").set("Cookie", refreshCookie);
      expect(reuseOldToken.status).toBe(401);
    });

    it("revokes the refresh token on logout", async () => {
      const { accessToken, refreshCookie } = await loginAs(fixtures.superAdmin.email);

      const logoutResponse = await http()
        .post("/api/auth/logout")
        .set("Authorization", `Bearer ${accessToken}`)
        .set("Cookie", refreshCookie);
      expect(logoutResponse.status).toBe(204);

      const refreshAfterLogout = await http().post("/api/auth/refresh").set("Cookie", refreshCookie);
      expect(refreshAfterLogout.status).toBe(401);
    });
  });

  describe("row-level tenant scoping — customers", () => {
    it("SUPER_ADMIN sees every customer", async () => {
      const { accessToken } = await loginAs(fixtures.superAdmin.email);
      const response = await http()
        .get("/api/customers")
        .set("Authorization", `Bearer ${accessToken}`);

      expect(response.status).toBe(200);
      expect(response.body.total).toBe(2);
      const ids = response.body.items.map((c: { id: string }) => c.id);
      expect(ids).toEqual(expect.arrayContaining([fixtures.customerA.id, fixtures.customerB.id]));
    });

    it("a CUSTOMER user only ever sees their own customer", async () => {
      const { accessToken } = await loginAs(fixtures.customerAAdmin.email);
      const response = await http()
        .get("/api/customers")
        .set("Authorization", `Bearer ${accessToken}`);

      expect(response.status).toBe(200);
      expect(response.body.total).toBe(1);
      expect(response.body.items[0].id).toBe(fixtures.customerA.id);
    });

    it("returns 404 (not 403) when a CUSTOMER user requests a different tenant's customer record", async () => {
      const { accessToken } = await loginAs(fixtures.customerAAdmin.email);
      const response = await http()
        .get(`/api/customers/${fixtures.customerB.id}`)
        .set("Authorization", `Bearer ${accessToken}`);

      expect(response.status).toBe(404);
    });

    it("allows a CUSTOMER user to fetch their own customer record by id", async () => {
      const { accessToken } = await loginAs(fixtures.customerAAdmin.email);
      const response = await http()
        .get(`/api/customers/${fixtures.customerA.id}`)
        .set("Authorization", `Bearer ${accessToken}`);

      expect(response.status).toBe(200);
      expect(response.body.id).toBe(fixtures.customerA.id);
    });
  });

  describe("row-level tenant scoping — equipment", () => {
    it("a CUSTOMER user only ever sees their own tenant's equipment, even when a different customerId filter is supplied", async () => {
      const { accessToken } = await loginAs(fixtures.customerAAdmin.email);
      const response = await http()
        .get(`/api/equipment?customerId=${fixtures.customerB.id}`)
        .set("Authorization", `Bearer ${accessToken}`);

      expect(response.status).toBe(200);
      expect(response.body.total).toBe(1);
      expect(response.body.items[0].id).toBe(fixtures.equipmentA.id);
    });

    it("returns 404 (not 403) when a CUSTOMER user requests another tenant's equipment by id", async () => {
      const { accessToken } = await loginAs(fixtures.customerAAdmin.email);
      const response = await http()
        .get(`/api/equipment/${fixtures.equipmentB.id}`)
        .set("Authorization", `Bearer ${accessToken}`);

      expect(response.status).toBe(404);
    });

    it("SUPER_ADMIN can filter equipment by any customerId", async () => {
      const { accessToken } = await loginAs(fixtures.superAdmin.email);
      const response = await http()
        .get(`/api/equipment?customerId=${fixtures.customerB.id}`)
        .set("Authorization", `Bearer ${accessToken}`);

      expect(response.status).toBe(200);
      expect(response.body.total).toBe(1);
      expect(response.body.items[0].id).toBe(fixtures.equipmentB.id);
    });
  });

  describe("register RBAC", () => {
    it("rejects an unauthenticated register request", async () => {
      const response = await http().post("/api/auth/register").send({
        email: "new@example.com",
        password: TEST_PASSWORD,
        firstName: "New",
        lastName: "Person",
        type: "INTERNAL",
        role: "AGENT",
      });
      expect(response.status).toBe(401);
    });

    it("allows SUPER_ADMIN to create a new INTERNAL user", async () => {
      const { accessToken } = await loginAs(fixtures.superAdmin.email);
      const response = await http()
        .post("/api/auth/register")
        .set("Authorization", `Bearer ${accessToken}`)
        .send({
          email: "new-agent@example.com",
          password: TEST_PASSWORD,
          firstName: "New",
          lastName: "Agent",
          type: "INTERNAL",
          role: "AGENT",
        });
      expect(response.status).toBe(201);
      expect(response.body.email).toBe("new-agent@example.com");
    });

    it("forbids a CUSTOMER_ADMIN from creating an INTERNAL user", async () => {
      const { accessToken } = await loginAs(fixtures.customerAAdmin.email);
      const response = await http()
        .post("/api/auth/register")
        .set("Authorization", `Bearer ${accessToken}`)
        .send({
          email: "sneaky-admin@example.com",
          password: TEST_PASSWORD,
          firstName: "Sneaky",
          lastName: "Admin",
          type: "INTERNAL",
          role: "SUPER_ADMIN",
        });
      expect(response.status).toBe(403);
    });

    it("forbids a CUSTOMER_ADMIN from creating a CUSTOMER user under a different tenant", async () => {
      const { accessToken } = await loginAs(fixtures.customerAAdmin.email);
      const response = await http()
        .post("/api/auth/register")
        .set("Authorization", `Bearer ${accessToken}`)
        .send({
          email: "cross-tenant@example.com",
          password: TEST_PASSWORD,
          firstName: "Cross",
          lastName: "Tenant",
          type: "CUSTOMER",
          role: "CUSTOMER_USER",
          customerId: fixtures.customerB.id,
        });
      expect(response.status).toBe(403);
    });

    it("allows a CUSTOMER_ADMIN to create a CUSTOMER user under their own tenant", async () => {
      const { accessToken } = await loginAs(fixtures.customerAAdmin.email);
      const response = await http()
        .post("/api/auth/register")
        .set("Authorization", `Bearer ${accessToken}`)
        .send({
          email: "new-teammate@example.com",
          password: TEST_PASSWORD,
          firstName: "New",
          lastName: "Teammate",
          type: "CUSTOMER",
          role: "CUSTOMER_USER",
          customerId: fixtures.customerA.id,
        });
      expect(response.status).toBe(201);
      expect(response.body.customerId).toBe(fixtures.customerA.id);
    });
  });
});
