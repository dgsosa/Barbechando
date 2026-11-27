import { Controller, Get, Req, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import type { Request } from "express";
import { JwtAuthGuard, type VerifiedIdentity } from "../auth/jwt-auth.guard";

@ApiTags("Identidad real")
@ApiBearerAuth("bearerAuth")
@Controller("real-me")
@UseGuards(JwtAuthGuard)
export class RealMeController {
  @Get()
  @ApiOperation({
    summary: "Identidad real desde JWT Supabase",
    description: "Devuelve sub/email verificados; cliente y rol quedan pendientes de resolución autorizada contra perfiles y cliente_operadores.",
  })
  @ApiResponse({ status: 200, description: "Identidad mínima verificada" })
  @ApiResponse({ status: 401, description: "JWT ausente, inválido o vencido" })
  @ApiResponse({ status: 503, description: "Verificación JWT no configurada" })
  getRealMe(@Req() request: Request & { identity: VerifiedIdentity }): {
    userId: string;
    email: string | null;
  } {
    return {
      userId: request.identity.userId,
      email: request.identity.email,
    };
  }
}
