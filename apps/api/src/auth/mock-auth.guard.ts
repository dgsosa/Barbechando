import { CanActivate, ExecutionContext, HttpStatus, Injectable } from "@nestjs/common";
import type { Request } from "express";
import { apiError } from "../common/api-error";

export interface MockIdentity {
  userId: "11111111-1111-4111-8111-111111111111";
  email: "cliente.a@example.test";
  rol: "cliente";
  clienteId: "11111111-1111-4111-8111-111111111111";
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

    request.mockIdentity = {
      userId: "11111111-1111-4111-8111-111111111111",
      email: "cliente.a@example.test",
      rol: "cliente",
      clienteId: "11111111-1111-4111-8111-111111111111",
    };

    return true;
  }
}
