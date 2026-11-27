# Plan de trabajo y especificaciones — Barbechando

## 1. Objetivo y alcance

Evolucionar el prototipo hacia una aplicación mantenible para gestión
agropecuaria, separando frontend y backend y manteniendo, como punto de
partida, la base de datos y los datos existentes. El backend será la
autoridad para las reglas de negocio y las operaciones confirmadas.

El trabajo se organiza en incrementos que pueden asignarse a agentes
independientes. Este documento es una especificación inicial: las
decisiones marcadas como pendientes no deben resolverse por suposición.

### Situación comprobada

- El prototipo concentra interfaz, consultas y reglas en
  [index.html](./index.html).
- El historial de órdenes, plan de siembras, gestión comercial y reportes
  fueron explorados en el sistema desplegado con un usuario de consulta.
  Las operaciones de escritura y la sincronización no fueron probadas.
- La creación offline guarda órdenes en IndexedDB y las sincroniza
  posteriormente mediante varias escrituras independientes
  ([carga y sincronización](./index.html)).
- [Schema.sql](./Schema.sql) es una referencia declarada no ejecutable;
  no documenta de forma completa funciones, vistas, políticas, secuencias
  ni configuración de Supabase.
- El Supabase local de SBX funciona, pero aún no contiene el esquema de la
  aplicación. Se conserva para pruebas aisladas; no es el entorno cotidiano de
  desarrollo. La configuración y el procedimiento de exportación están en
  [README.md](./README.md).
- El código referencia `ordenes.costo_labor_usd` y `vista_stock_ppp`, que no
  figuran en el esquema de referencia. Se debe contrastar con el esquema
  real antes de implementar o migrar estas funcionalidades.

## 2. Arquitectura objetivo

```mermaid
flowchart LR
  U[Usuario] --> FE[Frontend React y TypeScript]
  FE <--> IDB[(IndexedDB: caché y cola)]
  FE -->|Sesión y consultas| AUTH[Supabase Auth]
  FE -->|HTTPS y token del usuario| API[Backend NestJS y TypeScript]
  API -->|JWT del usuario y RLS| SB[Supabase API]
  SB --> DB[(PostgreSQL existente)]
  API -->|operación transaccional autorizada| DB
```

La flecha directa del backend a PostgreSQL representa una capacidad a
diseñar y aprobar, no una conexión ya disponible. La alternativa preferida
para una operación atómica es una función PostgreSQL invocada mediante
Supabase con el contexto del usuario; sus permisos y ejecución deben
revisarse. Si se usa otra conexión, debe preservar explícitamente las
garantías de identidad y autorización.

### Tecnologías propuestas

- **Frontend:** React, TypeScript y Vite; PWA con IndexedDB.
- **Backend:** Node.js, TypeScript y NestJS, como monolito modular.
- **Identidad y datos:** Supabase Auth y PostgreSQL existentes.
- **Desarrollo local vigente:** Windows nativo, ejecutando web y API como
  procesos Node separados; Node `24.22.3` y pnpm `12.23.0` según los pins del
  repositorio. Puertos acordados: web `5173`, API `3001`. Supabase para DEV es
  cloud. No se requieren contenedores para el ciclo cotidiano.
- **Pruebas aisladas:** SBX/Supabase local se conserva para trabajos que
  requieran una base aislada y hayan sido autorizados; no reemplaza el entorno
  DEV cloud ni habilita escrituras en el proyecto remoto.
- **Despliegue objetivo:** frontend en Vercel; backend Node.js independiente
  en plataforma a definir; Supabase administrado. El uso de una imagen de
  contenedor para el backend se decidirá según el destino de despliegue; no es
  requisito para desarrollar localmente ni para publicar el frontend estático.

La elección de Windows nativo como entorno de desarrollo queda fijada y no se
reabre por la disponibilidad de WSL/WSLC o Docker, salvo que el usuario solicite
expresamente cambiarla.

No usar microservicios, cambiar de proveedor o reemplazar la base como parte
del primer incremento. Separar módulos por dominio, no introducir nuevas
infraestructuras sin justificar.

## 3. Restricciones y seguridad

