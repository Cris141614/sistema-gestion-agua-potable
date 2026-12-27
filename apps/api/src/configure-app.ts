import { type INestApplication, StandardSchemaValidationPipe } from "@nestjs/common";
import helmet from "helmet";
import { env } from "./env.js";

export function configureApp(app: INestApplication) {
  app.use(helmet());
  app.enableCors({ origin: env.CORS_ORIGIN });
  app.useGlobalPipes(new StandardSchemaValidationPipe());
  app.enableShutdownHooks();
}
