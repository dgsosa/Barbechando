# Hallazgos — lecturas reales A5

## Decisiones confirmadas por el usuario

- G1 se considera resuelto.
- Cada cliente tiene un usuario principal con rol `cliente`, que administra los campos, los usuarios asociados y sus roles dentro de ese cliente.
- Cada usuario pertenece a un solo cliente.
- Roles de usuario del cliente: `operador` y `consulta` (solo lectura).
- `admin` es un rol global que administra toda la plataforma.
- Operadores y usuarios de consulta solo deben ver los campos asignados.
- El Supabase de origen permanece solo lectura. El usuario autorizó escrituras de desarrollo únicamente en el proyecto DEV nuevo; no usar clave privilegiada ni aceptar rol/cliente desde el cuerpo.

## Evidencia del prototipo (`index.html`)

- Resuelve `perfiles.rol`; mantiene heurística por correo (`sojo`) como fallback.
- Asocia operadores/consultas por `cliente_operadores` y presupone una fila por usuario (`single()`).
- Al crear operadores, intenta asignar todos los campos del cliente en `usuario_campos`; no carga esa asignación al iniciar sesión.
- El modo `consulta`/`lectura` oculta controles en la UI; no es una frontera de autorización.
- El backend nuevo debe derivar identidad, cliente y campos desde datos confiables y políticas RLS; no portar la heurística ni confiar en la caché local.

## Evidencia documentada de G1/A2

- El usuario confirma G1 cerrado. `docs/fase1/A2-comparacion-esquema.md` registra 34 tablas, RLS habilitado en las 34, 80 políticas y 10 funciones.
- Funciones documentadas relevantes para autorización: `mi_cliente_id`, `mis_campos_compartidos`, `puede_acceder_campo`, `es_solo_lectura` y `tiene_acceso_cliente`.
- El inventario confirma tablas para la lectura A5: `perfiles`, `cliente_operadores`, `usuario_campos`, `campos`, `lotes`, `ordenes`, `orden_lotes`, `insumos_ordenes`, `cultivos`, `tipos_labor`, `tipos_insumo` e `insumos`.
- Antes de fijar consultas/joins, comprobar nombres exactos de columnas y las vistas/relaciones relevantes en la fuente G1; el prototipo por sí solo no es fuente completa.
- Columnas relevantes confirmadas en el dump: `usuario_campos(user_id,campo_id)`, `cliente_operadores(cliente_id,operador_id)`, `campos(cliente_id,...)`, `perfiles(id,rol,...)`; `ordenes` no se debe filtrar por rol/cliente aportado desde el cuerpo.
- `schema-remoto.sql` contiene cinco apariciones de `INSERT INTO`, todas dentro de los cuerpos de `handle_new_user` y `procesar_nuevo_operador`; no son filas de datos que se ejecuten durante la creación de funciones.
- Las funciones RLS verificadas confirman: `mi_cliente_id` usa el vínculo de `cliente_operadores` o el `auth.uid()`; `mis_campos_compartidos` obtiene `usuario_campos` propio; `puede_acceder_campo` permite campos del cliente, asignados o acceso global; `es_central` reconoce `central`/`admin`; `es_solo_lectura` reconoce `consulta`/`lectura`.
- Las políticas SELECT de `campos`, `lotes`, `ordenes` y relaciones dependen de esas funciones; el API filtrará además por los campos autorizados obtenidos con el JWT, manteniendo RLS como segunda barrera.
- `campanas` tiene columnas `id`, `nombre`, `firma`, `created_at` y política de lectura para autenticados; se puede reemplazar la lista fija de campañas en el mock por esta fuente.
- `ordenes` contiene las columnas usadas por el contrato de lectura (incluye `numero_orden`, `fecha`, `campana`, `campo_id`, `cultivo_id`, `labor_id`, superficies, estado, observaciones y variedad); las relaciones de detalle están en `orden_lotes` e `insumos_ordenes`.
- Las rutas A5 ahora distinguen tokens `mock:` (solo desarrollo) de JWT verificados; un Bearer desconocido no cae en Cliente A.
- El frontend real ahora solicita `/api/v1/me`, catálogos, historial y detalle; las campañas se leen de `campanas.nombre`.
- `CatalogosResponse` incluye la lista de campañas; los mocks mantienen fixtures deterministas.

## Pendientes antes de cerrar A5/A4

- Falta validar la cuenta cliente, el admin global, detalle/paginación y errores 401/403; también una prueba de aislamiento con otro cliente. No solicitar ni guardar contraseñas/tokens.
- El usuario confirma que la aplicación muestra los datos esperados en DEV; la captura del operador muestra campaña 2026-2027, Campo A asignado y la orden de prueba 910001. La captura no acredita todavía el comportamiento de cliente/admin ni el aislamiento entre clientes.

## Seed de desarrollo solicitado

- El usuario creó tres cuentas de prueba en el proyecto Supabase nuevo y compartió sus perfiles; el script solicitado no debe crear ni modificar `auth.users` ni `perfiles`.
- El usuario decidió mantener `admin` global para respetar el código actual. El seed debe vincular cliente y operador al mismo cliente, pero no asociar `admin` como miembro de ese tenant; esa cuenta sirve para pruebas globales.
- DDL revisado: `perfiles.id` referencia `auth.users.id`; `cliente_operadores` vincula `cliente_id` y `operador_id`; `usuario_campos(user_id,campo_id)` asigna campos al operador; `mi_cliente_id()` deriva el tenant por vínculo o por `auth.uid()`; `es_central()` reconoce `admin` como global.
- Para el flujo de lectura I1, las tablas de datos útiles incluyen campañas, campos, lotes, cultivos, labores, tipos/insumos, órdenes y sus tablas hijas. El usuario ejecutó manualmente el seed ficticio `DEV-SEED` en el proyecto DEV; el asistente no ejecutó SQL ni modificó la base.
- Corrección de interpretación: las apariciones textuales de `INSERT` revisadas están dentro de cuerpos de funciones `CREATE FUNCTION`; no demuestran que el dump inserte filas al restaurarse. Evitar afirmar que son inserts de datos sin distinguir contexto SQL.
- El usuario confirmó mantener el modelo actual: `admin` permanece global por compatibilidad; solo cliente y operador se vinculan al tenant. El perfil admin no debe aparecer en `cliente_operadores` ni `usuario_campos`.
- Restricciones relevantes del DDL: `campanas(nombre,firma)` único; `campos.nombre`, `cultivos.nombre`, `labores.nombre` y `tipos_insumo.nombre` únicos; `cliente_operadores(cliente_id,operador_id)` único; `usuario_campos(user_id,campo_id)` es PK. Los IDs principales se generan por secuencias/identity.
- Alcance previsto del archivo: seed de lectura I1 (campaña, dos campos, lotes, catálogos, dos órdenes y tablas hijas), sin DELETE/TRUNCATE ni cambios a perfiles/auth. El operador quedará asignado a un solo campo para probar alcance; el cliente verá ambos y el admin será global.
- El seed aborta sin modificar filas previas si el operador ya tiene asignados otros campos; evita borrar relaciones existentes solo para forzar el caso de prueba.
