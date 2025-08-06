import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

export interface GetUsersParams {
  page: number;
  limit: number;
  search: string;
  role: string;
  status: string;
}

export interface User {
  id: number;
  nombres: string;
  apellidos: string;
  email: string;
  rol_id: number;
  rol_nombre: string;
  fecha_creacion: Date;
  telefono: string;
  direccion: string;
  documento_tipo: string;
  documento_numero: string;
  fecha_nacimiento: Date;
  estado: string;
  ultimo_acceso: string;
  imagen: string;
}

export interface UsersResponse {
  users: User[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

@Injectable()
export class UsersService {
  constructor(private dataSource: DataSource) {}

  async getUsers(params: GetUsersParams): Promise<UsersResponse> {
    const { page, limit, search, role, status } = params;
    const offset = (page - 1) * limit;

    // Construir la consulta base
    let query = `
      SELECT 
        u.id,
        u.nombres,
        u.apellidos,
        u.email,
        u.rol_id,
        CASE 
          WHEN u.id = 1 THEN 'Super Administrador'
          ELSE r.nombre
        END as rol_nombre,
        u.fecha_creacion,
        COALESCE(p.telefono, '') as telefono,
        COALESCE(p.direccion, '') as direccion,
        COALESCE(p.documento_tipo, '') as documento_tipo,
        COALESCE(p.documento_numero, '') as documento_numero,
        p.fecha_nacimiento,
        CASE 
          WHEN u.fecha_creacion > NOW() - INTERVAL '30 days' THEN 'Activo'
          WHEN u.fecha_creacion > NOW() - INTERVAL '90 days' THEN 'Inactivo'
          ELSE 'Pendiente'
        END as estado,
        CASE 
          WHEN EXISTS (SELECT 1 FROM acciones_expedientes WHERE creado_por = u.id) 
          THEN (SELECT MAX(fecha_creacion)::text FROM acciones_expedientes WHERE creado_por = u.id)
          ELSE u.fecha_creacion::text
        END as ultimo_acceso,
        CONCAT('https://ui-avatars.com/api/?name=', 
               COALESCE(u.nombres, ''), '+', COALESCE(u.apellidos, ''), 
               '&background=random&color=fff&size=40&rounded=true&bold=true') as imagen
      FROM usuarios u
      LEFT JOIN roles_usuario r ON u.rol_id = r.id
      LEFT JOIN perfiles_usuario p ON u.id = p.id_usuario
      WHERE 1=1
    `;

    const queryParams: any[] = [];
    let paramIndex = 1;

    // Aplicar filtros
    if (search) {
      query += ` AND (
        LOWER(u.nombres) LIKE LOWER($${paramIndex}) OR 
        LOWER(u.apellidos) LIKE LOWER($${paramIndex}) OR 
        LOWER(u.email) LIKE LOWER($${paramIndex}) OR
        LOWER(COALESCE(p.telefono, '')) LIKE LOWER($${paramIndex})
      )`;
      queryParams.push(`%${search}%`);
      paramIndex++;
    }

    if (role) {
      query += ` AND r.nombre = $${paramIndex}`;
      queryParams.push(role);
      paramIndex++;
    }

    if (status) {
      query += ` AND (
        CASE 
          WHEN u.fecha_creacion > NOW() - INTERVAL '30 days' THEN 'Activo'
          WHEN u.fecha_creacion > NOW() - INTERVAL '90 days' THEN 'Inactivo'
          ELSE 'Pendiente'
        END
      ) = $${paramIndex}`;
      queryParams.push(status);
      paramIndex++;
    }

    // Obtener total de registros
    let countQuery = `
      SELECT COUNT(*) as total
      FROM usuarios u
      LEFT JOIN roles_usuario r ON u.rol_id = r.id
      LEFT JOIN perfiles_usuario p ON u.id = p.id_usuario
      WHERE 1=1
    `;
    
    const countParams: any[] = [];
    let countParamIndex = 1;
    
    if (search) {
      countQuery += ` AND (
        LOWER(u.nombres) LIKE LOWER($${countParamIndex}) OR 
        LOWER(u.apellidos) LIKE LOWER($${countParamIndex}) OR 
        LOWER(u.email) LIKE LOWER($${countParamIndex}) OR
        LOWER(COALESCE(p.telefono, '')) LIKE LOWER($${countParamIndex})
      )`;
      countParams.push(`%${search}%`);
      countParamIndex++;
    }
    
    if (role) {
      countQuery += ` AND r.nombre = $${countParamIndex}`;
      countParams.push(role);
      countParamIndex++;
    }
    
    if (status) {
      countQuery += ` AND (
        CASE 
          WHEN u.fecha_creacion > NOW() - INTERVAL '30 days' THEN 'Activo'
          WHEN u.fecha_creacion > NOW() - INTERVAL '90 days' THEN 'Inactivo'
          ELSE 'Pendiente'
        END
      ) = $${countParamIndex}`;
      countParams.push(status);
      countParamIndex++;
    }
    
    const countResult = await this.dataSource.query(countQuery, countParams);
    
    // Validar que el resultado existe
    if (!countResult || !countResult[0]) {
      return {
        users: [],
        total: 0,
        page,
        limit,
        totalPages: 0
      };
    }
    
    const total = parseInt(countResult[0].total) || 0;

    // Aplicar paginación
    query += ` ORDER BY u.fecha_creacion DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    queryParams.push(limit, offset);

    const users = await this.dataSource.query(query, queryParams);

    return {
      users: users || [],
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    };
  }

  async getUserStats() {
    const statsQuery = `
      SELECT 
        r.nombre as rol,
        COUNT(*) as cantidad
      FROM usuarios u
      LEFT JOIN roles_usuario r ON u.rol_id = r.id
      GROUP BY r.id, r.nombre
      ORDER BY r.id
    `;

    const stats = await this.dataSource.query(statsQuery);

    const totalUsers = stats.reduce((sum: number, stat: any) => sum + parseInt(stat.cantidad), 0);

    return {
      stats,
      total: totalUsers
    };
  }

  async deleteUser(userId: number): Promise<{ success: boolean; message: string }> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Verificar que el usuario existe
      const userExists = await queryRunner.query(
        'SELECT id, nombres, apellidos, rol_id FROM usuarios WHERE id = $1',
        [userId]
      );

      if (userExists.length === 0) {
        return { success: false, message: 'Usuario no encontrado' };
      }

      const user = userExists[0];

      // No permitir eliminar el Super Administrador (ID 1)
      if (userId == 1) {
        return { success: false, message: 'No se puede eliminar al Super Administrador del sistema' };
      }

      // Verificar que el usuario actual no se esté eliminando a sí mismo
      // (esto se puede implementar más adelante cuando tengamos el contexto del usuario actual)

      // Obtener el perfil del usuario
      const perfilResult = await queryRunner.query(
        'SELECT id FROM perfiles_usuario WHERE id_usuario = $1',
        [userId]
      );

      if (perfilResult.length > 0) {
        const perfilId = perfilResult[0].id;

        // Eliminar registros relacionados - verificar y eliminar tanto en abogados como en clientes
        // ya que un usuario puede tener registros en ambas tablas
        await queryRunner.query('DELETE FROM abogados WHERE id_perfil = $1', [perfilId]);
        await queryRunner.query('DELETE FROM clientes WHERE id_perfil = $1', [perfilId]);

        // Eliminar el perfil
        await queryRunner.query('DELETE FROM perfiles_usuario WHERE id = $1', [perfilId]);
      }

      // Eliminar el usuario
      await queryRunner.query('DELETE FROM usuarios WHERE id = $1', [userId]);

      await queryRunner.commitTransaction();

      return { 
        success: true, 
        message: `Usuario ${user.nombres} ${user.apellidos} eliminado exitosamente` 
      };

    } catch (error) {
      await queryRunner.rollbackTransaction();
      console.error('Error al eliminar usuario:', error);
      return { success: false, message: 'Error al eliminar el usuario' };
    } finally {
      await queryRunner.release();
    }
  }

  async deleteMultipleUsers(userIds: number[]): Promise<Array<{ success: boolean; message: string }>> {
    const results: Array<{ success: boolean; message: string }> = [];
    
    for (const userId of userIds) {
      try {
        const result = await this.deleteUser(userId);
        results.push(result);
      } catch (error) {
        results.push({ success: false, message: `Error al eliminar usuario ${userId}` });
      }
    }
    
    return results;
  }

  async getUserDetails(userId: number): Promise<any> {
    const query = `
      SELECT 
        u.id,
        u.nombres,
        u.apellidos,
        u.email,
        u.rol_id,
        CASE 
          WHEN u.id = 1 THEN 'Super Administrador'
          ELSE r.nombre
        END as rol_nombre,
        u.fecha_creacion,
        COALESCE(p.telefono, '') as telefono,
        COALESCE(p.direccion, '') as direccion,
        COALESCE(p.documento_tipo, '') as documento_tipo,
        COALESCE(p.documento_numero, '') as documento_numero,
        p.fecha_nacimiento,
        CASE 
          WHEN u.fecha_creacion > NOW() - INTERVAL '30 days' THEN 'Activo'
          WHEN u.fecha_creacion > NOW() - INTERVAL '90 days' THEN 'Inactivo'
          ELSE 'Pendiente'
        END as estado,
        CASE 
          WHEN EXISTS (SELECT 1 FROM acciones_expedientes WHERE creado_por = u.id) 
          THEN (SELECT MAX(fecha_creacion)::text FROM acciones_expedientes WHERE creado_por = u.id)
          ELSE u.fecha_creacion::text
        END as ultimo_acceso,
        CONCAT('https://ui-avatars.com/api/?name=', 
               COALESCE(u.nombres, ''), '+', COALESCE(u.apellidos, ''), 
               '&background=random&color=fff&size=40&rounded=true&bold=true') as imagen,
        -- Información específica de Abogado
        COALESCE(a.inpre_numero, '') as inpre_numero,
        COALESCE(a.materia, '') as materia,
        COALESCE(a.universidad, '') as universidad,
        COALESCE(a.anios_experiencia, 0) as anios_experiencia,
        COALESCE(a.colegiado, false) as colegiado,
        COALESCE(a.descripcion, '') as descripcion,
        -- Información específica de Cliente
        COALESCE(c.profesion, '') as profesion,
        COALESCE(c.estado_civil, '') as estado_civil,
        COALESCE(c.empresa, '') as empresa,
        COALESCE(c.fuente_contacto, '') as fuente_contacto
      FROM usuarios u
      LEFT JOIN roles_usuario r ON u.rol_id = r.id
      LEFT JOIN perfiles_usuario p ON u.id = p.id_usuario
      LEFT JOIN abogados a ON p.id = a.id_perfil
      LEFT JOIN clientes c ON p.id = c.id_perfil
      WHERE u.id = $1
    `;

    const result = await this.dataSource.query(query, [userId]);
    
    if (result.length === 0) {
      return null;
    }

    return result[0];
  }
} 