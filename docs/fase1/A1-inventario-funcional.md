# A1: Inventario funcional del prototipo

**Estado:** verificado por lectura de código (`index.html`, `Schema.sql`). No se accedió a Supabase ni se ejecutó el prototipo contra la base.

**Alcance de esta versión:** llamadas directas a Supabase, pantallas y funciones, permisos aparentes y funciones pendientes. Las marcas siguen esta convención:

- **V**: verificado en código (referencia de línea indicada).
- **NV**: no verificado; requiere esquema completo (A2), RLS o prueba funcional.

Las líneas corresponden a `index.html` en la versión del commit `c897de8`.

---

## 1. Acceso directo a Supabase desde el navegador

El prototipo llama a la base desde el navegador con la clave `anon` (V: línea 1080-1083; el token tiene `role: "anon"`, la clave no se transcribe aquí). **Todas** las lecturas y escrituras pasan por `sb.from(...)`, sin API intermedia. Esto significa que cualquier regla de negocio y de permisos depende de RLS, que no está verificada (NV: `Schema.sql` no contiene políticas, funciones ni `ENABLE ROW LEVEL SECURITY`).

### 1.1 Escrituras (alta, edición, borrado)

| Área | Operación | Tabla(s) | Referencia | Estado |
|---|---|---|---|---|
| Maestros | `update` y `delete` genéricos | `cultivos`, `labores`, `lotes`, `campos`, `depositos` (y tabla variable) | 1181-1234 | V |
| Maestros | alta | `depositos`, `campos`, `cultivos`, `labores`, `insumos`, `lotes` | 1382, 1893-1949, 2172-2175, 6282-6328 | V |
| Operadores | alta de usuario por `signUp` desde el navegador, `upsert` en `perfiles` con el rol elegido en pantalla, `cliente_operadores`, `usuario_campos` | `perfiles`, `cliente_operadores`, `usuario_campos` | 1318-1372 | V |
| Órdenes | alta, edición, borrado en cascada manual | `ordenes`, `orden_lotes`, `insumos_ordenes` | 2230-2250, 2434-2438 | V |
| Órdenes | costos y estado de facturación | `ordenes` (`costo_labor_usd`, `estado_facturacion`) | 2311-2318 | V (columna NV, ver 3.2) |
| Órdenes offline | sincronización: alta de orden, luego relaciones en pasos separados | `ordenes`, `orden_lotes`, `insumos_ordenes` | 1740-1768 | V |
| Plan de siembra | alta, edición, borrado; actualiza `ordenes.cultivo_id` en lote | `plan_siembra`, `ordenes` | 3084-3198 | V |
| Compras | alta, edición, anulación | `compras_insumos` | 2715-2808 | V |
| Presupuestos | alta, edición, borrado en cascada manual, precios maestros | `presupuestos_cultivo`, `presupuesto_labores`, `presupuesto_labor_insumos`, `presupuesto_precios_insumos`, `presupuesto_precios_labores`, `presupuesto_campos`, `labores` | 3574-3659, 3756-3829, 4066-4079 | V |
| Comercial | estimaciones, ventas forward, opciones | `estimaciones_produccion`, `ventas_granos`, `ventas_campos`, `opciones_comerciales` | 4236-4357 | V |
| Comercial | borrado genérico | tabla variable | 4229-4231 | V |
| Administración | cambio de estado de solicitudes de alta | `solicitudes_alta` | 6667-6669 | V |
| Administración | alta de solicitud de alta | `solicitudes_alta` | 6545 | V |
| Importación | alta masiva de depósitos, campos, lotes desde Excel | `depositos`, `campos`, `lotes` | 6246-6328 | V |

### 1.2 Lecturas

| Pantalla | Tablas | Referencia | Estado |
|---|---|---|---|
| Carga inicial (caché offline) | `depositos`, `campos`, `lotes`, `cultivos`, `labores`, `plan_siembra`, `tipos_insumo`, `insumos`, `ordenes`, `presupuestos_cultivo`, `estimaciones_produccion` | 1524-1579 | V |
| Historial de órdenes | `ordenes` con joins a `campos`, `cultivos`, `labores`, `orden_lotes`, `lotes` (límite 100) | 2270 | V |
| Detalle de orden | `ordenes`, `insumos_ordenes`, `orden_lotes` | 2328-2330, 2590-2591 | V |
| Plan de siembra | `plan_siembra` con joins; límite 10000 | 3175 | V |
| Presupuestos | `presupuestos_cultivo` y sus hijas | 3332-3333, 3865-3889, 3982-3997 | V |
| Maestro de precios | `presupuesto_precios_insumos`, `presupuesto_labores`, `presupuesto_precios_labores` | 3439-3490 | V |
| Compras | `compras_insumos` con joins | 2724, 2822 | V |
| Comercial | `estimaciones_produccion`, `ventas_granos`, `opciones_comerciales` | 4161-4209 | V |
| Reportes productivos | `ordenes` (límite 10000), `plan_siembra` (10000), `presupuestos_cultivo`, `presupuesto_labor_insumos`, `presupuesto_precios_insumos` | 4926, 5010, 5174-5222, 5291 | V |
| Reportes comerciales y posición | `estimaciones_produccion`, `ventas_granos`, `opciones_comerciales`, `plan_siembra` | 4478-4496 | V |
| Reporte de stock PPP | `vista_stock_ppp` | 3411, 5079 | V (uso); NV (existencia en el esquema real) |
| Reporte de suscripciones | `perfiles` (todos los clientes y operadores), `lotes`, `tarifas_suscripcion` | 6010-6019 | V |
| Autenticación | `auth.signInWithPassword`, `auth.getSession`, `auth.signOut`, `perfiles.rol`, `cliente_operadores.cliente_id` | 1407-1466, 1496 | V |

