# Hallazgos — lecturas reales A5

## Decisiones confirmadas por el usuario

- G1 se considera resuelto.
- Cada cliente tiene un usuario principal con rol `cliente`, que administra los campos, los usuarios asociados y sus roles dentro de ese cliente.
- Cada usuario pertenece a un solo cliente.
- Roles de usuario del cliente: `operador` y `consulta` (solo lectura).
- `admin` es un rol global que administra toda la plataforma.
- Operadores y usuarios de consulta solo deben ver los campos asignados.
- Supabase remoto se usa solo para lecturas autorizadas; no usar clave privilegiada ni aceptar rol/cliente desde el cuerpo.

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
- `schema-remoto.sql` contiene cinco sentencias `INSERT` hacia tablas de Auth/perfiles/vínculos. No se inspeccionaron sus valores; el dump permanece ignorado y no debe versionarse ni copiarse a reportes.
- Las funciones RLS verificadas confirman: `mi_cliente_id` usa el vínculo de `cliente_operadores` o el `auth.uid()`; `mis_campos_compartidos` obtiene `usuario_campos` propio; `puede_acceder_campo` permite campos del cliente, asignados o acceso global; `es_central` reconoce `central`/`admin`; `es_solo_lectura` reconoce `consulta`/`lectura`.
- Las políticas SELECT de `campos`, `lotes`, `ordenes` y relaciones dependen de esas funciones; el API filtrará además por los campos autorizados obtenidos con el JWT, manteniendo RLS como segunda barrera.
- `campanas` tiene columnas `id`, `nombre`, `firma`, `created_at` y política de lectura para autenticados; se puede reemplazar la lista fija de campañas en el mock por esta fuente.
- `ordenes` contiene las columnas usadas por el contrato de lectura (incluye `numero_orden`, `fecha`, `campana`, `campo_id`, `cultivo_id`, `labor_id`, superficies, estado, observaciones y variedad); las relaciones de detalle están en `orden_lotes` e `insumos_ordenes`.
- Las rutas A5 ahora distinguen tokens `mock:` (solo desarrollo) de JWT verificados; un Bearer desconocido no cae en Cliente A.
- El frontend real ahora solicita `/api/v1/me`, catálogos, historial y detalle; las campañas se leen de `campanas.nombre`.
- `CatalogosResponse` incluye la lista de campañas; los mocks mantienen fixtures deterministas.

## Pendientes antes de cerrar A5/A4

- Validar manualmente las lecturas con una cuenta autorizada y probar aislamiento entre cuentas A y B; no solicitar ni guardar sus contraseñas/tokens.
- La implementación local de A5 conserva mocks y pasa los checks; no se ha ejecutado ninguna lectura al proyecto cloud durante este trabajo.
