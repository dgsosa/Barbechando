import { Controller, Get, HttpStatus, Param, Query, Req, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from "@nestjs/swagger";
import type { Request } from "express";
import type { CatalogosResponse, OrdenDetalle, Paginated } from "@barbechando/contracts";
import { MockAuthGuard, type MockIdentity } from "../auth/mock-auth.guard";
import { apiError } from "../common/api-error";
import { mockCatalogos, mockOrdenDetail, mockOrdenes } from "./fixtures";

type MockClient = "a" | "b";

@ApiTags("Lectura I1")
@ApiBearerAuth("bearerAuth")
@ApiHeader({ name: "x-mock-error", required: false, enum: ["401", "403", "404", "503"], description: "Solo desarrollo: simula una respuesta HTTP." })
@Controller()
@UseGuards(MockAuthGuard)
export class MockApiController {
  @Get("catalogos")
  @ApiOperation({ summary: "Catálogos sintéticos por campaña" })
  @ApiQuery({ name: "campana", required: true, example: "2026-2027" })
  @ApiResponse({ status: 200, description: "Catálogos visibles para el cliente mock" })
  @ApiResponse({ status: 401, description: "Sin sesión válida" })
  @ApiResponse({ status: 403, description: "Sin permiso" })
  @ApiResponse({ status: 503, description: "Servicio no disponible" })
  catalogos(
    @Query("campana") campana: string,
    @Req() request: Request & { mockIdentity: MockIdentity },
  ): CatalogosResponse {
    this.throwSimulatedError(request);
    const cliente = this.clientFromIdentity(request);
    return mockCatalogos(cliente, campana ?? "2026-2027");
  }

  @Get("ordenes")
  @ApiOperation({ summary: "Historial sintético paginado" })
  @ApiQuery({ name: "campana", required: true, example: "2026-2027" })
  @ApiQuery({ name: "campoId", required: false, example: "1001" })
  @ApiQuery({ name: "cursor", required: false })
  @ApiResponse({ status: 200, description: "Página de órdenes" })
  @ApiResponse({ status: 401, description: "Sin sesión válida" })
  @ApiResponse({ status: 403, description: "Sin permiso" })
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
  @ApiOperation({ summary: "Detalle de una orden sintética autorizada" })
  @ApiParam({ name: "id", required: true, example: "8001" })
  @ApiResponse({ status: 200, description: "Detalle de la orden" })
  @ApiResponse({ status: 404, description: "Orden inexistente o fuera de alcance" })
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
