import { z } from "zod";

export const contactDtoSchema = z.object({
  id: z.string(),
  customerId: z.string(),
  siteId: z.string().nullable(),
  firstName: z.string(),
  lastName: z.string(),
  email: z.string().email(),
  phone: z.string().nullable(),
  title: z.string().nullable(),
  userId: z.string().nullable(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});
export type ContactDto = z.infer<typeof contactDtoSchema>;
