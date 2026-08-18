import { z } from "zod";
import { createZodDto } from "nestjs-zod";
import { paginationQuerySchema } from "@dkr/shared";

export const equipmentQuerySchema = paginationQuerySchema.extend({
  customerId: z.string().optional(),
  siteId: z.string().optional(),
});

export class EquipmentQueryDto extends createZodDto(equipmentQuerySchema) {}