1. **Supabase actual: solo lectura.** Hasta autorización específica y un
   entorno aislado, no hacer altas, cambios, borrados, migraciones,
   importaciones, pruebas destructivas ni generar usuarios en ese proyecto.
   Las lecturas deben usar la cuenta autorizada y el mínimo de datos.
2. No incluir contraseñas, tokens, claves privadas, cadenas de conexión ni
   datos reales en el código, pruebas, documentación, reportes o logs. La
   clave `anon`/publicable no es la contraseña de PostgreSQL.
3. Las consultas autenticadas deben usar la identidad real del usuario; no
   sustituirla por `service_role`, ni confiar en un `cliente_id` o rol
   suministrado por el frontend. Verificar el JWT en el backend y aplicar
   RLS y autorización adicional según las políticas verificadas.
4. No asumir que ocultar botones equivale a seguridad. Los accesos directos
   actuales a Supabase pueden eludir la API nueva: inventariarlos y
   restringirlos únicamente mediante una transición aprobada.
5. Si faltan permisos, configuración o datos, informar el error; no mostrar
   éxito ni inventar resultados. Trabajar con datos ficticios en las pruebas.
6. La base actual es el punto de partida, no una garantía de que jamás
   requerirá cambios. Toda migración se prueba y revisa antes de aplicarse.

## 4. Alcance funcional e incrementos

| Incremento | Alcance | Condición de habilitación |
|---|---|---|
| I0 | Contratos, entorno, inventario y reglas de seguridad | Inmediato |
| I1 | Inicio de sesión, catálogo autorizado e historial de órdenes, solo lectura | I0 |
| I2 | Órdenes online y offline en entorno aislado | Esquema completo, permisos y decisiones offline aprobados |
| I3 | Plan de siembras, maestros, compras, stock y presupuestos | Reglas relevadas y datos de prueba |
| I4 | Comercial, reportes, exportaciones y administración | Reglas y permisos relevados |
| I5 | Piloto, migración gradual y despliegue | Seguridad, pruebas y aprobación operativa |

El prototipo incluye también importación Excel, PDF/WhatsApp, dictado beta,
solicitudes de alta y administración de suscripciones. Deben inventariarse
para decidir su prioridad; no se consideran migrados por completar I1 o I2.
No retirar funcionalidades existentes sin aprobación.

## 5. Contratos y convenciones para los agentes

### 5.1 Estructura propuesta

```text
apps/
  web/                 Frontend
  api/                 Backend modular
packages/
  contracts/           Contratos HTTP y tipos compartidos
supabase/
  migrations/          Migraciones revisadas y versionadas
```

El coordinador define inicialmente gestor de paquetes, versiones fijadas,
scripts, puertos y herramientas de prueba. Los agentes no modifican el
contrato compartido ni archivos de infraestructura simultáneamente sin
coordinar. Cada módulo posee sus pruebas y documentación pertinente.

### 5.2 API inicial

Base: `/api/v1`. Fechas de negocio como `YYYY-MM-DD`; instantes UTC ISO 8601.
IDs de base y decimales en el contrato se representan como cadenas para
evitar pérdida de precisión; la UI los presenta en formato localizado.
No incorporar datos personales o credenciales a los ejemplos.

| Método y ruta | Función | Incremento |
|---|---|---|
| `GET /health` | Estado del proceso; no revela configuración ni claves | I0 |
| `GET /api/v1/me` | Identidad, rol y cliente autorizados | I1 |
| `GET /api/v1/catalogos?campana=...` | Maestros autorizados para la campaña | I1 |
| `GET /api/v1/ordenes?campana=...&campoId=...&cursor=...` | Historial filtrado y paginado | I1 |
| `GET /api/v1/ordenes/{id}` | Detalle de una orden autorizada | I1 |
| `POST /api/v1/ordenes` | Crear orden completa, online u offline | I2, solo entorno aislado hasta aprobación |

El contrato de respuesta paginada es
`{ "items": [...], "nextCursor": null }`; un cursor no nulo permite pedir
la página siguiente. El orden debe ser estable. Los filtros y las
relaciones se aplican sin ampliar el alcance del usuario.

