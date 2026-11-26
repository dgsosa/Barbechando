# Task Plan: Barbechando (evolución a app mantenible)

## Goal
Separar frontend y backend manteniendo la base y los datos existentes en Supabase. El backend es la autoridad de reglas de negocio y operaciones confirmadas. Fuente: PLAN_Y_ESPECIFICACIONES.md.

## Current Phase
Phase 0

## Approved decisions
- Stack aprobado: pnpm, Node LTS fijado, React + TypeScript + Vite (web), NestJS + TypeScript (api, monolito modular).
- Responsable de la matriz de decisiones (sección 11): usuario (propietario del proyecto).
- Decisión 4 (acceso offline): pendiente, no definida.
- Pendiente: entorno aislado para Fase 3 (no definido).

## Hard constraints
- Supabase actual: solo lectura hasta autorización específica y entorno aislado. Sin altas, cambios, borrados, migraciones, importaciones ni generación de usuarios.
- Sin contraseñas, tokens, claves privadas ni cadenas de conexión en código, pruebas, docs, reportes o logs.
- Nunca usar `service_role` en frontend ni como sustituto de identidad. El `cliente_id` y el rol nunca vienen del cuerpo de la petición.
- Errores de datos o permisos se informan; no se muestra éxito ni se inventan resultados.
- No retirar funcionalidades sin aprobación. No microservicios ni cambio de proveedor.

## Phases

### Phase 0: Coordinación y contratos (I0)
**Status:** in_progress
- [x] Fijar versiones de Node, pnpm, NestJS, React, Vite, herramientas de prueba y lint
- [x] Definir puertos (web y API) y scripts raíz
- [x] Crear estructura: apps/web, apps/api, packages/contracts, supabase/migrations
- [x] Definir cómo convive el prototipo (index.html en raíz) con la nueva estructura
- [ ] OpenAPI v0 para endpoints de I1 con ejemplos sintéticos
- [ ] Formato de error, paginación {items, nextCursor} y códigos 401, 403/404, 422, 409, 503 (tipos en packages/contracts; falta documentarlos en OpenAPI)
- [ ] Matriz de decisiones de la sección 11 con responsable y fecha
- [ ] Reglas de seguridad: .gitignore de env, escaneo de secretos, prohibición de service_role en frontend (.gitignore de env y de build listos; escaneo y regla de service_role pendientes)
- [ ] Fixtures sintéticos para dos clientes
- Gate G0: contratos revisados, puertos y scripts definidos, sin secretos en el repo.

### Phase 1: Inventario y esquema (paralelo a Phase 0)
**Status:** in_progress
- [x] A1: inventario por pantalla de index.html (consultas directas, cálculos, permisos aparentes, funciones pendientes: Excel, PDF/WhatsApp, dictado, solicitudes de alta, suscripciones) → docs/fase1/A1-inventario-funcional.md
- [x] A1: cada punto con referencia de código y marca verificado / no verificado
- [ ] A2: comparar Schema.sql y schema-remoto.sql contra el código; origen de schema-remoto.sql por confirmar (schema-remoto.sql está vacío; requiere decisión 1)
- [ ] A2: confirmar o descartar ordenes.costo_labor_usd y vista_stock_ppp (no están en Schema.sql; confirmar en esquema real)
- [ ] A2: solicitar volcado completo del esquema (sin datos, sin contraseñas en chats ni archivos) por el procedimiento del README
- [x] Revisar si supabase/config.jsonc contiene claves antes de leerlo o versionarlo (sin valores literales; solo referencias env(...))
- Gate G1: inventario trazable (hecho), lista de accesos directos a Supabase que eluden la API (hecha en A1 §1), comparación de esquemas confirmada (pendiente de A2).

### Phase 2: Lectura autorizada (I1)
**Status:** pending
- [ ] A3: arranque local web y API en SBX, health check sin configuración sensible, servicios solo locales
- [ ] A4: verificación JWT en API, identidad y cliente desde base, errores 401 y 403 (revisar mecanismo de firma de Supabase en este proyecto)
- [ ] A6: acceso, catálogos, historial y detalle en modo lectura con mocks; estados de carga, error y vacío
- [ ] A5: catálogo, historial y detalle con paginación estable y filtros; depende de A0, A4 y del esquema de órdenes de G1
- [ ] A10: integración con Supabase actual con cuenta de solo lectura
- Gate I1: lectura, aislamiento entre clientes, token ausente/inválido/vencido, nunca clave privilegiada.

### Phase 3: Escritura y offline (I2, solo entorno aislado)
**Status:** pending
**Blocked by:** decisiones 1 a 5 de la sección 11; esquema completo; entorno aislado.
- [ ] A2: línea base reproducible en SBX desde cero con datos ficticios para dos clientes y roles
- [ ] A2: reproducir permisos con usuarios de prueba, sin service_role; documentar diferencias con referencia
- [ ] A2: detectar duplicados que impidan restricciones de unicidad y definir tratamiento
- [ ] A7: función PostgreSQL transaccional de creación de orden (orden, lotes, insumos, número, idempotencia); probar atomicidad, concurrencia y reintentos con operationId
- [ ] A7: revisar SECURITY INVOKER y contexto de usuario
- [ ] API: POST /api/v1/ordenes delegando en la función, sin cliente ni rol desde el cuerpo
- [ ] A8: cola y caché en IndexedDB separadas por usuario y cliente; estados pendiente, sincronizando, confirmada, requiere_correccion; primero contra servidor simulado
- [ ] Puerta I2 completa (8 pruebas de sección 9)
- Gate I2: no habilitar escritura en producción sin aprobación explícita.

