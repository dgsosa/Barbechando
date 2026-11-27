import { Controller, Get } from "@nestjs/common";
import { ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import type { HealthResponse } from "@barbechando/contracts";

@ApiTags("Sistema")
@Controller("health")
export class HealthController {
  @Get()
  @ApiOperation({ summary: "Estado del proceso", description: "No revela configuración ni claves." })
  @ApiResponse({ status: 200, description: "Proceso activo" })
  @ApiResponse({ status: 503, description: "Servicio no disponible" })
  check(): HealthResponse {
    return { status: "ok" };
  }
}
