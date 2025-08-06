import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import {
  ActividadesService,
  CrearActividadDto,
} from '../actividades/actividades.service';

export interface CreateAsesoriaDto {
  titulo: string;
  descripcion: string;
  id_abogado: number;
  id_cliente: number;
  id_expediente: number; // Ahora es obligatorio
  id_tipo_asesoria: number;
  id_estado_asesoria: number;
  fecha: string;
  id_accion?: number;
  // Archivos
  archivos?: Array<{
    nombre_archivo: string;
    url_archivo: string;
    tipo_mime: string;
    tamano_bytes: number;
  }>;
}

export interface UpdateAsesoriaDto {
  titulo?: string;
  descripcion?: string;
  id_abogado?: number;
  id_cliente?: number;
  id_expediente?: number;
  id_tipo_asesoria?: number;
  id_estado_asesoria?: number;
  fecha?: string;
  id_accion?: number;
  // Archivos nuevos
  archivos?: Array<{
    nombre_archivo: string;
    url_archivo: string;
    tipo_mime: string;
    tamano_bytes: number;
  }>;
}

export interface Asesoria {
  id: number;
  id_abogado: number;
  id_cliente: number;
  id_expediente?: number;
  fecha: string;
  titulo: string;
  descripcion: string;
  id_tipo_asesoria: number;
  id_estado_asesoria: number;
  fecha_creacion: string;
  tipo_asesoria_nombre?: string;
  estado_asesoria_nombre?: string;
  estado_asesoria_color?: string;
  cliente_nombres?: string;
  cliente_apellidos?: string;
  abogado_nombres?: string;
  abogado_apellidos?: string;
  expediente_titulo?: string;
  expediente_id?: number;
}

@Injectable()
export class AsesoriasService {
  constructor(
    private dataSource: DataSource,
    private actividadesService: ActividadesService,
  ) {}

  async createAsesoria(createAsesoriaDto: CreateAsesoriaDto): Promise<Asesoria> {
    // Validar que el expediente sea obligatorio
    if (!createAsesoriaDto.id_expediente) {
      throw new Error('El expediente es obligatorio para crear una asesoría.');
    }

    // Crear la actividad usando el servicio de actividades
    const actividadDto: CrearActividadDto = {
      id_expediente: createAsesoriaDto.id_expediente,
      tipo_actividad: 'asesoria',
      titulo: 'Se agenda asesoría', // Título fijo para la actividad
      descripcion: '', // Descripción vacía para la actividad
      creado_por: createAsesoriaDto.id_abogado,
      // Campos específicos para asesoría
      tipo_asesoria: createAsesoriaDto.id_tipo_asesoria,
      fecha_asesoria: createAsesoriaDto.fecha,
      estado_asesoria: createAsesoriaDto.id_estado_asesoria,
      titulo_asesoria: createAsesoriaDto.titulo, // Título real de la asesoría
      descripcion_asesoria: createAsesoriaDto.descripcion, // Descripción real de la asesoría
      // Archivos
      archivos: createAsesoriaDto.archivos,
    };

    const actividad = await this.actividadesService.crearActividad(actividadDto);
    
    // Retornar la asesoría creada con información completa
    if (actividad.asesoria) {
      // Obtener la asesoría completa con información adicional
      return await this.getAsesoriaById(actividad.asesoria.id, createAsesoriaDto.id_abogado, 2);
    } else {
      throw new Error('Error al crear la asesoría.');
    }
  }

