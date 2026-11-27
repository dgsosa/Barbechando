import { Module } from "@nestjs/common";
import { HealthController } from "./health/health.controller";
import { MockAuthGuard } from "./auth/mock-auth.guard";
import { MeController } from "./identity/me.controller";

@Module({
  controllers: [HealthController, MeController],
  providers: [MockAuthGuard],
})
export class AppModule {}