Errores: `{ "error": { "code": "...", "message": "...", "details": [] }, "requestId": "..." }`.
Sin sesión: `401`; sin permiso: `403` o `404` según política acordada;
entrada inválida: `422`; conflicto/idempotencia: `409`; servicio no
disponible: `503`. No confundir error de consulta con lista vacía.
El contrato OpenAPI y ejemplos sintéticos serán la fuente de verdad antes
de implementar consumidores. Versionar los cambios incompatibles.

### 5.3 Contrato de creación de orden

El mismo endpoint procesa una carga online o una operación guardada offline:

```json
{
  "operationId": "uuid-generado-en-el-dispositivo",
  "contractVersion": 1,
  "campana": "2026-2027",
  "fecha": "2026-10-01",
  "campoId": "10",
  "cultivoId": "20",
  "laborId": "30",
  "loteIds": ["40", "41"],
  "superficieHa": "110.00",
  "superficieProductoHa": null,
  "variedad": null,
  "prescripcionVariable": null,
  "insumos": [{"insumoId": "50", "dosis": "1.25"}],
  "observaciones": ""
}
```

`operationId` se conserva en todos los reintentos de una misma operación
inalterada. El backend obtiene usuario y cliente de la sesión, nunca del
cuerpo, y asigna el número definitivo. El resultado aceptado incluye
`operationId`, `ordenId` y `numeroOrden`. El alcance de la numeración por
campo y campaña refleja el prototipo, pero debe confirmarse.

El desglose de superficie por lote existe en la interfaz; no se ha
confirmado cómo se persiste. Antes de prometer fidelidad, relevarlo y
acordar su contrato y eventuales cambios compatibles en la base.
La superficie trabajada y la superficie con producto tienen usos distintos:
la interfaz actual indica que la segunda determina el consumo de insumos.
Validar fórmulas y límites con negocio antes de convertirlos en reglas.

## 6. Especificación offline

### 6.1 Preparación y captura

- Sincronizar previamente una copia de los catálogos y plan de siembra
  autorizados para el usuario y la campaña. Informar fecha y estado de
  actualización; no declarar que una campaña está lista si falló la descarga.
- La primera autenticación requiere conexión. El acceso posterior offline,
  duración, desbloqueo en dispositivo compartido y tratamiento al cerrar
  sesión son decisiones de seguridad pendientes; no simular verificación de
  contraseña sin conexión.
- Guardar orden provisional y operación de cola en una transacción local.
  Si falla el almacenamiento, informar el error y conservar los datos
  visibles para recuperarlos.
- Separar caché y cola por usuario y cliente; no transmitir ni mostrar los
  pendientes de otra identidad. No borrar automáticamente pendientes en un
  cambio de usuario o cierre de sesión.
- Presentar estados `pendiente`, `sincronizando`, `confirmada` y
  `requiere_correccion`; la orden provisional no tiene número definitivo.
  La política de uso operativo de órdenes provisionales debe aprobarse.

### 6.2 Sincronización

- La sincronización se inicia al abrir la aplicación o recuperar conexión;
  no depender exclusivamente de tareas de fondo del navegador.
- Enviar cada orden con su `operationId` estable y token válido. Si la
  sesión venció, detener y solicitar reautenticación; conservar la cola.
- En el servidor, validar permisos y reglas actuales y guardar orden,
  relaciones, número y registro de idempotencia en una única transacción.
  Dos envíos simultáneos de la misma operación deben producir una sola
  orden. Mismo ID con otro contenido: `409`.
- Tras una respuesta confirmada, persistir localmente el resultado antes de
  retirar la operación pendiente. Si se pierde la respuesta, el reintento
  debe recuperar el resultado anterior sin crear duplicados.
- Errores transitorios: conservar y reintentar con espera limitada y visible.
  Errores de negocio/permisos: conservar como `requiere_correccion` con
  causa y acción; no reintentar indefinidamente.
- Definir versión de caché y cola, compatibilidad entre versiones y
  migraciones locales; una actualización no puede descartar pendientes.
  Considerar cuota, limpieza del navegador, pérdida del dispositivo y
  ausencia de garantía de ejecución en segundo plano.

## 7. Base de datos y autorización

