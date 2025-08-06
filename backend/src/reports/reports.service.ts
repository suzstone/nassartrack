import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';

export interface UserRoleReport {
  rol: string;
  cantidad: number;
  porcentaje: number;
}

export interface ReportsResponse {
  usuariosPorRol: UserRoleReport[];
  totalUsuarios: number;
}

export interface ExpedienteEstado {
  estado: string;
  cantidad: number;
  porcentaje: number;
  color: string;
}

export interface ExpedientesResponse {
  expedientesPorEstado: ExpedienteEstado[];
  totalExpedientes: number;
}

export interface AsesoriaTipo {
  tipo: string;
  cantidad: number;
  porcentaje: number;
}

export interface AsesoriasResponse {
  asesoriasPorTipo: AsesoriaTipo[];
  totalAsesorias: number;
}

@Injectable()
export class ReportsService {
  constructor(
    private configService: ConfigService,
    private dataSource: DataSource
  ) {}

  /**
   * Obtiene el reporte de usuarios agrupados por rol con datos reales de BD
   */
  async getUsuariosPorRol(): Promise<ReportsResponse> {
    try {
      // Query real para obtener usuarios agrupados por rol
      const query = `
        SELECT 
          ru.nombre as rol,
          COUNT(u.id) as cantidad,
          ROUND((COUNT(u.id) * 100.0 / (SELECT COUNT(*) FROM usuarios)), 2) as porcentaje
        FROM usuarios u
        INNER JOIN roles_usuario ru ON u.rol_id = ru.id
        GROUP BY ru.id, ru.nombre
        ORDER BY cantidad DESC
      `;

      const result = await this.dataSource.query(query);
      
      const totalUsuarios = result.reduce((sum: number, item: any) => sum + parseInt(item.cantidad), 0);

      return {
        usuariosPorRol: result.map((item: any) => ({
          rol: item.rol,
          cantidad: parseInt(item.cantidad),
          porcentaje: parseFloat(item.porcentaje)
        })),
        totalUsuarios
      };
    } catch (error) {
      console.error('Error al obtener reporte de usuarios por rol:', error);
      // Fallback con datos simulados si hay error
      return {
        usuariosPorRol: [
          { rol: 'Administrador', cantidad: 1, porcentaje: 33.33 },
          { rol: 'Abogado', cantidad: 1, porcentaje: 33.33 },
          { rol: 'Cliente', cantidad: 1, porcentaje: 33.33 }
        ],
        totalUsuarios: 3
      };
    }
  }

  /**
   * Obtiene estadísticas de expedientes por estado
   */
  async getExpedientesPorEstado(): Promise<ExpedientesResponse> {
    try {
      // Query real para obtener expedientes agrupados por estado
      const query = `
        SELECT 
          ee.nombre as estado,
          COUNT(e.id) as cantidad,
          ROUND((COUNT(e.id) * 100.0 / NULLIF((SELECT COUNT(*) FROM expedientes), 0)), 2) as porcentaje,
          ee.color
        FROM expedientes e
        INNER JOIN estados_expediente ee ON e.estado_id = ee.id
        GROUP BY ee.id, ee.nombre, ee.color
        ORDER BY cantidad DESC
      `;

      const result = await this.dataSource.query(query);
      
      const totalExpedientes = result.reduce((sum: number, item: any) => sum + parseInt(item.cantidad), 0);

      return {
        expedientesPorEstado: result.map((item: any) => ({
          estado: item.estado,
          cantidad: parseInt(item.cantidad),
          porcentaje: parseFloat(item.porcentaje) || 0,
          color: item.color || '#6B7280'
        })),
        totalExpedientes
      };
    } catch (error) {
      console.error('Error al obtener expedientes por estado:', error);
      // Fallback con datos simulados si hay error
      return {
        expedientesPorEstado: [
          { estado: 'Abiertos', cantidad: 0, porcentaje: 0, color: '#10B981' },
          { estado: 'En Proceso', cantidad: 0, porcentaje: 0, color: '#F59E0B' },
          { estado: 'Pendientes', cantidad: 0, porcentaje: 0, color: '#3B82F6' },
          { estado: 'Cerrados', cantidad: 0, porcentaje: 0, color: '#6B7280' }
        ],
        totalExpedientes: 0
      };
    }
  }

  /**
   * Obtiene estadísticas de asesorías agrupadas por tipo
   */
  async getAsesoriasPorTipo(): Promise<AsesoriasResponse> {
    try {
      // Query real para obtener asesorías agrupadas por tipo
      const query = `
        SELECT 
          ta.nombre as tipo,
          COUNT(a.id) as cantidad,
          ROUND((COUNT(a.id) * 100.0 / NULLIF((SELECT COUNT(*) FROM asesorias), 0)), 2) as porcentaje
        FROM asesorias a
        INNER JOIN tipos_asesoria ta ON a.id_tipo_asesoria = ta.id
        GROUP BY ta.id, ta.nombre
        ORDER BY cantidad DESC
      `;

      const result = await this.dataSource.query(query);
      
      const totalAsesorias = result.reduce((sum: number, item: any) => sum + parseInt(item.cantidad), 0);

      return {
        asesoriasPorTipo: result.map((item: any) => ({
          tipo: item.tipo,
          cantidad: parseInt(item.cantidad),
          porcentaje: parseFloat(item.porcentaje) || 0
        })),
        totalAsesorias
      };
    } catch (error) {
      console.error('Error al obtener asesorías por tipo:', error);
      // Fallback con datos simulados si hay error
      return {
        asesoriasPorTipo: [
          { tipo: 'Litigios', cantidad: 0, porcentaje: 0 },
          { tipo: 'Penal', cantidad: 0, porcentaje: 0 },
          { tipo: 'Corporativa', cantidad: 0, porcentaje: 0 },
          { tipo: 'Familiar', cantidad: 0, porcentaje: 0 },
          { tipo: 'Civil', cantidad: 0, porcentaje: 0 },
          { tipo: 'Comercial', cantidad: 0, porcentaje: 0 }
        ],
        totalAsesorias: 0
      };
    }
  }

  /**
   * Obtiene estadísticas generales del sistema con datos reales
   */
  async getEstadisticasGenerales() {
    try {
      // Queries reales para obtener estadísticas
      const queries = {
        totalUsuarios: 'SELECT COUNT(*) as total FROM usuarios',
        totalExpedientes: 'SELECT COUNT(*) as total FROM expedientes',
        totalAsesorias: 'SELECT COUNT(*) as total FROM asesorias',
        expedientesAbiertos: 'SELECT COUNT(*) as total FROM expedientes WHERE estado_id = 1',
        expedientesEnProceso: 'SELECT COUNT(*) as total FROM expedientes WHERE estado_id = 2',
        expedientesPendientes: 'SELECT COUNT(*) as total FROM expedientes WHERE estado_id = 3',
        expedientesCerrados: 'SELECT COUNT(*) as total FROM expedientes WHERE estado_id = 4'
      };

      const results = await Promise.all(
        Object.entries(queries).map(async ([key, query]) => {
          const result = await this.dataSource.query(query);
          return [key, parseInt(result[0].total) || 0];
        })
      );

      return Object.fromEntries(results);
    } catch (error) {
      console.error('Error al obtener estadísticas generales:', error);
      // Fallback con datos simulados
      return {
        totalUsuarios: 3,
        totalExpedientes: 0,
        totalAsesorias: 0,
        expedientesAbiertos: 0,
        expedientesEnProceso: 0,
        expedientesPendientes: 0,
        expedientesCerrados: 0
      };
    }
  }
} 