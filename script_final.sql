-- public.estados_asesoria definition

-- Drop table

-- DROP TABLE public.estados_asesoria;

CREATE TABLE public.estados_asesoria (
	id serial4 NOT NULL,
	nombre varchar NOT NULL,
	descripcion text NULL,
	color varchar(7) NULL DEFAULT '#6B7280'::character varying,
	activo bool NULL DEFAULT true,
	fecha_creacion timestamp NULL DEFAULT now(),
	CONSTRAINT estados_asesoria_pkey PRIMARY KEY (id)
);


-- public.estados_expediente definition

-- Drop table

-- DROP TABLE public.estados_expediente;

CREATE TABLE public.estados_expediente (
	id serial4 NOT NULL,
	nombre varchar NOT NULL,
	descripcion text NULL,
	color varchar(7) NULL DEFAULT '#6B7280'::character varying,
	activo bool NULL DEFAULT true,
	fecha_creacion timestamp NULL DEFAULT now(),
	CONSTRAINT estados_expediente_pkey PRIMARY KEY (id)
);


-- public.roles_usuario definition

-- Drop table

-- DROP TABLE public.roles_usuario;

CREATE TABLE public.roles_usuario (
	id serial4 NOT NULL,
	nombre varchar NULL,
	CONSTRAINT roles_usuario_pkey PRIMARY KEY (id)
);


-- public.tipos_asesoria definition

-- Drop table

-- DROP TABLE public.tipos_asesoria;

CREATE TABLE public.tipos_asesoria (
	id serial4 NOT NULL,
	nombre varchar NOT NULL,
	descripcion text NULL,
	icono varchar(50) NULL,
	activo bool NULL DEFAULT true,
	fecha_creacion timestamp NULL DEFAULT now(),
	CONSTRAINT tipos_asesoria_pkey PRIMARY KEY (id)
);


-- public.usuarios definition

-- Drop table

-- DROP TABLE public.usuarios;

CREATE TABLE public.usuarios (
	id serial4 NOT NULL,
	nombres varchar NULL,
	apellidos varchar NULL,
	email varchar NULL,
	contraseña varchar NULL,
	rol_id int4 NULL,
	fecha_creacion timestamp NULL DEFAULT now(),
	CONSTRAINT usuarios_pkey PRIMARY KEY (id),
	CONSTRAINT usuarios_rol_id_fkey FOREIGN KEY (rol_id) REFERENCES public.roles_usuario(id)
);


-- public.expedientes definition

-- Drop table

-- DROP TABLE public.expedientes;

CREATE TABLE public.expedientes (
	id serial4 NOT NULL,
	titulo varchar NULL,
	descripcion text NULL,
	fecha_inicio date NULL,
	fecha_cierre date NULL,
	fecha_creacion timestamp NULL DEFAULT now(),
	estado_id int4 NULL,
	creado_por int4 NULL,
	cliente_id int4 NULL,
	tipo_asesoria_id int4 NULL,
	CONSTRAINT expedientes_pkey PRIMARY KEY (id),
	CONSTRAINT expedientes_cliente_id_fkey FOREIGN KEY (cliente_id) REFERENCES public.usuarios(id),
	CONSTRAINT expedientes_creado_por_fkey FOREIGN KEY (creado_por) REFERENCES public.usuarios(id),
	CONSTRAINT expedientes_estado_id_fkey FOREIGN KEY (estado_id) REFERENCES public.estados_expediente(id),
	CONSTRAINT expedientes_tipo_asesoria_id_fkey FOREIGN KEY (tipo_asesoria_id) REFERENCES public.tipos_asesoria(id)
);


-- public.perfiles_usuario definition

-- Drop table

-- DROP TABLE public.perfiles_usuario;

CREATE TABLE public.perfiles_usuario (
	id serial4 NOT NULL,
	id_usuario int4 NULL,
	documento_tipo varchar NULL,
	documento_numero varchar NULL,
	telefono varchar NULL,
	direccion varchar NULL,
	fecha_nacimiento date NULL,
	fecha_creacion timestamp NULL DEFAULT now(),
	CONSTRAINT perfiles_usuario_pkey PRIMARY KEY (id),
	CONSTRAINT perfiles_usuario_id_usuario_fkey FOREIGN KEY (id_usuario) REFERENCES public.usuarios(id)
);


