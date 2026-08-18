import { SetMetadata } from "@nestjs/common";
import type { UserRole } from "@dkr/shared";

export const ROLES_KEY = "roles";

/** Restricts a route to the given roles. Combine with the global JwtAuthGuard + RolesGuard. */
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
