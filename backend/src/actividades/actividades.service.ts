import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

export interface CrearActividadDto {
  id_expediente: number;
  tipo_actividad: 'actualizacion' | 'carga_documento' | 'asesoria';
  titulo?: string;
  descripcion?: string;
  creado_por: number;
  // Campos específicos para asesoría
  tipo_asesoria?: number;
  fecha_asesoria?: string;
  estado_asesoria?: number;
  titulo_asesoria?: string;
  descripcion_asesoria?: string;
  // Archivos
  archivos?: Array<{
    nombre_archivo: string;
    url_archivo: string;
    tipo_mime: string;
    tamano_bytes: number;
  }>;
}

export interface Actividad {
  id: number;
  id_expediente: number;
  titulo: string;
  descripcion: string;
  creado_por: number;
  fecha_creacion: Date;
  // Datos del usuario creador
  creador?: {
    id: number;
    nombres: string;
    apellidos: string;
    email: string;
  };
  // Datos del cliente del expediente
  cliente?: {
    id: number;
    nombres: string;
    apellidos: string;
    email: string;
  };
  asesoria?: {
    id: number;
    id_abogado: number;
    id_cliente: number;
    id_expediente: number;
    fecha: Date;
    titulo: string;
    descripcion: string;
    id_tipo_asesoria: number;
    id_estado_asesoria: number;
  };
  archivos?: Array<{
    id: number;
    nombre_archivo: string;
    url_archivo: string;
    tipo_mime: string;
    tamano_bytes: number;
  }>;
}

@Injectable()
export class ActividadesService {
  constructor(private dataSource: DataSource) {}

  async crearActividad(dto: CrearActividadDto): Promise<Actividad> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Verificar restricciones de rol para crear asesorías
      if (dto.tipo_actividad === 'asesoria') {
        const usuarioQuery = await queryRunner.query(
          'SELECT u.* FROM usuarios u WHERE u.id = $1',
          [dto.creado_por]
        );

        if (usuarioQuery.length === 0) {
          throw new Error('Usuario no encontrado');
        }

        const usuario = usuarioQuery[0];
        const rolUsuario = usuario.rol_id;

        // Los clientes (rol_id = 3) no pueden crear asesorías
        if (rolUsuario === 3) {
          throw new Error('Los clientes no pueden crear asesorías');
        }
      }
      // 1. Crear la acción en acciones_expedientes
      const tituloActividad = dto.tipo_actividad === 'asesoria' 
        ? 'Se agenda asesoría' 
        : dto.titulo;
      
      const descripcionActividad = dto.tipo_actividad === 'asesoria' 
        ? '' 
        : dto.descripcion;

      const insertAccionQuery = `
        INSERT INTO acciones_expedientes (id_expediente, titulo, descripcion, creado_por, fecha_creacion)
        VALUES ($1, $2, $3, $4, NOW())
        RETURNING id, id_expediente, titulo, descripcion, creado_por, fecha_creacion
      `;

      const accionResult = await queryRunner.query(insertAccionQuery, [
        dto.id_expediente,
        tituloActividad,
        descripcionActividad,
        dto.creado_por
      ]);

      const accion = accionResult[0];

