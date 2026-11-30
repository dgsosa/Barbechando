# Progreso — lecturas reales A5

- Se confirmó el modelo de roles y alcance con el usuario; G1 se toma como resuelto.
- Se analizó `index.html`; no se reutilizará la autorización visual como seguridad del API.
- Se identificaron columnas de relaciones y se confirmó que `usuario_campos` enlaza `user_id` con `campo_id`; no se inspeccionaron valores de los `INSERT` del dump.
- Un primer resumen automatizado de columnas falló por sintaxis de interpolación de PowerShell; se corrigió la extracción y no se expusieron valores del dump.
- Se verificó semántica RLS: campos del cliente, asignados por `usuario_campos`, o acceso global de `admin`; `consulta`/legacy `lectura` es solo lectura.
- Se confirmó que `campanas` se puede consultar con RLS y tiene `nombre`; `ordenes` y las tablas de detalle contienen las columnas/relaciones base del contrato A5.
- Se detectó que las rutas mock aceptan cualquier Bearer como Cliente A y que el modo real del frontend no carga datos aún; el guard híbrido debe seleccionar mock solo para tokens `mock:` en desarrollo.
- Se inició la implementación: guard compartido mock/JWT, `Me` real desde perfil, capa de lectura con JWT+anon/RLS, y catálogo/historial/detalle en rutas existentes. Se agrega `campanas` al contrato para no conservar valores de UI hardcodeados.
- Primera `pnpm check` detenida por lint: parámetro de error sin usar y un import de test sobrante; corregidos sin exponer errores Supabase al cliente.
- Segundo `pnpm check` detenido por el escáner de secretos al detectar el nombre de la clave privilegiada en `findings.md`; se reformuló la nota sin el identificador de la variable.
- Las primeras pruebas unitarias de contexto detectaron que los fixtures no incluían las claves filtradas por la consulta real (`perfiles.id`, `cliente_operadores.operador_id`, `usuario_campos.user_id`); se alinearon los datos de test. Otra aserción de campañas asumía un orden distinto del `order('nombre')`; corregida para reflejar orden alfabético.
- Errores durante typecheck: primero la API resolvió tipos desactualizados desde `packages/contracts/dist`; se recompiló el paquete. Luego faltaba agregar `campanas` a las fixtures mock y proteger el acceso a la primera campaña cuando la lista está vacía; corregido.
- Próximo paso: validar manualmente las lecturas con Supabase cloud y completar la prueba de aislamiento con cuentas A/B; no se hizo ninguna lectura remota durante el desarrollo.
- Error de exploración: una extracción inicial de DDL no contempló los identificadores quoted del dump; se ajustó el parser. No se leyeron los valores de sus `INSERT`.
- Validación final local: `pnpm check` pasó con Node 24.22.3/pnpm 12.23.0: lint, escaneo de seguridad, typecheck, 49 pruebas y build. Redocly validó el OpenAPI con una advertencia preexistente: `/health` no declara respuesta 4xx.
- Redocly inicialmente requirió seleccionar binario; se resolvió ejecutando `pnpm dlx --package=@redocly/cli redocly lint ...`.
- README/Swagger/task_plan actualizados para describir modo mock y lecturas reales; el A2 ahora advierte que el dump contiene `INSERT` cuyos valores no fueron inspeccionados.
