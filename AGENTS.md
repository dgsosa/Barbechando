# AGENTS.md

## Plan de trabajo Barbechando

- Antes de implementar, leer `task_plan.md` (raíz del proyecto) y `PLAN_Y_ESPECIFICACIONES.md`.
- Trabajar solo en la fase marcada como `**Status:** in_progress`. Al cerrar cada fase, actualizar su estado, las casillas y la sección `Next Step`.
- Stack aprobado: pnpm, Node LTS fijado, React + TypeScript + Vite (web), NestJS + TypeScript (api, monolito modular).
- Estructura: `apps/web`, `apps/api`, `packages/contracts`, `supabase/migrations`.
- Supabase actual: solo lectura. No ejecutar altas, cambios, borrados, migraciones, importaciones ni generar usuarios en ese proyecto.
- No escribir contraseñas, tokens, claves privadas, cadenas de conexión ni datos reales en código, pruebas, docs, reportes o logs. La clave `anon`/publicable no es la contraseña de PostgreSQL.
- Nunca usar `service_role` en el frontend ni como sustituto de la identidad del usuario. `cliente_id` y rol nunca se aceptan del cuerpo de la petición; el backend los obtiene de la sesión verificada.
- Si faltan permisos, esquema o datos, informar el error. No mostrar éxito ni inventar resultados.
- No usar `Schema.sql` como fuente completa del esquema: es referencia no ejecutable. Confirmar contra el esquema real antes de implementar.
- No iniciar la Fase 3 (escritura y offline) hasta cerrar las decisiones 1 a 5 de `task_plan.md` y contar con un entorno aislado aprobado.
- Las decisiones pendientes de `task_plan.md` no se suponen. Si una tarea depende de una, detenerse y consultar al usuario.
- No retirar funcionalidades existentes sin aprobación. No introducir microservicios ni cambiar de proveedor.
- Revisar `supabase/config.jsonc` y `schema-remoto.sql` antes de leerlos en detalle o versionarlos, por posibles claves o datos sensibles.
- Trabajar con datos ficticios en pruebas. Cada entrega indica archivos modificados, supuestos, comandos de validación, limitaciones y dependencias pendientes.
