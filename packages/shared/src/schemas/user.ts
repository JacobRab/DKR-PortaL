import { z } from "zod";
import { USER_ROLES, USER_TYPES } from "../enums";

export const userDtoSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  firstName: z.string(),
  lastName: z.string(),
  type: z.enum(USER_TYPES),
  role: z.enum(USER_ROLES),
  isActive: z.boolean(),
  customerId: z.string().nullable(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});
export type UserDto = z.infer<typeof userDtoSchema>;