-- public.abogados definition

-- Drop table

-- DROP TABLE public.abogados;

CREATE TABLE public.abogados (
	id serial4 NOT NULL,
	id_perfil int4 NULL,
	inpre_numero varchar NULL,
	materia varchar NULL,
	universidad varchar NULL,
	anios_experiencia int4 NULL,
	colegiado bool NULL,
	descripcion text NULL,
	fecha_creacion timestamp NULL DEFAULT now(),
	CONSTRAINT abogados_pkey PRIMARY KEY (id),
	CONSTRAINT abogados_id_perfil_fkey FOREIGN KEY (id_perfil) REFERENCES public.perfiles_usuario(id)
);


-- public.acciones_expedientes definition

-- Drop table

-- DROP TABLE public.acciones_expedientes;

CREATE TABLE public.acciones_expedientes (
	id serial4 NOT NULL,
	id_expediente int4 NULL,
	titulo varchar NULL,
	descripcion text NULL,
	creado_por int4 NULL,
	fecha_creacion timestamp NULL DEFAULT now(),
	CONSTRAINT acciones_expedientes_pkey PRIMARY KEY (id),
	CONSTRAINT acciones_expedientes_creado_por_fkey FOREIGN KEY (creado_por) REFERENCES public.usuarios(id),
	CONSTRAINT acciones_expedientes_id_expediente_fkey FOREIGN KEY (id_expediente) REFERENCES public.expedientes(id)
);


-- public.archivos definition

-- Drop table

-- DROP TABLE public.archivos;

CREATE TABLE public.archivos (
	id serial4 NOT NULL,
	id_accion int4 NULL,
	nombre_archivo varchar NULL,
	url_archivo text NULL,
	tipo_mime varchar NULL,
	tamano_bytes int4 NULL,
	CONSTRAINT archivos_pkey PRIMARY KEY (id),
	CONSTRAINT archivos_id_accion_fkey FOREIGN KEY (id_accion) REFERENCES public.acciones_expedientes(id)
);


-- public.clientes definition

-- Drop table

-- DROP TABLE public.clientes;

CREATE TABLE public.clientes (
	id serial4 NOT NULL,
	id_perfil int4 NULL,
	profesion varchar NULL,
	estado_civil varchar NULL,
	empresa varchar NULL,
	fuente_contacto varchar NULL,
	CONSTRAINT clientes_pkey PRIMARY KEY (id),
	CONSTRAINT clientes_id_perfil_fkey FOREIGN KEY (id_perfil) REFERENCES public.perfiles_usuario(id)
);


-- public.asesorias definition

-- Drop table

-- DROP TABLE public.asesorias;

CREATE TABLE public.asesorias (
	id serial4 NOT NULL,
	id_abogado int4 NULL,
	id_cliente int4 NULL,
	id_expediente int4 NULL,
	fecha timestamp NULL,
	titulo varchar NULL,
	descripcion text NULL,
	fecha_creacion timestamp NULL DEFAULT now(),
	id_tipo_asesoria int4 NULL,
	id_estado_asesoria int4 NULL,
	id_accion int4 NULL,
	CONSTRAINT asesorias_pkey PRIMARY KEY (id),
	CONSTRAINT asesorias_id_abogado_fkey FOREIGN KEY (id_abogado) REFERENCES public.usuarios(id),
	CONSTRAINT asesorias_id_accion_fkey FOREIGN KEY (id_accion) REFERENCES public.acciones_expedientes(id),
	CONSTRAINT asesorias_id_cliente_fkey FOREIGN KEY (id_cliente) REFERENCES public.clientes(id),
	CONSTRAINT asesorias_id_estado_asesoria_fkey FOREIGN KEY (id_estado_asesoria) REFERENCES public.estados_asesoria(id),
	CONSTRAINT asesorias_id_expediente_fkey FOREIGN KEY (id_expediente) REFERENCES public.expedientes(id),
	CONSTRAINT asesorias_id_tipo_asesoria_fkey FOREIGN KEY (id_tipo_asesoria) REFERENCES public.tipos_asesoria(id)
);

