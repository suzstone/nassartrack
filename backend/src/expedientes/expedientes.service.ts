import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

export interface CreateExpedienteDto {
  titulo: string;
  descripcion: string;
  cliente_id: number;
  tipo_asesoria_id: number;
  fecha_inicio?: string;
  creado_por: number;
  abogado_id?: number; // Campo opcional para asignar abogado
}

export interface UpdateExpedienteDto {
  titulo?: string;
  descripcion?: string;
  cliente_id?: number;
  tipo_asesoria_id?: number;
  fecha_inicio?: string;
  fecha_cierre?: string;
  estado_id?: number;
  abogado_id?: number; // Campo opcional para reasignar abogado
}

export interface Expediente {
  id: number;
  titulo: string;
  descripcion: string;
  estado_id: number;
  fecha_inicio: string;
  fecha_cierre?: string;
  fecha_creacion: string;
  creado_por: number;
  cliente_id: number;
  tipo_asesoria_id: number;
  estado_nombre?: string;
  estado_color?: string;
  tipo_asesoria_nombre?: string;
  cliente_nombres?: string;
  cliente_apellidos?: string;
  creador_nombres?: string;
  creador_apellidos?: string;
}

@Injectable()
export class ExpedientesService {
  constructor(private dataSource: DataSource) {}

  async createExpediente(createExpedienteDto: CreateExpedienteDto): Promise<Expediente> {
    // Si se especifica abogado_id, usar ese abogado como creado_por
    // Si no se especifica, usar el creado_por (para abogados que crean sus propios expedientes)
    const creadoPor = createExpedienteDto.abogado_id || createExpedienteDto.creado_por;
    
    const query = `
      INSERT INTO expedientes (
        titulo, 
        descripcion, 
        cliente_id, 
        tipo_asesoria_id, 
        fecha_inicio, 
        estado_id, 
        creado_por
      ) VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `;

    const values = [
      createExpedienteDto.titulo,
      createExpedienteDto.descripcion,
      createExpedienteDto.cliente_id,
      createExpedienteDto.tipo_asesoria_id,
      createExpedienteDto.fecha_inicio || new Date().toISOString().split('T')[0],
      1, // Estado inicial: Abierto
      creadoPor
    ];

    const result = await this.dataSource.query(query, values);
    return result[0];
  }

