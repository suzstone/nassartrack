import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { map, tap, catchError } from 'rxjs/operators';
import { environment } from '../../../environments/environment';

export interface User {
  id: number;
  email: string;
  nombres: string;
  apellidos: string;
  nombre_completo: string;
  rol_id: number;
  rol: string;
}

export interface LoginResponse {
  access_token: string;
  user: User;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface CreateUserRequest {
  nombres: string;
  apellidos: string;
  email: string;
  password: string;
  rol_id: number;
  telefono?: string;
  direccion?: string;
  fecha_nacimiento?: string;
  documento_tipo?: string;
  documento_numero?: string;
  // Campos específicos para abogados
  inpre_numero?: string;
  materia?: string;
  universidad?: string;
  anios_experiencia?: number;
  colegiado?: boolean;
  descripcion?: string;
  // Campos específicos para clientes
  profesion?: string;
  estado_civil?: string;
  empresa?: string;
  fuente_contacto?: string;
}

export interface CreateUserResponse {
  id: number;
  nombres: string;
  apellidos: string;
  email: string;
  rol_id: number;
  rol: string;
  fecha_creacion: string;
}

export interface UpdateUserRequest {
  nombres?: string;
  apellidos?: string;
  email?: string;
  password?: string;
  rol_id?: number;
  telefono?: string;
  direccion?: string;
  fecha_nacimiento?: string;
  documento_tipo?: string;
  documento_numero?: string;
  // Campos específicos para abogados
  inpre_numero?: string;
  materia?: string;
  universidad?: string;
  anios_experiencia?: number;
  colegiado?: boolean;
  descripcion?: string;
  // Campos específicos para clientes
  profesion?: string;
  estado_civil?: string;
  empresa?: string;
  fuente_contacto?: string;
}

export interface UpdateUserResponse {
  id: number;
  nombres: string;
  apellidos: string;
  email: string;
  rol_id: number;
  rol: string;
  fecha_creacion: string;
}

export interface UserDetails {
  id: number;
  nombres: string;
  apellidos: string;
  email: string;
  rol_id: number;
  rol: string;
  fecha_creacion: string;
  telefono?: string;
  direccion?: string;
  fecha_nacimiento?: string;
  documento_tipo?: string;
  documento_numero?: string;
  // Campos específicos para abogados
  inpre_numero?: string;
  materia?: string;
  universidad?: string;
  anios_experiencia?: number;
  colegiado?: boolean;
  descripcion?: string;
  // Campos específicos para clientes
  profesion?: string;
  estado_civil?: string;
  empresa?: string;
  fuente_contacto?: string;
}

export interface Role {
  id: number;
  nombre: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private currentUserSubject = new BehaviorSubject<User | null>(null);
  public currentUser$ = this.currentUserSubject.asObservable();

  private tokenSubject = new BehaviorSubject<string | null>(null);
  public token$ = this.tokenSubject.asObservable();

  constructor(private http: HttpClient) {
    this.loadStoredAuth();

    // Escuchar cambios en localStorage
    window.addEventListener('storage', (event) => {
      if (event.key === 'access_token' || event.key === 'current_user') {
        this.updateAuthFromStorage();
      }
    });
  }

  private loadStoredAuth(): void {
    this.updateAuthFromStorage();
  }

  private updateAuthFromStorage(): void {
    const token = localStorage.getItem('access_token');
    const user = localStorage.getItem('current_user');

    if (token && user) {
      this.tokenSubject.next(token);
      this.currentUserSubject.next(JSON.parse(user));
    } else {
      this.tokenSubject.next(null);
      this.currentUserSubject.next(null);
    }
  }

  // TODO: REMOVER EN PRODUCCIÓN - Usuario de desarrollo
  setDevUser(): void {
    const devUser: User = {
      id: 1,
      email: 'admin@test.com',
      nombres: 'Administrador',
      apellidos: 'Sistema',
      nombre_completo: 'Administrador Sistema',
      rol_id: 1,
      rol: 'Administrador'
    };

    const devToken = 'dev-token-12345';

    this.setAuth(devToken, devUser);
  }

