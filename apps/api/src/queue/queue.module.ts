import { Module } from "@nestjs/common";
import { BullModule } from "@nestjs/bullmq";
import { ConfigModule, ConfigService } from "@nestjs/config";

/**
 * Wires the shared BullMQ/Redis connection used by future job queues (email polling, PDF
 * generation, notification sending, SLA checks — Phase 1/2/5/6). No queues are registered yet;
 * feature modules register their own via `BullModule.registerQueue({ name: '...' })`.
 */
@Module({
  imports: [
    BullModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        connection: {
          host: config.get<string>("REDIS_HOST"),
          port: config.get<number>("REDIS_PORT"),
          password: config.get<string>("REDIS_PASSWORD") || undefined,
        },
      }),
    }),
  ],
  exports: [BullModule],
})
export class QueueModule {}
