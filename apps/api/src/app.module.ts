import { Module } from "@nestjs/common";
import { HealthController } from "./health/health.controller";
import { MockAuthGuard } from "./auth/mock-auth.guard";
import { MeController } from "./identity/me.controller";
import { MockApiController } from "./mocks/mock-api.controller";

@Module({
  controllers: [HealthController, MeController, MockApiController],
  providers: [MockAuthGuard],
})
export class AppModule {}
