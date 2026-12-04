-- Datos sintéticos para validar lecturas I1 en el proyecto Supabase DEV.
-- Ejecutar únicamente en el proyecto nuevo de desarrollo.
-- No crea ni modifica auth.users/perfiles y no contiene DELETE/TRUNCATE.
-- El rol `admin` sigue siendo global; solo cliente y operador se vinculan.
-- El operador queda asignado a un solo campo para probar el alcance por campo.
-- Es repetible: reutiliza filas con nombres/markers DEV-SEED y no las borra.

DO $dev_seed$
DECLARE
  v_client_ids uuid[];
  v_operator_ids uuid[];
  v_admin_ids uuid[];
  v_client_id uuid;
  v_operator_id uuid;
  v_campaign_id bigint;
  v_crop_id integer;
  v_labor_id integer;
  v_labor_owner uuid;
  v_input_type_id integer;
  v_input_id integer;
  v_field_assigned_id integer;
  v_field_unassigned_id integer;
  v_field_owner uuid;
  v_lot_assigned_id integer;
  v_lot_unassigned_id integer;
  v_lot_owner uuid;
  v_order_assigned_id integer;
  v_order_unassigned_id integer;
  v_order_owner uuid;
  v_order_field_id bigint;
  v_matches bigint;
BEGIN
  -- Resolver los perfiles ya creados sin copiar sus UUID/email al script.
  -- Fallar ante roles ausentes o ambiguos, en vez de asociar el usuario equivocado.
  SELECT array_agg(id) INTO v_client_ids
  FROM public.perfiles
  WHERE lower(rol) = 'cliente';

  SELECT array_agg(id) INTO v_operator_ids
  FROM public.perfiles
  WHERE lower(rol) = 'operador';

  SELECT array_agg(id) INTO v_admin_ids
  FROM public.perfiles
  WHERE lower(rol) = 'admin';

  IF coalesce(cardinality(v_client_ids), 0) <> 1 THEN
    RAISE EXCEPTION 'Se esperaba exactamente un perfil con rol cliente en DEV';
  END IF;
  IF coalesce(cardinality(v_operator_ids), 0) <> 1 THEN
    RAISE EXCEPTION 'Se esperaba exactamente un perfil con rol operador en DEV';
  END IF;
  IF coalesce(cardinality(v_admin_ids), 0) <> 1 THEN
    RAISE EXCEPTION 'Se esperaba exactamente un perfil con rol admin en DEV';
  END IF;

  v_client_id := v_client_ids[1];
  v_operator_id := v_operator_ids[1];

  -- Catálogos base.
  INSERT INTO public.campanas (nombre, firma)
  VALUES ('2026-2027', 'DEV-SEED-CLIENTE1')
  ON CONFLICT (nombre, firma) DO NOTHING;

  SELECT id INTO v_campaign_id
  FROM public.campanas
  WHERE nombre = '2026-2027' AND firma = 'DEV-SEED-CLIENTE1';

  IF v_campaign_id IS NULL THEN
    RAISE EXCEPTION 'No se pudo resolver la campaña DEV-SEED';
  END IF;

  INSERT INTO public.cultivos (nombre)
  VALUES ('DEV-SEED Maíz')
  ON CONFLICT (nombre) DO NOTHING;

  SELECT id INTO v_crop_id
  FROM public.cultivos
  WHERE nombre = 'DEV-SEED Maíz';

  INSERT INTO public.labores (nombre, requiere_insumos, costo_default_usd, cliente_id, es_publico)
  VALUES ('DEV-SEED Aplicación', true, 25.00, v_client_id, false)
  ON CONFLICT (nombre) DO NOTHING;

  SELECT id INTO v_labor_id
  FROM public.labores
  WHERE nombre = 'DEV-SEED Aplicación';

  SELECT cliente_id INTO v_labor_owner
  FROM public.labores
  WHERE id = v_labor_id;

  IF v_labor_id IS NULL OR v_labor_owner IS DISTINCT FROM v_client_id THEN
    RAISE EXCEPTION 'La labor DEV-SEED existente no pertenece al cliente de prueba';
  END IF;

  INSERT INTO public.tipos_insumo (nombre)
  VALUES ('DEV-SEED Fertilizante')
  ON CONFLICT (nombre) DO NOTHING;

  SELECT id INTO v_input_type_id
  FROM public.tipos_insumo
  WHERE nombre = 'DEV-SEED Fertilizante';

  IF v_crop_id IS NULL OR v_labor_id IS NULL OR v_input_type_id IS NULL THEN
    RAISE EXCEPTION 'No se pudieron resolver los catálogos DEV-SEED';
  END IF;

  -- `insumos` no tiene una restricción UNIQUE por nombre en el esquema actual.
  SELECT count(*) INTO v_matches
  FROM public.insumos
  WHERE nombre = 'DEV-SEED Fertilizante inicial';

  IF v_matches > 1 THEN
    RAISE EXCEPTION 'Hay más de un insumo con el marcador DEV-SEED esperado';
  ELSIF v_matches = 0 THEN
    INSERT INTO public.insumos
      (nombre, unidad_medida, precio, tipo_insumo_id, created_by, es_publico, cliente_id)
    VALUES
      ('DEV-SEED Fertilizante inicial', 'kg/ha', 12.50, v_input_type_id, v_client_id, false, v_client_id)
    RETURNING id INTO v_input_id;
  ELSE
    SELECT id, cliente_id INTO v_input_id, v_field_owner
    FROM public.insumos
    WHERE nombre = 'DEV-SEED Fertilizante inicial';

    IF v_field_owner IS DISTINCT FROM v_client_id THEN
      RAISE EXCEPTION 'El insumo DEV-SEED existente no pertenece al cliente de prueba';
    END IF;
  END IF;

  -- Dos campos del cliente: el operador tendrá acceso solo al primero.
  INSERT INTO public.campos (nombre, user_id, firma, cliente_id)
  VALUES ('DEV-SEED Cliente1 Campo A', v_client_id, 'DEV-SEED-CLIENTE1', v_client_id)
  ON CONFLICT (nombre) DO NOTHING;

  SELECT id, cliente_id INTO v_field_assigned_id, v_field_owner
  FROM public.campos
  WHERE nombre = 'DEV-SEED Cliente1 Campo A';

  IF v_field_assigned_id IS NULL OR v_field_owner IS DISTINCT FROM v_client_id THEN
    RAISE EXCEPTION 'El campo DEV-SEED Cliente1 Campo A existe con otro dueño';
  END IF;

  INSERT INTO public.campos (nombre, user_id, firma, cliente_id)
  VALUES ('DEV-SEED Cliente1 Campo B', v_client_id, 'DEV-SEED-CLIENTE1', v_client_id)
  ON CONFLICT (nombre) DO NOTHING;

  SELECT id, cliente_id INTO v_field_unassigned_id, v_field_owner
  FROM public.campos
  WHERE nombre = 'DEV-SEED Cliente1 Campo B';

  IF v_field_unassigned_id IS NULL OR v_field_owner IS DISTINCT FROM v_client_id THEN
    RAISE EXCEPTION 'El campo DEV-SEED Cliente1 Campo B existe con otro dueño';
  END IF;

  -- Vincular operador al cliente y asignarle únicamente Campo A.
  INSERT INTO public.cliente_operadores (cliente_id, operador_id)
  VALUES (v_client_id, v_operator_id)
  ON CONFLICT (cliente_id, operador_id) DO NOTHING;

  INSERT INTO public.usuario_campos (user_id, campo_id)
  VALUES (v_operator_id, v_field_assigned_id)
  ON CONFLICT (user_id, campo_id) DO NOTHING;

  IF EXISTS (
    SELECT 1
    FROM public.usuario_campos
    WHERE user_id = v_operator_id AND campo_id <> v_field_assigned_id
  ) THEN
    RAISE EXCEPTION 'El operador ya tiene otros campos asignados; revisar manualmente antes de probar aislamiento';
  END IF;

  -- Lotes de prueba; se validan por nombre y campo para permitir reejecución.
  SELECT count(*) INTO v_matches
  FROM public.lotes
  WHERE nombre = 'DEV-SEED Cliente1 Lote A1' AND campo_id = v_field_assigned_id;

  IF v_matches > 1 THEN
    RAISE EXCEPTION 'Hay lotes duplicados para DEV-SEED Cliente1 Lote A1';
  ELSIF v_matches = 0 THEN
    INSERT INTO public.lotes (nombre, campo_id, cultivo, superficie_ha, cliente_id)
    VALUES ('DEV-SEED Cliente1 Lote A1', v_field_assigned_id, 'DEV-SEED Maíz', 42.50, v_client_id)
    RETURNING id INTO v_lot_assigned_id;
  ELSE
    SELECT id, cliente_id INTO v_lot_assigned_id, v_lot_owner
    FROM public.lotes
    WHERE nombre = 'DEV-SEED Cliente1 Lote A1' AND campo_id = v_field_assigned_id;

    IF v_lot_owner IS DISTINCT FROM v_client_id THEN
      RAISE EXCEPTION 'El lote DEV-SEED Cliente1 Lote A1 no pertenece al cliente de prueba';
    END IF;
  END IF;

  SELECT count(*) INTO v_matches
  FROM public.lotes
  WHERE nombre = 'DEV-SEED Cliente1 Lote B1' AND campo_id = v_field_unassigned_id;

  IF v_matches > 1 THEN
    RAISE EXCEPTION 'Hay lotes duplicados para DEV-SEED Cliente1 Lote B1';
  ELSIF v_matches = 0 THEN
    INSERT INTO public.lotes (nombre, campo_id, cultivo, superficie_ha, cliente_id)
    VALUES ('DEV-SEED Cliente1 Lote B1', v_field_unassigned_id, 'DEV-SEED Maíz', 31.25, v_client_id)
    RETURNING id INTO v_lot_unassigned_id;
  ELSE
    SELECT id, cliente_id INTO v_lot_unassigned_id, v_lot_owner
    FROM public.lotes
    WHERE nombre = 'DEV-SEED Cliente1 Lote B1' AND campo_id = v_field_unassigned_id;

    IF v_lot_owner IS DISTINCT FROM v_client_id THEN
      RAISE EXCEPTION 'El lote DEV-SEED Cliente1 Lote B1 no pertenece al cliente de prueba';
    END IF;
  END IF;

  -- Orden para campo asignado al operador.
  SELECT count(*) INTO v_matches
  FROM public.ordenes
  WHERE observaciones = 'DEV-SEED:ORDEN-CAMPO-A';

  IF v_matches > 1 THEN
    RAISE EXCEPTION 'Hay órdenes duplicadas para DEV-SEED:ORDEN-CAMPO-A';
  ELSIF v_matches = 0 THEN
    INSERT INTO public.ordenes
      (fecha, observaciones, campo_id, cultivo_id, lote_id, labor_id,
       superficie_ha, campana, estado_facturacion, precio_labor_usd_ha,
       numero_orden, fecha_ejecucion, variedad, cliente_id, superficie_producto_ha)
    VALUES
      (DATE '2026-09-10', 'DEV-SEED:ORDEN-CAMPO-A', v_field_assigned_id,
       v_crop_id, v_lot_assigned_id, v_labor_id, 42.50, '2026-2027',
       'Pendiente', 25.00, 910001, DATE '2026-09-10', 'DEV-SEED híbrido A',
       v_client_id, 40.00)
    RETURNING id INTO v_order_assigned_id;
  ELSE
    SELECT id, cliente_id, campo_id
      INTO v_order_assigned_id, v_order_owner, v_order_field_id
    FROM public.ordenes
    WHERE observaciones = 'DEV-SEED:ORDEN-CAMPO-A';

    IF v_order_owner IS DISTINCT FROM v_client_id
       OR v_order_field_id IS DISTINCT FROM v_field_assigned_id THEN
      RAISE EXCEPTION 'La orden DEV-SEED:ORDEN-CAMPO-A tiene un alcance inesperado';
    END IF;
  END IF;

  -- Orden del segundo campo: cliente/admin la ven; operador no tiene ese campo asignado.
  SELECT count(*) INTO v_matches
  FROM public.ordenes
  WHERE observaciones = 'DEV-SEED:ORDEN-CAMPO-B';

  IF v_matches > 1 THEN
    RAISE EXCEPTION 'Hay órdenes duplicadas para DEV-SEED:ORDEN-CAMPO-B';
  ELSIF v_matches = 0 THEN
    INSERT INTO public.ordenes
      (fecha, observaciones, campo_id, cultivo_id, lote_id, labor_id,
       superficie_ha, campana, estado_facturacion, precio_labor_usd_ha,
       numero_orden, fecha_ejecucion, variedad, cliente_id, superficie_producto_ha)
    VALUES
      (DATE '2026-09-12', 'DEV-SEED:ORDEN-CAMPO-B', v_field_unassigned_id,
       v_crop_id, v_lot_unassigned_id, v_labor_id, 31.25, '2026-2027',
       'Facturada', 25.00, 910002, DATE '2026-09-12', 'DEV-SEED híbrido B',
       v_client_id, 30.00)
    RETURNING id INTO v_order_unassigned_id;
  ELSE
    SELECT id, cliente_id, campo_id
      INTO v_order_unassigned_id, v_order_owner, v_order_field_id
    FROM public.ordenes
    WHERE observaciones = 'DEV-SEED:ORDEN-CAMPO-B';

    IF v_order_owner IS DISTINCT FROM v_client_id
       OR v_order_field_id IS DISTINCT FROM v_field_unassigned_id THEN
      RAISE EXCEPTION 'La orden DEV-SEED:ORDEN-CAMPO-B tiene un alcance inesperado';
    END IF;
  END IF;

  -- Relaciones de lotes e insumos, también repetibles.
  INSERT INTO public.orden_lotes (orden_id, lote_id)
  SELECT v_order_assigned_id, v_lot_assigned_id
  WHERE NOT EXISTS (
    SELECT 1 FROM public.orden_lotes
    WHERE orden_id = v_order_assigned_id AND lote_id = v_lot_assigned_id
  );

  INSERT INTO public.orden_lotes (orden_id, lote_id)
  SELECT v_order_unassigned_id, v_lot_unassigned_id
  WHERE NOT EXISTS (
    SELECT 1 FROM public.orden_lotes
    WHERE orden_id = v_order_unassigned_id AND lote_id = v_lot_unassigned_id
  );

  INSERT INTO public.insumos_ordenes (orden_id, insumo_id, dosis, precio_unitario_usd)
  SELECT v_order_assigned_id, v_input_id, 1.25, 12.50
  WHERE NOT EXISTS (
    SELECT 1 FROM public.insumos_ordenes
    WHERE orden_id = v_order_assigned_id AND insumo_id = v_input_id
  );

  INSERT INTO public.insumos_ordenes (orden_id, insumo_id, dosis, precio_unitario_usd)
  SELECT v_order_unassigned_id, v_input_id, 1.00, 12.50
  WHERE NOT EXISTS (
    SELECT 1 FROM public.insumos_ordenes
    WHERE orden_id = v_order_unassigned_id AND insumo_id = v_input_id
  );

  RAISE NOTICE 'Seed DEV I1 aplicado/reutilizado: catálogo, 2 campos, 2 lotes, 2 órdenes.';
END;
$dev_seed$;
