import { z } from "zod";
import { USER_ROLES, USER_TYPES } from "../enums";
import { userDtoSchema } from "./user";

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});
export type LoginDto = z.infer<typeof loginSchema>;

/**
 * Creates a new user account. This endpoint is auth-gated (not public self-registration) —
 * see AuthModule for the exact role rules: SUPER_ADMIN/MANAGER can create INTERNAL users,
 * and SUPER_ADMIN/MANAGER/CUSTOMER_ADMIN can create CUSTOMER users scoped to their own customer.
 */
export const registerSchema = z
  .object({
    email: z.string().email(),
    password: z.string().min(8),
    firstName: z.string().min(1),
    lastName: z.string().min(1),
    type: z.enum(USER_TYPES),
    role: z.enum(USER_ROLES),
    customerId: z.string().optional(),
  })
  .refine((data) => data.type === "INTERNAL" || !!data.customerId, {
    message: "customerId is required when creating a CUSTOMER user",
    path: ["customerId"],
  });
export type RegisterDto = z.infer<typeof registerSchema>;

export const authTokensResponseSchema = z.object({
  accessToken: z.string(),
  user: userDtoSchema,
});
export type AuthTokensResponse = z.infer<typeof authTokensResponseSchema>;
