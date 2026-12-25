import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { AuthGuard } from "./auth/auth.guard.js";
import { MeController } from "./auth/me.controller.js";
import { Database } from "./db/database.js";
import { HealthController } from "./health.controller.js";
import { HouseholdsController } from "./households/households.controller.js";
import { HouseholdsService } from "./households/households.service.js";

@Module({
  imports: [ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }])],
  controllers: [HealthController, MeController, HouseholdsController],
  providers: [
    Database,
    HouseholdsService,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: AuthGuard },
  ],
})
export class AppModule {}
