import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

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

export interface EliminarArchivoDto {
  id_archivo: number;
  id_actividad: number;
}

export interface EliminarAsesoriaDto {
  id_asesoria: number;
  id_actividad: number;
}

export interface CancelarAsesoriaDto {
  id_asesoria: number;
  id_actividad: number;
}

export interface EjecutarAsesoriaDto {
  id_asesoria: number;
  id_actividad: number;
}

export interface EliminarActividadDto {
  id_actividad: number;
}

export interface ActualizarActividadDto {
	id_actividad: number;
	id_expediente: number;
	tipo_actividad: string;
	creado_por: number;
	titulo?: string;
	descripcion?: string;
	tipo_asesoria?: number;
	fecha_asesoria?: string;
	estado_asesoria?: number;
	titulo_asesoria?: string;
	descripcion_asesoria?: string;
	archivos?: {
		nombre_archivo: string;
		url_archivo: string;
		tipo_mime: string;
		tamano_bytes: number;
	}[];
}

export interface Actividad {
  id: number;
  id_expediente: number;
  titulo: string;
  descripcion: string;
  creado_por: number;
  fecha_creacion: Date;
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

@Injectable({
  providedIn: 'root'
})
export class ActividadesService {

  private apiUrl = `${environment.apiUrl}/actividades`;

  constructor(private http: HttpClient) { }

  crearActividad(dto: CrearActividadDto): Observable<Actividad> {
    return this.http.post<Actividad>(this.apiUrl, dto);
  }

  obtenerActividadesPorExpediente(idExpediente: number): Observable<Actividad[]> {
    return this.http.get<Actividad[]>(`${this.apiUrl}/expediente/${idExpediente}`);
  }

  eliminarArchivo(dto: EliminarArchivoDto): Observable<any> {
    return this.http.delete(`${this.apiUrl}/archivo/${dto.id_archivo}`, {
      body: { id_actividad: dto.id_actividad }
    });
  }

  eliminarAsesoria(dto: EliminarAsesoriaDto): Observable<any> {
    return this.http.delete(`${this.apiUrl}/asesoria/${dto.id_asesoria}`, {
      body: { id_actividad: dto.id_actividad }
    });
  }

  cancelarAsesoria(dto: CancelarAsesoriaDto): Observable<any> {
    return this.http.patch(`${this.apiUrl}/asesoria/${dto.id_asesoria}/cancelar`, {
      id_actividad: dto.id_actividad
    });
  }

  ejecutarAsesoria(dto: EjecutarAsesoriaDto): Observable<any> {
    return this.http.patch(`${this.apiUrl}/asesoria/${dto.id_asesoria}/ejecutar`, {
      id_actividad: dto.id_actividad
    });
  }

	/**
	 * Elimina una actividad completa
	 */
	eliminarActividad(dto: EliminarActividadDto): Observable<any> {
		return this.http.delete(`${this.apiUrl}/${dto.id_actividad}`);
	}

	/**
	 * Actualiza una actividad existente
	 */
	actualizarActividad(dto: ActualizarActividadDto): Observable<any> {
		return this.http.put(`${this.apiUrl}/${dto.id_actividad}`, dto);
	}
}