  async getAsesorias(
    usuarioId: number, 
    rolId: number, 
    search?: string, 
    estado?: string, 
    page: number = 1, 
    limit: number = 10
  ): Promise<{ asesorias: Asesoria[]; total: number; page: number; limit: number; totalPages: number }> {
    console.log('getAsesorias called with:', { usuarioId, rolId, search, estado, page, limit });
    
    let query = `
      SELECT 
        a.*,
        ta.nombre as tipo_asesoria_nombre,
        ea.nombre as estado_asesoria_nombre,
        ea.color as estado_asesoria_color,
        u.nombres as cliente_nombres,
        u.apellidos as cliente_apellidos,
        ab.nombres as abogado_nombres,
        ab.apellidos as abogado_apellidos,
        e.titulo as expediente_titulo,
        e.id as expediente_id
      FROM asesorias a
      LEFT JOIN tipos_asesoria ta ON a.id_tipo_asesoria = ta.id
      LEFT JOIN estados_asesoria ea ON a.id_estado_asesoria = ea.id
      LEFT JOIN clientes c ON a.id_cliente = c.id
      LEFT JOIN perfiles_usuario p ON c.id_perfil = p.id
      LEFT JOIN usuarios u ON p.id_usuario = u.id
      LEFT JOIN usuarios ab ON a.id_abogado = ab.id
      LEFT JOIN expedientes e ON a.id_expediente = e.id
    `;

    const params: any[] = [];
    let paramIndex = 1;

    // Construir condiciones WHERE
    const conditions: string[] = [];

    // Filtros por rol
    if (rolId === 2) {
      // Abogado ve solo sus asesorías
      conditions.push(`a.id_abogado = $${paramIndex}`);
      params.push(usuarioId);
      paramIndex++;
    } else if (rolId === 3) {
      // Cliente ve solo asesorías donde es el cliente
      conditions.push(`a.id_cliente = (SELECT c2.id FROM clientes c2 
        JOIN perfiles_usuario p2 ON c2.id_perfil = p2.id 
        WHERE p2.id_usuario = $${paramIndex})`);
      params.push(usuarioId);
      paramIndex++;
    }
    // Administradores ven todas las asesorías

    // Filtro de búsqueda por texto
    if (search && search.trim()) {
      conditions.push(`(
        LOWER(a.titulo) LIKE LOWER($${paramIndex}) OR 
        LOWER(a.descripcion) LIKE LOWER($${paramIndex}) OR 
        LOWER(COALESCE(ta.nombre, '')) LIKE LOWER($${paramIndex}) OR 
        LOWER(COALESCE(u.nombres, '') || ' ' || COALESCE(u.apellidos, '')) LIKE LOWER($${paramIndex}) OR 
        LOWER(COALESCE(ab.nombres, '') || ' ' || COALESCE(ab.apellidos, '')) LIKE LOWER($${paramIndex}) OR 
        LOWER(COALESCE(e.titulo, '')) LIKE LOWER($${paramIndex})
      )`);
      params.push(`%${search.trim()}%`);
      paramIndex++;
    }

    // Filtro por estado
    if (estado && estado.trim() && estado !== 'Todos los estados') {
      conditions.push(`ea.nombre = $${paramIndex}`);
      params.push(estado.trim());
      paramIndex++;
    }

    // Agregar condiciones WHERE si existen
    if (conditions.length > 0) {
      query += ` WHERE ${conditions.join(' AND ')}`;
    }

    try {
      console.log('Final query:', query);
      console.log('Params:', params);
      console.log('Conditions:', conditions);
      console.log('Rol ID:', rolId, 'Usuario ID:', usuarioId);

      // Obtener el total de registros para paginación
      let countQuery = `
        SELECT COUNT(*) as total 
        FROM asesorias a
      `;
      
      // Si hay búsqueda por texto o filtro por estado, necesitamos los JOINs para las condiciones
      if (search && search.trim() || (estado && estado.trim() && estado !== 'Todos los estados')) {
        countQuery = `
          SELECT COUNT(*) as total 
          FROM asesorias a
          LEFT JOIN tipos_asesoria ta ON a.id_tipo_asesoria = ta.id
          LEFT JOIN estados_asesoria ea ON a.id_estado_asesoria = ea.id
          LEFT JOIN usuarios c ON a.id_cliente = c.id
          LEFT JOIN usuarios ab ON a.id_abogado = ab.id
          LEFT JOIN expedientes e ON a.id_expediente = e.id
        `;
      }
      
      // Agregar las mismas condiciones WHERE para el conteo
      if (conditions.length > 0) {
        countQuery += ` WHERE ${conditions.join(' AND ')}`;
      }

      console.log('Count query:', countQuery);
      const countResult = await this.dataSource.query(countQuery, params);
      console.log('Count result:', countResult);
      const total = parseInt(countResult[0]?.total || '0');

      // Agregar paginación
      const offset = (page - 1) * limit;
      query += ` ORDER BY a.fecha_creacion DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
      params.push(limit, offset);

      const asesorias = await this.dataSource.query(query, params);
      console.log('Asesorias result:', asesorias);
      const totalPages = Math.ceil(total / limit);

      return {
        asesorias: asesorias || [],
        total,
        page,
        limit,
        totalPages
      };
    } catch (error) {
      console.error('Error en getAsesorias:', error);
      return {
        asesorias: [],
        total: 0,
        page,
        limit,
        totalPages: 0
      };
    }
  }

  async getAsesoriaById(id: number, userId: number, userRole: number): Promise<Asesoria> {
    const query = `
      SELECT 
        a.*,
        ta.nombre as tipo_asesoria_nombre,
        ea.nombre as estado_asesoria_nombre,
        ea.color as estado_asesoria_color,
        c.nombres as cliente_nombres,
        c.apellidos as cliente_apellidos,
        ab.nombres as abogado_nombres,
        ab.apellidos as abogado_apellidos,
        e.titulo as expediente_titulo,
        e.id as expediente_id
      FROM asesorias a
      LEFT JOIN tipos_asesoria ta ON a.id_tipo_asesoria = ta.id
      LEFT JOIN estados_asesoria ea ON a.id_estado_asesoria = ea.id
      LEFT JOIN usuarios c ON a.id_cliente = c.id
      LEFT JOIN usuarios ab ON a.id_abogado = ab.id
      LEFT JOIN expedientes e ON a.id_expediente = e.id
      WHERE a.id = $1
    `;

    const result = await this.dataSource.query(query, [id]);
    
    if (!result || result.length === 0) {
      throw new Error('Asesoría no encontrada');
    }

    const asesoria = result[0];

    // Verificar permisos de acceso
    if (userRole === 1) {
      // Administradores pueden ver todas las asesorías
      return asesoria;
    } else if (userRole === 2) {
      // Abogados pueden ver todas las asesorías
      return asesoria;
    } else if (userRole === 3) {
      // Clientes solo pueden ver asesorías donde son el cliente
      if (asesoria.id_cliente === userId) {
        return asesoria;
      } else {
        throw new Error('No tienes permisos para ver esta asesoría');
      }
    } else {
      throw new Error('Rol de usuario no válido');
    }
  }

  async getEstadosAsesoria(): Promise<any[]> {
    const query = `SELECT * FROM estados_asesoria WHERE activo = true ORDER BY id`;
    return await this.dataSource.query(query);
  }

  async getTiposAsesoria(): Promise<any[]> {
    const query = `SELECT * FROM tipos_asesoria WHERE activo = true ORDER BY nombre`;
    return await this.dataSource.query(query);
  }

  async getClientes(): Promise<any[]> {
    const query = `
      SELECT u.id, u.nombres, u.apellidos, u.email, c.id as cliente_id
      FROM usuarios u
      JOIN perfiles_usuario p ON u.id = p.id_usuario
      JOIN clientes c ON p.id = c.id_perfil
      WHERE u.rol_id = 3 
      ORDER BY u.nombres, u.apellidos
    `;
    return await this.dataSource.query(query);
  }

  async getAbogados(): Promise<any[]> {
    const query = `
      SELECT id, nombres, apellidos, email 
      FROM usuarios 
      WHERE rol_id = 2 
      ORDER BY nombres, apellidos
    `;
    return await this.dataSource.query(query);
  }

  async getExpedientesPorCliente(clienteId: number): Promise<any[]> {
    const query = `
      SELECT id, titulo, descripcion, fecha_creacion
      FROM expedientes 
      WHERE cliente_id = $1 
      ORDER BY fecha_creacion DESC
    `;
    return await this.dataSource.query(query, [clienteId]);
  }

  async getProximasAsesorias(limit: number = 4): Promise<Asesoria[]> {
    const query = `
      SELECT 
        a.*,
        ta.nombre as tipo_asesoria_nombre,
        ea.nombre as estado_asesoria_nombre,
        ea.color as estado_asesoria_color,
        u.nombres as cliente_nombres,
        u.apellidos as cliente_apellidos,
        ab.nombres as abogado_nombres,
        ab.apellidos as abogado_apellidos,
        e.titulo as expediente_titulo,
        e.id as expediente_id
      FROM asesorias a
      LEFT JOIN tipos_asesoria ta ON a.id_tipo_asesoria = ta.id
      LEFT JOIN estados_asesoria ea ON a.id_estado_asesoria = ea.id
      LEFT JOIN clientes c ON a.id_cliente = c.id
      LEFT JOIN perfiles_usuario p ON c.id_perfil = p.id
      LEFT JOIN usuarios u ON p.id_usuario = u.id
      LEFT JOIN usuarios ab ON a.id_abogado = ab.id
      LEFT JOIN expedientes e ON a.id_expediente = e.id
      WHERE a.fecha >= NOW()
      ORDER BY a.fecha ASC
      LIMIT $1
    `;

    return await this.dataSource.query(query, [limit]);
  }

  async updateAsesoria(id: number, updateAsesoriaDto: UpdateAsesoriaDto, userId: number, userRole: number): Promise<Asesoria> {
    try {
      // Verificar que la asesoría existe y obtener datos actuales
      const asesoriaQuery = `
        SELECT a.*, u.rol_id as abogado_rol_id
        FROM asesorias a
        JOIN usuarios u ON a.id_abogado = u.id
        WHERE a.id = $1
      `;
      
      const asesoria = await this.dataSource.query(asesoriaQuery, [id]);
      
      if (!asesoria || asesoria.length === 0) {
        throw new Error('Asesoría no encontrada');
      }

      const asesoriaData = asesoria[0];
      
      // Verificar permisos de edición
      if (userRole === 1) {
        // Administrador puede editar cualquier asesoría
      } else if (userRole === 2) {
        // Abogado solo puede editar asesorías donde es el abogado
        if (asesoriaData.id_abogado !== userId) {
          throw new Error('No tienes permisos para editar esta asesoría');
        }
      } else {
        throw new Error('No tienes permisos para editar asesorías');
      }

      // Construir query de actualización dinámicamente
      const updateFields: string[] = [];
      const values: any[] = [];
      let paramIndex = 1;

      if (updateAsesoriaDto.titulo !== undefined) {
        updateFields.push(`titulo = $${paramIndex}`);
        values.push(updateAsesoriaDto.titulo);
        paramIndex++;
      }

      if (updateAsesoriaDto.descripcion !== undefined) {
        updateFields.push(`descripcion = $${paramIndex}`);
        values.push(updateAsesoriaDto.descripcion);
        paramIndex++;
      }

      if (updateAsesoriaDto.id_abogado !== undefined) {
        updateFields.push(`id_abogado = $${paramIndex}`);
        values.push(updateAsesoriaDto.id_abogado);
        paramIndex++;
      }

      // NO PERMITIR ACTUALIZAR CLIENTE NI EXPEDIENTE EN MODO EDICIÓN
      if (updateAsesoriaDto.id_cliente !== undefined) {
        throw new Error('No se puede modificar el cliente de una asesoría existente');
      }

      if (updateAsesoriaDto.id_expediente !== undefined) {
        throw new Error('No se puede modificar el expediente de una asesoría existente');
      }

      if (updateAsesoriaDto.id_tipo_asesoria !== undefined) {
        updateFields.push(`id_tipo_asesoria = $${paramIndex}`);
        values.push(updateAsesoriaDto.id_tipo_asesoria);
        paramIndex++;
      }

      if (updateAsesoriaDto.id_estado_asesoria !== undefined) {
        updateFields.push(`id_estado_asesoria = $${paramIndex}`);
        values.push(updateAsesoriaDto.id_estado_asesoria);
        paramIndex++;
      }

      if (updateAsesoriaDto.fecha !== undefined) {
        updateFields.push(`fecha = $${paramIndex}`);
        values.push(updateAsesoriaDto.fecha);
        paramIndex++;
      }

      if (updateAsesoriaDto.id_accion !== undefined) {
        updateFields.push(`id_accion = $${paramIndex}`);
        values.push(updateAsesoriaDto.id_accion);
        paramIndex++;
      }

      if (updateFields.length === 0) {
        throw new Error('No se proporcionaron campos para actualizar');
      }

      // Agregar ID al final de los valores
      values.push(id);

      const updateQuery = `
        UPDATE asesorias 
        SET ${updateFields.join(', ')}
        WHERE id = $${paramIndex}
        RETURNING *
      `;

      const result = await this.dataSource.query(updateQuery, values);
      
      if (!result || result.length === 0) {
        throw new Error('Error al actualizar la asesoría');
      }

             // Procesar archivos nuevos si existen
       if (updateAsesoriaDto.archivos && updateAsesoriaDto.archivos.length > 0) {
         console.log('Procesando archivos nuevos:', updateAsesoriaDto.archivos);
         
         // Obtener la acción asociada a esta asesoría
         const accionQuery = `
           SELECT id FROM acciones_expedientes 
           WHERE id_expediente = $1
           ORDER BY fecha_creacion DESC LIMIT 1
         `;
         
         const accion = await this.dataSource.query(accionQuery, [asesoriaData.id_expediente]);
         
         if (accion && accion.length > 0) {
           const accionId = accion[0].id;
           
           // Insertar archivos nuevos en la tabla archivos
           for (const archivo of updateAsesoriaDto.archivos) {
             const insertArchivoQuery = `
               INSERT INTO archivos (id_accion, nombre_archivo, url_archivo, tipo_mime, tamano_bytes)
               VALUES ($1, $2, $3, $4, $5)
             `;
             
             await this.dataSource.query(insertArchivoQuery, [
               accionId,
               archivo.nombre_archivo,
               archivo.url_archivo,
               archivo.tipo_mime,
               archivo.tamano_bytes
             ]);
           }
           
           console.log(`${updateAsesoriaDto.archivos.length} archivos agregados a la acción ${accionId}`);
         } else {
           console.log('No se encontró acción asociada al expediente, creando nueva acción');
           
           // Crear una nueva acción para el expediente
           const insertAccionQuery = `
             INSERT INTO acciones_expedientes (id_expediente, titulo, descripcion, creado_por)
             VALUES ($1, $2, $3, $4)
             RETURNING id
           `;
           
           const nuevaAccion = await this.dataSource.query(insertAccionQuery, [
             asesoriaData.id_expediente,
             'Archivos de asesoría',
             'Archivos agregados a la asesoría',
             userId
           ]);
           
           if (nuevaAccion && nuevaAccion.length > 0) {
             const accionId = nuevaAccion[0].id;
             
             // Insertar archivos en la nueva acción
             for (const archivo of updateAsesoriaDto.archivos) {
               const insertArchivoQuery = `
                 INSERT INTO archivos (id_accion, nombre_archivo, url_archivo, tipo_mime, tamano_bytes)
                 VALUES ($1, $2, $3, $4, $5)
               `;
               
               await this.dataSource.query(insertArchivoQuery, [
                 accionId,
                 archivo.nombre_archivo,
                 archivo.url_archivo,
                 archivo.tipo_mime,
                 archivo.tamano_bytes
               ]);
             }
             
             console.log(`${updateAsesoriaDto.archivos.length} archivos agregados a la nueva acción ${accionId}`);
           }
         }
       }

      // Obtener la asesoría actualizada con información completa
      return await this.getAsesoriaById(id, userId, userRole);
    } catch (error) {
      console.error('Error actualizando asesoría:', error);
      throw error;
    }
  }

  async deleteAsesoria(id: number, userId: number, userRole: number): Promise<{ success: boolean; message: string }> {
    try {
      // Verificar permisos
      const asesoriaQuery = `
        SELECT a.*, u.rol_id as abogado_rol_id
        FROM asesorias a
        JOIN usuarios u ON a.id_abogado = u.id
        WHERE a.id = $1
      `;
      
      const asesoria = await this.dataSource.query(asesoriaQuery, [id]);
      
      if (!asesoria || asesoria.length === 0) {
        return { success: false, message: 'Asesoría no encontrada' };
      }

      const asesoriaData = asesoria[0];
      
      // Verificar permisos de eliminación
      if (userRole === 1) {
        // Administrador puede eliminar cualquier asesoría
      } else if (userRole === 2) {
        // Abogado solo puede eliminar asesorías donde es el abogado
        if (asesoriaData.id_abogado !== userId) {
          return { success: false, message: 'No tienes permisos para eliminar esta asesoría' };
        }
      } else {
        return { success: false, message: 'No tienes permisos para eliminar asesorías' };
      }

      // Eliminar la asesoría
      const deleteQuery = `DELETE FROM asesorias WHERE id = $1`;
      await this.dataSource.query(deleteQuery, [id]);
      
      return { success: true, message: 'Asesoría eliminada correctamente' };
    } catch (error) {
      console.error('Error eliminando asesoría:', error);
      throw new Error('Error eliminando asesoría');
    }
  }

  async deleteAsesoriasMultiple(ids: number[], userId: number, userRole: number): Promise<{ success: boolean; message: string; deletedCount: number }> {
    try {
      if (ids.length === 0) {
        return { success: false, message: 'No se proporcionaron IDs para eliminar', deletedCount: 0 };
      }

      // Verificar permisos para cada asesoría
      const placeholders = ids.map((_, index) => `$${index + 1}`).join(',');
      const asesoriasQuery = `
        SELECT a.id, a.id_abogado
        FROM asesorias a
        WHERE a.id IN (${placeholders})
      `;
      
      const asesorias = await this.dataSource.query(asesoriasQuery, ids);
      
      if (asesorias.length === 0) {
        return { success: false, message: 'No se encontraron asesorías para eliminar', deletedCount: 0 };
      }

      let asesoriasPermitidas = asesorias;
      
      // Filtrar por permisos si no es administrador
      if (userRole !== 1) {
        if (userRole === 2) {
          // Abogado solo puede eliminar asesorías donde es el abogado
          asesoriasPermitidas = asesorias.filter(asesoria => asesoria.id_abogado === userId);
        } else {
          return { success: false, message: 'No tienes permisos para eliminar asesorías', deletedCount: 0 };
        }
      }

      if (asesoriasPermitidas.length === 0) {
        return { success: false, message: 'No tienes permisos para eliminar ninguna de las asesorías seleccionadas', deletedCount: 0 };
      }

      // Eliminar asesorías permitidas
      const idsPermitidos = asesoriasPermitidas.map(asesoria => asesoria.id);
      const deletePlaceholders = idsPermitidos.map((_, index) => `$${index + 1}`).join(',');
      const deleteQuery = `DELETE FROM asesorias WHERE id IN (${deletePlaceholders})`;
      await this.dataSource.query(deleteQuery, idsPermitidos);
      
      return { 
        success: true, 
        message: `Se eliminaron ${asesoriasPermitidas.length} asesoría(s) correctamente`,
        deletedCount: asesoriasPermitidas.length
      };
    } catch (error) {
      console.error('Error eliminando asesorías múltiples:', error);
      throw new Error('Error eliminando asesorías');
    }
  }

  /**
   * Cancela una asesoría (cambia estado a "Cerrado" - id_estado_asesoria = 4)
   */
  async cancelarAsesoria(id: number, userId: number, userRole: number): Promise<{ success: boolean; message: string }> {
    try {
      // Verificar permisos
      const asesoriaQuery = `
        SELECT a.*, u.rol_id as abogado_rol_id
        FROM asesorias a
        JOIN usuarios u ON a.id_abogado = u.id
        WHERE a.id = $1
      `;
      
      const asesoria = await this.dataSource.query(asesoriaQuery, [id]);
      
      if (!asesoria || asesoria.length === 0) {
        return { success: false, message: 'Asesoría no encontrada' };
      }

      const asesoriaData = asesoria[0];
      
      // Verificar permisos de cancelación
      if (userRole === 1) {
        // Administrador puede cancelar cualquier asesoría
      } else if (userRole === 2) {
        // Abogado solo puede cancelar asesorías donde es el abogado
        if (asesoriaData.id_abogado !== userId) {
          return { success: false, message: 'No tienes permisos para cancelar esta asesoría' };
        }
      } else {
        return { success: false, message: 'No tienes permisos para cancelar asesorías' };
      }

      // Actualizar el estado de la asesoría a "Cerrado" (id = 4)
      const updateQuery = `UPDATE asesorias SET id_estado_asesoria = 4 WHERE id = $1`;
      await this.dataSource.query(updateQuery, [id]);
      
      return { success: true, message: 'Asesoría cancelada correctamente' };
    } catch (error) {
      console.error('Error cancelando asesoría:', error);
      throw new Error('Error cancelando asesoría');
    }
  }

  /**
   * Ejecuta una asesoría (cambia estado a "Ejecutada" - id_estado_asesoria = 5)
   */
  async ejecutarAsesoria(id: number, userId: number, userRole: number): Promise<{ success: boolean; message: string }> {
    try {
      // Verificar permisos
      const asesoriaQuery = `
        SELECT a.*, u.rol_id as abogado_rol_id
        FROM asesorias a
        JOIN usuarios u ON a.id_abogado = u.id
        WHERE a.id = $1
      `;
      
      const asesoria = await this.dataSource.query(asesoriaQuery, [id]);
      
      if (!asesoria || asesoria.length === 0) {
        return { success: false, message: 'Asesoría no encontrada' };
      }

      const asesoriaData = asesoria[0];
      
      // Verificar permisos de ejecución
      if (userRole === 1) {
        // Administrador puede ejecutar cualquier asesoría
      } else if (userRole === 2) {
        // Abogado solo puede ejecutar asesorías donde es el abogado
        if (asesoriaData.id_abogado !== userId) {
          return { success: false, message: 'No tienes permisos para ejecutar esta asesoría' };
        }
      } else {
        return { success: false, message: 'No tienes permisos para ejecutar asesorías' };
      }

      // Actualizar el estado de la asesoría a "Ejecutada" (id = 5)
      const updateQuery = `UPDATE asesorias SET id_estado_asesoria = 5 WHERE id = $1`;
      await this.dataSource.query(updateQuery, [id]);
      
      return { success: true, message: 'Asesoría ejecutada correctamente' };
    } catch (error) {
      console.error('Error ejecutando asesoría:', error);
      throw new Error('Error ejecutando asesoría');
    }
  }
} 