  async getExpedientes(usuarioId: number, rolId: number, search?: string, estado?: string, page: number = 1, limit: number = 10): Promise<{ expedientes: Expediente[]; total: number; page: number; limit: number; totalPages: number }> {
    console.log('getExpedientes called with:', { usuarioId, rolId, search, estado, page, limit });
    let query = `
      SELECT 
        e.*,
        ee.nombre as estado_nombre,
        ee.color as estado_color,
        ta.nombre as tipo_asesoria_nombre,
        c.nombres as cliente_nombres,
        c.apellidos as cliente_apellidos,
        u.nombres as creador_nombres,
        u.apellidos as creador_apellidos
      FROM expedientes e
      LEFT JOIN estados_expediente ee ON e.estado_id = ee.id
      LEFT JOIN tipos_asesoria ta ON e.tipo_asesoria_id = ta.id
      LEFT JOIN usuarios c ON e.cliente_id = c.id
      LEFT JOIN usuarios u ON e.creado_por = u.id
    `;

    const params: any[] = [];
    let paramIndex = 1;

    // Construir condiciones WHERE
    const conditions: string[] = [];

    // Si es abogado, solo ver sus expedientes creados
    if (rolId === 2) {
      conditions.push(`e.creado_por = $${paramIndex}`);
      params.push(usuarioId);
      paramIndex++;
    }
    // Si es cliente, solo ver expedientes donde es el cliente
    else if (rolId === 3) {
      console.log(`Cliente buscando expedientes. Usuario ID: ${usuarioId}`);
      // Verificar si el expediente tiene cliente_id asignado
      conditions.push(`e.cliente_id = $${paramIndex} AND e.cliente_id IS NOT NULL`);
      params.push(usuarioId);
      paramIndex++;
    }

    // Filtro de búsqueda por texto
    if (search && search.trim()) {
      if (rolId === 3) {
        // Para clientes, buscar en título, descripción, tipo de asesoría y email de abogado
        conditions.push(`(
          LOWER(e.titulo) LIKE LOWER($${paramIndex}) OR 
          LOWER(e.descripcion) LIKE LOWER($${paramIndex}) OR 
          LOWER(COALESCE(ta.nombre, '')) LIKE LOWER($${paramIndex}) OR 
          LOWER(COALESCE(u.email, '')) LIKE LOWER($${paramIndex})
        )`);
      } else {
        // Para administradores y abogados, buscar en título, descripción, nombres de cliente, email de cliente y email de abogado
        conditions.push(`(
          LOWER(e.titulo) LIKE LOWER($${paramIndex}) OR 
          LOWER(e.descripcion) LIKE LOWER($${paramIndex}) OR 
          LOWER(COALESCE(c.nombres, '') || ' ' || COALESCE(c.apellidos, '')) LIKE LOWER($${paramIndex}) OR 
          LOWER(COALESCE(c.email, '')) LIKE LOWER($${paramIndex}) OR 
          LOWER(COALESCE(u.email, '')) LIKE LOWER($${paramIndex}) OR 
          LOWER(COALESCE(ta.nombre, '')) LIKE LOWER($${paramIndex})
        )`);
      }
      params.push(`%${search.trim()}%`);
      paramIndex++;
    }

    // Filtro por estado
    if (estado && estado.trim() && estado !== 'Todos los estados') {
      conditions.push(`ee.nombre = $${paramIndex}`);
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
      
             // Debug: Verificar todos los expedientes para el cliente
       if (rolId === 3) {
         const debugQuery = `
           SELECT e.id, e.titulo, e.cliente_id, e.creado_por, 
                  c.nombres as cliente_nombres, c.apellidos as cliente_apellidos,
                  u.nombres as creador_nombres, u.apellidos as creador_apellidos
           FROM expedientes e
           LEFT JOIN usuarios c ON e.cliente_id = c.id
           LEFT JOIN usuarios u ON e.creado_por = u.id
           ORDER BY e.id
         `;
         const debugResult = await this.dataSource.query(debugQuery);
         console.log('Debug - Todos los expedientes:', debugResult);
         
         // Debug específico para el usuario cliente
         const userDebugQuery = `
           SELECT id, nombres, apellidos, rol_id 
           FROM usuarios 
           WHERE id = $1
         `;
         const userDebugResult = await this.dataSource.query(userDebugQuery, [usuarioId]);
         console.log('Debug - Usuario cliente:', userDebugResult);
       }
      
             // Obtener el total de registros para paginación
       // Para el conteo, necesitamos incluir los JOINs si hay búsqueda por texto
       let countQuery = `
         SELECT COUNT(*) as total 
         FROM expedientes e
       `;
       
       // Si hay búsqueda por texto o filtro por estado, necesitamos los JOINs para las condiciones
       if (search && search.trim() || (estado && estado.trim() && estado !== 'Todos los estados')) {
         countQuery = `
           SELECT COUNT(*) as total 
           FROM expedientes e
           LEFT JOIN estados_expediente ee ON e.estado_id = ee.id
           LEFT JOIN tipos_asesoria ta ON e.tipo_asesoria_id = ta.id
           LEFT JOIN usuarios c ON e.cliente_id = c.id
           LEFT JOIN usuarios u ON e.creado_por = u.id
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
      query += ` ORDER BY e.fecha_creacion DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
      params.push(limit, offset);

      const expedientes = await this.dataSource.query(query, params);
      console.log('Expedientes result:', expedientes);
      const totalPages = Math.ceil(total / limit);

      return {
        expedientes: expedientes || [],
        total,
        page,
        limit,
        totalPages
      };
    } catch (error) {
      console.error('Error en getExpedientes:', error);
      // Devolver respuesta vacía en caso de error
      return {
        expedientes: [],
        total: 0,
        page,
        limit,
        totalPages: 0
      };
    }
  }

  async getExpedienteById(id: number, userId: number, userRole: number): Promise<Expediente> {
    const query = `
      SELECT 
        e.*,
        ee.nombre as estado_nombre,
        ee.color as estado_color,
        ta.nombre as tipo_asesoria_nombre,
        c.nombres as cliente_nombres,
        c.apellidos as cliente_apellidos,
        u.nombres as creador_nombres,
        u.apellidos as creador_apellidos
      FROM expedientes e
      LEFT JOIN estados_expediente ee ON e.estado_id = ee.id
      LEFT JOIN tipos_asesoria ta ON e.tipo_asesoria_id = ta.id
      LEFT JOIN usuarios c ON e.cliente_id = c.id
      LEFT JOIN usuarios u ON e.creado_por = u.id
      WHERE e.id = $1
    `;

    const result = await this.dataSource.query(query, [id]);
    
    if (!result || result.length === 0) {
      throw new Error('Expediente no encontrado');
    }

    const expediente = result[0];

    // Verificar permisos de acceso
    if (userRole === 1) {
      // Administradores pueden ver todos los expedientes
      return expediente;
    } else if (userRole === 2) {
      // Abogados pueden ver todos los expedientes
      return expediente;
    } else if (userRole === 3) {
      // Clientes solo pueden ver sus propios expedientes
      if (expediente.cliente_id === userId) {
        return expediente;
      } else {
        throw new Error('No tienes permisos para ver este expediente');
      }
    } else {
      throw new Error('Rol de usuario no válido');
    }
  }

  async getEstadosExpediente(): Promise<any[]> {
    const query = `SELECT * FROM estados_expediente WHERE activo = true ORDER BY id`;
    return await this.dataSource.query(query);
  }

  async getTiposAsesoria(): Promise<any[]> {
    const query = `SELECT * FROM tipos_asesoria WHERE activo = true ORDER BY nombre`;
    return await this.dataSource.query(query);
  }

  async getEstadosAsesoria(): Promise<any[]> {
    const query = `SELECT * FROM estados_asesoria WHERE activo = true ORDER BY nombre`;
    return await this.dataSource.query(query);
  }

  async getClientes(): Promise<any[]> {
    const query = `
      SELECT id, nombres, apellidos, email 
      FROM usuarios 
      WHERE rol_id = 3 
      ORDER BY nombres, apellidos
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

  async getExpedientesPorCliente(clienteId: number, limit: number = 3): Promise<Expediente[]> {
    const query = `
      SELECT 
        e.*,
        ee.nombre as estado_nombre,
        ee.color as estado_color,
        ta.nombre as tipo_asesoria_nombre,
        c.nombres as cliente_nombres,
        c.apellidos as cliente_apellidos,
        u.nombres as creador_nombres,
        u.apellidos as creador_apellidos
      FROM expedientes e
      LEFT JOIN estados_expediente ee ON e.estado_id = ee.id
      LEFT JOIN tipos_asesoria ta ON e.tipo_asesoria_id = ta.id
      LEFT JOIN usuarios c ON e.cliente_id = c.id
      LEFT JOIN usuarios u ON e.creado_por = u.id
      WHERE e.cliente_id = $1
      ORDER BY e.fecha_creacion DESC
      LIMIT $2
    `;

    return await this.dataSource.query(query, [clienteId, limit]);
  }

  async getExpedientesRecientes(usuarioId: number, rolId: number, limit: number = 4): Promise<Expediente[]> {
    let query = `
      SELECT 
        e.*,
        ee.nombre as estado_nombre,
        ee.color as estado_color,
        ta.nombre as tipo_asesoria_nombre,
        c.nombres as cliente_nombres,
        c.apellidos as cliente_apellidos,
        u.nombres as creador_nombres,
        u.apellidos as creador_apellidos
      FROM expedientes e
      LEFT JOIN estados_expediente ee ON e.estado_id = ee.id
      LEFT JOIN tipos_asesoria ta ON e.tipo_asesoria_id = ta.id
      LEFT JOIN usuarios c ON e.cliente_id = c.id
      LEFT JOIN usuarios u ON e.creado_por = u.id
    `;

    const params: any[] = [];
    let paramIndex = 1;

    // Construir condiciones WHERE según el rol
    const conditions: string[] = [];

    if (rolId === 1) {
      // Administrador ve todos los expedientes
      // No se agregan condiciones adicionales
    } else if (rolId === 2) {
      // Abogado ve solo sus expedientes creados
      conditions.push(`e.creado_por = $${paramIndex}`);
      params.push(usuarioId);
      paramIndex++;
    } else if (rolId === 3) {
      // Cliente ve solo expedientes donde es el cliente
      conditions.push(`e.cliente_id = $${paramIndex}`);
      params.push(usuarioId);
      paramIndex++;
    }

    // Agregar condiciones WHERE si existen
    if (conditions.length > 0) {
      query += ` WHERE ${conditions.join(' AND ')}`;
    }

    // Agregar ORDER BY y LIMIT
    query += ` ORDER BY e.fecha_creacion DESC LIMIT $${paramIndex}`;
    params.push(limit);

    return await this.dataSource.query(query, params);
  }

  async getExpedientesActivosUsuario(usuarioId: number, rolId: number): Promise<{ count: number; expedientes: Expediente[] }> {
    let query = `
      SELECT 
        e.*,
        ee.nombre as estado_nombre,
        ee.color as estado_color,
        ta.nombre as tipo_asesoria_nombre,
        c.nombres as cliente_nombres,
        c.apellidos as cliente_apellidos,
        u.nombres as creador_nombres,
        u.apellidos as creador_apellidos
      FROM expedientes e
      LEFT JOIN estados_expediente ee ON e.estado_id = ee.id
      LEFT JOIN tipos_asesoria ta ON e.tipo_asesoria_id = ta.id
      LEFT JOIN usuarios c ON e.cliente_id = c.id
      LEFT JOIN usuarios u ON e.creado_por = u.id
    `;

    const params: any[] = [];
    let paramIndex = 1;

    // Construir condiciones WHERE según el rol
    const conditions: string[] = [];

    // Solo expedientes activos (estado_id = 1 = Abierto)
    conditions.push(`e.estado_id = 1`);

    if (rolId === 1) {
      // Administrador ve todos los expedientes activos
      // No se agregan condiciones adicionales
    } else if (rolId === 2) {
      // Abogado ve solo sus expedientes activos creados
      conditions.push(`e.creado_por = $${paramIndex}`);
      params.push(usuarioId);
      paramIndex++;
    } else if (rolId === 3) {
      // Cliente ve solo expedientes activos donde es el cliente
      conditions.push(`e.cliente_id = $${paramIndex}`);
      params.push(usuarioId);
      paramIndex++;
    }

    // Agregar condiciones WHERE
    query += ` WHERE ${conditions.join(' AND ')}`;

    // Agregar ORDER BY
    query += ` ORDER BY e.fecha_creacion DESC`;

    const expedientes = await this.dataSource.query(query, params);
    
    return {
      count: expedientes.length,
      expedientes: expedientes
    };
  }

  async updateExpediente(id: number, updateExpedienteDto: UpdateExpedienteDto, userId: number, userRole: number): Promise<Expediente> {
    try {
      // Verificar que el expediente existe y obtener datos actuales
      const expedienteQuery = `
        SELECT e.*, u.rol_id as creador_rol_id
        FROM expedientes e
        JOIN usuarios u ON e.creado_por = u.id
        WHERE e.id = $1
      `;
      
      const expediente = await this.dataSource.query(expedienteQuery, [id]);
      
      if (!expediente || expediente.length === 0) {
        throw new Error('Expediente no encontrado');
      }

      const expedienteData = expediente[0];
      
      // Verificar permisos de edición
      if (userRole === 1) {
        // Administrador puede editar cualquier expediente
      } else if (userRole === 2) {
        // Abogado solo puede editar expedientes que creó
        if (expedienteData.creado_por !== userId) {
          throw new Error('No tienes permisos para editar este expediente');
        }
        // Abogados no pueden cambiar cliente ni abogado responsable
        if (updateExpedienteDto.cliente_id !== undefined || updateExpedienteDto.abogado_id !== undefined) {
          throw new Error('No tienes permisos para cambiar el cliente o abogado responsable');
        }
      } else {
        throw new Error('No tienes permisos para editar expedientes');
      }

      // Construir query de actualización dinámicamente
      const updateFields: string[] = [];
      const values: any[] = [];
      let paramIndex = 1;

      if (updateExpedienteDto.titulo !== undefined) {
        updateFields.push(`titulo = $${paramIndex}`);
        values.push(updateExpedienteDto.titulo);
        paramIndex++;
      }

      if (updateExpedienteDto.descripcion !== undefined) {
        updateFields.push(`descripcion = $${paramIndex}`);
        values.push(updateExpedienteDto.descripcion);
        paramIndex++;
      }

      if (updateExpedienteDto.cliente_id !== undefined) {
        updateFields.push(`cliente_id = $${paramIndex}`);
        values.push(updateExpedienteDto.cliente_id);
        paramIndex++;
      }

      if (updateExpedienteDto.tipo_asesoria_id !== undefined) {
        updateFields.push(`tipo_asesoria_id = $${paramIndex}`);
        values.push(updateExpedienteDto.tipo_asesoria_id);
        paramIndex++;
      }

      if (updateExpedienteDto.fecha_inicio !== undefined) {
        updateFields.push(`fecha_inicio = $${paramIndex}`);
        values.push(updateExpedienteDto.fecha_inicio);
        paramIndex++;
      }

      if (updateExpedienteDto.fecha_cierre !== undefined) {
        updateFields.push(`fecha_cierre = $${paramIndex}`);
        values.push(updateExpedienteDto.fecha_cierre);
        paramIndex++;
      }

      if (updateExpedienteDto.estado_id !== undefined) {
        updateFields.push(`estado_id = $${paramIndex}`);
        values.push(updateExpedienteDto.estado_id);
        paramIndex++;
      }

      // Si se especifica abogado_id, actualizar creado_por
      if (updateExpedienteDto.abogado_id !== undefined) {
        updateFields.push(`creado_por = $${paramIndex}`);
        values.push(updateExpedienteDto.abogado_id);
        paramIndex++;
      }

      if (updateFields.length === 0) {
        throw new Error('No se proporcionaron campos para actualizar');
      }

      // Agregar ID al final de los valores
      values.push(id);

      const updateQuery = `
        UPDATE expedientes 
        SET ${updateFields.join(', ')}
        WHERE id = $${paramIndex}
        RETURNING *
      `;

      const result = await this.dataSource.query(updateQuery, values);
      
      if (!result || result.length === 0) {
        throw new Error('Error al actualizar el expediente');
      }

      // Obtener el expediente actualizado con información completa
      return await this.getExpedienteById(id, userId, userRole);
    } catch (error) {
      console.error('Error actualizando expediente:', error);
      throw error;
    }
  }

  async deleteExpediente(id: number, userId: number, userRole: number): Promise<{ success: boolean; message: string }> {
    try {
      // Verificar permisos
      const expedienteQuery = `
        SELECT e.*, u.rol_id as creador_rol_id
        FROM expedientes e
        JOIN usuarios u ON e.creado_por = u.id
        WHERE e.id = $1
      `;
      
      const expediente = await this.dataSource.query(expedienteQuery, [id]);
      
      if (!expediente || expediente.length === 0) {
        return { success: false, message: 'Expediente no encontrado' };
      }

      const expedienteData = expediente[0];
      
      // Verificar permisos de eliminación
      if (userRole === 1) {
        // Administrador puede eliminar cualquier expediente
      } else if (userRole === 2) {
        // Abogado solo puede eliminar expedientes que creó
        if (expedienteData.creado_por !== userId) {
          return { success: false, message: 'No tienes permisos para eliminar este expediente' };
        }
      } else {
        return { success: false, message: 'No tienes permisos para eliminar expedientes' };
      }

      // Iniciar transacción para eliminación en cascada
      const queryRunner = this.dataSource.createQueryRunner();
      await queryRunner.connect();
      await queryRunner.startTransaction();

      try {
        // 1. Eliminar archivos relacionados a las acciones del expediente
        const deleteArchivosQuery = `
          DELETE FROM archivos 
          WHERE id_accion IN (
            SELECT id FROM acciones_expedientes WHERE id_expediente = $1
          )
        `;
        await queryRunner.query(deleteArchivosQuery, [id]);

        // 2. Eliminar asesorías relacionadas al expediente
        const deleteAsesoriasQuery = `DELETE FROM asesorias WHERE id_expediente = $1`;
        await queryRunner.query(deleteAsesoriasQuery, [id]);

        // 3. Eliminar acciones del expediente
        const deleteAccionesQuery = `DELETE FROM acciones_expedientes WHERE id_expediente = $1`;
        await queryRunner.query(deleteAccionesQuery, [id]);

        // 4. Finalmente, eliminar el expediente
        const deleteExpedienteQuery = `DELETE FROM expedientes WHERE id = $1`;
        await queryRunner.query(deleteExpedienteQuery, [id]);

        // Confirmar transacción
        await queryRunner.commitTransaction();
        
        return { success: true, message: 'Expediente eliminado correctamente con todos sus elementos relacionados' };
      } catch (error) {
        // Revertir transacción en caso de error
        await queryRunner.rollbackTransaction();
        throw error;
      } finally {
        // Liberar query runner
        await queryRunner.release();
      }
    } catch (error) {
      console.error('Error eliminando expediente:', error);
      throw new Error('Error eliminando expediente');
    }
  }

  async deleteExpedientesMultiple(ids: number[], userId: number, userRole: number): Promise<{ success: boolean; message: string; deletedCount: number }> {
    try {
      if (ids.length === 0) {
        return { success: false, message: 'No se proporcionaron IDs para eliminar', deletedCount: 0 };
      }

      // Verificar permisos para cada expediente
      const placeholders = ids.map((_, index) => `$${index + 1}`).join(',');
      const expedientesQuery = `
        SELECT e.id, e.creado_por
        FROM expedientes e
        WHERE e.id IN (${placeholders})
      `;
      
      const expedientes = await this.dataSource.query(expedientesQuery, ids);
      
      if (expedientes.length === 0) {
        return { success: false, message: 'No se encontraron expedientes para eliminar', deletedCount: 0 };
      }

      let expedientesPermitidos = expedientes;
      
      // Filtrar por permisos si no es administrador
      if (userRole !== 1) {
        if (userRole === 2) {
          // Abogado solo puede eliminar expedientes que creó
          expedientesPermitidos = expedientes.filter(exp => exp.creado_por === userId);
        } else {
          return { success: false, message: 'No tienes permisos para eliminar expedientes', deletedCount: 0 };
        }
      }

      if (expedientesPermitidos.length === 0) {
        return { success: false, message: 'No tienes permisos para eliminar ninguno de los expedientes seleccionados', deletedCount: 0 };
      }

      // Iniciar transacción para eliminación en cascada de múltiples expedientes
      const queryRunner = this.dataSource.createQueryRunner();
      await queryRunner.connect();
      await queryRunner.startTransaction();

      try {
        const idsPermitidos = expedientesPermitidos.map(exp => exp.id);
        const idsPlaceholders = idsPermitidos.map((_, index) => `$${index + 1}`).join(',');

        // 1. Eliminar archivos relacionados a las acciones de los expedientes
        const deleteArchivosQuery = `
          DELETE FROM archivos 
          WHERE id_accion IN (
            SELECT id FROM acciones_expedientes WHERE id_expediente IN (${idsPlaceholders})
          )
        `;
        await queryRunner.query(deleteArchivosQuery, idsPermitidos);

        // 2. Eliminar asesorías relacionadas a los expedientes
        const deleteAsesoriasQuery = `DELETE FROM asesorias WHERE id_expediente IN (${idsPlaceholders})`;
        await queryRunner.query(deleteAsesoriasQuery, idsPermitidos);

        // 3. Eliminar acciones de los expedientes
        const deleteAccionesQuery = `DELETE FROM acciones_expedientes WHERE id_expediente IN (${idsPlaceholders})`;
        await queryRunner.query(deleteAccionesQuery, idsPermitidos);

        // 4. Finalmente, eliminar los expedientes
        const deleteExpedientesQuery = `DELETE FROM expedientes WHERE id IN (${idsPlaceholders})`;
        await queryRunner.query(deleteExpedientesQuery, idsPermitidos);

        // Confirmar transacción
        await queryRunner.commitTransaction();
        
        return { 
          success: true, 
          message: `Se eliminaron ${expedientesPermitidos.length} expediente(s) correctamente con todos sus elementos relacionados`,
          deletedCount: expedientesPermitidos.length
        };
      } catch (error) {
        // Revertir transacción en caso de error
        await queryRunner.rollbackTransaction();
        throw error;
      } finally {
        // Liberar query runner
        await queryRunner.release();
      }
    } catch (error) {
      console.error('Error eliminando expedientes múltiples:', error);
      throw new Error('Error eliminando expedientes');
    }
  }
} 