**Cumplimiento de límites:** algunas lecturas usan `.limit(...)` (2000 a 15000). Si los datos superan el límite, el prototipo muestra un conjunto truncado sin advertirlo (NV: no se comprobó el volumen real).

---

## 2. Pantallas y funciones

Agrupadas por menú. "Escritura" indica si la pantalla tiene acciones que modifican datos.

| Pantalla / menú | Funciones principales (líneas) | Escritura | Estado |
|---|---|---|---|
| Inicio de sesión | `realizarLogin` (1432), `asignarRolYEntrar` (1460), `cerrarSesion` (1493), `inicializarApp` (1502) | No | V |
| Gestión productiva | Carga de órdenes (`ordenForm`, 2215-2255), historial (2261), edición (2324), borrado (2434), costos (2305-2318), comprobante PDF (2446-2538), WhatsApp (2545-2587) | Sí | V |
| Gestión productiva | Plan de siembra (`guardarPlanSiembra` 3019, historial 3169, borrado 3196), matriz (4093) | Sí | V |
| Altas maestras | Depósitos, campos, cultivos, labores, insumos (1881-1949, 2138-2183) | Sí | V |
| Presupuestos y stocks | Armar presupuesto (`guardarPresupuesto` 3756), maestro de precios (`guardarTodosPreciosMaestro` 3574), clonación (3318), presupuestos cargados (3855-4079) | Sí | V |
| Presupuestos y stocks | Galpón / compras (`registrarCompraInsumo` 2767, historial 2817) | Sí | V |
| Comercial | Estimación de rinde (`guardarEstimacionComercial` 4236), boletos forward (4333), opciones (4352), historial (4161) | Sí | V |
| Reportes productivos | Historia clínica (4942), horas trabajadas (4975), avance de siembra (5002), insumos utilizados (5042), stock PPP (5070), márgenes (5136) | No | V |
| Reportes comerciales | Posición comercial (4478) | No | V |
| Reportes económicos | Presupuesto global (5649), márgenes (5136) | No | V |
| Panel central y administración | Suscripciones (6010), tarifas (6477), solicitudes de alta (6465-6669), crear operador (1318) | Sí | V |
| Importación Excel | Plantilla (6093), vista previa (6130), importación (6246-6358) | Sí | V |
| Dictado por voz | `toggleDictadoVozOrden` (6772), interpretación (6890-7103) | Carga de orden | V (depende de reconocimiento del navegador; NV en otros navegadores) |
| Exportación | Imprimir (4362), Excel (4400) | No | V |
| Modo solo lectura | `aplicarModoSoloLectura` (6365-6446) | No | V |
| Caché offline | `cachearTablasMaestras` (1524), `cambiarCampanaOffline` (1599), `sincronizarOrdenesPendientes` (1740) | Sí | V |

---

## 3. Hallazgos de seguridad y consistencia

Estos puntos son insumos para el diseño de I1 e I2. No son conclusiones de auditoría: cada uno requiere confirmar RLS y grants (A2).

### 3.1 Riesgos altos

1. **Rol decidido en el navegador por el correo electrónico.** Si el usuario no tiene fila en `perfiles`, el prototipo asigna `central` cuando el correo contiene `sojo` y `cliente` en caso contrario (1409, 1454). Si la lectura de `perfiles` falla, usa el rol guardado en `localStorage` (1414-1415). El control de privilegios no está en el servidor. (V)
2. **Modo solo lectura solo oculta botones.** `aplicarModoSoloLectura` añade la clase `solo-escritura` (6365-6446). Cualquiera con la clave `anon` puede llamar a `sb.from(...).insert/update/delete` desde la consola. Si RLS no restringe por rol, el "solo lectura" no es real. (V el mecanismo; NV la política efectiva)
3. **Alta de usuarios y de roles desde el navegador.** `crearOperador` (1318-1372) hace `signUp` con la clave `anon` y escribe en `perfiles` el rol elegido en un `select`. Si RLS permite `upsert` a usuarios autenticados, cualquier usuario podría asignarse el rol `central`. (V el código; NV la política)
4. **Datos de sesión en `localStorage`.** `barbechando_usuario_offline` guarda `id`, `email`, `rol` y `cliente_id` en texto plano (1472). Esto no incluye contraseña, pero facilita manipulación del rol offline. (V)
5. **Los reportes leen tablas completas de otros clientes.** `generarReporteSuscripciones` lee todos los `perfiles` y `lotes` (6017-6018). Si RLS no filtra, cualquier cuenta autenticada accede a datos de terceros. (V el código; NV la política)

