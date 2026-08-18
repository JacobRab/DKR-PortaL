import { UserRole, UserType } from "@dkr/shared";

/** Shape attached to `request.user` once the JWT auth guard runs (see JwtStrategy.validate). */
export interface AuthenticatedUser {
  id: string;
  email: string;
  type: UserType;
  role: UserRole;
  /** Set only for CUSTOMER-type users — the tenant this user is scoped to. */
  customerId: string | null;
}
