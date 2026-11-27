import { describe, expect, it } from "vitest";
import { HttpException, HttpStatus } from "@nestjs/common";
import { JwtAuthGuard } from "../src/auth/jwt-auth.guard";

function contextWithAuthorization(value?: string) {
  const request: { headers: { authorization?: string }; identity?: unknown } = {
    headers: value ? { authorization: value } : {},
  };
  return {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as Parameters<JwtAuthGuard["canActivate"]>[0];
}

describe("JwtAuthGuard", () => {
  it("rechaza una petición sin Authorization", async () => {
    const guard = new JwtAuthGuard();
    try {
      await guard.canActivate(contextWithAuthorization());
      throw new Error("Debió rechazar el token ausente");
    } catch (error) {
      expect(error).toBeInstanceOf(HttpException);
      expect((error as HttpException).getStatus()).toBe(HttpStatus.UNAUTHORIZED);
    }
  });

  it("rechaza Bearer vacío", async () => {
    const guard = new JwtAuthGuard();
    await expect(guard.canActivate(contextWithAuthorization("Bearer "))).rejects.toBeInstanceOf(HttpException);
  });

  it("devuelve 503 si no está configurada SUPABASE_URL", async () => {
    const previous = process.env.SUPABASE_URL;
    delete process.env.SUPABASE_URL;

    const guard = new JwtAuthGuard();
    try {
      await guard.canActivate(contextWithAuthorization("Bearer jwt-sintetico"));
      throw new Error("Debió rechazar la falta de configuración");
    } catch (error) {
      expect(error).toBeInstanceOf(HttpException);
      expect((error as HttpException).getStatus()).toBe(HttpStatus.SERVICE_UNAVAILABLE);
    } finally {
      if (previous === undefined) delete process.env.SUPABASE_URL;
      else process.env.SUPABASE_URL = previous;
    }
  });

});
