import { z } from "zod";

export const customerDtoSchema = z.object({
  id: z.string(),
  name: z.string(),
  notes: z.string().nullable(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});
export type CustomerDto = z.infer<typeof customerDtoSchema>;

export const createCustomerSchema = z.object({
  name: z.string().min(1),
  notes: z.string().optional(),
});
export type CreateCustomerDto = z.infer<typeof createCustomerSchema>;