### Phase 4: Módulos restantes (I3 a I4)
**Status:** pending
- [ ] Orden: plan de siembras, maestros y compras, stock y presupuestos, comercial, reportes y exportaciones, administración
- [ ] Cada módulo con inventario de A1 y reglas validadas
- [ ] vista_stock_ppp y costo_labor_usd solo tras confirmar que existen en el esquema real
- [ ] Puerta por módulo: comparación con casos aprobados y permisos por módulo
- [ ] Dictado, PDF/WhatsApp, Excel y administración: inventariar y priorizar (decisión 6)

### Phase 5: Piloto y liberación (I5)
**Status:** pending
- [ ] Respaldo y restauración probados en SBX
- [ ] Revisión de RLS, grants y permisos
- [ ] Observabilidad sin datos sensibles; pruebas de carga razonables
- [ ] Plan de despliegue y reversión; plataforma backend (decisión 7)
- [ ] Inventario y migración segura de colas offline del prototipo por dispositivo
- [ ] Plan para cambio de origen (IndexedDB, service workers, sesiones)
- [ ] Piloto con usuarios que tengan versiones antiguas y órdenes pendientes

## Open decisions (sección 11)
| # | Decisión | Estado | Bloquea |
|---|---|---|---|
| 1 | Contraseña por canal seguro y volcado completo del esquema | Pendiente | G1, Phase 3 |
| 2 | Roles, alcance por usuario y cliente, cuentas de prueba | Pendiente | Phase 2 (permisos), Phase 3 |
| 3 | Uso de órdenes provisionales antes de confirmar | Pendiente | Phase 3 |
| 4 | Acceso offline: plazo, dispositivos compartidos, revocación, cierre de sesión | No definida | Phase 3 |
| 5 | Numeración, superficies por lote, dosis, redondeo, transiciones, conflictos | Pendiente | Phase 3 |
| 6 | Prioridad de dictado, PDF, WhatsApp, Excel, administración y reportes | Pendiente | Phase 4 |
| 7 | Plataforma backend, dominios, ambientes, presupuesto, responsables | Pendiente | Phase 5 |

Responsable de todas las decisiones: usuario.

## Entorno aislado para Phase 3
Pendiente de definir. Hasta entonces no se crea ninguna escritura contra Supabase.

## Next Step
Phase 0 (en curso): pendientes OpenAPI v0 de I1, matriz de decisiones con responsable y fecha, escaneo de secretos, fixtures sintéticos de dos clientes y revisión de contratos para cerrar G0.
Phase 1 (en curso): A1 cerrado. Falta A2, que requiere la decisión 1 (contraseña por canal seguro y volcado completo del esquema). Hasta entonces no se puede confirmar `vista_stock_ppp` ni `ordenes.costo_labor_usd`.
Hallazgos de A1 para revisar con el usuario antes de I1: rol decidido en el navegador por correo (`sojo`), modo solo lectura solo visual, alta de operadores desde el cliente con rol elegido en pantalla, número de orden calculado en el cliente y creación de orden en pasos separados.
Confirmado: `supabase/config.jsonc` usa referencias `env(...)` y no contiene valores literales de claves. `schema-remoto.sql` está vacío (0 bytes) y excluido por `.gitignore`.
Al instalar el entorno local: Node instalado 24.14.0; el pin del proyecto es 24.22.3 (`.nvmrc`). Actualizar antes de cerrar Phase 0.

## Errors Encountered
| Error | Attempt | Resolution |
|-------|---------|------------|
| `pnpm` no reconocido en PowerShell | Primer intento de usar `pnpm` | Se usa `npx --yes pnpm@12.23.0` (versión fijada) |
| Node local 24.14.0 < 24.22.3 fijado | `pnpm install` con `engine-strict=true` | Se quitó `engine-strict` de `.npmrc`; el pin queda en `.nvmrc` y `engines`. Pendiente actualizar Node local |
| `schema-remoto.sql` vacío | Revisión de origen | No se lee; se repite el volcado (decisión 1) |

## Decisions Made
| Decision | Rationale |
|----------|-----------|
| Stack: pnpm, NestJS, React, Vite, TypeScript | Aprobado por el usuario |
| Matriz de decisiones asignada al usuario | Indicado por el usuario |
| task_plan.md en la raíz del proyecto y copia en .opencode\plan | Solicitado por el usuario; la copia en `.opencode\plan` aún no existe en el proyecto |
| AGENTS.md creado en la raíz del proyecto | El proyecto no tenía AGENTS.md; se usa el nivel de proyecto para que aplique al repositorio |
| TypeScript fijado en 5.9.3 (no 7.x) | Compatibilidad con decoradores y metadatos de NestJS sin verificar en TS 7 |
| API en `127.0.0.1:3001`, web en `127.0.0.1:5173` con proxy | Servicios solo locales por defecto (A3) |
| `GET /health` fuera del prefijo `/api/v1` | Así lo define PLAN_Y_ESPECIFICACIONES.md, sección 5.2 |
| Prototipo sin cambios en la raíz (`index.html`, `sw.js`, `manifest.json`) | Convivencia hasta Fase 5; evitar tocar el origen o el service worker |
| `packages/contracts` se compila a `dist` antes de API y web | Evita que `tsc` de la API compile fuentes fuera de su `rootDir` |

