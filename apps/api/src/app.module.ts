import { Module } from "@nestjs/common";
import { createClient } from "@supabase/supabase-js";
import { HealthController } from "./health/health.controller";
import { MockAuthGuard } from "./auth/mock-auth.guard";
import { ReadAuthGuard } from "./auth/read-auth.guard";
import { MeController } from "./identity/me.controller";
import { MockApiController } from "./mocks/mock-api.controller";
import { JwtAuthGuard } from "./auth/jwt-auth.guard";
import { RealMeController } from "./identity/real-me.controller";
import { SUPABASE_USER_CLIENT_FACTORY, SupabaseReadService } from "./identity/supabase-read.service";

@Module({
  controllers: [HealthController, MeController, MockApiController, RealMeController],
  providers: [
    MockAuthGuard,
    JwtAuthGuard,
    ReadAuthGuard,
    SupabaseReadService,
    {
      provide: SUPABASE_USER_CLIENT_FACTORY,
      useValue: (url: string, anonKey: string, accessToken: string) => createClient(url, anonKey, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
        global: { headers: { Authorization: `Bearer ${accessToken}` } },
      }),
    },
  ],
})
export class AppModule {}
