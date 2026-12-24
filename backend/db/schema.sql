-- Credit Control | PostgreSQL 17+ | Solo para una base nueva y vacía.
--
-- PostgreSQL database dump
--


-- Dumped from database version 17.7
-- Dumped by pg_dump version 17.7

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: set_actualizado_en(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.set_actualizado_en() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  NEW.actualizado_en = NOW();
  RETURN NEW;
END;
$$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: caja_movimientos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.caja_movimientos (
    id integer NOT NULL,
    ruta_id integer NOT NULL,
    tipo character varying(20) NOT NULL,
    monto numeric(12,2) NOT NULL,
    descripcion character varying(200),
    usuario_id integer NOT NULL,
    fecha date NOT NULL,
    creado_en timestamp with time zone DEFAULT now() NOT NULL,
    credito_id integer,
    CONSTRAINT caja_movimientos_monto_check CHECK ((monto > (0)::numeric)),
    CONSTRAINT caja_movimientos_tipo_check CHECK (((tipo)::text = ANY ((ARRAY['base_inicial'::character varying, 'aporte'::character varying, 'retiro'::character varying, 'devolucion'::character varying])::text[]))),
    CONSTRAINT chk_caja_credito_tipo CHECK (((credito_id IS NULL) OR ((tipo)::text = 'devolucion'::text)))
);


--
-- Name: caja_movimientos_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.caja_movimientos_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: caja_movimientos_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.caja_movimientos_id_seq OWNED BY public.caja_movimientos.id;


--
-- Name: cierres_dia; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.cierres_dia (
    id integer NOT NULL,
    ruta_id integer NOT NULL,
    fecha date NOT NULL,
    caja_final numeric(12,2) NOT NULL,
    total_cobrado numeric(12,2) NOT NULL,
    total_prestado numeric(12,2) NOT NULL,
    total_gastos numeric(12,2) NOT NULL,
    cerrado_por integer NOT NULL,
    cerrado_en timestamp with time zone DEFAULT now() NOT NULL,
    reabierto_por integer,
    reabierto_en timestamp with time zone
);


--
-- Name: cierres_dia_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.cierres_dia_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: cierres_dia_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.cierres_dia_id_seq OWNED BY public.cierres_dia.id;


--
-- Name: ciudades; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ciudades (
    id integer NOT NULL,
    nombre character varying(100) NOT NULL,
    pais character varying(100) DEFAULT 'Colombia'::character varying NOT NULL
);


--
-- Name: ciudades_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.ciudades ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.ciudades_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: clientes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.clientes (
    id integer NOT NULL,
    ruta_id integer NOT NULL,
    creado_por integer NOT NULL,
    documento character varying(20) NOT NULL,
    nombre character varying(100) NOT NULL,
    telefono character varying(20),
    activo boolean DEFAULT true NOT NULL,
    creado_en timestamp with time zone DEFAULT now() NOT NULL,
    actualizado_en timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_clientes_documento CHECK ((length(TRIM(BOTH FROM documento)) > 0)),
    CONSTRAINT chk_clientes_nombre CHECK ((length(TRIM(BOTH FROM nombre)) > 0))
);


--
-- Name: clientes_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.clientes ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.clientes_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: creditos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.creditos (
    id integer NOT NULL,
    cliente_id integer NOT NULL,
    usuario_id integer NOT NULL,
    monto numeric(12,2) NOT NULL,
    tasa_interes numeric(5,2) NOT NULL,
    num_cuotas integer NOT NULL,
    periodicidad character varying(20) NOT NULL,
    fecha_desembolso date DEFAULT CURRENT_DATE NOT NULL,
    estado character varying(20) DEFAULT 'activo'::character varying NOT NULL,
    creado_en timestamp with time zone DEFAULT now() NOT NULL,
    actualizado_en timestamp with time zone DEFAULT now() NOT NULL,
    ruta_id integer NOT NULL,
    cancelado_por integer,
    cancelado_en timestamp with time zone,
    motivo_cancelacion character varying(500),
    tipo_cancelacion character varying(30),
    idempotency_key uuid,
    CONSTRAINT chk_creditos_tipo_cancelacion CHECK (((tipo_cancelacion)::text = ANY ((ARRAY['error_registro'::character varying, 'devolucion_completa'::character varying])::text[]))),
    CONSTRAINT creditos_estado_check CHECK (((estado)::text = ANY ((ARRAY['activo'::character varying, 'pagado'::character varying, 'mora'::character varying, 'cancelado'::character varying])::text[]))),
    CONSTRAINT creditos_monto_check CHECK ((monto > (0)::numeric)),
    CONSTRAINT creditos_num_cuotas_check CHECK ((num_cuotas > 0)),
    CONSTRAINT creditos_periodicidad_check CHECK (((periodicidad)::text = ANY ((ARRAY['diaria'::character varying, 'semanal'::character varying, 'quincenal'::character varying, 'mensual'::character varying])::text[]))),
    CONSTRAINT creditos_tasa_interes_check CHECK ((tasa_interes >= (0)::numeric))
);


--
-- Name: COLUMN creditos.idempotency_key; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.creditos.idempotency_key IS 'Identificador de operación para el control de solicitudes repetidas. NULL en registros históricos.';


--
-- Name: creditos_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.creditos ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.creditos_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: cuotas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.cuotas (
    id integer NOT NULL,
    credito_id integer NOT NULL,
    numero_cuota integer NOT NULL,
    fecha_vencimiento date NOT NULL,
    valor numeric(12,2) NOT NULL,
    estado character varying(20) DEFAULT 'pendiente'::character varying NOT NULL,
    CONSTRAINT cuotas_estado_check CHECK (((estado)::text = ANY ((ARRAY['pendiente'::character varying, 'pagada'::character varying, 'mora'::character varying])::text[]))),
    CONSTRAINT cuotas_numero_cuota_check CHECK ((numero_cuota > 0)),
    CONSTRAINT cuotas_valor_check CHECK ((valor > (0)::numeric))
);


--
-- Name: cuotas_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.cuotas ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.cuotas_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: direcciones; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.direcciones (
    id integer NOT NULL,
    cliente_id integer NOT NULL,
    ciudad_id integer NOT NULL,
    direccion character varying(200) NOT NULL,
    referencia character varying(200),
    latitud numeric(9,6),
    longitud numeric(9,6),
    principal boolean DEFAULT true NOT NULL,
    creado_en timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_direcciones_direccion CHECK ((length(TRIM(BOTH FROM direccion)) > 0)),
    CONSTRAINT chk_direcciones_principal CHECK ((principal = true)),
    CONSTRAINT chk_latitud CHECK (((latitud >= ('-90'::integer)::numeric) AND (latitud <= (90)::numeric))),
    CONSTRAINT chk_longitud CHECK (((longitud >= ('-180'::integer)::numeric) AND (longitud <= (180)::numeric)))
);


--
-- Name: direcciones_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.direcciones ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.direcciones_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: gastos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.gastos (
    id integer NOT NULL,
    ruta_id integer NOT NULL,
    usuario_id integer NOT NULL,
    descripcion character varying(200) NOT NULL,
    monto numeric(12,2) NOT NULL,
    categoria character varying(50),
    fecha date NOT NULL,
    creado_en timestamp with time zone DEFAULT now() NOT NULL,
    idempotency_key uuid,
    estado character varying(20) DEFAULT 'vigente'::character varying NOT NULL,
    anulado_por integer,
    anulado_en timestamp with time zone,
    motivo_anulacion character varying(500),
    CONSTRAINT ck_gastos_anulacion CHECK (((((estado)::text = 'vigente'::text) AND (anulado_por IS NULL) AND (anulado_en IS NULL) AND (motivo_anulacion IS NULL)) OR (((estado)::text = 'anulado'::text) AND (anulado_por IS NOT NULL) AND (anulado_en IS NOT NULL) AND (motivo_anulacion IS NOT NULL) AND ((char_length(btrim((motivo_anulacion)::text)) >= 10) AND (char_length(btrim((motivo_anulacion)::text)) <= 500))))),
    CONSTRAINT ck_gastos_categoria_nueva CHECK (((idempotency_key IS NULL) OR ((categoria IS NOT NULL) AND ((categoria)::text = ANY ((ARRAY['Transporte'::character varying, 'Combustible'::character varying, 'Alimentación'::character varying, 'Mantenimiento'::character varying, 'Papelería'::character varying, 'Comunicaciones'::character varying, 'Administrativos'::character varying, 'Otros'::character varying])::text[]))))),
    CONSTRAINT ck_gastos_estado CHECK (((estado)::text = ANY ((ARRAY['vigente'::character varying, 'anulado'::character varying])::text[]))),
    CONSTRAINT gastos_monto_check CHECK ((monto > (0)::numeric))
);


--
-- Name: gastos_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.gastos_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: gastos_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.gastos_id_seq OWNED BY public.gastos.id;


--
-- Name: gastos_operaciones; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.gastos_operaciones (
    id integer NOT NULL,
    usuario_id integer NOT NULL,
    idempotency_key uuid NOT NULL,
    ruta_id integer NOT NULL,
    descripcion character varying(200) NOT NULL,
    monto numeric(12,2) NOT NULL,
    categoria character varying(50) NOT NULL,
    fecha_operacion date NOT NULL,
    estado character varying(20) DEFAULT 'pendiente'::character varying NOT NULL,
    gasto_id integer,
    codigo_rechazo character varying(80),
    resuelto_por integer,
    motivo_resolucion character varying(500),
    creado_en timestamp with time zone DEFAULT now() NOT NULL,
    resuelto_en timestamp with time zone,
    CONSTRAINT ck_gastos_operaciones_categoria CHECK (((categoria)::text = ANY ((ARRAY['Transporte'::character varying, 'Combustible'::character varying, 'Alimentación'::character varying, 'Mantenimiento'::character varying, 'Papelería'::character varying, 'Comunicaciones'::character varying, 'Administrativos'::character varying, 'Otros'::character varying])::text[]))),
    CONSTRAINT ck_gastos_operaciones_descripcion CHECK (((char_length(btrim((descripcion)::text)) >= 1) AND (char_length(btrim((descripcion)::text)) <= 200))),
    CONSTRAINT ck_gastos_operaciones_estado CHECK (((estado)::text = ANY ((ARRAY['pendiente'::character varying, 'registrada'::character varying, 'rechazada'::character varying, 'descartada'::character varying])::text[]))),
    CONSTRAINT ck_gastos_operaciones_monto CHECK ((monto > (0)::numeric)),
    CONSTRAINT ck_gastos_operaciones_rechazo CHECK (((((estado)::text = 'rechazada'::text) AND (codigo_rechazo IS NOT NULL)) OR ((estado)::text = 'descartada'::text) OR (((estado)::text = ANY ((ARRAY['pendiente'::character varying, 'registrada'::character varying])::text[])) AND (codigo_rechazo IS NULL)))),
    CONSTRAINT ck_gastos_operaciones_registro CHECK (((((estado)::text = 'registrada'::text) AND (gasto_id IS NOT NULL)) OR (((estado)::text <> 'registrada'::text) AND (gasto_id IS NULL)))),
    CONSTRAINT ck_gastos_operaciones_resolucion CHECK (((((estado)::text = 'descartada'::text) AND (resuelto_por IS NOT NULL) AND (resuelto_en IS NOT NULL) AND (motivo_resolucion IS NOT NULL) AND ((char_length(btrim((motivo_resolucion)::text)) >= 10) AND (char_length(btrim((motivo_resolucion)::text)) <= 500))) OR (((estado)::text <> 'descartada'::text) AND (resuelto_por IS NULL) AND (resuelto_en IS NULL) AND (motivo_resolucion IS NULL))))
);


--
-- Name: gastos_operaciones_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.gastos_operaciones ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.gastos_operaciones_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: pagos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.pagos (
    id integer NOT NULL,
    cuota_id integer NOT NULL,
    cobrador_id integer NOT NULL,
    monto numeric(12,2) NOT NULL,
    metodo_pago character varying(20) DEFAULT 'efectivo'::character varying NOT NULL,
    fecha_pago timestamp with time zone DEFAULT now() NOT NULL,
    ruta_id integer NOT NULL,
    idempotency_key uuid,
    CONSTRAINT pagos_metodo_pago_check CHECK (((metodo_pago)::text = ANY ((ARRAY['efectivo'::character varying, 'transferencia'::character varying, 'otro'::character varying])::text[]))),
    CONSTRAINT pagos_monto_check CHECK ((monto > (0)::numeric))
);


--
-- Name: COLUMN pagos.idempotency_key; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.pagos.idempotency_key IS 'Identificador único de la operación de pago por usuario registrador';


--
-- Name: pagos_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.pagos ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.pagos_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: pagos_operaciones; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.pagos_operaciones (
    id integer NOT NULL,
    usuario_id integer NOT NULL,
    idempotency_key uuid NOT NULL,
    cuota_id integer NOT NULL,
    monto numeric(12,2) NOT NULL,
    metodo_pago character varying(20) NOT NULL,
    saldo_esperado numeric(12,2),
    estado character varying(20) DEFAULT 'pendiente'::character varying NOT NULL,
    pago_id integer,
    resuelto_por integer,
    motivo_resolucion text,
    creado_en timestamp with time zone DEFAULT now() NOT NULL,
    resuelto_en timestamp with time zone,
    codigo_rechazo character varying(80),
    CONSTRAINT ck_pago_operacion_desactualizada CHECK ((((estado)::text <> 'desactualizada'::text) OR ((codigo_rechazo IS NOT NULL) AND ((codigo_rechazo)::text = 'SALDO_DESACTUALIZADO'::text) AND (saldo_esperado IS NOT NULL) AND (pago_id IS NULL)))),
    CONSTRAINT ck_pago_operacion_estado CHECK (((estado)::text = ANY ((ARRAY['pendiente'::character varying, 'registrada'::character varying, 'rechazada'::character varying, 'descartada'::character varying, 'desactualizada'::character varying])::text[]))),
    CONSTRAINT ck_pago_operacion_metodo CHECK (((metodo_pago)::text = ANY ((ARRAY['efectivo'::character varying, 'transferencia'::character varying, 'otro'::character varying])::text[]))),
    CONSTRAINT ck_pago_operacion_monto CHECK ((monto > (0)::numeric)),
    CONSTRAINT ck_pago_operacion_pago_estado CHECK (((((estado)::text = 'registrada'::text) AND (pago_id IS NOT NULL)) OR (((estado)::text <> 'registrada'::text) AND (pago_id IS NULL)))),
    CONSTRAINT ck_pago_operacion_resolucion CHECK (((((estado)::text = 'descartada'::text) AND (resuelto_por IS NOT NULL) AND (resuelto_en IS NOT NULL) AND (motivo_resolucion IS NOT NULL) AND ((char_length(btrim(motivo_resolucion)) >= 10) AND (char_length(btrim(motivo_resolucion)) <= 500))) OR (((estado)::text <> 'descartada'::text) AND (resuelto_por IS NULL) AND (resuelto_en IS NULL) AND (motivo_resolucion IS NULL)))),
    CONSTRAINT ck_pago_operacion_saldo CHECK (((saldo_esperado IS NULL) OR (saldo_esperado >= monto))),
    CONSTRAINT ck_pago_operacion_saldo_historico CHECK (((saldo_esperado IS NOT NULL) OR ((estado)::text = ANY ((ARRAY['registrada'::character varying, 'descartada'::character varying])::text[]))))
);


--
-- Name: pagos_operaciones_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.pagos_operaciones ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.pagos_operaciones_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



--
-- Name: rutas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.rutas (
    id integer NOT NULL,
    nombre character varying(100) NOT NULL,
    cobrador_id integer NOT NULL,
    activa boolean DEFAULT true NOT NULL,
    creado_en timestamp with time zone DEFAULT now() NOT NULL,
    id_ciudad integer NOT NULL,
    CONSTRAINT chk_rutas_nombre_valido CHECK ((char_length(TRIM(BOTH FROM nombre)) >= 2))
);


--
-- Name: rutas_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.rutas ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.rutas_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: usuarios; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.usuarios (
    id integer NOT NULL,
    nombre character varying(100) NOT NULL,
    email character varying(150) NOT NULL,
    password_hash character varying(255) NOT NULL,
    rol character varying(20) DEFAULT 'cobrador'::character varying NOT NULL,
    activo boolean DEFAULT true NOT NULL,
    creado_en timestamp with time zone DEFAULT now() NOT NULL,
    actualizado_en timestamp with time zone DEFAULT now() NOT NULL,
    telefono character varying(20),
    CONSTRAINT chk_usuarios_nombre CHECK ((length(TRIM(BOTH FROM nombre)) > 0)),
    CONSTRAINT usuarios_rol_check CHECK (((rol)::text = ANY ((ARRAY['admin'::character varying, 'asesor'::character varying, 'cobrador'::character varying])::text[])))
);


--
-- Name: usuarios_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.usuarios ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.usuarios_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: caja_movimientos id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.caja_movimientos ALTER COLUMN id SET DEFAULT nextval('public.caja_movimientos_id_seq'::regclass);


--
-- Name: cierres_dia id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cierres_dia ALTER COLUMN id SET DEFAULT nextval('public.cierres_dia_id_seq'::regclass);


--
-- Name: gastos id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gastos ALTER COLUMN id SET DEFAULT nextval('public.gastos_id_seq'::regclass);


--
-- Name: caja_movimientos caja_movimientos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.caja_movimientos
    ADD CONSTRAINT caja_movimientos_pkey PRIMARY KEY (id);


--
-- Name: cierres_dia cierres_dia_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cierres_dia
    ADD CONSTRAINT cierres_dia_pkey PRIMARY KEY (id);


--
-- Name: ciudades ciudades_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ciudades
    ADD CONSTRAINT ciudades_pkey PRIMARY KEY (id);


--
-- Name: clientes clientes_documento_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.clientes
    ADD CONSTRAINT clientes_documento_key UNIQUE (documento);


--
-- Name: clientes clientes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.clientes
    ADD CONSTRAINT clientes_pkey PRIMARY KEY (id);


--
-- Name: creditos creditos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.creditos
    ADD CONSTRAINT creditos_pkey PRIMARY KEY (id);


--
-- Name: cuotas cuotas_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cuotas
    ADD CONSTRAINT cuotas_pkey PRIMARY KEY (id);


--
-- Name: direcciones direcciones_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.direcciones
    ADD CONSTRAINT direcciones_pkey PRIMARY KEY (id);


--
-- Name: gastos_operaciones gastos_operaciones_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gastos_operaciones
    ADD CONSTRAINT gastos_operaciones_pkey PRIMARY KEY (id);


--
-- Name: gastos gastos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gastos
    ADD CONSTRAINT gastos_pkey PRIMARY KEY (id);


--
-- Name: pagos_operaciones pagos_operaciones_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pagos_operaciones
    ADD CONSTRAINT pagos_operaciones_pkey PRIMARY KEY (id);


--
-- Name: pagos pagos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pagos
    ADD CONSTRAINT pagos_pkey PRIMARY KEY (id);



--
-- Name: rutas rutas_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rutas
    ADD CONSTRAINT rutas_pkey PRIMARY KEY (id);


--
-- Name: ciudades uq_ciudades_nombre_pais; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ciudades
    ADD CONSTRAINT uq_ciudades_nombre_pais UNIQUE (nombre, pais);


--
-- Name: creditos uq_creditos_usuario_idempotency; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.creditos
    ADD CONSTRAINT uq_creditos_usuario_idempotency UNIQUE (usuario_id, idempotency_key);


--
-- Name: cuotas uq_cuotas_credito_numero; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cuotas
    ADD CONSTRAINT uq_cuotas_credito_numero UNIQUE (credito_id, numero_cuota);


--
-- Name: direcciones uq_direcciones_cliente; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.direcciones
    ADD CONSTRAINT uq_direcciones_cliente UNIQUE (cliente_id);


--
-- Name: gastos uq_gastos_identidad_operacion; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gastos
    ADD CONSTRAINT uq_gastos_identidad_operacion UNIQUE (id, usuario_id, idempotency_key);


--
-- Name: gastos_operaciones uq_gastos_operaciones_gasto; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gastos_operaciones
    ADD CONSTRAINT uq_gastos_operaciones_gasto UNIQUE (gasto_id);


--
-- Name: gastos_operaciones uq_gastos_operaciones_usuario_uuid; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gastos_operaciones
    ADD CONSTRAINT uq_gastos_operaciones_usuario_uuid UNIQUE (usuario_id, idempotency_key);


--
-- Name: gastos uq_gastos_usuario_idempotencia; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gastos
    ADD CONSTRAINT uq_gastos_usuario_idempotencia UNIQUE (usuario_id, idempotency_key);


--
-- Name: pagos_operaciones uq_pago_operacion_pago; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pagos_operaciones
    ADD CONSTRAINT uq_pago_operacion_pago UNIQUE (pago_id);


--
-- Name: pagos_operaciones uq_pago_operacion_usuario_clave; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pagos_operaciones
    ADD CONSTRAINT uq_pago_operacion_usuario_clave UNIQUE (usuario_id, idempotency_key);


--
-- Name: pagos uq_pagos_cobrador_idempotency; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pagos
    ADD CONSTRAINT uq_pagos_cobrador_idempotency UNIQUE (cobrador_id, idempotency_key);


--
-- Name: usuarios usuarios_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuarios
    ADD CONSTRAINT usuarios_email_key UNIQUE (email);


--
-- Name: usuarios usuarios_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuarios
    ADD CONSTRAINT usuarios_pkey PRIMARY KEY (id);


--
-- Name: cierres_dia_vigente_unico; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX cierres_dia_vigente_unico ON public.cierres_dia USING btree (ruta_id, fecha) WHERE (reabierto_en IS NULL);


--
-- Name: idx_caja_movimientos_ruta_fecha; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_caja_movimientos_ruta_fecha ON public.caja_movimientos USING btree (ruta_id, fecha);


--
-- Name: idx_clientes_creado_por; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_clientes_creado_por ON public.clientes USING btree (creado_por);


--
-- Name: idx_clientes_ruta; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_clientes_ruta ON public.clientes USING btree (ruta_id);


--
-- Name: idx_creditos_cliente; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_creditos_cliente ON public.creditos USING btree (cliente_id);


--
-- Name: idx_creditos_estado; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_creditos_estado ON public.creditos USING btree (estado);


--
-- Name: idx_creditos_ruta_fecha; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_creditos_ruta_fecha ON public.creditos USING btree (ruta_id, fecha_desembolso);


--
-- Name: idx_creditos_ruta_pendientes; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_creditos_ruta_pendientes ON public.creditos USING btree (ruta_id) WHERE ((estado)::text = ANY ((ARRAY['activo'::character varying, 'mora'::character varying])::text[]));


--
-- Name: idx_creditos_usuario; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_creditos_usuario ON public.creditos USING btree (usuario_id);


--
-- Name: idx_cuotas_vencimiento; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_cuotas_vencimiento ON public.cuotas USING btree (fecha_vencimiento, estado);


--
-- Name: idx_direcciones_ciudad; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_direcciones_ciudad ON public.direcciones USING btree (ciudad_id);


--
-- Name: idx_direcciones_cliente; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_direcciones_cliente ON public.direcciones USING btree (cliente_id);


--
-- Name: idx_gastos_operaciones_revision; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_gastos_operaciones_revision ON public.gastos_operaciones USING btree (creado_en, id) WHERE ((estado)::text = ANY ((ARRAY['pendiente'::character varying, 'rechazada'::character varying])::text[]));


--
-- Name: idx_gastos_operaciones_ruta; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_gastos_operaciones_ruta ON public.gastos_operaciones USING btree (ruta_id);


--
-- Name: idx_gastos_ruta_fecha; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_gastos_ruta_fecha ON public.gastos USING btree (ruta_id, fecha);


--
-- Name: idx_gastos_vigentes_ruta_fecha; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_gastos_vigentes_ruta_fecha ON public.gastos USING btree (ruta_id, fecha) WHERE ((estado)::text = 'vigente'::text);


--
-- Name: idx_pagos_cobrador; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_pagos_cobrador ON public.pagos USING btree (cobrador_id, fecha_pago);


--
-- Name: idx_pagos_cuota; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_pagos_cuota ON public.pagos USING btree (cuota_id);


--
-- Name: idx_pagos_operaciones_cuota; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_pagos_operaciones_cuota ON public.pagos_operaciones USING btree (cuota_id);


--
-- Name: idx_pagos_operaciones_revision; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_pagos_operaciones_revision ON public.pagos_operaciones USING btree (estado, creado_en) WHERE ((estado)::text = ANY ((ARRAY['pendiente'::character varying, 'rechazada'::character varying])::text[]));


--
-- Name: idx_pagos_ruta_fecha; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_pagos_ruta_fecha ON public.pagos USING btree (ruta_id, fecha_pago);


--
-- Name: idx_rutas_cobrador; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_rutas_cobrador ON public.rutas USING btree (cobrador_id);


--
-- Name: uq_caja_base_inicial_ruta; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_caja_base_inicial_ruta ON public.caja_movimientos USING btree (ruta_id) WHERE ((tipo)::text = 'base_inicial'::text);


--
-- Name: uq_caja_devolucion_credito; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_caja_devolucion_credito ON public.caja_movimientos USING btree (credito_id) WHERE (((tipo)::text = 'devolucion'::text) AND (credito_id IS NOT NULL));


--
-- Name: uq_ciudades_nombre_pais_normalizado; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_ciudades_nombre_pais_normalizado ON public.ciudades USING btree (lower(TRIM(BOTH FROM nombre)), lower(TRIM(BOTH FROM pais)));


--
-- Name: uq_direccion_principal; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_direccion_principal ON public.direcciones USING btree (cliente_id) WHERE (principal = true);


--
-- Name: uq_rutas_ciudad_nombre_normalizado; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_rutas_ciudad_nombre_normalizado ON public.rutas USING btree (id_ciudad, lower(TRIM(BOTH FROM nombre)));


--
-- Name: clientes trg_clientes_actualizado; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_clientes_actualizado BEFORE UPDATE ON public.clientes FOR EACH ROW EXECUTE FUNCTION public.set_actualizado_en();


--
-- Name: creditos trg_creditos_actualizado; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_creditos_actualizado BEFORE UPDATE ON public.creditos FOR EACH ROW EXECUTE FUNCTION public.set_actualizado_en();


--
-- Name: usuarios trg_usuarios_actualizado; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_usuarios_actualizado BEFORE UPDATE ON public.usuarios FOR EACH ROW EXECUTE FUNCTION public.set_actualizado_en();


--
-- Name: caja_movimientos caja_movimientos_ruta_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.caja_movimientos
    ADD CONSTRAINT caja_movimientos_ruta_id_fkey FOREIGN KEY (ruta_id) REFERENCES public.rutas(id) ON DELETE RESTRICT;


--
-- Name: caja_movimientos caja_movimientos_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.caja_movimientos
    ADD CONSTRAINT caja_movimientos_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE RESTRICT;


--
-- Name: cierres_dia cierres_dia_cerrado_por_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cierres_dia
    ADD CONSTRAINT cierres_dia_cerrado_por_fkey FOREIGN KEY (cerrado_por) REFERENCES public.usuarios(id) ON DELETE RESTRICT;


--
-- Name: cierres_dia cierres_dia_reabierto_por_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cierres_dia
    ADD CONSTRAINT cierres_dia_reabierto_por_fkey FOREIGN KEY (reabierto_por) REFERENCES public.usuarios(id) ON DELETE RESTRICT;


--
-- Name: cierres_dia cierres_dia_ruta_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cierres_dia
    ADD CONSTRAINT cierres_dia_ruta_id_fkey FOREIGN KEY (ruta_id) REFERENCES public.rutas(id) ON DELETE RESTRICT;


--
-- Name: creditos creditos_ruta_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.creditos
    ADD CONSTRAINT creditos_ruta_id_fkey FOREIGN KEY (ruta_id) REFERENCES public.rutas(id) ON DELETE RESTRICT;


--
-- Name: caja_movimientos fk_caja_movimientos_credito; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.caja_movimientos
    ADD CONSTRAINT fk_caja_movimientos_credito FOREIGN KEY (credito_id) REFERENCES public.creditos(id) ON DELETE RESTRICT;


--
-- Name: clientes fk_clientes_creado_por; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.clientes
    ADD CONSTRAINT fk_clientes_creado_por FOREIGN KEY (creado_por) REFERENCES public.usuarios(id) ON DELETE RESTRICT;


--
-- Name: clientes fk_clientes_ruta; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.clientes
    ADD CONSTRAINT fk_clientes_ruta FOREIGN KEY (ruta_id) REFERENCES public.rutas(id) ON DELETE RESTRICT;


--
-- Name: creditos fk_creditos_cancelado_por; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.creditos
    ADD CONSTRAINT fk_creditos_cancelado_por FOREIGN KEY (cancelado_por) REFERENCES public.usuarios(id) ON DELETE RESTRICT;


--
-- Name: creditos fk_creditos_cliente; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.creditos
    ADD CONSTRAINT fk_creditos_cliente FOREIGN KEY (cliente_id) REFERENCES public.clientes(id) ON DELETE RESTRICT;


--
-- Name: creditos fk_creditos_usuario; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.creditos
    ADD CONSTRAINT fk_creditos_usuario FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE RESTRICT;


--
-- Name: cuotas fk_cuotas_credito; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cuotas
    ADD CONSTRAINT fk_cuotas_credito FOREIGN KEY (credito_id) REFERENCES public.creditos(id) ON DELETE CASCADE;


--
-- Name: direcciones fk_direcciones_ciudad; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.direcciones
    ADD CONSTRAINT fk_direcciones_ciudad FOREIGN KEY (ciudad_id) REFERENCES public.ciudades(id) ON DELETE RESTRICT;


--
-- Name: direcciones fk_direcciones_cliente; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.direcciones
    ADD CONSTRAINT fk_direcciones_cliente FOREIGN KEY (cliente_id) REFERENCES public.clientes(id) ON DELETE CASCADE;


--
-- Name: gastos fk_gastos_anulado_por; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gastos
    ADD CONSTRAINT fk_gastos_anulado_por FOREIGN KEY (anulado_por) REFERENCES public.usuarios(id) ON DELETE RESTRICT;


--
-- Name: gastos_operaciones fk_gastos_operaciones_gasto; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gastos_operaciones
    ADD CONSTRAINT fk_gastos_operaciones_gasto FOREIGN KEY (gasto_id, usuario_id, idempotency_key) REFERENCES public.gastos(id, usuario_id, idempotency_key) ON DELETE RESTRICT;


--
-- Name: gastos_operaciones fk_gastos_operaciones_resuelto_por; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gastos_operaciones
    ADD CONSTRAINT fk_gastos_operaciones_resuelto_por FOREIGN KEY (resuelto_por) REFERENCES public.usuarios(id) ON DELETE RESTRICT;


--
-- Name: gastos_operaciones fk_gastos_operaciones_ruta; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gastos_operaciones
    ADD CONSTRAINT fk_gastos_operaciones_ruta FOREIGN KEY (ruta_id) REFERENCES public.rutas(id) ON DELETE RESTRICT;


--
-- Name: gastos_operaciones fk_gastos_operaciones_usuario; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gastos_operaciones
    ADD CONSTRAINT fk_gastos_operaciones_usuario FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE RESTRICT;


--
-- Name: pagos_operaciones fk_pago_operacion_cuota; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pagos_operaciones
    ADD CONSTRAINT fk_pago_operacion_cuota FOREIGN KEY (cuota_id) REFERENCES public.cuotas(id) ON DELETE RESTRICT;


--
-- Name: pagos_operaciones fk_pago_operacion_pago; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pagos_operaciones
    ADD CONSTRAINT fk_pago_operacion_pago FOREIGN KEY (pago_id) REFERENCES public.pagos(id) ON DELETE RESTRICT;


--
-- Name: pagos_operaciones fk_pago_operacion_resuelto_por; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pagos_operaciones
    ADD CONSTRAINT fk_pago_operacion_resuelto_por FOREIGN KEY (resuelto_por) REFERENCES public.usuarios(id) ON DELETE RESTRICT;


--
-- Name: pagos_operaciones fk_pago_operacion_usuario; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pagos_operaciones
    ADD CONSTRAINT fk_pago_operacion_usuario FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE RESTRICT;


--
-- Name: pagos fk_pagos_cuota; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pagos
    ADD CONSTRAINT fk_pagos_cuota FOREIGN KEY (cuota_id) REFERENCES public.cuotas(id) ON DELETE RESTRICT;


--
-- Name: gastos gastos_ruta_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gastos
    ADD CONSTRAINT gastos_ruta_id_fkey FOREIGN KEY (ruta_id) REFERENCES public.rutas(id) ON DELETE RESTRICT;


--
-- Name: gastos gastos_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gastos
    ADD CONSTRAINT gastos_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE RESTRICT;


--
-- Name: pagos pagos_cobrador_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pagos
    ADD CONSTRAINT pagos_cobrador_id_fkey FOREIGN KEY (cobrador_id) REFERENCES public.usuarios(id) ON DELETE RESTRICT;


--
-- Name: pagos pagos_ruta_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pagos
    ADD CONSTRAINT pagos_ruta_id_fkey FOREIGN KEY (ruta_id) REFERENCES public.rutas(id) ON DELETE RESTRICT;


--
-- Name: rutas rutas_cobrador_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rutas
    ADD CONSTRAINT rutas_cobrador_id_fkey FOREIGN KEY (cobrador_id) REFERENCES public.usuarios(id) ON DELETE RESTRICT;


--
-- Name: rutas rutas_id_ciudad_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rutas
    ADD CONSTRAINT rutas_id_ciudad_fkey FOREIGN KEY (id_ciudad) REFERENCES public.ciudades(id);


--
-- PostgreSQL database dump complete
--