      // 2. Si es asesoría, crear en tabla asesorias
      let asesoria = null;
      if (dto.tipo_actividad === 'asesoria') {
        // Obtener información del expediente y los IDs correctos de clientes y abogados
        const expedienteQuery = `
          SELECT e.cliente_id, e.creado_por, c.id as cliente_table_id, a.id as abogado_table_id
          FROM expedientes e
          LEFT JOIN usuarios u_cliente ON e.cliente_id = u_cliente.id
          LEFT JOIN perfiles_usuario p_cliente ON u_cliente.id = p_cliente.id_usuario
          LEFT JOIN clientes c ON p_cliente.id = c.id_perfil
          LEFT JOIN usuarios u_abogado ON e.creado_por = u_abogado.id
          LEFT JOIN perfiles_usuario p_abogado ON u_abogado.id = p_abogado.id_usuario
          LEFT JOIN abogados a ON p_abogado.id = a.id_perfil
          WHERE e.id = $1
        `;
        const expedienteResult = await queryRunner.query(expedienteQuery, [dto.id_expediente]);
        const expediente = expedienteResult[0];

        const insertAsesoriaQuery = `
          INSERT INTO asesorias (
            id_abogado, id_cliente, id_expediente, fecha, titulo, descripcion, 
            fecha_creacion, id_tipo_asesoria, id_estado_asesoria, id_accion
          )
          VALUES ($1, $2, $3, $4, $5, $6, NOW(), $7, $8, $9)
          RETURNING id, id_abogado, id_cliente, id_expediente, fecha, titulo, descripcion, 
                    id_tipo_asesoria, id_estado_asesoria
        `;

        const asesoriaResult = await queryRunner.query(insertAsesoriaQuery, [
          dto.creado_por, // Usar el ID del abogado que viene del DTO
          expediente.cliente_table_id,  // ID de la tabla clientes
          dto.id_expediente,
          dto.fecha_asesoria,
          dto.titulo_asesoria,
          dto.descripcion_asesoria,
          dto.tipo_asesoria,
          dto.estado_asesoria || 1, // Estado por defecto: Abierto
          accion.id
        ]);

        asesoria = asesoriaResult[0];
      }

             // 3. Si hay archivos, crear en tabla archivos
       let archivos: any[] = [];
       if (dto.archivos && dto.archivos.length > 0) {
         for (const archivo of dto.archivos) {
           const insertArchivoQuery = `
             INSERT INTO archivos (id_accion, nombre_archivo, url_archivo, tipo_mime, tamano_bytes)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING id, nombre_archivo, url_archivo, tipo_mime, tamano_bytes
           `;

           const archivoResult = await queryRunner.query(insertArchivoQuery, [
             accion.id,
             archivo.nombre_archivo,
             archivo.url_archivo,
             archivo.tipo_mime,
             archivo.tamano_bytes
           ]);

           archivos.push(archivoResult[0]);
         }
       }

      await queryRunner.commitTransaction();

      return {
        ...accion,
        asesoria,
        archivos
      };

    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

    async obtenerActividadesPorExpediente(idExpediente: number): Promise<Actividad[]> {
    const query = `
      SELECT
        ae.id,
        ae.id_expediente,
        ae.titulo,
        ae.descripcion,
        ae.creado_por,
        ae.fecha_creacion,
        -- Datos del usuario creador
        u_creador.id as creador_id,
        u_creador.nombres as creador_nombres,
        u_creador.apellidos as creador_apellidos,
        u_creador.email as creador_email,
        -- Datos del cliente del expediente
        u_cliente.id as cliente_id,
        u_cliente.nombres as cliente_nombres,
        u_cliente.apellidos as cliente_apellidos,
        u_cliente.email as cliente_email,
        -- Datos de asesoría
        a.id as asesoria_id,
        a.id_abogado,
        a.id_cliente,
        a.fecha as asesoria_fecha,
        a.titulo as asesoria_titulo,
        a.descripcion as asesoria_descripcion,
        a.id_tipo_asesoria,
        a.id_estado_asesoria,
        -- Datos de archivos
        ar.id as archivo_id,
        ar.nombre_archivo,
        ar.url_archivo,
        ar.tipo_mime,
        ar.tamano_bytes
      FROM acciones_expedientes ae
      -- JOIN para obtener datos del usuario creador
      LEFT JOIN usuarios u_creador ON ae.creado_por = u_creador.id
      -- JOIN para obtener datos del cliente del expediente
      LEFT JOIN expedientes e ON ae.id_expediente = e.id
      LEFT JOIN usuarios u_cliente ON e.cliente_id = u_cliente.id
      -- JOIN para asesorías
      LEFT JOIN asesorias a ON a.id_accion = ae.id
      -- JOIN para archivos
      LEFT JOIN archivos ar ON ar.id_accion = ae.id
      WHERE ae.id_expediente = $1
      ORDER BY ae.fecha_creacion DESC
    `;

    const resultados = await this.dataSource.query(query, [idExpediente]);

    // Agrupar resultados por actividad
    const actividadesMap = new Map<number, Actividad>();

    for (const row of resultados) {
      if (!actividadesMap.has(row.id)) {
        actividadesMap.set(row.id, {
          id: row.id,
          id_expediente: row.id_expediente,
          titulo: row.titulo,
          descripcion: row.descripcion,
          creado_por: row.creado_por,
          fecha_creacion: row.fecha_creacion,
          // Datos del creador
          creador: row.creador_id ? {
            id: row.creador_id,
            nombres: row.creador_nombres,
            apellidos: row.creador_apellidos,
            email: row.creador_email
          } : undefined,
          // Datos del cliente
          cliente: row.cliente_id ? {
            id: row.cliente_id,
            nombres: row.cliente_nombres,
            apellidos: row.cliente_apellidos,
            email: row.cliente_email
          } : undefined,
          // Datos de asesoría
          asesoria: row.asesoria_id ? {
            id: row.asesoria_id,
            id_abogado: row.id_abogado,
            id_cliente: row.id_cliente,
            id_expediente: row.id_expediente,
            fecha: row.asesoria_fecha,
            titulo: row.asesoria_titulo,
            descripcion: row.asesoria_descripcion,
            id_tipo_asesoria: row.id_tipo_asesoria,
            id_estado_asesoria: row.id_estado_asesoria
          } : undefined,
          archivos: []
        });
      }

      if (row.archivo_id) {
        const actividad = actividadesMap.get(row.id);
        if (actividad && !actividad.archivos?.some(a => a.id === row.archivo_id)) {
          actividad.archivos?.push({
            id: row.archivo_id,
            nombre_archivo: row.nombre_archivo,
            url_archivo: row.url_archivo,
            tipo_mime: row.tipo_mime,
            tamano_bytes: row.tamano_bytes
          });
        }
      }
    }

    				return Array.from(actividadesMap.values());
			}

