import { createZodDto } from "nestjs-zod";
import { loginSchema } from "@dkr/shared";

export class LoginDto extends createZodDto(loginSchema) {}
