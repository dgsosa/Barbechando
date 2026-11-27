import { describe, expect, it } from "vitest";
import { HttpException, HttpStatus } from "@nestjs/common";
import { MockAuthGuard } from "../src/auth/mock-auth.guard";

function contextWithAuthorization(value?: string) {
  const request: { headers: { authorization?: string }; mockIdentity?: unknown } = {
    headers: value ? { authorization: value } : {},
  };
  return {
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  } as unknown as Parameters<MockAuthGuard["canActivate"]>[0];
}

describe("MockAuthGuard", () => {
  const guard = new MockAuthGuard();

  it("rechaza una petición sin token", () => {
    try {
      guard.canActivate(contextWithAuthorization());
      throw new Error("No rechazó la petición sin token");
    } catch (error) {
      expect(error).toBeInstanceOf(HttpException);
      expect((error as HttpException).getStatus()).toBe(HttpStatus.UNAUTHORIZED);
    }
  });

  it("rechaza el token sintético sin permiso", () => {
    try {
      guard.canActivate(contextWithAuthorization("Bearer mock:forbidden"));
      throw new Error("No rechazó el token prohibido");
    } catch (error) {
      expect(error).toBeInstanceOf(HttpException);
      expect((error as HttpException).getStatus()).toBe(HttpStatus.FORBIDDEN);
    }
  });

  it("resuelve identidad sintética sin aceptar cliente o rol del cuerpo", () => {
    const context = contextWithAuthorization("Bearer mock:valid") as unknown as {
      switchToHttp: () => { getRequest: () => { mockIdentity?: unknown } };
    };
    expect(guard.canActivate(context as never)).toBe(true);
    expect(context.switchToHttp().getRequest().mockIdentity).toEqual({
      userId: "11111111-1111-4111-8111-111111111111",
      email: "cliente.a@example.test",
      rol: "cliente",
      clienteId: "11111111-1111-4111-8111-111111111111",
    });
  });

  it("separa Cliente B por identidad mock", () => {
    const context = contextWithAuthorization("Bearer mock:b") as unknown as {
      switchToHttp: () => { getRequest: () => { mockIdentity?: unknown } };
    };
    expect(guard.canActivate(context as never)).toBe(true);
    expect(context.switchToHttp().getRequest().mockIdentity).toEqual({
      userId: "22222222-2222-4222-8222-222222222222",
      email: "cliente.b@example.test",
      rol: "cliente",
      clienteId: "22222222-2222-4222-8222-222222222222",
    });
  });
});
