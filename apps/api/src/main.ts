import { resolve } from "node:path";
import { config as loadEnv } from "dotenv";
import { NestFactory } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { AppModule } from "./app.module";

async function bootstrap(): Promise<void> {
  if (process.env.NODE_ENV !== "production") {
    const envFile = process.env.ENV_FILE
      ? resolve(process.cwd(), process.env.ENV_FILE)
      : resolve(__dirname, "../.env.dev");
    loadEnv({ path: envFile, override: false });
  }

  if (process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()) {
    throw new Error("Configuración inválida: service_role no está permitido en el backend de lectura I1");
  }

  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix("api/v1", { exclude: ["health", "docs", "docs-json"] });

  const swaggerConfig = new DocumentBuilder()
    .setTitle("Barbechando API")
    .setDescription("API de lectura I1: conserva datos mock locales y permite lecturas autenticadas de Supabase con el JWT del usuario y RLS. No expone rutas de escritura.")
    .setVersion("0.1.0-v0")
    .addBearerAuth(
      {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
        description: "Desarrollo: Bearer mock:a, mock:b o mock:valid. Producción: token JWT emitido por Supabase.",
      },
      "bearerAuth",
    )
    .build();

  const swaggerDocument = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup("docs", app, swaggerDocument, {
    jsonDocumentUrl: "docs-json",
    customSiteTitle: "Barbechando API - Swagger",
  });

  const port = Number(process.env.PORT ?? 3001);
  const host = process.env.HOST ?? "127.0.0.1";
  await app.listen(port, host);
}

void bootstrap();
