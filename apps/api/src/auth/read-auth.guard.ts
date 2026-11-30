import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import type { Request } from "express";
import { JwtAuthGuard } from "./jwt-auth.guard";
import { MockAuthGuard } from "./mock-auth.guard";

@Injectable()
export class ReadAuthGuard implements CanActivate {
  constructor(
    private readonly jwtAuthGuard: JwtAuthGuard,
    private readonly mockAuthGuard: MockAuthGuard,
  ) {}

  canActivate(context: ExecutionContext): boolean | Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const authorization = request.headers.authorization;
    const isDevelopmentMock = process.env.NODE_ENV !== "production"
      && typeof authorization === "string"
      && authorization.startsWith("Bearer mock:");

    return isDevelopmentMock
      ? this.mockAuthGuard.canActivate(context)
      : this.jwtAuthGuard.canActivate(context);
  }
}
