import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { APP_FILTER, APP_GUARD, APP_PIPE } from "@nestjs/core";
import { ZodValidationPipe } from "nestjs-zod";
import { AuthModule } from "./auth/auth.module";
import { AllExceptionsFilter } from "./common/filters/all-exceptions.filter";
import { JwtAuthGuard } from "./common/guards";
import { validateEnv } from "./config/env.validation";
import { CustomersModule } from "./customers/customers.module";
import { EquipmentModule } from "./equipment/equipment.module";
import { HealthModule } from "./health/health.module";
import { PrismaModule } from "./prisma/prisma.module";
import { QueueModule } from "./queue/queue.module";
import { StorageModule } from "./storage/storage.module";
import { UsersModule } from "./users/users.module";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnv,
    }),
    PrismaModule,
    QueueModule,
    StorageModule,
    HealthModule,
    UsersModule,
    AuthModule,
    CustomersModule,
    EquipmentModule,
  ],
  providers: [
    // Request validation for every @Body()/@Query()/@Param() typed with a nestjs-zod DTO.
    { provide: APP_PIPE, useClass: ZodValidationPipe },
    // Secure-by-default: every route requires a valid access token unless marked @Public().
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
  ],
})
export class AppModule {}