### 3.2 Brechas con el esquema de referencia

- **`ordenes.costo_labor_usd`:** no existe en `Schema.sql` (la única coincidencia es `presupuesto_labores.costo_labor_usd_ha`, otra columna). El prototipo la lee y escribe (2285, 2295, 2318). Debe confirmarse en el esquema real antes de I2. (V)
- **`vista_stock_ppp`:** no aparece en `Schema.sql`. Se usa en 3411 y 5079. (V)
- **Tablas del esquema de referencia sin uso literal en el código:** `tipos_labor`, `campo_usuarios`, `stock_campo`, `presupuesto_insumos_precios`, `establecimiento_condiciones_campana`, `campanas`, `operadores_pendientes`. Puede haber uso dinámico (tabla variable); NV. (V sin uso literal)
- **Tablas usadas por el código que sí existen en `Schema.sql`:** `perfiles`, `cliente_operadores`, `usuario_campos`, `ordenes`, `orden_lotes`, `insumos_ordenes`, `plan_siembra`, `presupuestos_cultivo`, `presupuesto_labores`, `presupuesto_precios_insumos`, `presupuesto_precios_labores`, `presupuesto_labor_insumos`, `presupuesto_campos`, `compras_insumos`, `ventas_granos`, `ventas_campos`, `opciones_comerciales`, `estimaciones_produccion`, `campos`, `lotes`, `insumos`, `cultivos`, `labores`, `depositos`, `tipos_insumo`, `tarifas_suscripcion`, `solicitudes_alta`. (V)
- **`Schema.sql` no contiene** políticas RLS, funciones, vistas, triggers ni grants. (V)

### 3.3 Integridad de la orden

- **Número de orden calculado en el cliente.** El siguiente número se toma de un `select` previo (1751-1752, 2230-2231). Dos dispositivos pueden obtener el mismo número. (V)
- **Creación en pasos separados.** La orden se inserta primero (1753), y luego sus lotes e insumos en `for` independientes (1756-1757, 2246-2250). Si un paso falla, queda una orden parcial. En la sincronización offline, si falla después del alta, el reintento crea una segunda orden. (V)
- **Errores silenciados.** En `sincronizarOrdenesPendientes`, cada inserción de relación no revisa `error` (1756-1757). El banner indica éxito aunque una relación no se haya guardado. (V)

---

## 4. Funciones pendientes de inventario detallado

Requieren un inventario específico antes de planificar. No se consideran migradas por completar I1 o I2.

| Función | Ubicación | Dependencias | Prioridad (decisión 6) |
|---|---|---|---|
| Importación Excel de estructura | 6093-6358 | `depositos`, `campos`, `lotes`; no transaccional | Pendiente |
| PDF de orden | 2446-2538 | Datos de orden; generación en cliente | Pendiente |
| WhatsApp | 2545-2587 | Compartir por API externa; NV en configuración | Pendiente |
| Dictado por voz | 6735-7194 | API de reconocimiento del navegador | Pendiente |
| Solicitudes de alta | 6465-6669 | `solicitudes_alta`; envío de correo con `timeout` (6572) | Pendiente |
| Suscripciones y tarifas | 6010-6100, 6477 | `perfiles`, `lotes`, `tarifas_suscripcion` | Pendiente |

---

## 5. Puntos no verificados (dependen de A2 o de prueba funcional)

1. Políticas RLS y grants de cada tabla.
2. Existencia de `vista_stock_ppp` y de `ordenes.costo_labor_usd` en la base real.
3. Comportamiento de `signUp` con la clave `anon` en el proyecto actual (confirmación de correo, límites).
4. Volumen real de datos frente a los límites `.limit(...)`.
5. Comportamiento del dictado y de WhatsApp en navegadores distintos de Chromium.
6. Contenido de las respuestas de error de Supabase, para diseñar el mapeo a códigos 401, 403, 404, 409 y 503.

---

## 6. Referencias cruzadas

- Esquema de referencia: `Schema.sql` (no ejecutable; no es fuente completa).
- Fuente de verdad para contratos: `packages/contracts/src/index.ts` (fase 0).
- Plan: `task_plan.md`, Fase 1 (A1).
