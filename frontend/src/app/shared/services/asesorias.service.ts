import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { environment } from '../../../environments/environment';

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
	// Archivos existentes
	archivos?: Array<{
		id: number;
		nombre_archivo: string;
		url_archivo: string;
		tipo_mime: string;
		tamano_bytes: number;
	}>;
}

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

export interface CancelarAsesoriaDto {
	id_asesoria: number;
}

export interface EjecutarAsesoriaDto {
	id_asesoria: number;
}

export interface AsesoriasResponse {
	asesorias: Asesoria[];
	total: number;
	page: number;
	limit: number;
	totalPages: number;
}

@Injectable({
	providedIn: 'root',
})
export class AsesoriasService {
	private apiUrl = `${environment.apiUrl}/asesorias`;

	constructor(private http: HttpClient) {}

	getAsesorias(
		search?: string,
		estado?: string,
		page: number = 1,
		limit: number = 10
	): Observable<AsesoriasResponse> {
		let params: any = {};
		if (search) params.search = search;
		if (estado) params.estado = estado;
		if (page) params.page = page.toString();
		if (limit) params.limit = limit.toString();

		return this.http.get<AsesoriasResponse>(this.apiUrl, { params }).pipe(
			catchError(error => {
				console.error('Error obteniendo asesorías:', error);
				throw error;
			})
		);
	}

	getAsesoriaById(id: number): Observable<Asesoria> {
		return this.http.get<Asesoria>(`${this.apiUrl}/${id}`).pipe(
			catchError(error => {
				console.error('Error obteniendo asesoría:', error);
				throw error;
			})
		);
	}

	createAsesoria(asesoria: CreateAsesoriaDto): Observable<Asesoria> {
		return this.http.post<Asesoria>(this.apiUrl, asesoria).pipe(
			catchError(error => {
				console.error('Error creando asesoría:', error);
				throw error;
			})
		);
	}

	updateAsesoria(id: number, asesoria: UpdateAsesoriaDto): Observable<Asesoria> {
		return this.http.put<Asesoria>(`${this.apiUrl}/${id}`, asesoria).pipe(
			catchError(error => {
				console.error('Error actualizando asesoría:', error);
				throw error;
			})
		);
	}

	deleteAsesoria(id: number): Observable<{ success: boolean; message: string }> {
		return this.http.delete<{ success: boolean; message: string }>(`${this.apiUrl}/${id}`).pipe(
			catchError(error => {
				console.error('Error eliminando asesoría:', error);
				throw error;
			})
		);
	}

	deleteAsesoriasMultiple(ids: number[]): Observable<{ success: boolean; message: string; deletedCount: number }> {
		return this.http.delete<{ success: boolean; message: string; deletedCount: number }>(`${this.apiUrl}/multiple`, {
			body: { ids }
		}).pipe(
			catchError(error => {
				console.error('Error eliminando asesorías múltiples:', error);
				throw error;
			})
		);
	}

	getProximasAsesorias(limit: number = 4): Observable<Asesoria[]> {
		return this.http.get<Asesoria[]>(`${this.apiUrl}/proximas?limit=${limit}`).pipe(
			catchError(error => {
				console.error('Error obteniendo próximas asesorías:', error);
				throw error;
			})
		);
	}

	getEstadosAsesoria(): Observable<any[]> {
		return this.http.get<any[]>(`${this.apiUrl}/catalogos/estados`).pipe(
			catchError(error => {
				console.error('Error obteniendo estados de asesoría:', error);
				throw error;
			})
		);
	}

	getTiposAsesoria(): Observable<any[]> {
		return this.http.get<any[]>(`${this.apiUrl}/catalogos/tipos`).pipe(
			catchError(error => {
				console.error('Error obteniendo tipos de asesoría:', error);
				throw error;
			})
		);
	}

	getClientes(): Observable<any[]> {
		return this.http.get<any[]>(`${this.apiUrl}/catalogos/clientes`).pipe(
			catchError(error => {
				console.error('Error obteniendo clientes:', error);
				throw error;
			})
		);
	}

	getAbogados(): Observable<any[]> {
		return this.http.get<any[]>(`${this.apiUrl}/catalogos/abogados`).pipe(
			catchError(error => {
				console.error('Error obteniendo abogados:', error);
				throw error;
			})
		);
	}

	getExpedientesPorCliente(clienteId: number): Observable<any[]> {
		return this.http.get<any[]>(`${this.apiUrl}/catalogos/expedientes/${clienteId}`).pipe(
			catchError(error => {
				console.error('Error obteniendo expedientes del cliente:', error);
				throw error;
			})
		);
	}

	getArchivosAsesoria(asesoriaId: number): Observable<any[]> {
		return this.http.get<any[]>(`${this.apiUrl}/${asesoriaId}/archivos`).pipe(
			catchError(error => {
				console.error('Error obteniendo archivos de la asesoría:', error);
				throw error;
			})
		);
	}

	/**
	 * Cancela una asesoría (cambia estado a "Cerrado")
	 */
	cancelarAsesoria(dto: CancelarAsesoriaDto): Observable<any> {
		return this.http.patch(`${this.apiUrl}/${dto.id_asesoria}/cancelar`, {});
	}

	/**
	 * Ejecuta una asesoría (cambia estado a "Ejecutada")
	 */
	ejecutarAsesoria(dto: EjecutarAsesoriaDto): Observable<any> {
		return this.http.patch(`${this.apiUrl}/${dto.id_asesoria}/ejecutar`, {});
	}
}
