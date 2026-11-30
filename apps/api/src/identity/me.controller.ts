import { Controller, Get, Req, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import type { Request } from "express";
import type { MeResponse } from "@barbechando/contracts";
import type { MockIdentity } from "../auth/mock-auth.guard";
import { ReadAuthGuard } from "../auth/read-auth.guard";
import { SupabaseReadService } from "./supabase-read.service";
import type { VerifiedIdentity } from "../auth/jwt-auth.guard";

@ApiTags("Identidad")
@ApiBearerAuth("bearerAuth")
@Controller("me")
@UseGuards(ReadAuthGuard)
export class MeController {
  constructor(private readonly supabaseReads: SupabaseReadService) {}

  @Get()
  @ApiOperation({ summary: "Identidad y alcance autorizados" })
  @ApiResponse({ status: 200, description: "Identidad, rol y cliente" })
  @ApiResponse({ status: 401, description: "Sin sesión válida" })
  getMe(
    @Req() request: Request & { mockIdentity?: MockIdentity; identity?: VerifiedIdentity },
  ): Promise<MeResponse> {
    if (request.mockIdentity) {
      return Promise.resolve({
        userId: request.mockIdentity.userId,
        email: request.mockIdentity.email,
        rol: request.mockIdentity.rol,
        clienteId: request.mockIdentity.clienteId,
      });
    }
    return this.supabaseReads.me(request);
  }
}