			async eliminarArchivo(idArchivo: number, idActividad: number): Promise<any> {
				const queryRunner = this.dataSource.createQueryRunner();
				await queryRunner.connect();
				await queryRunner.startTransaction();

				try {
					// Verificar que el archivo pertenece a la actividad
					const verificarArchivoQuery = `
						SELECT id FROM archivos 
						WHERE id = $1 AND id_accion = $2
					`;
					const archivoResult = await queryRunner.query(verificarArchivoQuery, [idArchivo, idActividad]);
					
					if (archivoResult.length === 0) {
						throw new Error('Archivo no encontrado o no pertenece a la actividad');
					}

					// Eliminar el archivo
					const eliminarArchivoQuery = `
						DELETE FROM archivos 
						WHERE id = $1 AND id_accion = $2
					`;
					await queryRunner.query(eliminarArchivoQuery, [idArchivo, idActividad]);

					await queryRunner.commitTransaction();
					return { success: true, message: 'Archivo eliminado exitosamente' };

				} catch (error) {
					await queryRunner.rollbackTransaction();
					throw error;
				} finally {
					await queryRunner.release();
				}
			}

			async eliminarAsesoria(idAsesoria: number, idActividad: number): Promise<any> {
				const queryRunner = this.dataSource.createQueryRunner();
				await queryRunner.connect();
				await queryRunner.startTransaction();

				try {
					// Verificar que la asesoría pertenece a la actividad
					const verificarAsesoriaQuery = `
						SELECT id FROM asesorias 
						WHERE id = $1 AND id_accion = $2
					`;
					const asesoriaResult = await queryRunner.query(verificarAsesoriaQuery, [idAsesoria, idActividad]);
					
					if (asesoriaResult.length === 0) {
						throw new Error('Asesoría no encontrada o no pertenece a la actividad');
					}

					// Eliminar la asesoría
					const eliminarAsesoriaQuery = `
						DELETE FROM asesorias 
						WHERE id = $1 AND id_accion = $2
					`;
					await queryRunner.query(eliminarAsesoriaQuery, [idAsesoria, idActividad]);

					await queryRunner.commitTransaction();
					return { success: true, message: 'Asesoría eliminada exitosamente' };

				} catch (error) {
					await queryRunner.rollbackTransaction();
					throw error;
				} finally {
					await queryRunner.release();
				}
			}

