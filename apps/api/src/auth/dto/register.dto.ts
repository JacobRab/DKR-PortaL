import { createZodDto } from "nestjs-zod";
import { registerSchema } from "@dkr/shared";

export class RegisterDto extends createZodDto(registerSchema) {}
