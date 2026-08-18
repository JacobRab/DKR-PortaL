import { PrismaClient } from "@prisma/client";
import * as bcrypt from "bcryptjs";

export const TEST_PASSWORD = "Password123!";
const SALT_ROUNDS = 4; // Low cost factor — these are throwaway test fixtures, speed matters more.

/** Deletes all rows from every table touched by e2e tests, in FK-safe order. */
export async function cleanDatabase(prisma: PrismaClient): Promise<void> {
  await prisma.refreshToken.deleteMany();
  await prisma.downloadLog.deleteMany();
  await prisma.softwareEntitlement.deleteMany();
  await prisma.softwareVersion.deleteMany();
  await prisma.softwareProduct.deleteMany();
  await prisma.attachment.deleteMany();
  await prisma.article.deleteMany();
  await prisma.kbCategory.deleteMany();
  await prisma.serviceReport.deleteMany();
  await prisma.ticketMessage.deleteMany();
  await prisma.ticket.deleteMany();
  await prisma.equipment.deleteMany();
  await prisma.contact.deleteMany();
  await prisma.site.deleteMany();
  await prisma.user.deleteMany();
  await prisma.customer.deleteMany();
}

export interface TestFixtures {
  customerA: { id: string };
  customerB: { id: string };
  superAdmin: { id: string; email: string };
  customerAAdmin: { id: string; email: string; customerId: string };
  customerBUser: { id: string; email: string; customerId: string };
  equipmentA: { id: string };
  equipmentB: { id: string };
}

/**
 * Seeds the minimum fixtures every e2e test needs: two separate tenants (customers), one
 * internal admin, one portal user per tenant, and one piece of equipment per tenant — enough to
 * exercise both RBAC and cross-tenant row-level scoping.
 */
export async function seedFixtures(prisma: PrismaClient): Promise<TestFixtures> {
  const passwordHash = await bcrypt.hash(TEST_PASSWORD, SALT_ROUNDS);

  const customerA = await prisma.customer.create({ data: { name: "Tenant A Electronics" } });
  const customerB = await prisma.customer.create({ data: { name: "Tenant B Manufacturing" } });

  const superAdmin = await prisma.user.create({
    data: {
      email: "e2e-super-admin@dkr-portal.example",
      passwordHash,
      firstName: "Super",
      lastName: "Admin",
      type: "INTERNAL",
      role: "SUPER_ADMIN",
    },
  });

  const customerAAdmin = await prisma.user.create({
    data: {
      email: "e2e-tenant-a-admin@dkr-portal.example",
      passwordHash,
      firstName: "Tenant A",
      lastName: "Admin",
      type: "CUSTOMER",
      role: "CUSTOMER_ADMIN",
      customerId: customerA.id,
    },
  });

  const customerBUser = await prisma.user.create({
    data: {
      email: "e2e-tenant-b-user@dkr-portal.example",
      passwordHash,
      firstName: "Tenant B",
      lastName: "User",
      type: "CUSTOMER",
      role: "CUSTOMER_USER",
      customerId: customerB.id,
    },
  });

  const equipmentA = await prisma.equipment.create({
    data: {
      customerId: customerA.id,
      type: "PICK_AND_PLACE",
      manufacturer: "DKR Systems",
      model: "SP-450",
      serialNumber: "E2E-A-0001",
    },
  });

  const equipmentB = await prisma.equipment.create({
    data: {
      customerId: customerB.id,
      type: "AOI",
      manufacturer: "DKR Systems",
      model: "AOI-200",
      serialNumber: "E2E-B-0001",
    },
  });

  return {
    customerA: { id: customerA.id },
    customerB: { id: customerB.id },
    superAdmin: { id: superAdmin.id, email: superAdmin.email },
    customerAAdmin: { id: customerAAdmin.id, email: customerAAdmin.email, customerId: customerA.id },
    customerBUser: { id: customerBUser.id, email: customerBUser.email, customerId: customerB.id },
    equipmentA: { id: equipmentA.id },
    equipmentB: { id: equipmentB.id },
  };
}