			async cancelarAsesoria(idAsesoria: number, idActividad: number): Promise<any> {
				const queryRunner = this.dataSource.createQueryRunner();
				await queryRunner.connect();
				await queryRunner.startTransaction();

				try {
					// Verificar que la asesoría pertenece a la actividad
					const verificarAsesoriaQuery = `
						SELECT id FROM asesorias 
						WHERE id = $1 AND id_accion = $2
					`;
					const asesoriaResult = await queryRunner.query(verificarAsesoriaQuery, [idAsesoria, idActividad]);
					
					if (asesoriaResult.length === 0) {
						throw new Error('Asesoría no encontrada o no pertenece a la actividad');
					}

					// Actualizar el estado de la asesoría a "Cerrado" (ID: 4)
					const cancelarAsesoriaQuery = `
						UPDATE asesorias 
						SET id_estado_asesoria = 4 
						WHERE id = $1 AND id_accion = $2
					`;
					await queryRunner.query(cancelarAsesoriaQuery, [idAsesoria, idActividad]);

					await queryRunner.commitTransaction();
					return { success: true, message: 'Asesoría cancelada exitosamente' };

				} catch (error) {
					await queryRunner.rollbackTransaction();
					throw error;
				} finally {
					await queryRunner.release();
				}
			}

			async ejecutarAsesoria(idAsesoria: number, idActividad: number): Promise<any> {
				const queryRunner = this.dataSource.createQueryRunner();
				await queryRunner.connect();
				await queryRunner.startTransaction();

				try {
					// Verificar que la asesoría pertenece a la actividad
					const verificarAsesoriaQuery = `
						SELECT id FROM asesorias 
						WHERE id = $1 AND id_accion = $2
					`;
					const asesoriaResult = await queryRunner.query(verificarAsesoriaQuery, [idAsesoria, idActividad]);
					
					if (asesoriaResult.length === 0) {
						throw new Error('Asesoría no encontrada o no pertenece a la actividad');
					}

					// Actualizar el estado de la asesoría a "Ejecutada" (ID: 5)
					const ejecutarAsesoriaQuery = `
						UPDATE asesorias 
						SET id_estado_asesoria = 5 
						WHERE id = $1 AND id_accion = $2
					`;
					await queryRunner.query(ejecutarAsesoriaQuery, [idAsesoria, idActividad]);

					await queryRunner.commitTransaction();
					return { success: true, message: 'Asesoría ejecutada exitosamente' };

				} catch (error) {
					await queryRunner.rollbackTransaction();
					throw error;
				} finally {
					await queryRunner.release();
				}
			}

			async eliminarActividad(idActividad: number): Promise<any> {
				const queryRunner = this.dataSource.createQueryRunner();
				await queryRunner.connect();
				await queryRunner.startTransaction();

				try {
					// Verificar que la actividad existe
					const verificarActividadQuery = `
						SELECT id FROM acciones_expedientes
						WHERE id = $1
					`;
					const actividadResult = await queryRunner.query(verificarActividadQuery, [idActividad]);

					if (actividadResult.length === 0) {
						throw new Error('Actividad no encontrada');
					}

					// Eliminar archivos relacionados
					const eliminarArchivosQuery = `
						DELETE FROM archivos
						WHERE id_accion = $1
					`;
					await queryRunner.query(eliminarArchivosQuery, [idActividad]);

					// Eliminar asesorías relacionadas
					const eliminarAsesoriasQuery = `
						DELETE FROM asesorias
						WHERE id_accion = $1
					`;
					await queryRunner.query(eliminarAsesoriasQuery, [idActividad]);

					// Eliminar la actividad principal
					const eliminarActividadQuery = `
						DELETE FROM acciones_expedientes
						WHERE id = $1
					`;
					await queryRunner.query(eliminarActividadQuery, [idActividad]);

					await queryRunner.commitTransaction();
					return { success: true, message: 'Actividad eliminada exitosamente' };

				} catch (error) {
					await queryRunner.rollbackTransaction();
					throw error;
				} finally {
					await queryRunner.release();
				}
			}

