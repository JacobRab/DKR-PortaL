import { Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import cookieParser from "cookie-parser";
import { cleanupOpenApiDoc } from "nestjs-zod";
import { AppModule } from "./app.module";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  app.use(cookieParser());
  app.setGlobalPrefix("api");
  app.enableCors({
    origin: config.get<string>("CORS_ORIGIN"),
    credentials: true,
  });

  const swaggerConfig = new DocumentBuilder()
    .setTitle("DKR-PortaL API")
    .setDescription("Helpdesk CRM, Knowledge Base, and Software/Firmware Repository API")
    .setVersion("0.0.0")
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup("docs", app, cleanupOpenApiDoc(document));

  const port = config.get<number>("PORT") ?? 3000;
  await app.listen(port);
  Logger.log(`API listening on http://localhost:${port}/api (docs at /docs)`, "Bootstrap");
}

bootstrap().catch((error: unknown) => {
  Logger.error("Failed to start application", error instanceof Error ? error.stack : String(error));
  process.exit(1);
});