**Antes de I2:** obtener el esquema completo sin datos, revisar funciones,
secuencias, claves foráneas, índices, vistas, triggers, RLS, grants,
extensiones y configuración relevante de Auth. Comparar versión mayor de
PostgreSQL y diferencias con [Schema.sql](./Schema.sql). No versionar el
volcado sin revisar secretos y contenido sensible.

Construir una línea base reproducible en SBX y datos ficticios para al
menos dos clientes y los roles aplicables. Verificar que se instala desde
cero y reproducir permisos con usuarios reales de prueba, sin `service_role`.
Documentar las diferencias con producción antes de proponer cambios.

Para I2, diseñar una migración compatible que garantice idempotencia y
numeración concurrente. Antes de crear restricciones, detectar duplicados
existentes y definir su tratamiento. Todo cambio a la base requiere revisión,
prueba de restauración y autorización; no aplicar migraciones en producción
durante el desarrollo inicial.

## 8. Plan para agentes independientes

Un coordinador mantiene la integración, el contrato y las decisiones; cada
agente trabaja en una rama o worktree separado. Los agentes no deben copiar
credenciales ni usar los mismos archivos compartidos al mismo tiempo.

| ID / agente | Trabajo y entregable | Depende de | Aceptación mínima |
|---|---|---|---|
| A0 Coordinación | Fijar stack, puertos, scripts, contrato OpenAPI y matriz de decisiones; definir fixtures | Ninguno | Contratos revisados, tareas asignables y sin secretos |
| A1 Inventario funcional | Inventario por pantalla, reglas, cálculos, permisos y brechas; marcar lo no verificado | Ninguno | Trazabilidad a código y escenarios de prueba, sin afirmar esquema completo |
| A2 Datos y seguridad | Comparar esquema completo cuando esté disponible; preparar base local, migraciones y RLS de prueba | Acceso al esquema completo; A0 para integración | Reconstrucción local; matriz de permisos con dos clientes; sin cambios remotos |
| A3 Infraestructura | Preparar ejecución cotidiana de web/API en Windows nativo, configuración y CI; conservar SBX para pruebas aisladas autorizadas | A0 | Inicio reproducible, health checks y servicios locales solo en loopback por defecto |
| A4 Contratos y autenticación | Implementar contratos I1, verificación JWT, resolución autorizada de identidad y errores | A0 | `401`/`403`, sin roles inventados ni claves privilegiadas |
| A5 Backend consultas | Implementar catálogo e historial/detalle con paginación y contexto del usuario | A0, A4 | Filtros correctos, aislamiento probado, errores diferenciados |
| A6 Frontend consulta | Implementar acceso, navegación, catálogos y órdenes en modo lectura con mocks de contrato | A0; integración con A4 y A5 | Estados de carga/error/vacío, filtros y navegación móvil |
| A7 Diseño transaccional | Diseñar y probar creación de órdenes, numeración e idempotencia en base aislada | A0, A2, decisiones de negocio | Atomicidad, concurrencia, permisos y reintentos probados |
| A8 Frontend offline | Implementar caché, cola y estados según contrato; usar servidor simulado al principio | A0; integración con A7 y A2 | Recuperación tras recarga, reintento y cambio de usuario sin pérdida ni fuga |
| A9 Módulos restantes | Migrar planificación, stock, presupuestos, comercial y reportes por submódulos | A1 y A2; I2 según módulo | Comparación de resultados contra casos aprobados y permisos por módulo |
| A10 Integración y liberación | E2E, revisión de seguridad, reconciliación, despliegue piloto y rollback | Incremento a liberar | Puertas de aceptación de sección 9 cumplidas |

**Paralelismo:** A1 y A0 pueden comenzar juntos. A2 puede investigar el
esquema existente en paralelo, pero la línea base queda bloqueada hasta
recibir el volcado completo. Tras A0, A3, A4 y A6 con mocks pueden avanzar
en paralelo. A5 depende de A4. A7 y A8 se desarrollan en paralelo después
de acordar contrato y reglas; su integración requiere A2 y A7. A9 se divide
por dominio tras el inventario; A10 integra cada incremento.

Cada entrega debe incluir: archivos modificados, decisiones y supuestos,
comandos de validación y resultados, limitaciones, compatibilidad y
dependencias pendientes. El coordinador resuelve conflictos de contrato y
ejecuta las pruebas de integración; ningún agente debe introducir un
comportamiento diferente del acordado sin registrarlo.

