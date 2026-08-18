import { PrismaClient } from "@prisma/client";
import * as bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const DEMO_PASSWORD = "Password123!";
const SALT_ROUNDS = 12;

async function main(): Promise<void> {
  console.log("Seeding database...");

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, SALT_ROUNDS);

  // --- Internal staff -------------------------------------------------------------------
  const superAdmin = await prisma.user.upsert({
    where: { email: "admin@dkr-portal.example" },
    update: {},
    create: {
      email: "admin@dkr-portal.example",
      passwordHash,
      firstName: "Sam",
      lastName: "Admin",
      type: "INTERNAL",
      role: "SUPER_ADMIN",
    },
  });

  const manager = await prisma.user.upsert({
    where: { email: "manager@dkr-portal.example" },
    update: {},
    create: {
      email: "manager@dkr-portal.example",
      passwordHash,
      firstName: "Morgan",
      lastName: "Manager",
      type: "INTERNAL",
      role: "MANAGER",
    },
  });

  const agent = await prisma.user.upsert({
    where: { email: "agent@dkr-portal.example" },
    update: {},
    create: {
      email: "agent@dkr-portal.example",
      passwordHash,
      firstName: "Alex",
      lastName: "Agent",
      type: "INTERNAL",
      role: "AGENT",
    },
  });

  // --- Customer 1: Acme Electronics ------------------------------------------------------
  const acme = await prisma.customer.upsert({
    where: { id: "demo-customer-acme" },
    update: {},
    create: {
      id: "demo-customer-acme",
      name: "Acme Electronics",
      notes: "Demo customer seeded for local development.",
    },
  });

  const acmeSite = await prisma.site.upsert({
    where: { id: "demo-site-acme-main" },
    update: {},
    create: {
      id: "demo-site-acme-main",
      customerId: acme.id,
      name: "Acme Main Plant",
      address: "100 Circuit Way, Austin, TX",
      timezone: "America/Chicago",
    },
  });

  const acmeAdminUser = await prisma.user.upsert({
    where: { email: "portal-admin@acme.example" },
    update: {},
    create: {
      email: "portal-admin@acme.example",
      passwordHash,
      firstName: "Priya",
      lastName: "Patel",
      type: "CUSTOMER",
      role: "CUSTOMER_ADMIN",
      customerId: acme.id,
    },
  });

  await prisma.contact.upsert({
    where: { customerId_email: { customerId: acme.id, email: "portal-admin@acme.example" } },
    update: {},
    create: {
      customerId: acme.id,
      siteId: acmeSite.id,
      firstName: "Priya",
      lastName: "Patel",
      email: "portal-admin@acme.example",
      title: "Plant Manager",
      userId: acmeAdminUser.id,
    },
  });

  await prisma.contact.upsert({
    where: { customerId_email: { customerId: acme.id, email: "tech@acme.example" } },
    update: {},
    create: {
      customerId: acme.id,
      siteId: acmeSite.id,
      firstName: "Tom",
      lastName: "Nguyen",
      email: "tech@acme.example",
      title: "Line Technician",
    },
  });

  await prisma.equipment.upsert({
    where: { customerId_serialNumber: { customerId: acme.id, serialNumber: "SP450-0001" } },
    update: {},
    create: {
      customerId: acme.id,
      siteId: acmeSite.id,
      type: "PICK_AND_PLACE",
      manufacturer: "DKR Systems",
      model: "SP-450",
      serialNumber: "SP450-0001",
      installDate: new Date("2022-03-15"),
      warrantyExpiry: new Date("2027-03-15"),
      currentSoftwareVersion: "4.2.1",
    },
  });

  await prisma.equipment.upsert({
    where: { customerId_serialNumber: { customerId: acme.id, serialNumber: "RO900-0007" } },
    update: {},
    create: {
      customerId: acme.id,
      siteId: acmeSite.id,
      type: "REFLOW_OVEN",
      manufacturer: "DKR Systems",
      model: "RO-900",
      serialNumber: "RO900-0007",
      installDate: new Date("2021-11-01"),
      warrantyExpiry: new Date("2026-11-01"),
      currentSoftwareVersion: "2.0.5",
    },
  });

  // --- Customer 2: Contoso Manufacturing --------------------------------------------------
  const contoso = await prisma.customer.upsert({
    where: { id: "demo-customer-contoso" },
    update: {},
    create: {
      id: "demo-customer-contoso",
      name: "Contoso Manufacturing",
      notes: "Demo customer seeded for local development.",
    },
  });

  const contosoSite = await prisma.site.upsert({
    where: { id: "demo-site-contoso-main" },
    update: {},
    create: {
      id: "demo-site-contoso-main",
      customerId: contoso.id,
      name: "Contoso Fab 2",
      address: "42 Industrial Pkwy, Columbus, OH",
      timezone: "America/New_York",
    },
  });

  const contosoUser = await prisma.user.upsert({
    where: { email: "portal-user@contoso.example" },
    update: {},
    create: {
      email: "portal-user@contoso.example",
      passwordHash,
      firstName: "Chris",
      lastName: "Lee",
      type: "CUSTOMER",
      role: "CUSTOMER_USER",
      customerId: contoso.id,
    },
  });

  await prisma.contact.upsert({
    where: { customerId_email: { customerId: contoso.id, email: "portal-user@contoso.example" } },
    update: {},
    create: {
      customerId: contoso.id,
      siteId: contosoSite.id,
      firstName: "Chris",
      lastName: "Lee",
      email: "portal-user@contoso.example",
      title: "Process Engineer",
      userId: contosoUser.id,
    },
  });

  await prisma.equipment.upsert({
    where: { customerId_serialNumber: { customerId: contoso.id, serialNumber: "AOI200-0012" } },
    update: {},
    create: {
      customerId: contoso.id,
      siteId: contosoSite.id,
      type: "AOI",
      manufacturer: "DKR Systems",
      model: "AOI-200",
      serialNumber: "AOI200-0012",
      installDate: new Date("2023-06-20"),
      warrantyExpiry: new Date("2028-06-20"),
      currentSoftwareVersion: "1.8.0",
    },
  });

  console.log("\nSeed complete. Demo accounts (all share the same password):\n");
  console.table([
    { role: "SUPER_ADMIN (internal)", email: superAdmin.email, password: DEMO_PASSWORD },
    { role: "MANAGER (internal)", email: manager.email, password: DEMO_PASSWORD },
    { role: "AGENT (internal)", email: agent.email, password: DEMO_PASSWORD },
    { role: "CUSTOMER_ADMIN (Acme Electronics)", email: acmeAdminUser.email, password: DEMO_PASSWORD },
    { role: "CUSTOMER_USER (Contoso Manufacturing)", email: contosoUser.email, password: DEMO_PASSWORD },
  ]);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => {
    void prisma.$disconnect();
  });
