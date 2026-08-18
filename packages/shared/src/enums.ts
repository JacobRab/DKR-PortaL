/**
 * Enum-like string union types shared across the whole system.
 *
 * These are defined as `as const` string tuples (not TypeScript `enum`s) so they can be fed
 * directly into `z.enum(...)`. The string values MUST stay in sync with the enums declared in
 * `apps/api/prisma/schema.prisma` — Prisma is the source of truth for persistence, this file is
 * the source of truth for the API/UI contract layer. They are duplicated deliberately (see
 * README) rather than codegen'd from Prisma, to keep this package free of a Prisma dependency.
 */

export const USER_TYPES = ["INTERNAL", "CUSTOMER"] as const;
export type UserType = (typeof USER_TYPES)[number];

export const USER_ROLES = [
  "SUPER_ADMIN",
  "MANAGER",
  "AGENT",
  "CUSTOMER_ADMIN",
  "CUSTOMER_USER",
] as const;
export type UserRole = (typeof USER_ROLES)[number];

/** Roles that belong to internal staff (type = INTERNAL). */
export const INTERNAL_ROLES: readonly UserRole[] = ["SUPER_ADMIN", "MANAGER", "AGENT"];
/** Roles that belong to customer portal users (type = CUSTOMER). */
export const CUSTOMER_ROLES: readonly UserRole[] = ["CUSTOMER_ADMIN", "CUSTOMER_USER"];

export const TICKET_STATUSES = ["NEW", "OPEN", "PENDING_CUSTOMER", "RESOLVED", "CLOSED"] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];

export const TICKET_PRIORITIES = ["LOW", "MEDIUM", "HIGH", "URGENT"] as const;
export type TicketPriority = (typeof TICKET_PRIORITIES)[number];

export const TICKET_CHANNELS = ["EMAIL", "PORTAL", "PHONE", "MANUAL"] as const;
export type TicketChannel = (typeof TICKET_CHANNELS)[number];

export const EQUIPMENT_TYPES = [
  "PICK_AND_PLACE",
  "REFLOW_OVEN",
  "AOI",
  "SPI",
  "WAVE_SOLDER",
  "OTHER",
] as const;
export type EquipmentType = (typeof EQUIPMENT_TYPES)[number];

/** Shared by KB Articles and Software Versions. */
export const VISIBILITIES = ["INTERNAL_ONLY", "PUBLIC_TO_CUSTOMERS"] as const;
export type Visibility = (typeof VISIBILITIES)[number];

export function isInternalRole(role: UserRole): boolean {
  return INTERNAL_ROLES.includes(role);
}

export function isCustomerRole(role: UserRole): boolean {
  return CUSTOMER_ROLES.includes(role);
}