## 9. Pruebas y puertas de aceptación

### Puerta I1: lectura

- Iniciar web y API localmente; autenticar usuario de consulta con Supabase
  actual sin insertar, modificar ni eliminar registros.
- Obtener catálogo e historial autorizados; filtros y paginación producen
  resultados consistentes. Manejar correctamente cero resultados y errores.
- Con fixtures locales, probar que un usuario no puede consultar registros
  de otro cliente, ni obtener más datos cambiando IDs o filtros.
- Probar token ausente, inválido y vencido; nunca usar la clave privilegiada
  para suplir permisos o errores.

### Puerta I2: escritura y offline, solo en entorno aislado

1. Crear una orden completa online y verificar orden, lotes e insumos.
2. Forzar fallo al guardar una relación: no queda ninguna escritura parcial.
3. Guardar offline, cerrar y abrir, reconectar: se crea una sola orden.
4. Perder la respuesta y reintentar; dos envíos simultáneos de la misma
   operación: un solo resultado. Mismo ID con contenido diferente: `409`.
5. Crear órdenes distintas concurrentemente: números no duplicados según el
   alcance aprobado.
6. Sesión vencida, permisos revocados y datos maestros modificados:
   pendientes preservados y explicación de la acción requerida.
7. Usuario distinto en el mismo navegador: no ve ni sincroniza pendientes
   ajenos. Comprobar cuota, errores de IndexedDB y actualización de la PWA.
8. Reconciliar los campos y resultados de casos ficticios contra el
   prototipo y las reglas validadas por negocio.

### Puerta de producción

Contar con respaldo y restauración probados, revisión de RLS y permisos,
observabilidad sin secretos, pruebas de carga razonables, plan de
despliegue y reversión. No activar escritura hasta aprobación explícita.
El piloto debe contemplar usuarios con versiones antiguas y órdenes
pendientes en el IndexedDB del prototipo.

## 10. Migración y operación

1. Mantener el prototipo funcionando mientras se desarrolla la aplicación
   nueva en rutas o entorno separados. Evitar que sus escrituras omitan las
   garantías nuevas durante la convivencia; coordinar restricciones y corte.
2. Versionar esquema y migraciones; ensayar restauración en SBX.
3. Incorporar lectura y comparar resultados; luego habilitar escritura
   solo para un piloto autorizado.
4. Antes del corte, inventariar y sincronizar las colas offline del
   prototipo por dispositivo. Si no pueden vaciarse, definir un proceso
   seguro de recuperación antes de retirar la versión anterior.
5. Mantener el origen cuando sea posible: IndexedDB y service workers
   pertenecen al origen. Un cambio de URL requiere un plan explícito para
   datos locales, sesiones, instalaciones y cachés.
6. Monitorear fallos de sincronización, tiempos y errores sin registrar
   contenido sensible; disponer de rollback de aplicación y un procedimiento
   seguro de recuperación de datos que no descarte escrituras posteriores.

## 11. Decisiones y dependencias pendientes

1. Obtener la contraseña por canal seguro y exportar el esquema completo;
   confirmar versión PostgreSQL y permisos efectivos.
2. Confirmar roles, alcance de cada usuario/cliente y aislamiento; contar
   con cuentas y datos ficticios para pruebas.
3. Decidir si una orden provisional puede ejecutarse, imprimirse o enviarse
   antes de su confirmación, y cómo se identifica.
4. Definir plazo y condiciones del acceso offline, dispositivos compartidos,
   revocación, cierre de sesión y recuperación de pendientes.
5. Acordar reglas de numeración, superficies por lote, dosis, redondeo,
   transiciones de estado y resolución de conflictos.
6. Decidir prioridades y criterios de equivalencia de dictado, PDF,
   WhatsApp, Excel, administración y reportes.
7. Elegir plataforma definitiva para el backend, dominios, ambientes,
   presupuesto de infraestructura y responsables operativos.

Mientras estas decisiones o el esquema estén pendientes, el trabajo
permitido es el inventario, la infraestructura, los contratos, los mocks y
la lectura autorizada. No asumir que esos trabajos equivalen a una solución
offline o de escritura lista para producción.
