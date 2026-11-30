# Barbechando

## Desarrollo local vigente

La decisión vigente es desarrollar la web y la API **directamente en Windows**,
sin requerir WSL, WSLC, Docker ni contenedores para el ciclo diario. Usar las
versiones fijadas por el proyecto: Node.js `24.22.3` (`.nvmrc`) y pnpm
`12.23.0` (`packageManager`). Ejecutar desde PowerShell, en terminales separadas:

```powershell
npx --yes pnpm@12.23.0 install
npx --yes pnpm@12.23.0 dev:web
npx --yes pnpm@12.23.0 dev:api
```

Puertos de desarrollo acordados: web `5173`, API `3001`. La configuración de
Supabase para DEV apunta al proyecto cloud; usar únicamente variables locales
ignoradas por Git. No incluir credenciales en imágenes, código ni documentación;
`service_role` está prohibida en la aplicación.

No reconstruir imágenes por cada cambio: el desarrollo habitual corre con los
servidores de recarga de Vite y NestJS. El empaquetado con contenedores queda
para una necesidad futura de CI o despliegue, según se defina el alojamiento
del backend.

## Entorno aislado opcional: Supabase local con Docker Sandboxes

Esta sección conserva el procedimiento de SBX para pruebas aisladas de la base;
no forma parte del flujo cotidiano de desarrollo decidido arriba. El Docker de
SBX es independiente de WSLC y no requiere instalar PostgreSQL, Docker Desktop
ni Supabase CLI en Windows. Los siguientes comandos se ejecutan en PowerShell
desde este directorio.

Crear el sandbox una sola vez:

```powershell
sbx create --name barbechando-dev --cpus 2 --memory 4g shell .
sbx ports barbechando-dev --publish 127.0.0.1:54321:54321 --publish 127.0.0.1:54322:54322 --publish 127.0.0.1:54323:54323 --publish 127.0.0.1:54324:54324
```

Iniciar Supabase local:

```powershell
sbx exec barbechando-dev bash -lc "npx --yes supabase@3.4.0 start"
```

La primera vez se descargan la CLI y las imágenes dentro del sandbox. Si
`npx` informa que falta `/usr/local/share/npm-global/lib`, ejecutar una vez:

```powershell
sbx exec barbechando-dev bash -lc "mkdir -p /usr/local/share/npm-global/lib"
```

Servicios publicados solamente en el equipo local:

- Studio: http://127.0.0.1:54323
- API: http://127.0.0.1:54321
- PostgreSQL: `127.0.0.1:54322`
- Correo de pruebas: http://127.0.0.1:54324

Para consultar las credenciales locales, ejecutar
`sbx exec barbechando-dev bash -lc "npx --yes supabase@3.4.0 status"`.
No publicar la salida: incluye claves locales.

Para detener el sandbox sin eliminar sus datos:

```powershell
sbx stop barbechando-dev
```

Para volver a iniciarlo, ejecutar nuevamente el comando `supabase start`.
No eliminar el sandbox para detenerlo: al eliminarlo también se eliminan sus
contenedores y volúmenes internos. Los puertos configurados se conservan entre
reinicios.

**Importante:** la base local todavía está vacía de tablas de la aplicación.
`Schema.sql` es una referencia incompleta, no una migración ejecutable.
El prototipo `index.html` sigue apuntando a Supabase remoto; abrirlo no lo
conecta automáticamente a la base local.

## Swagger y pruebas locales

Con la API iniciada, Swagger está disponible en:

- UI: `http://127.0.0.1:3001/docs/`
- Documento OpenAPI generado: `http://127.0.0.1:3001/docs-json`
- Documento v0 versionado: `packages/contracts/openapi/openapi.v0.yaml`

Para probar el modo mock en desarrollo, abrir **Authorize** e ingresar uno de estos tokens Bearer:

- `mock:a`: Cliente sintético A.
- `mock:b`: Cliente sintético B.
- `mock:valid`: identidad sintética A; conserva compatibilidad con las pruebas.
- `mock:forbidden`: responde 403.

El header `x-mock-error` acepta `401`, `403`, `404` o `503` para simular fallos.
Estos tokens solo sirven en desarrollo y no tienen validez como JWT real.

Para probar lecturas reales, cambiar el modo de autenticación de la web a
**JWT real Supabase** e iniciar sesión. La API valida el JWT y `/api/v1/me`
resuelve el rol desde `perfiles`, el cliente desde la relación correspondiente
y el alcance de campos desde `usuario_campos`. Los endpoints de catálogos,
historial y detalle ejecutan solo consultas `SELECT` con el JWT del usuario,
por lo que se aplican las políticas RLS; nunca aceptan rol o cliente del cuerpo.
`/api/v1/real-me` se conserva como comprobación mínima del JWT.

La API y Vite cargan las variables locales ignoradas por Git desde
`apps/api/.env.dev`:

