import { z } from "zod";

export const siteDtoSchema = z.object({
  id: z.string(),
  customerId: z.string(),
  name: z.string(),
  address: z.string().nullable(),
  timezone: z.string().nullable(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});
export type SiteDto = z.infer<typeof siteDtoSchema>;
