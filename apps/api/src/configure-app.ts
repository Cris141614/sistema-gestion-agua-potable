import type { INestApplication } from "@nestjs/common";
import helmet from "helmet";
import { env } from "./env.js";

export function configureApp(app: INestApplication) {
  app.use(helmet());
  app.enableCors({ origin: env.CORS_ORIGIN });
  app.enableShutdownHooks();
}
