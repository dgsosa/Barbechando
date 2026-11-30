# Matriz de decisiones — sección 11

Responsable general: **Usuario propietario**.
Fecha de inicio: **Pendiente**.

Esta matriz conserva los estados del plan. Las decisiones no se resuelven por
suposición. Las fechas específicas se agregan cuando el usuario las confirme.

| # | Decisión | Responsable | Estado | Fecha objetivo | Fecha resuelta | Bloquea | Acción siguiente |
|---|---|---|---|---|---|---|---|
| 1 | Contraseña por canal seguro y volcado completo del esquema | Usuario propietario | Parcialmente definida | Pendiente | — | Fase 3 | Dump recibido y G1 cerrado. Sigue pendiente disponer de la contraseña por canal seguro para tareas que la requieran; no compartirla en el repositorio ni en el chat. |
| 2 | Roles, alcance por usuario y cliente, cuentas de prueba | Usuario propietario | Parcialmente definida | Pendiente | — | Fase 2 (pruebas de aislamiento), Fase 3 | Confirmado: `cliente` es principal de un cliente y administra campos/usuarios/roles; `operador` y `consulta` pertenecen a un solo cliente y solo ven campos asignados; `admin` es global. Falta disponer/confirmar cuentas A/B para probar RLS y aislamiento. |
| 3 | Uso de órdenes provisionales antes de confirmar | Usuario propietario | Pendiente | Pendiente | — | Fase 3 | Definir si pueden imprimirse, enviarse o ejecutarse y cómo se identifican. |
| 4 | Acceso offline: plazo, dispositivos compartidos, revocación y cierre de sesión | Usuario propietario | No definida | Pendiente | — | Fase 3 | Definir duración offline, dispositivo compartido, revocación y recuperación de pendientes. |
| 5 | Numeración, superficies por lote, dosis, redondeo, transiciones y conflictos | Usuario propietario | Pendiente | Pendiente | — | Fase 3 | Validar reglas contra casos aprobados y decidir alcance de numeración y concurrencia. |
| 6 | Prioridad de dictado, PDF, WhatsApp, Excel, administración y reportes | Usuario propietario | Pendiente | Pendiente | — | Fase 4 | Ordenar módulos y criterios de equivalencia con el prototipo. |
| 7 | Plataforma backend, dominios, ambientes, presupuesto y responsables | Usuario propietario | Parcialmente definida | Pendiente | — | Fase 5 | DEV local fijado en Windows nativo con Node/pnpm del proyecto; Supabase DEV cloud. No requieren contenedores para el ciclo diario. Plataforma inicial: Vercel. Backend: NestJS agnóstico, alojamiento de producción aún por definir. Tres ambientes: DEV, TST y PRD. Dominios propios todavía no son necesarios: usar dominios de Vercel. Presupuesto sin límite definido. Responsable operativo: Usuario propietario. |

## Criterio de cierre

Una decisión se marca resuelta solo con texto aprobado por el usuario que
incluya responsables, alcance, restricciones y fecha. No es suficiente inferir
una respuesta del prototipo, del esquema o de una práctica actual.
