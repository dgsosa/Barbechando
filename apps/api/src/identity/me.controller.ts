import { Controller, Get, Req, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import type { Request } from "express";
import type { MeResponse } from "@barbechando/contracts";
import { MockAuthGuard, type MockIdentity } from "../auth/mock-auth.guard";

@ApiTags("Identidad")
@ApiBearerAuth("bearerAuth")
@Controller("me")
@UseGuards(MockAuthGuard)
export class MeController {
  @Get()
  @ApiOperation({ summary: "Identidad sintética desde el token mock" })
  @ApiResponse({ status: 200, description: "Identidad, rol y cliente" })
  @ApiResponse({ status: 401, description: "Sin sesión válida" })
  getMe(@Req() request: Request & { mockIdentity: MockIdentity }): MeResponse {
    return {
      userId: request.mockIdentity.userId,
      email: request.mockIdentity.email,
      rol: request.mockIdentity.rol,
      clienteId: request.mockIdentity.clienteId,
    };
  }
}