- `SUPABASE_URL`: URL del proyecto de Supabase.
- `SUPABASE_ANON_KEY`: clave pública para contexto autenticado; nunca es clave privilegiada.
- `SUPABASE_AUTH_ISSUER`: opcional si no coincide con `<SUPABASE_URL>/auth/v1`.

El guard obtiene las llaves en `<SUPABASE_URL>/auth/v1/.well-known/jwks.json` y
verifica firma, issuer y expiración. El rol `cliente` accede a los campos de su
cliente; `operador` y `consulta` solo a los campos asignados; `admin` tiene
alcance global según RLS. La prueba de aislamiento con cuentas A/B todavía está
pendiente. No compartir la salida de `supabase status`, tokens ni contraseñas.

No definir `SUPABASE_SERVICE_ROLE_KEY`. El arranque rechaza explícitamente esa
configuración. El backend no debe usar `service_role` como sustituto de identidad.

## Ambientes y portabilidad

La plataforma inicial es Vercel, con tres ambientes: DEV (local), TST y PRD.
NestJS y React/Vite se desarrollan sin acoplarse a APIs privadas de Vercel. El
backend debe seguir ejecutándose como servidor Node independiente y el frontend
como una aplicación web estática. Las configuraciones y adaptadores específicos
se incorporarán al prepararse Fase 5, sin hacer que el dominio o proveedor sean
parte del contrato de aplicación.

Los dominios propios no son necesarios en esta fase. Las URLs asignadas por
Vercel pueden usarse como referencias temporales para TST y PRD. No se define
presupuesto operativo ni límite de recursos por ahora.

## Exportar el esquema existente

En Supabase, abrir el proyecto y usar **Connect** para obtener la cadena de
conexión de la base de datos. Usar la conexión directa o, si no hay conectividad
IPv6, el *session pooler*. Usar una cuenta autorizada para leer el esquema.
No compartir la cadena ni la contraseña.

Abrir una shell en el sandbox:

```powershell
sbx exec -it barbechando-dev bash
```

Dentro de esa shell, pegar la cadena cuando se solicite; no se mostrará en
pantalla. El comando exporta solo el esquema `public`, sin registros:

```bash
read -r -s -p "Cadena de conexión: " DATABASE_URL; echo
npx --yes supabase@3.4.0 db dump --remote="$DATABASE_URL" --schema public --file schema-remoto.sql
unset DATABASE_URL
```

El archivo se crea en el directorio del proyecto y está excluido de Git.
La URL puede ser visible temporalmente para procesos locales mientras se
ejecuta el volcado. Si falla la conexión, comprobar la red y los permisos
del sandbox sin desactivar sus protecciones.

Revisar el archivo antes de compartirlo: funciones, comentarios o definiciones
podrían contener información sensible. El volcado de `public` incluye
definiciones y políticas de ese esquema, pero no sustituye la revisión de
esquemas adicionales, configuración de Auth, Storage, extensiones ni Edge
Functions. No ejecutarlo en producción ni importarlo sin revisar sus
dependencias y compatibilidad con el Supabase local.

## Estructura del monorepo (Fase 0)

```text
apps/
  web/                 Frontend React + TypeScript + Vite
  api/                 Backend NestJS + TypeScript (monolito modular)
packages/
  contracts/           Tipos HTTP compartidos (errores, paginación, salud)
supabase/
  config.jsonc         Configuración local de Supabase (no modificar sin revisión)
  migrations/          Migraciones revisadas y versionadas (vacío por ahora)
index.html, sw.js,     Prototipo actual, sin cambios. Sigue apuntando a
manifest.json          Supabase remoto y no se conecta a la nueva estructura.
```

Versiones fijadas: Node 24.22.3 (`.nvmrc`), pnpm 12.23.0 (`packageManager`),
TypeScript 5.9.3, React 19, Vite 8, NestJS 12, Vitest 5, ESLint 10. Las
versiones exactas quedan en los `package.json` y en `pnpm-lock.yaml`.

Puertos locales (solo `127.0.0.1`):

- Web (Vite): `http://127.0.0.1:5173`. Reenvía `/api` y `/health` a la API.
- API (NestJS): `http://127.0.0.1:3001`, con `GET /health` sin prefijo y el resto de rutas bajo `/api/v1`.

Comandos desde la raíz:

```powershell
npx --yes pnpm@12.23.0 install
npx --yes pnpm@12.23.0 dev:web      # Vite en 5173
npx --yes pnpm@12.23.0 dev:api      # NestJS en 3001 (compila contracts primero)
npx --yes pnpm@12.23.0 check        # lint, typecheck, tests y build
```

El prototipo `index.html` y el service worker `sw.js` se conservan en la raíz
sin cambios. La aplicación nueva no registra service worker en esta fase.
Cualquier cambio de origen o de service worker requiere el plan de la
Fase 5.
