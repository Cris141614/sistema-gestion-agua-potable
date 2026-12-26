import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { AuthGuard } from "./auth/auth.guard.js";
import { MeController } from "./auth/me.controller.js";
import { Database } from "./db/database.js";
import { HealthController } from "./health.controller.js";
import { HistoryController } from "./history/history.controller.js";
import { HistoryService } from "./history/history.service.js";
import { HouseholdsController } from "./households/households.controller.js";
import { HouseholdsService } from "./households/households.service.js";
import { MetersController } from "./meters/meters.controller.js";
import { MetersService } from "./meters/meters.service.js";

@Module({
  imports: [ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }])],
  controllers: [HealthController, MeController, HouseholdsController, MetersController, HistoryController],
  providers: [
    Database,
    HouseholdsService,
    MetersService,
    HistoryService,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: AuthGuard },
  ],
})
export class AppModule {}
