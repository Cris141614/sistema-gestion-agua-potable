import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { AuthGuard } from "./auth/auth.guard.js";
import { MeController } from "./auth/me.controller.js";
import { Database } from "./db/database.js";
import { env } from "./env.js";
import { HealthController } from "./health.controller.js";
import { HistoryController } from "./history/history.controller.js";
import { HistoryService } from "./history/history.service.js";
import { HouseholdsController } from "./households/households.controller.js";
import { HouseholdsService } from "./households/households.service.js";
import { MetersController } from "./meters/meters.controller.js";
import { MetersService } from "./meters/meters.service.js";
import { ReadingsController } from "./readings/readings.controller.js";
import { ReadingsService } from "./readings/readings.service.js";

@Module({
  imports: [ThrottlerModule.forRoot([{ ttl: 60_000, limit: env.RATE_LIMIT }])],
  controllers: [HealthController, MeController, HouseholdsController, MetersController, ReadingsController, HistoryController],
  providers: [
    Database,
    HouseholdsService,
    MetersService,
    ReadingsService,
    HistoryService,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: AuthGuard },
  ],
})
export class AppModule {}
