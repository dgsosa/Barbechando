import { CanActivate, ExecutionContext, HttpStatus, Injectable } from "@nestjs/common";
import type { Request } from "express";
import { apiError } from "../common/api-error";

export interface MockIdentity {
  userId:
    | "11111111-1111-4111-8111-111111111111"
    | "22222222-2222-4222-8222-222222222222";
  email: "cliente.a@example.test" | "cliente.b@example.test";
  rol: "cliente";
  clienteId:
    | "11111111-1111-4111-8111-111111111111"
    | "22222222-2222-4222-8222-222222222222";
}

@Injectable()
export class MockAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request & { mockIdentity?: MockIdentity }>();
    const authorization = request.headers.authorization;

    if (!authorization?.startsWith("Bearer ") || authorization.slice(7).trim().length === 0) {
      throw apiError(
        "UNAUTHENTICATED",
        "Sesión no válida o vencida",
        HttpStatus.UNAUTHORIZED,
        [],
        "req_mock_unauthenticated",
      );
    }

    if (authorization === "Bearer mock:forbidden") {
      throw apiError(
        "FORBIDDEN",
        "Sin permiso para esta operación",
        HttpStatus.FORBIDDEN,
        [],
        "req_mock_forbidden",
      );
    }

    if (authorization !== "Bearer mock:a" && authorization !== "Bearer mock:b" && authorization !== "Bearer mock:valid") {
      throw apiError(
        "UNAUTHENTICATED",
        "Sesión no válida o vencida",
        HttpStatus.UNAUTHORIZED,
        [],
        "req_mock_token_invalid",
      );
    }

    const isClientB = authorization === "Bearer mock:b";
    request.mockIdentity = isClientB
      ? {
          userId: "22222222-2222-4222-8222-222222222222",
          email: "cliente.b@example.test",
          rol: "cliente",
          clienteId: "22222222-2222-4222-8222-222222222222",
        }
      : {
          userId: "11111111-1111-4111-8111-111111111111",
          email: "cliente.a@example.test",
          rol: "cliente",
          clienteId: "11111111-1111-4111-8111-111111111111",
        };

    return true;
  }
}