-- public.roles_usuario data

INSERT INTO public.roles_usuario
(nombre)
VALUES('Administrador');
INSERT INTO public.roles_usuario
(nombre)
VALUES('Abogado');
INSERT INTO public.roles_usuario
(nombre)
VALUES('Cliente');

-- public.tipos_asesoria data

INSERT INTO public.tipos_asesoria
(nombre, descripcion, icono, activo, fecha_creacion)
VALUES('Litigio', 'Derecho judicial y litigio', 'gavel', true, now());
INSERT INTO public.tipos_asesoria
(nombre, descripcion, icono, activo, fecha_creacion)
VALUES('Penal', 'Derecho penal y criminal', 'shield', true, now());
INSERT INTO public.tipos_asesoria
(nombre, descripcion, icono, activo, fecha_creacion)
VALUES('Corporativo', 'Derecho corporativo y empresarial', 'building', true, now());
INSERT INTO public.tipos_asesoria
(nombre, descripcion, icono, activo, fecha_creacion)
VALUES('Familiar', 'Derecho familiar y sucesiones', 'users', true, now());
INSERT INTO public.tipos_asesoria
(nombre, descripcion, icono, activo, fecha_creacion)
VALUES('Civil', 'Derecho civil y contratos', 'file-text', true, now());
INSERT INTO public.tipos_asesoria
(nombre, descripcion, icono, activo, fecha_creacion)
VALUES('Comercial', 'Derecho comercial y mercantil', 'briefcase', true, now());

-- public.estados_expediente data

INSERT INTO public.estados_expediente
(nombre, descripcion, color, activo, fecha_creacion)
VALUES('Abierto', 'Expediente recién creado y en fase inicial', '#10B981', true, now());
INSERT INTO public.estados_expediente
(nombre, descripcion, color, activo, fecha_creacion)
VALUES('En Proceso', 'Expediente en desarrollo y con actividades en curso', '#F59E0B', true, now());
INSERT INTO public.estados_expediente
(nombre, descripcion, color, activo, fecha_creacion)
VALUES('Pendiente', 'Expediente que requiere atención o información adicional', '#EF4444', true, now());
INSERT INTO public.estados_expediente
(nombre, descripcion, color, activo, fecha_creacion)
VALUES('Cerrado', 'Expediente finalizado y archivado', '#6B7280', true, now());

-- public.estados_asesoria data

INSERT INTO public.estados_asesoria
(nombre, descripcion, color, activo, fecha_creacion)
VALUES('Abierto', 'Asesoría programada y pendiente de realizar', '#10B981', true, now());
INSERT INTO public.estados_asesoria
(nombre, descripcion, color, activo, fecha_creacion)
VALUES('En Proceso', 'Asesoría en desarrollo', '#F59E0B', true, now());
INSERT INTO public.estados_asesoria
(nombre, descripcion, color, activo, fecha_creacion)
VALUES('Pendiente', 'Asesoría que requiere reprogramación o información adicional', '#EF4444', true, now());
INSERT INTO public.estados_asesoria
(nombre, descripcion, color, activo, fecha_creacion)
VALUES('Cerrado', 'Asesoría finalizada', '#6B7280', true, now());
INSERT INTO public.estados_asesoria
(nombre, descripcion, color, activo, fecha_creacion)
VALUES('Ejecutada', 'Asesoría completada', '#6B7280', true, now());

-- usuario super administrador, contraseña: nassartrack_1

INSERT INTO public.usuarios
(id, nombres, apellidos, email, contraseña, rol_id, fecha_creacion)
VALUES(1, 'Super Administrador', 'Sudo', 'administrador@nassartrack.com', '$2b$10$XSSlAUJY6pGfYM./4tIjyuQPrIUl7JmaBhTQwX68wNOgsvpSOIGFO', 1, now());