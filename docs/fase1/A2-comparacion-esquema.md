# A2: Comparación de esquema real contra referencias

**Fecha:** 2026-11-27
**Fuente:** `schema-remoto.sql` (dump remoto, 126125 bytes)
**Referencia:** `Schema.sql`

## Resultado ejecutivo

- El dump real contiene 34 tablas públicas.
- `Schema.sql` contiene las mismas 34 tablas; no hay tablas nuevas ni faltantes.
- El dump contiene 80 políticas RLS, 10 funciones públicas y 34 tablas con RLS habilitado.
- `vista_stock_ppp` existe en el dump y está definida con `security_invoker=true`.
- `ordenes.costo_labor_usd` no existe.
- Existe `presupuesto_labores.costo_labor_usd_ha`, que es otra columna y pertenece a presupuestos laborales.
- El esquema real incluye muchas vistas adicionales que no estaban listadas en `Schema.sql`.
- `schema-remoto.sql` contiene DDL/RLS/grants. Las cinco apariciones de `INSERT INTO` están dentro de los cuerpos de `handle_new_user` y `procesar_nuevo_operador`; no son sentencias de seed ejecutadas al crear las funciones. El dump sigue ignorado y no debe versionarse ni copiarse a reportes.

## Tablas

Las 34 tablas coincidentes son:

- `campanas`, `campo_usuarios`, `campos`, `cliente_operadores`
- `compras_insumos`, `cultivos`, `depositos`, `establecimiento_condiciones_campana`
- `estimaciones_produccion`, `insumos`, `insumos_ordenes`, `labores`, `lotes`
- `opciones_comerciales`, `operadores_pendientes`, `orden_lotes`, `ordenes`
- `perfiles`, `plan_siembra`, `presupuesto_campos`, `presupuesto_insumos_precios`
- `presupuesto_labor_insumos`, `presupuesto_labores`, `presupuesto_precios_insumos`
- `presupuesto_precios_labores`, `presupuestos_cultivo`, `solicitudes_alta`
- `stock_campo`, `tarifas_suscripcion`, `tipos_insumo`, `tipos_labor`
- `usuario_campos`, `ventas_campos`, `ventas_granos`

No se detectaron tablas exclusivas del dump ni faltantes frente a `Schema.sql`.

## Columnas relacionadas con costo laboral

### Ausente: `ordenes.costo_labor_usd`

El dump no contiene esa columna dentro de `public.ordenes`. El prototipo intenta leer y escribir `costo_labor_usd` en esa tabla (referencias en `index.html`). Esta funcionalidad no tiene una columna compatible confirmada en el esquema real y requiere decisión/migración explícita antes de I2 o I4.

### Presente: `presupuesto_labores.costo_labor_usd_ha`

El dump contiene:

```text
presupuesto_labores.costo_labor_usd_ha numeric(8,2) DEFAULT 0.00
```

Es una columna diferente de `ordenes.costo_labor_usd`. No debe asumirse que es equivalente.

## Vista stock PPP

`public.vista_stock_ppp` existe en el dump remoto.

Está creada como:

```text
CREATE OR REPLACE VIEW public.vista_stock_ppp
WITH (security_invoker='true')
```

Esto significa que el acceso a datos depende de la identidad que consulta y de las políticas RLS aplicables al usuario. Debe comprobarse con cuentas autenticadas de dos clientes antes de permitir la integración.

## RLS y autorización

El dump confirma RLS en todas las 34 tablas públicas.

Políticas importantes verificadas:

- `Lectura campos` e `Escritura campos`.
- `Lectura lotes` y `Escritura lotes`.
- `Lectura ordenes` y escritura/actualización/borrado de órdenes propias o compartidas.
- `Lectura insumos publicos o propios` y `Gestion insumos propios`.
- `Lectura labores publicas o propias` y `Gestion labores propias`.
- `Acceso perfiles`, `leer_propio_perfil` y `leer_propio_vinculo_operador`.
- Políticas separadas para presupuestos, ventas, compras, stock y tablas hijas.

Funciones relacionadas con autorización:

- `es_central`
- `es_solo_lectura`
- `mi_cliente_id`
- `mis_campos_compartidos`
- `puede_acceder_campo`
- `tiene_acceso_cliente`
- `procesar_nuevo_operador`
- `handle_new_user`
- `limpiar_datos_demo_24h`
- `resetear_usuario_demo`

No se deben asumir los roles ni el alcance solo por nombres de políticas: hace falta probar con usuarios reales/ficticios y casos A/B.

## Hallazgos de seguridad

- El dump otorga `ALL` a `anon`, `authenticated` y `service_role` en muchas tablas y secuencias según los grants actuales.
- Las políticas RLS deben ser la barrera efectiva para datos fuera del alcance del usuario.
- La existencia de RLS no prueba que esté correctamente configurada ni que cubra todos los casos.
- No se usa `service_role` en el frontend ni en las reglas de backend del proyecto.
- El dump no sustituye una prueba funcional con dos clientes, operadores compartidos y usuarios de consulta.

## Vistas adicionales

El dump contiene vistas que no están materializadas en `Schema.sql` como estructura de referencia:

- `vista_consumo_insumo_labor`
- `vista_consumo_insumos_lote`
- `vista_consumo_labor`
- `vista_consumo_labor_campo_cultivo`
- `vista_consumo_lote`
- `vista_consumo_por_campo`
- `vista_consumo_por_cultivo`
- `vista_consumo_por_lote`
- `vista_consumo_por_tipo_cultivo`
- `vista_consumo_tipo_cultivo`
- `vista_consumo_tipo_insumo_cultivo`
- `vista_costos_por_cultivo`
- `vista_movimientos_inventario`
- `vista_plan_siembra_campo_cultivo`
- `vista_resumen_lotes`
- `vista_resumen_ordenes_lote`
- `vista_resumen_ordenes_por_lote`
- `vista_stock_campo`
- `vista_stock_ppp`
- `vista_superficie_labor_campo`
- `vista_superficie_por_cultivo_labor`
- `vista_superficie_por_labor_campo_cultivo`

## Gate G1

El usuario confirma que G1 está cerrado. La comparación de estructura registra:

- Tablas: iguales.
- RLS: presente en las 34 tablas del esquema remoto.
- Políticas: verificadas por conteo y inventario.
- Funciones y vistas: disponibles en el dump.
- Brechas para cerrar I1: acceso funcional y cuentas de prueba A/B (decisión 2 parcialmente resuelta).

La integración I1 real no se considera cerrada hasta probar JWT, rol, cliente y aislamiento con dos identidades reales/ficticias sobre el esquema remoto.
