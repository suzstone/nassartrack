import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface CreateExpedienteDto {
  titulo: string;
  descripcion: string;
  cliente_id: number;
  tipo_asesoria_id: number;
  fecha_inicio?: string;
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

export interface EstadoExpediente {
  id: number;
  nombre: string;
  descripcion: string;
  color: string;
  activo: boolean;
}

export interface TipoAsesoria {
  id: number;
  nombre: string;
  descripcion: string;
  icono: string;
  activo: boolean;
}

export interface EstadoAsesoria {
  id: number;
  nombre: string;
  descripcion: string;
  color: string;
  activo: boolean;
}

export interface Cliente {
  id: number;
  nombres: string;
  apellidos: string;
  email: string;
}

export interface Abogado {
  id: number;
  nombres: string;
  apellidos: string;
  email: string;
}

@Injectable({
  providedIn: 'root'
})
export class ExpedientesService {
  private apiUrl = `${environment.apiUrl}/expedientes`;

  constructor(private http: HttpClient) {}

  createExpediente(expediente: CreateExpedienteDto): Observable<Expediente> {
    return this.http.post<Expediente>(this.apiUrl, expediente);
  }

  getExpedientes(search?: string, estado?: string, page: number = 1, limit: number = 10): Observable<{ expedientes: Expediente[]; total: number; page: number; limit: number; totalPages: number }> {
    let params = new URLSearchParams();
    if (search) params.append('search', search);
    if (estado) params.append('estado', estado);
    params.append('page', page.toString());
    params.append('limit', limit.toString());

    const queryString = params.toString();
    const url = `${this.apiUrl}?${queryString}`;

    return this.http.get<{ expedientes: Expediente[]; total: number; page: number; limit: number; totalPages: number }>(url);
  }

  getExpedienteById(id: number): Observable<Expediente> {
    return this.http.get<Expediente>(`${this.apiUrl}/${id}`);
  }

  updateExpediente(id: number, expediente: UpdateExpedienteDto): Observable<Expediente> {
    return this.http.put<Expediente>(`${this.apiUrl}/${id}`, expediente);
  }

  getExpedientesPorCliente(clienteId: number, limit: number = 3): Observable<Expediente[]> {
    return this.http.get<Expediente[]>(`${this.apiUrl}/cliente/${clienteId}?limit=${limit}`);
  }

  getExpedientesRecientes(limit: number = 4): Observable<Expediente[]> {
    return this.http.get<Expediente[]>(`${this.apiUrl}/recientes?limit=${limit}`);
  }

  getExpedientesActivosUsuario(): Observable<{ count: number; expedientes: Expediente[] }> {
    return this.http.get<{ count: number; expedientes: Expediente[] }>(`${this.apiUrl}/activos-usuario`);
  }

  getEstadosExpediente(): Observable<EstadoExpediente[]> {
    return this.http.get<EstadoExpediente[]>(`${this.apiUrl}/catalogos/estados`);
  }

  getTiposAsesoria(): Observable<TipoAsesoria[]> {
    return this.http.get<TipoAsesoria[]>(`${this.apiUrl}/catalogos/tipos-asesoria`);
  }

  getEstadosAsesoria(): Observable<EstadoAsesoria[]> {
    return this.http.get<EstadoAsesoria[]>(`${this.apiUrl}/catalogos/estados-asesoria`);
  }

  getClientes(): Observable<Cliente[]> {
    return this.http.get<Cliente[]>(`${this.apiUrl}/catalogos/clientes`);
  }

  getAbogados(): Observable<Abogado[]> {
    return this.http.get<Abogado[]>(`${this.apiUrl}/catalogos/abogados`);
  }

  deleteExpediente(id: number): Observable<{ success: boolean; message: string }> {
    return this.http.delete<{ success: boolean; message: string }>(`${this.apiUrl}/${id}`);
  }

  deleteExpedientesMultiple(ids: number[]): Observable<{ success: boolean; message: string; deletedCount: number }> {
    return this.http.delete<{ success: boolean; message: string; deletedCount: number }>(`${this.apiUrl}/multiple/delete`, {
      body: { ids }
    });
  }
}
