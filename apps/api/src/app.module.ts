import { Module } from "@nestjs/common";
import { HealthController } from "./health/health.controller";
import { MockAuthGuard } from "./auth/mock-auth.guard";
import { MeController } from "./identity/me.controller";
import { MockApiController } from "./mocks/mock-api.controller";
import { JwtAuthGuard } from "./auth/jwt-auth.guard";
import { RealMeController } from "./identity/real-me.controller";

@Module({
  controllers: [HealthController, MeController, MockApiController, RealMeController],
  providers: [MockAuthGuard, JwtAuthGuard],
})
export class AppModule {}
