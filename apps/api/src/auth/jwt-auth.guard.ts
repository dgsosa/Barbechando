import { CanActivate, ExecutionContext, HttpStatus, Injectable } from "@nestjs/common";
import type { Request } from "express";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { apiError } from "../common/api-error";

export interface VerifiedIdentity {
  userId: string;
  email: string | null;
  issuer: string;
  subject: string;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request & { identity?: VerifiedIdentity }>();
    const authorization = request.headers.authorization;

    if (!authorization?.startsWith("Bearer ")) {
      throw apiError(
        "UNAUTHENTICATED",
        "Sesión no válida o vencida",
        HttpStatus.UNAUTHORIZED,
        [],
        "req_jwt_missing",
      );
    }

    const token = authorization.slice(7).trim();
    if (!token) {
      throw apiError("UNAUTHENTICATED", "Sesión no válida o vencida", HttpStatus.UNAUTHORIZED, [], "req_jwt_missing");
    }

    const supabaseUrl = process.env.SUPABASE_URL;
    if (!supabaseUrl) {
      throw apiError(
        "SERVICE_UNAVAILABLE",
        "Verificación JWT no configurada",
        HttpStatus.SERVICE_UNAVAILABLE,
        [{ field: "SUPABASE_URL", message: "Configurar el entorno de Supabase" }],
        "req_jwt_config_missing",
      );
    }

    try {
      const jwksUrl = new URL("/auth/v1/.well-known/jwks.json", supabaseUrl);
      const jwks = createRemoteJWKSet(jwksUrl);
      const issuer = process.env.SUPABASE_AUTH_ISSUER
        ?? new URL("/auth/v1", supabaseUrl).toString().replace(/\/$/, "");
      const result = await jwtVerify(token, jwks, { issuer });

      const payload = result.payload;
      const subject = payload.sub;
      if (!subject) {
        throw apiError("UNAUTHENTICATED", "Token sin identidad", HttpStatus.UNAUTHORIZED, [], "req_jwt_subject_missing");
      }

      const email = typeof payload.email === "string" ? payload.email : null;
      request.identity = {
        userId: subject,
        email,
        issuer: typeof payload.iss === "string" ? payload.iss : "",
        subject,
      };
      return true;
    } catch (error) {
      if (typeof error === "object" && error !== null && "getStatus" in error) throw error;
      throw apiError("UNAUTHENTICATED", "Sesión no válida o vencida", HttpStatus.UNAUTHORIZED, [], "req_jwt_invalid");
    }
  }
}
