import { Controller, Get, Req, UseGuards } from "@nestjs/common";
import type { Request } from "express";
import type { MeResponse } from "@barbechando/contracts";
import { MockAuthGuard, type MockIdentity } from "../auth/mock-auth.guard";

@Controller("me")
@UseGuards(MockAuthGuard)
export class MeController {
  @Get()
  getMe(@Req() request: Request & { mockIdentity: MockIdentity }): MeResponse {
    return {
      userId: request.mockIdentity.userId,
      email: request.mockIdentity.email,
      rol: request.mockIdentity.rol,
      clienteId: request.mockIdentity.clienteId,
    };
  }
}
