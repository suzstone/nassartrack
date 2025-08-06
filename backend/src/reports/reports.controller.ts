import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ReportsService, ReportsResponse, ExpedientesResponse, AsesoriasResponse } from './reports.service';

@Controller('reports')
@UseGuards(JwtAuthGuard)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  /**
   * Obtiene el reporte de usuarios agrupados por rol
   */
  @Get('usuarios-por-rol')
  async getUsuariosPorRol(): Promise<ReportsResponse> {
    return this.reportsService.getUsuariosPorRol();
  }

  /**
   * Obtiene estadísticas de expedientes por estado
   */
  @Get('expedientes-por-estado')
  async getExpedientesPorEstado(): Promise<ExpedientesResponse> {
    return this.reportsService.getExpedientesPorEstado();
  }

  /**
   * Obtiene estadísticas generales del sistema
   */
  @Get('estadisticas-generales')
  async getEstadisticasGenerales() {
    return this.reportsService.getEstadisticasGenerales();
  }

  /**
   * Obtiene estadísticas de asesorías agrupadas por tipo
   */
  @Get('asesorias-por-tipo')
  async getAsesoriasPorTipo(): Promise<AsesoriasResponse> {
    return this.reportsService.getAsesoriasPorTipo();
  }
} 