import { Controller, Get, HttpStatus, Param, Query, Req, UseGuards } from "@nestjs/common";
import type { Request } from "express";
import type { CatalogosResponse, OrdenDetalle, Paginated } from "@barbechando/contracts";
import { MockAuthGuard, type MockIdentity } from "../auth/mock-auth.guard";
import { apiError } from "../common/api-error";
import { mockCatalogos, mockOrdenDetail, mockOrdenes } from "./fixtures";

type MockClient = "a" | "b";

@Controller()
@UseGuards(MockAuthGuard)
export class MockApiController {
  @Get("catalogos")
  catalogos(
    @Query("campana") campana: string,
    @Req() request: Request & { mockIdentity: MockIdentity },
  ): CatalogosResponse {
    this.throwSimulatedError(request);
    const cliente = this.clientFromIdentity(request);
    return mockCatalogos(cliente, campana ?? "2026-2027");
  }

  @Get("ordenes")
  ordenes(
    @Query("campana") campana: string,
    @Query("campoId") campoId: string,
    @Query("cursor") cursor: string,
    @Req() request: Request & { mockIdentity: MockIdentity },
  ): Paginated<OrdenDetalle> {
    this.throwSimulatedError(request);
    const cliente = this.clientFromIdentity(request);
    return mockOrdenes(cliente, campana ?? "2026-2027", campoId, cursor);
  }

  @Get("ordenes/:id")
  ordenDetail(
    @Param("id") id: string,
    @Req() request: Request & { mockIdentity: MockIdentity },
  ): OrdenDetalle {
    this.throwSimulatedError(request);
    const cliente = this.clientFromIdentity(request);
    const orden = mockOrdenDetail(cliente, id);
    if (!orden) {
      throw apiError("NOT_FOUND", "Recurso no encontrado", HttpStatus.NOT_FOUND, [], "req_mock_not_found");
    }
    return orden;
  }

  private clientFromIdentity(request: Request & { mockIdentity: MockIdentity }): MockClient {
    return request.mockIdentity.clienteId === "22222222-2222-4222-8222-222222222222" ? "b" : "a";
  }

  private throwSimulatedError(request: Request): void {
    const value = request.headers["x-mock-error"];
    const code = Array.isArray(value) ? value[0] : value;

    if (code === "401") {
      throw apiError("UNAUTHENTICATED", "Sesión no válida o vencida", HttpStatus.UNAUTHORIZED, [], "req_mock_401");
    }
    if (code === "403") {
      throw apiError("FORBIDDEN", "Sin permiso para esta operación", HttpStatus.FORBIDDEN, [], "req_mock_403");
    }
    if (code === "404") {
      throw apiError("NOT_FOUND", "Recurso no encontrado", HttpStatus.NOT_FOUND, [], "req_mock_404");
    }
    if (code === "503") {
      throw apiError("SERVICE_UNAVAILABLE", "Servicio no disponible, intente nuevamente", HttpStatus.SERVICE_UNAVAILABLE, [], "req_mock_503");
    }
  }
}