  // Método para refrescar el estado de autenticación desde localStorage
  refreshAuthState(): void {
    this.updateAuthFromStorage();
  }

  login(credentials: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${environment.apiUrl}/auth/login`, credentials)
      .pipe(
        tap(response => {
          this.setAuth(response.access_token, response.user);
        })
      );
  }

  logout(): Observable<any> {
    const token = this.getToken();
    if (token) {
      return this.http.post(`${environment.apiUrl}/auth/logout`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      }).pipe(
        tap(() => this.clearAuth()),
        catchError(() => {
          this.clearAuth();
          return of({ message: 'Sesión cerrada' });
        })
      );
    }
    this.clearAuth();
    return of({ message: 'Sesión cerrada' });
  }

  validateToken(): Observable<boolean> {
    const token = this.getToken();
    if (!token) {
      return of(false);
    }

    return this.http.get(`${environment.apiUrl}/auth/validate`, {
      headers: { Authorization: `Bearer ${token}` }
    }).pipe(
      map(() => true),
      catchError(() => {
        this.clearAuth();
        return of(false);
      })
    );
  }

  getProfile(): Observable<User> {
    return this.http.get<User>(`${environment.apiUrl}/auth/profile`, {
      headers: { Authorization: `Bearer ${this.getToken()}` }
    });
  }

  createUser(userData: CreateUserRequest): Observable<CreateUserResponse> {
    return this.http.post<CreateUserResponse>(`${environment.apiUrl}/auth/create-user`, userData, {
      headers: { Authorization: `Bearer ${this.getToken()}` }
    });
  }

  updateUser(userId: number, userData: UpdateUserRequest): Observable<UpdateUserResponse> {
    return this.http.put<UpdateUserResponse>(`${environment.apiUrl}/auth/user/${userId}`, userData, {
      headers: { Authorization: `Bearer ${this.getToken()}` }
    });
  }

  getUserById(userId: number): Observable<UserDetails> {
    return this.http.get<UserDetails>(`${environment.apiUrl}/auth/user/${userId}`, {
      headers: { Authorization: `Bearer ${this.getToken()}` }
    });
  }

  getUsers(): Observable<UserDetails[]> {
    return this.http.get<UserDetails[]>(`${environment.apiUrl}/auth/users`, {
      headers: { Authorization: `Bearer ${this.getToken()}` }
    });
  }

  deleteUser(userId: number): Observable<any> {
    return this.http.delete(`${environment.apiUrl}/auth/users/${userId}`, {
      headers: { Authorization: `Bearer ${this.getToken()}` }
    }).pipe(
      tap(() => {
        // Optionally, remove the user from the current user list if they are logged in
        const currentUser = this.getCurrentUser();
        if (currentUser && currentUser.id === userId) {
          this.clearAuth();
        }
      }),
      catchError(() => of({ message: 'Error al eliminar usuario' }))
    );
  }

  getRoles(): Observable<Role[]> {
    return this.http.get<Role[]>(`${environment.apiUrl}/auth/roles`, {
      headers: { Authorization: `Bearer ${this.getToken()}` }
    });
  }

  private setAuth(token: string, user: User): void {
    localStorage.setItem('access_token', token);
    localStorage.setItem('current_user', JSON.stringify(user));
    this.tokenSubject.next(token);
    this.currentUserSubject.next(user);
  }

  private clearAuth(): void {
    localStorage.removeItem('access_token');
    localStorage.removeItem('current_user');
    this.tokenSubject.next(null);
    this.currentUserSubject.next(null);
  }

  getToken(): string | null {
    return this.tokenSubject.value;
  }

  getCurrentUser(): User | null {
    return this.currentUserSubject.value;
  }

  isAuthenticated(): boolean {
    return !!this.getToken();
  }

  hasRole(role: string): boolean {
    const user = this.getCurrentUser();
    return user?.rol === role;
  }
}
