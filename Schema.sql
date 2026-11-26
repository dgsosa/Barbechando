-- WARNING: This schema is for context only and is not meant to be run.
-- Table order and constraints may not be valid for execution.

CREATE TABLE public.tipos_insumo (
  id integer NOT NULL DEFAULT nextval('tipos_insumo_id_seq'::regclass),
  nombre text NOT NULL UNIQUE,
  CONSTRAINT tipos_insumo_pkey PRIMARY KEY (id)
);
CREATE TABLE public.insumos (
  id integer NOT NULL DEFAULT nextval('insumos_id_seq'::regclass),
  nombre text NOT NULL,
  unidad_medida text,
  precio numeric,
  tipo_insumo_id bigint,
  created_by uuid,
  es_publico boolean DEFAULT false,
  cliente_id uuid,
  CONSTRAINT insumos_pkey PRIMARY KEY (id),
  CONSTRAINT insumos_tipo_insumo_id_fkey FOREIGN KEY (tipo_insumo_id) REFERENCES public.tipos_insumo(id),
  CONSTRAINT insumos_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id)
);
CREATE TABLE public.labores (
  id integer NOT NULL DEFAULT nextval('labores_id_seq'::regclass),
  nombre text NOT NULL UNIQUE,
  requiere_insumos boolean DEFAULT true,
  costo_default_usd numeric DEFAULT 0,
  cliente_id uuid,
  es_publico boolean DEFAULT true,
  CONSTRAINT labores_pkey PRIMARY KEY (id)
);
CREATE TABLE public.cultivos (
  id integer NOT NULL DEFAULT nextval('cultivos_id_seq'::regclass),
  nombre text NOT NULL UNIQUE,
  CONSTRAINT cultivos_pkey PRIMARY KEY (id)
);
CREATE TABLE public.campos (
  id integer NOT NULL DEFAULT nextval('campos_id_seq'::regclass),
  nombre text NOT NULL UNIQUE,
  user_id uuid DEFAULT auth.uid(),
  firma character varying DEFAULT 'Sin Firma Asignada'::character varying,
  deposito_id bigint,
  cliente_id uuid DEFAULT mi_cliente_id(),
  CONSTRAINT campos_pkey PRIMARY KEY (id),
  CONSTRAINT campos_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id),
  CONSTRAINT campos_deposito_id_fkey FOREIGN KEY (deposito_id) REFERENCES public.depositos(id)
);
CREATE TABLE public.lotes (
  id integer NOT NULL DEFAULT nextval('lotes_id_seq'::regclass),
  nombre text NOT NULL,
  campo_id integer NOT NULL,
  cultivo text,
  superficie_ha numeric,
  cliente_id uuid DEFAULT mi_cliente_id(),
  CONSTRAINT lotes_pkey PRIMARY KEY (id),
  CONSTRAINT lotes_campo_id_fkey FOREIGN KEY (campo_id) REFERENCES public.campos(id)
);
CREATE TABLE public.ordenes (
  id integer NOT NULL DEFAULT nextval('ordenes_id_seq'::regclass),
  fecha date DEFAULT CURRENT_DATE,
  observaciones text,
  campo_id bigint,
  cultivo_id bigint,
  lote_id bigint,
  labor_id bigint,
  superficie_ha numeric,
  campana text,
  estado_facturacion text DEFAULT 'Pendiente'::text CHECK (estado_facturacion = ANY (ARRAY['Pendiente'::text, 'Facturada'::text, 'Propia'::text])),
  precio_labor_usd_ha numeric DEFAULT 0,
  numero_orden integer,
  fecha_ejecucion date,
  variedad character varying,
  prescripcion_variable jsonb,
  cliente_id uuid,
  superficie_producto_ha numeric,
  CONSTRAINT ordenes_pkey PRIMARY KEY (id),
  CONSTRAINT fk_ordenes_campos FOREIGN KEY (campo_id) REFERENCES public.campos(id),
  CONSTRAINT ordenes_cultivo_id_fkey FOREIGN KEY (cultivo_id) REFERENCES public.cultivos(id),
  CONSTRAINT ordenes_lote_id_fkey FOREIGN KEY (lote_id) REFERENCES public.lotes(id),
  CONSTRAINT ordenes_labor_id_fkey FOREIGN KEY (labor_id) REFERENCES public.labores(id)
);
CREATE TABLE public.orden_lotes (
  id integer NOT NULL DEFAULT nextval('orden_lotes_id_seq'::regclass),
  orden_id integer NOT NULL,
  lote_id integer NOT NULL,
  CONSTRAINT orden_lotes_pkey PRIMARY KEY (id),
  CONSTRAINT orden_lotes_orden_id_fkey FOREIGN KEY (orden_id) REFERENCES public.ordenes(id),
  CONSTRAINT orden_lotes_lote_id_fkey FOREIGN KEY (lote_id) REFERENCES public.lotes(id)
);
CREATE TABLE public.tipos_labor (
  id bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
  nombre text NOT NULL UNIQUE,
  CONSTRAINT tipos_labor_pkey PRIMARY KEY (id)
);
CREATE TABLE public.insumos_ordenes (
  id bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
  orden_id bigint NOT NULL,
  insumo_id bigint NOT NULL,
  dosis numeric NOT NULL,
  precio_unitario_usd numeric DEFAULT 0,
  CONSTRAINT insumos_ordenes_pkey PRIMARY KEY (id),
  CONSTRAINT insumos_ordenes_orden_id_fkey FOREIGN KEY (orden_id) REFERENCES public.ordenes(id),
  CONSTRAINT insumos_ordenes_insumo_id_fkey FOREIGN KEY (insumo_id) REFERENCES public.insumos(id)
);
CREATE TABLE public.plan_siembra (
  id bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
  campo_id bigint,
  lote_id bigint,
  cultivo_id bigint,
  campana text NOT NULL,
  fecha_desde date NOT NULL,
  fecha_hasta date NOT NULL,
  created_at timestamp with time zone DEFAULT now(),
  superficie_ha numeric,
  cliente_id uuid,
  CONSTRAINT plan_siembra_pkey PRIMARY KEY (id),
  CONSTRAINT plan_siembra_campo_id_fkey FOREIGN KEY (campo_id) REFERENCES public.campos(id),
  CONSTRAINT plan_siembra_lote_id_fkey FOREIGN KEY (lote_id) REFERENCES public.lotes(id),
  CONSTRAINT plan_siembra_cultivo_id_fkey FOREIGN KEY (cultivo_id) REFERENCES public.cultivos(id)
);
CREATE TABLE public.campo_usuarios (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  campo_id integer,
  user_id uuid,
  created_at timestamp without time zone DEFAULT now(),
  CONSTRAINT campo_usuarios_pkey PRIMARY KEY (id),
  CONSTRAINT campo_usuarios_campo_id_fkey FOREIGN KEY (campo_id) REFERENCES public.campos(id),
  CONSTRAINT campo_usuarios_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id)
);
CREATE TABLE public.usuario_campos (
  user_id uuid NOT NULL,
  campo_id bigint NOT NULL,
  CONSTRAINT usuario_campos_pkey PRIMARY KEY (user_id, campo_id),
  CONSTRAINT usuario_campos_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id),
  CONSTRAINT usuario_campos_campo_id_fkey FOREIGN KEY (campo_id) REFERENCES public.campos(id)
);
CREATE TABLE public.perfiles (
  id uuid NOT NULL,
  email text,
  rol text DEFAULT 'operador'::text CHECK (rol = ANY (ARRAY['central'::text, 'admin'::text, 'cliente'::text, 'operador'::text, 'lectura'::text, 'consulta'::text])),
  intermediario text,
  comision_intermediario numeric DEFAULT 0.00,
  gestionado_por_central boolean DEFAULT true,
  razon_social text,
  cuit text,
  CONSTRAINT perfiles_pkey PRIMARY KEY (id),
  CONSTRAINT perfiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id)
);
CREATE TABLE public.stock_campo (
  id bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
  campo_id bigint,
  insumo_id bigint,
  cantidad_disponible numeric DEFAULT 0,
  precio_unitario_usd numeric DEFAULT 0,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()),
  CONSTRAINT stock_campo_pkey PRIMARY KEY (id),
  CONSTRAINT stock_campo_campo_id_fkey FOREIGN KEY (campo_id) REFERENCES public.campos(id),
  CONSTRAINT stock_campo_insumo_id_fkey FOREIGN KEY (insumo_id) REFERENCES public.insumos(id)
);
CREATE TABLE public.compras_insumos (
  id bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
  campo_id bigint,
  campana text NOT NULL DEFAULT '2026-2027'::text,
  fecha date DEFAULT CURRENT_DATE,
  proveedor text,
  insumo_id bigint,
  cantidad numeric NOT NULL DEFAULT 0,
  precio_unitario_usd numeric NOT NULL DEFAULT 0,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()),
  iva_porcentaje numeric DEFAULT 21.00,
  forma_pago character varying DEFAULT 'Contado'::character varying,
  moneda_pago character varying DEFAULT 'USD'::character varying,
  tipo_financiamiento character varying,
  plazo_dias integer DEFAULT 0,
  fecha_vencimiento date,
  tasa_periodo_pct numeric DEFAULT 0.00,
  tipo_cambio_pactado numeric DEFAULT 1.00,
  total_vencimiento_moneda numeric DEFAULT 0.00,
  deposito_id bigint,
  cliente_id uuid,
  CONSTRAINT compras_insumos_pkey PRIMARY KEY (id),
  CONSTRAINT compras_insumos_campo_id_fkey FOREIGN KEY (campo_id) REFERENCES public.campos(id),
  CONSTRAINT compras_insumos_insumo_id_fkey FOREIGN KEY (insumo_id) REFERENCES public.insumos(id),
  CONSTRAINT compras_insumos_deposito_id_fkey FOREIGN KEY (deposito_id) REFERENCES public.depositos(id)
);
CREATE TABLE public.tarifas_suscripcion (
  id integer NOT NULL DEFAULT nextval('tarifas_suscripcion_id_seq'::regclass),
  rango_ha_max numeric,
  precio_usd_mes numeric,
  descripcion text,
  CONSTRAINT tarifas_suscripcion_pkey PRIMARY KEY (id)
);
CREATE TABLE public.cliente_operadores (
  id bigint NOT NULL DEFAULT nextval('cliente_operadores_id_seq'::regclass),
  cliente_id uuid NOT NULL,
  operador_id uuid NOT NULL,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT cliente_operadores_pkey PRIMARY KEY (id),
  CONSTRAINT cliente_operadores_cliente_id_fkey FOREIGN KEY (cliente_id) REFERENCES public.perfiles(id),
  CONSTRAINT cliente_operadores_operador_id_fkey FOREIGN KEY (operador_id) REFERENCES public.perfiles(id)
);
CREATE TABLE public.estimaciones_produccion (
  id bigint NOT NULL DEFAULT nextval('estimaciones_produccion_id_seq'::regclass),
  firma character varying NOT NULL,
  campo_id bigint,
  campana character varying NOT NULL,
  cultivo_agrupado character varying NOT NULL,
  rinde_esperado_tn numeric NOT NULL DEFAULT 0.00,
  zona_influencia character varying DEFAULT 'Rosario'::character varying,
  updated_at timestamp with time zone DEFAULT now(),
  fecha_cosecha_estimada date,
  superficie_ha numeric DEFAULT 0.00,
  produccion_estimada_tn numeric DEFAULT 0.00,
  flete_usd_tn numeric DEFAULT 0.00,
  paritaria_usd_tn numeric DEFAULT 0.00,
  secada_puntos numeric DEFAULT 0.00,
  secada_costo_punto_usd numeric DEFAULT 0.00,
  comision_porcentaje numeric DEFAULT 1.50,
  iibb_porcentaje numeric DEFAULT 1.00,
  costo_cosecha_usd_ha numeric DEFAULT 0.00,
  modalidad character varying DEFAULT 'Único'::character varying,
  rinde_real_tn numeric DEFAULT 0,
  cliente_id uuid,
  comision_iibb_pct numeric DEFAULT 2.5,
  CONSTRAINT estimaciones_produccion_pkey PRIMARY KEY (id),
  CONSTRAINT estimaciones_produccion_campo_id_fkey FOREIGN KEY (campo_id) REFERENCES public.campos(id)
);
CREATE TABLE public.ventas_granos (
  id bigint NOT NULL DEFAULT nextval('ventas_granos_id_seq'::regclass),
  firma character varying NOT NULL,
  campana character varying NOT NULL,
  fecha_contrato date NOT NULL,
  cultivo_agrupado character varying NOT NULL,
  zona_influencia character varying,
  comprador character varying NOT NULL,
  toneladas numeric NOT NULL,
  precio_usd_tn numeric NOT NULL,
  numero_contrato character varying,
  observaciones text,
  created_at timestamp with time zone DEFAULT now(),
  fecha_entrega_desde date,
  fecha_entrega_hasta date,
  importe_total_usd numeric DEFAULT 0.00,
  condicion character varying DEFAULT 'A Precio Cerrado'::character varying,
  campos_aplicados text,
  cliente_id uuid,
  CONSTRAINT ventas_granos_pkey PRIMARY KEY (id)
);
CREATE TABLE public.presupuestos_cultivo (
  id bigint NOT NULL DEFAULT nextval('presupuestos_cultivo_id_seq'::regclass),
  firma character varying NOT NULL,
  campana character varying NOT NULL,
  cultivo_nombre character varying NOT NULL,
  superficie_total_ha numeric DEFAULT 0.00,
  costo_seguro_usd_ha numeric DEFAULT 0.00,
  es_alquilado boolean DEFAULT false,
  costo_alquiler_usd_ha numeric DEFAULT 0.00,
  created_at timestamp with time zone DEFAULT now(),
  cliente_id uuid DEFAULT mi_cliente_id(),
  CONSTRAINT presupuestos_cultivo_pkey PRIMARY KEY (id)
);
CREATE TABLE public.presupuesto_campos (
  presupuesto_id bigint NOT NULL,
  campo_id bigint NOT NULL,
  CONSTRAINT presupuesto_campos_pkey PRIMARY KEY (presupuesto_id, campo_id),
  CONSTRAINT presupuesto_campos_presupuesto_id_fkey FOREIGN KEY (presupuesto_id) REFERENCES public.presupuestos_cultivo(id),
  CONSTRAINT presupuesto_campos_campo_id_fkey FOREIGN KEY (campo_id) REFERENCES public.campos(id)
);
CREATE TABLE public.presupuesto_insumos_precios (
  presupuesto_id bigint NOT NULL,
  insumo_id bigint NOT NULL,
  precio_unitario_usd numeric NOT NULL DEFAULT 0.00,
  CONSTRAINT presupuesto_insumos_precios_pkey PRIMARY KEY (presupuesto_id, insumo_id),
  CONSTRAINT presupuesto_insumos_precios_presupuesto_id_fkey FOREIGN KEY (presupuesto_id) REFERENCES public.presupuestos_cultivo(id),
  CONSTRAINT presupuesto_insumos_precios_insumo_id_fkey FOREIGN KEY (insumo_id) REFERENCES public.insumos(id)
);
CREATE TABLE public.presupuesto_labores (
  id bigint NOT NULL DEFAULT nextval('presupuesto_labores_id_seq'::regclass),
  presupuesto_id bigint,
  fecha_estimada date NOT NULL,
  labor_id bigint,
  costo_labor_usd_ha numeric DEFAULT 0.00,
  observaciones text,
  CONSTRAINT presupuesto_labores_pkey PRIMARY KEY (id),
  CONSTRAINT presupuesto_labores_presupuesto_id_fkey FOREIGN KEY (presupuesto_id) REFERENCES public.presupuestos_cultivo(id),
  CONSTRAINT presupuesto_labores_labor_id_fkey FOREIGN KEY (labor_id) REFERENCES public.labores(id)
);
CREATE TABLE public.presupuesto_labor_insumos (
  id bigint NOT NULL DEFAULT nextval('presupuesto_labor_insumos_id_seq'::regclass),
  presupuesto_labor_id bigint,
  insumo_id bigint,
  dosis numeric NOT NULL,
  CONSTRAINT presupuesto_labor_insumos_pkey PRIMARY KEY (id),
  CONSTRAINT presupuesto_labor_insumos_presupuesto_labor_id_fkey FOREIGN KEY (presupuesto_labor_id) REFERENCES public.presupuesto_labores(id),
  CONSTRAINT presupuesto_labor_insumos_insumo_id_fkey FOREIGN KEY (insumo_id) REFERENCES public.insumos(id)
);
CREATE TABLE public.presupuesto_precios_insumos (
  presupuesto_id bigint NOT NULL,
  insumo_id bigint NOT NULL,
  precio_unitario_usd numeric NOT NULL DEFAULT 0.00,
  CONSTRAINT presupuesto_precios_insumos_pkey PRIMARY KEY (presupuesto_id, insumo_id),
  CONSTRAINT presupuesto_precios_insumos_presupuesto_id_fkey FOREIGN KEY (presupuesto_id) REFERENCES public.presupuestos_cultivo(id),
  CONSTRAINT presupuesto_precios_insumos_insumo_id_fkey FOREIGN KEY (insumo_id) REFERENCES public.insumos(id)
);
CREATE TABLE public.establecimiento_condiciones_campana (
  id bigint NOT NULL DEFAULT nextval('establecimiento_condiciones_campana_id_seq'::regclass),
  campana character varying NOT NULL,
  campo_id bigint,
  es_alquilado boolean DEFAULT false,
  tipo_alquiler character varying DEFAULT 'usd'::character varying,
  valor_alquiler numeric DEFAULT 0.00,
  costo_seguro_usd_ha numeric DEFAULT 0.00,
  compania_seguro character varying,
  numero_poliza character varying,
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT establecimiento_condiciones_campana_pkey PRIMARY KEY (id),
  CONSTRAINT establecimiento_condiciones_campana_campo_id_fkey FOREIGN KEY (campo_id) REFERENCES public.campos(id)
);
CREATE TABLE public.depositos (
  id bigint NOT NULL DEFAULT nextval('depositos_id_seq'::regclass),
  firma character varying NOT NULL,
  nombre character varying NOT NULL,
  ubicacion character varying,
  created_by uuid,
  created_at timestamp with time zone DEFAULT now(),
  cliente_id uuid DEFAULT mi_cliente_id(),
  CONSTRAINT depositos_pkey PRIMARY KEY (id),
  CONSTRAINT depositos_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id)
);
CREATE TABLE public.campanas (
  id bigint NOT NULL DEFAULT nextval('campanas_id_seq'::regclass),
  nombre character varying NOT NULL,
  firma character varying NOT NULL,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT campanas_pkey PRIMARY KEY (id)
);
CREATE TABLE public.opciones_comerciales (
  id bigint NOT NULL DEFAULT nextval('opciones_comerciales_id_seq'::regclass),
  firma character varying,
  campana character varying,
  cultivo_agrupado character varying,
  tipo_opcion character varying,
  toneladas numeric,
  strike_usd numeric,
  prima_usd numeric,
  mes_vencimiento date,
  cliente_id uuid,
  CONSTRAINT opciones_comerciales_pkey PRIMARY KEY (id)
);
CREATE TABLE public.operadores_pendientes (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  cliente_id uuid NOT NULL,
  nombre text NOT NULL,
  email text NOT NULL,
  password_temp text NOT NULL,
  creado_en timestamp with time zone DEFAULT now(),
  CONSTRAINT operadores_pendientes_pkey PRIMARY KEY (id)
);
CREATE TABLE public.ventas_campos (
  id bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
  venta_id bigint,
  campo_id bigint,
  CONSTRAINT ventas_campos_pkey PRIMARY KEY (id),
  CONSTRAINT ventas_campos_venta_id_fkey FOREIGN KEY (venta_id) REFERENCES public.ventas_granos(id),
  CONSTRAINT ventas_campos_campo_id_fkey FOREIGN KEY (campo_id) REFERENCES public.campos(id)
);
CREATE TABLE public.presupuesto_precios_labores (
  id bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
  presupuesto_id bigint,
  labor_id bigint,
  precio_usd_ha numeric NOT NULL DEFAULT 0,
  CONSTRAINT presupuesto_precios_labores_pkey PRIMARY KEY (id),
  CONSTRAINT presupuesto_precios_labores_presupuesto_id_fkey FOREIGN KEY (presupuesto_id) REFERENCES public.presupuestos_cultivo(id),
  CONSTRAINT presupuesto_precios_labores_labor_id_fkey FOREIGN KEY (labor_id) REFERENCES public.labores(id)
);
CREATE TABLE public.solicitudes_alta (
  id bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
  created_at timestamp with time zone DEFAULT now(),
  nombre text NOT NULL,
  empresa text NOT NULL,
  email text NOT NULL,
  telefono text NOT NULL,
  hectareas_aprox numeric,
  zona text,
  mensaje text,
  estado text DEFAULT 'Pendiente'::text,
  CONSTRAINT solicitudes_alta_pkey PRIMARY KEY (id)
);