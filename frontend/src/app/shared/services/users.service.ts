import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface User {
  id: number;
  nombres: string;
  apellidos: string;
  email: string;
  rol_id: number;
  rol_nombre: string;
  fecha_creacion: string;
  telefono: string;
  direccion: string;
  documento_tipo: string;
  documento_numero: string;
  fecha_nacimiento: string;
  estado: string;
  ultimo_acceso: string;
  imagen: string;
  // Campos específicos de Abogado
  inpre_numero?: string;
  materia?: string;
  universidad?: string;
  anios_experiencia?: number;
  colegiado?: boolean;
  descripcion?: string;
  // Campos específicos de Cliente
  profesion?: string;
  estado_civil?: string;
  empresa?: string;
  fuente_contacto?: string;
}

export interface UsersResponse {
  users: User[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface GetUsersParams {
  page?: number;
  limit?: number;
  search?: string;
  role?: string;
  status?: string;
}

export interface UserStats {
  stats: Array<{
    rol: string;
    cantidad: number;
  }>;
  total: number;
}

@Injectable({
  providedIn: 'root'
})
export class UsersService {
  private apiUrl = `${environment.apiUrl}/users`;

  constructor(private http: HttpClient) {}

  getUsers(params: GetUsersParams = {}): Observable<UsersResponse> {
    let httpParams = new HttpParams();

    if (params.page) httpParams = httpParams.set('page', params.page.toString());
    if (params.limit) httpParams = httpParams.set('limit', params.limit.toString());
    if (params.search) httpParams = httpParams.set('search', params.search);
    if (params.role) httpParams = httpParams.set('role', params.role);
    if (params.status) httpParams = httpParams.set('status', params.status);

    return this.http.get<UsersResponse>(this.apiUrl, { params: httpParams });
  }

  getUserStats(): Observable<UserStats> {
    return this.http.get<UserStats>(`${this.apiUrl}/stats`);
  }

  deleteUser(userId: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.apiUrl}/${userId}`);
  }

  deleteMultipleUsers(userIds: number[]): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.apiUrl}/delete-multiple`, { userIds });
  }

  getUserDetails(userId: number): Observable<User> {
    return this.http.get<User>(`${this.apiUrl}/${userId}`);
  }
}
