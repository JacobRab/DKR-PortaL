import { z } from "zod";
import { EQUIPMENT_TYPES } from "../enums";

export const equipmentDtoSchema = z.object({
  id: z.string(),
  customerId: z.string(),
  siteId: z.string().nullable(),
  type: z.enum(EQUIPMENT_TYPES),
  manufacturer: z.string(),
  model: z.string(),
  serialNumber: z.string(),
  installDate: z.coerce.date().nullable(),
  warrantyExpiry: z.coerce.date().nullable(),
  currentSoftwareVersion: z.string().nullable(),
  notes: z.string().nullable(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});
export type EquipmentDto = z.infer<typeof equipmentDtoSchema>;
