import { NestFactory } from "@nestjs/core";
import { AppModule } from "@/app.module.js";
import { RequestMethod, ValidationPipe } from "@nestjs/common";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { HttpExceptionFilter } from "@/common/http-exception.filter.js";
import { AppLogger } from "@/common/logger/app-logger.service.js";
import { httpLogger, setLogLevel } from "@/common/logger/logger.js";
import { NestExpressApplication } from "@nestjs/platform-express";

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
  });

  const isProduction = process.env.NODE_ENV === "production";
  const corsOrigins = process.env.CORS_ORIGIN?.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
  if (corsOrigins?.length) {
    app.enableCors({ origin: corsOrigins, credentials: true });
  } else if (!isProduction) {
    // Native mobile clients do not send an Origin, so this only relaxes browsers
    // (the admin app) during local development.
    app.enableCors({ origin: true, credentials: true });
  }

  if (process.env.TRUST_PROXY) {
    app.set("trust proxy", Number(process.env.TRUST_PROXY) || 1);
  }

  app.setGlobalPrefix("v1", {
    exclude: [
      { path: "health", method: RequestMethod.GET },
      // The empty controller path otherwise resolves to `/v1`, leaving `GET /`
      // a 404 even though the docs treat it as the health alias.
      { path: "/", method: RequestMethod.GET },
    ],
  });

  app.useSecurityHeaders();

  app.useBodyParser("json", { limit: "1mb" });

  app.useLogger(new AppLogger());
  app.use(httpLogger);

  if (process.env.LOG_LEVEL) {
    setLogLevel(process.env.LOG_LEVEL);
  }

  app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }));
  app.useGlobalFilters(new HttpExceptionFilter());

  const config = new DocumentBuilder()
    .setTitle("Pyin Nyar API")
    .setDescription(
      "Pyin Nyar API is a RESTful API built with NestJS and Prisma, designed to provide backend services for the Pyin Nyar application",
    )
    .setVersion("1.0")
    .addTag("AI Tutor")
    .build();
  const documentFactory = () => SwaggerModule.createDocument(app, config);
  SwaggerModule.setup("api", app, documentFactory);

  app.enableShutdownHooks();

  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
