import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Test } from "@nestjs/testing";
import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import { AppModule } from "../src/app.module";

describe("API mock I1", () => {
  let app: INestApplication;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    app.setGlobalPrefix("api/v1", { exclude: ["health"] });
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it("rechaza JWT real sin Authorization", async () => {
    await request(app.getHttpServer()).get("/api/v1/real-me").expect(401);
  });

  it("informa 503 por JWT real si falta configuración", async () => {
    await request(app.getHttpServer())
      .get("/api/v1/real-me")
      .set("Authorization", "Bearer jwt-sintetico")
      .expect(503);
  });

  it("rechaza sin Authorization en mock", async () => {
    await request(app.getHttpServer()).get("/api/v1/me").expect(401);
  });

  it("no interpreta un Bearer ajeno al prefijo mock como Cliente A", async () => {
    const previousUrl = process.env.SUPABASE_URL;
    delete process.env.SUPABASE_URL;
    try {
      await request(app.getHttpServer())
        .get("/api/v1/catalogos?campana=2026-2027")
        .set("Authorization", "Bearer not-a-mock-token")
        .expect(503);
    } finally {
      if (previousUrl === undefined) delete process.env.SUPABASE_URL;
      else process.env.SUPABASE_URL = previousUrl;
    }
  });

  it("devuelve identidad desde el token mock", async () => {
    const response = await request(app.getHttpServer())
      .get("/api/v1/me")
      .set("Authorization", "Bearer mock:a")
      .expect(200);

    expect(response.body.clienteId).toBe("11111111-1111-4111-8111-111111111111");
  });

  it("aisla catálogos entre Cliente A y Cliente B", async () => {
    const clienteA = await request(app.getHttpServer())
      .get("/api/v1/catalogos?campana=2026-2027")
      .set("Authorization", "Bearer mock:a")
      .expect(200);

    const clienteB = await request(app.getHttpServer())
      .get("/api/v1/catalogos?campana=2026-2027")
      .set("Authorization", "Bearer mock:b")
      .expect(200);

    expect(clienteA.body.campos[0].nombre).toBe("Campo Demo Norte");
    expect(clienteB.body.campos[0].nombre).toBe("Campo Demo Oeste");
  });

  it("devuelve órdenes distintas por identidad", async () => {
    const clienteA = await request(app.getHttpServer())
      .get("/api/v1/ordenes?campana=2026-2027")
      .set("Authorization", "Bearer mock:a")
      .expect(200);

    const clienteB = await request(app.getHttpServer())
      .get("/api/v1/ordenes?campana=2026-2027")
      .set("Authorization", "Bearer mock:b")
      .expect(200);

    expect(clienteA.body.items[0].id).toBe("8001");
    expect(clienteB.body.items[0].id).toBe("8101");
  });

  it("mapea headers simulados a 401, 403, 404 y 503", async () => {
    for (const [header, status] of [["401", 401], ["403", 403], ["404", 404], ["503", 503]]) {
      await request(app.getHttpServer())
        .get("/api/v1/catalogos?campana=2026-2027")
        .set("Authorization", "Bearer mock:a")
        .set("x-mock-error", header)
        .expect(status);
    }
  });

  it("rechaza campaña y límite inválidos con 422", async () => {
    await request(app.getHttpServer())
      .get("/api/v1/ordenes?campana=2026&limit=50")
      .set("Authorization", "Bearer mock:a")
      .expect(422);

    await request(app.getHttpServer())
      .get("/api/v1/ordenes?campana=2026-2027&limit=101")
      .set("Authorization", "Bearer mock:a")
      .expect(422);
  });

  it("rechaza un cursor opaco inválido con 422", async () => {
    await request(app.getHttpServer())
      .get("/api/v1/ordenes?campana=2026-2027&cursor=basura")
      .set("Authorization", "Bearer mock:a")
      .expect(422);
  });

  it("rechaza detalle ajeno con 404", async () => {
    await request(app.getHttpServer())
      .get("/api/v1/ordenes/8101")
      .set("Authorization", "Bearer mock:a")
      .expect(404);
  });
});