	/**
	 * Actualiza una actividad existente
	 */
	async actualizarActividad(dto: any): Promise<any> {
		const queryRunner = this.dataSource.createQueryRunner();
		await queryRunner.connect();
		await queryRunner.startTransaction();

		try {
			// Verificar restricciones de rol para crear/editar asesorías
			if (dto.tipo_actividad === 'asesoria') {
				const usuarioQuery = await queryRunner.query(
					'SELECT u.* FROM usuarios u WHERE u.id = $1',
					[dto.creado_por]
				);

				if (usuarioQuery.length === 0) {
					throw new Error('Usuario no encontrado');
				}

				const usuario = usuarioQuery[0];
				const rolUsuario = usuario.rol_id;

				// Los clientes (rol_id = 3) no pueden crear/editar asesorías
				if (rolUsuario === 3) {
					throw new Error('Los clientes no pueden crear o editar asesorías');
				}
			}

			// Verificar que la actividad existe
			const actividadExistente = await queryRunner.query(
				'SELECT * FROM acciones_expedientes WHERE id = $1',
				[dto.id_actividad]
			);

			if (actividadExistente.length === 0) {
				throw new Error('Actividad no encontrada');
			}

			// Obtener información del expediente para asesorías
			let idCliente = null;
			let idAbogado = null;

			if (dto.tipo_actividad === 'asesoria') {
				const expedienteQuery = await queryRunner.query(`
					SELECT 
						e.id,
						c.id as cliente_id,
						a.id as abogado_id
					FROM expedientes e
					LEFT JOIN usuarios u_cliente ON e.cliente_id = u_cliente.id
					LEFT JOIN perfiles_usuario p_cliente ON u_cliente.id = p_cliente.id_usuario
					LEFT JOIN clientes c ON p_cliente.id = c.id
					LEFT JOIN usuarios u_abogado ON e.creado_por = u_abogado.id
					LEFT JOIN perfiles_usuario p_abogado ON u_abogado.id = p_abogado.id_usuario
					LEFT JOIN abogados a ON p_abogado.id = a.id
					WHERE e.id = $1
				`, [dto.id_expediente]);

				if (expedienteQuery.length > 0) {
					idCliente = expedienteQuery[0].cliente_id;
					idAbogado = expedienteQuery[0].abogado_id;
				}
			}

			// Actualizar la actividad principal
			let tituloAccion = '';
			let descripcionAccion = '';

			if (dto.tipo_actividad === 'asesoria') {
				tituloAccion = 'Se agenda asesoría';
				descripcionAccion = '';
			} else {
				tituloAccion = dto.titulo;
				descripcionAccion = dto.descripcion;
			}

			await queryRunner.query(
				`UPDATE acciones_expedientes 
				 SET titulo = $1, descripcion = $2, creado_por = $3
				 WHERE id = $4`,
				[tituloAccion, descripcionAccion, dto.creado_por, dto.id_actividad]
			);

			// Manejar asesoría si es el caso
			if (dto.tipo_actividad === 'asesoria') {
				// Verificar si ya existe una asesoría para esta actividad
				const asesoriaExistente = await queryRunner.query(
					'SELECT * FROM asesorias WHERE id_accion = $1',
					[dto.id_actividad]
				);

				if (asesoriaExistente.length > 0) {
					// Actualizar asesoría existente
					await queryRunner.query(
						`UPDATE asesorias 
						 SET id_abogado = $1, id_cliente = $2, fecha = $3, titulo = $4, 
						     descripcion = $5, id_tipo_asesoria = $6, id_estado_asesoria = $7
						 WHERE id_accion = $8`,
						[
							idAbogado,
							idCliente,
							dto.fecha_asesoria,
							dto.titulo_asesoria,
							dto.descripcion_asesoria,
							dto.tipo_asesoria,
							dto.estado_asesoria,
							dto.id_actividad
						]
					);
				} else {
					// Crear nueva asesoría
					await queryRunner.query(
						`INSERT INTO asesorias 
						 (id_abogado, id_cliente, id_expediente, fecha, titulo, descripcion, 
						  id_tipo_asesoria, id_estado_asesoria, id_accion)
						 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
						[
							idAbogado,
							idCliente,
							dto.id_expediente,
							dto.fecha_asesoria,
							dto.titulo_asesoria,
							dto.descripcion_asesoria,
							dto.tipo_asesoria,
							dto.estado_asesoria,
							dto.id_actividad
						]
					);
				}
			}

			// Manejar archivos nuevos si existen
			if (dto.archivos && dto.archivos.length > 0) {
				for (const archivo of dto.archivos) {
					await queryRunner.query(
						`INSERT INTO archivos 
						 (id_accion, nombre_archivo, url_archivo, tipo_mime, tamano_bytes)
						 VALUES ($1, $2, $3, $4, $5)`,
						[
							dto.id_actividad,
							archivo.nombre_archivo,
							archivo.url_archivo,
							archivo.tipo_mime,
							archivo.tamano_bytes
						]
					);
				}
			}

			await queryRunner.commitTransaction();

			// Retornar la actividad actualizada
			const actividadActualizada = await this.obtenerActividadesPorExpediente(dto.id_expediente);
			return actividadActualizada.find((a: any) => a.id === dto.id_actividad);

		} catch (error) {
			await queryRunner.rollbackTransaction();
			console.error('Error actualizando actividad:', error);
			throw error;
		} finally {
			await queryRunner.release();
		}
	}

	async getProximasAsesorias(usuarioId: number, rolId: number, limit: number = 4): Promise<any[]> {
		console.log('getProximasAsesorias service called with:', { usuarioId, rolId, limit });
		
		let query = `
			SELECT 
				a.id,
				a.id_abogado,
				a.id_cliente,
				a.id_expediente,
				a.fecha,
				a.titulo,
				a.descripcion,
				a.id_tipo_asesoria,
				a.id_estado_asesoria,
				ta.nombre as tipo_asesoria_nombre,
				ea.nombre as estado_asesoria_nombre,
				ea.color as estado_asesoria_color,
				u_cliente.nombres as cliente_nombres,
				u_cliente.apellidos as cliente_apellidos,
				u_abogado.nombres as abogado_nombres,
				u_abogado.apellidos as abogado_apellidos,
				e.titulo as expediente_titulo
			FROM asesorias a
			LEFT JOIN tipos_asesoria ta ON a.id_tipo_asesoria = ta.id
			LEFT JOIN estados_asesoria ea ON a.id_estado_asesoria = ea.id
			LEFT JOIN clientes c ON a.id_cliente = c.id
			LEFT JOIN perfiles_usuario p_cliente ON c.id_perfil = p_cliente.id
			LEFT JOIN usuarios u_cliente ON p_cliente.id_usuario = u_cliente.id
			LEFT JOIN usuarios u_abogado ON a.id_abogado = u_abogado.id
			LEFT JOIN expedientes e ON a.id_expediente = e.id
		`;

		const params: any[] = [];
		let paramIndex = 1;

		// Construir condiciones WHERE según el rol
		const conditions: string[] = [];

		// Filtrar solo asesorías futuras
		conditions.push(`a.fecha >= NOW()`);

		if (rolId === 1) {
			// Administrador ve todas las asesorías (solo futuras)
			console.log('Usuario es administrador - no se aplican filtros adicionales');
		} else if (rolId === 2) {
			// Abogado ve solo sus asesorías (donde él es el abogado)
			conditions.push(`a.id_abogado = $${paramIndex}`);
			params.push(usuarioId);
			paramIndex++;
			console.log(`Usuario es abogado (rol_id = 2) - filtrando por id_abogado = ${usuarioId}`);
		} else if (rolId === 3) {
			// Cliente ve solo asesorías donde es el cliente
			// Necesitamos encontrar el cliente_id basado en el usuario
			conditions.push(`a.id_cliente = (SELECT c2.id FROM clientes c2 
				JOIN perfiles_usuario p ON c2.id_perfil = p.id 
				WHERE p.id_usuario = $${paramIndex})`);
			params.push(usuarioId);
			paramIndex++;
			console.log(`Usuario es cliente (rol_id = 3) - filtrando por usuario_id = ${usuarioId}`);
		}

		// Agregar condiciones WHERE
		query += ` WHERE ${conditions.join(' AND ')}`;

		// Agregar ORDER BY y LIMIT
		query += ` ORDER BY a.fecha ASC LIMIT $${paramIndex}`;
		params.push(limit);

		console.log('getProximasAsesorias query final:', query);
		console.log('getProximasAsesorias params final:', params);

		const result = await this.dataSource.query(query, params);
		console.log('getProximasAsesorias result:', result);
		return result;
	}
}