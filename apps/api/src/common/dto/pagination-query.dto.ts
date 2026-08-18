import { createZodDto } from "nestjs-zod";
import { paginationQuerySchema } from "@dkr/shared";

export class PaginationQueryDto extends createZodDto(paginationQuerySchema) {}
