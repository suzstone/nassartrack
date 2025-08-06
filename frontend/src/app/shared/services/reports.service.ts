import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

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

export interface EstadisticasGenerales {
  totalUsuarios: number;
  totalExpedientes: number;
  totalAsesorias: number;
  expedientesAbiertos: number;
  expedientesEnProceso: number;
  expedientesPendientes: number;
  expedientesCerrados: number;
}

@Injectable({
  providedIn: 'root'
})
export class ReportsService {
  private apiUrl = `${environment.apiUrl}/reports`;

  constructor(private http: HttpClient) {}

  /**
   * Obtiene el reporte de usuarios agrupados por rol
   */
  getUsuariosPorRol(): Observable<ReportsResponse> {
    return this.http.get<ReportsResponse>(`${this.apiUrl}/usuarios-por-rol`);
  }

  /**
   * Obtiene estadísticas de expedientes por estado
   */
  getExpedientesPorEstado(): Observable<ExpedientesResponse> {
    return this.http.get<ExpedientesResponse>(`${this.apiUrl}/expedientes-por-estado`);
  }

  /**
   * Obtiene estadísticas generales del sistema
   */
  getEstadisticasGenerales(): Observable<EstadisticasGenerales> {
    return this.http.get<EstadisticasGenerales>(`${this.apiUrl}/estadisticas-generales`);
  }

  /**
   * Obtiene estadísticas de asesorías agrupadas por tipo
   */
  getAsesoriasPorTipo(): Observable<AsesoriasResponse> {
    return this.http.get<AsesoriasResponse>(`${this.apiUrl}/asesorias-por-tipo`);
  }
}
