import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule, ActivatedRoute } from '@angular/router';
import { IconComponent } from '../../../shared/components/ui/icon/icon.component';
import { BaseButtonComponent } from '../../../shared/components/ui/base-button/base-button.component';
import { UsersService, User } from '../../../shared/services/users.service';
import { ExpedientesService, Expediente } from '../../../shared/services/expedientes.service';
import { AuthService } from '../../../shared/services/auth.service';
import { catchError, finalize } from 'rxjs/operators';
import { of } from 'rxjs';

@Component({
  selector: 'app-view-user-details',
  imports: [
    CommonModule,
    RouterModule,
    IconComponent,
    BaseButtonComponent
  ],
  templateUrl: './view-user-details.component.html',
  styleUrl: './view-user-details.component.scss',
})
export class ViewUserDetailsComponent implements OnInit {
  user: User | null = null;
  loading = false;
  error = '';
  expedientesCliente: Expediente[] = [];
  loadingExpedientes = false;

  constructor(
    private usersService: UsersService,
    private expedientesService: ExpedientesService,
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.loadUserDetails();
  }

  loadUserDetails(): void {
    this.loading = true;
    this.error = '';

    const userId = this.route.snapshot.paramMap.get('id');
    if (!userId) {
      this.error = 'ID de usuario no válido';
      this.loading = false;
      return;
    }

    this.usersService.getUserDetails(parseInt(userId, 10))
      .pipe(
        catchError(error => {
          console.error('Error cargando detalles del usuario:', error);
          this.error = 'Error al cargar los detalles del usuario. Por favor, inténtalo de nuevo.';
          return of(null);
        }),
        finalize(() => {
          this.loading = false;
        })
      )
      .subscribe(user => {
        this.user = user;
        // Si el usuario es cliente, cargar sus expedientes
        if (user && user.rol_id === 3) {
          this.cargarExpedientesCliente(user.id);
        }
      });
  }

  cargarExpedientesCliente(clienteId: number): void {
    this.loadingExpedientes = true;

    this.expedientesService.getExpedientesPorCliente(clienteId, 3)
      .pipe(
        catchError(error => {
          console.error('Error cargando expedientes del cliente:', error);
          return of([]);
        }),
        finalize(() => {
          this.loadingExpedientes = false;
        })
      )
      .subscribe(expedientes => {
        this.expedientesCliente = expedientes;
      });
  }

  formatearFecha(fecha: string): string {
    if (!fecha) return 'No disponible';

    try {
      const date = new Date(fecha);
      return date.toLocaleDateString('es-ES', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return 'Fecha inválida';
    }
  }

  obtenerDepartamento(rol: string): string {
    switch (rol) {
      case 'Administrador':
      case 'Super Administrador':
        return 'Administración';
      case 'Abogado':
        return 'Legal';
      case 'Cliente':
        return 'Cliente';
      default:
        return 'Sin departamento';
    }
  }

  getRolClasses(rol: string): string {
    switch (rol) {
      case 'Super Administrador':
        return 'bg-red-500/20 text-red-700 dark:bg-red-500/30 dark:text-red-300';
      case 'Administrador':
        return 'bg-purple-500/20 text-purple-700 dark:bg-purple-500/30 dark:text-purple-300';
      case 'Abogado':
        return 'bg-blue-500/20 text-blue-700 dark:bg-blue-500/30 dark:text-blue-300';
      case 'Cliente':
        return 'bg-green-500/20 text-green-700 dark:bg-green-500/30 dark:text-green-300';
      default:
        return 'bg-gray-500/20 text-gray-700 dark:bg-gray-500/30 dark:text-gray-300';
    }
  }

  getEstadoClasses(estado: string): string {
    switch (estado) {
      case 'Activo':
        return 'bg-green-500/20 text-green-700 dark:bg-green-500/30 dark:text-green-300';
      case 'Inactivo':
        return 'bg-gray-500/20 text-gray-700 dark:bg-gray-500/30 dark:text-gray-300';
      case 'Pendiente':
        return 'bg-yellow-500/20 text-yellow-700 dark:bg-yellow-500/30 dark:text-yellow-300';
      default:
        return 'bg-gray-500/20 text-gray-700 dark:bg-gray-500/30 dark:text-gray-300';
    }
  }

  isAbogado(): boolean {
    return this.user?.rol_id === 2;
  }

  isCliente(): boolean {
    return this.user?.rol_id === 3;
  }

  onImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    img.src = 'assets/img/placeholders/profile-placeholder.png';
  }

  formatearFechaExpediente(fecha: string): string {
    if (!fecha) return '';
    const date = new Date(fecha);
    return date.toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }

  getEstadoBadgeStyle(estadoColor?: string): any {
    const color = this.getEstadoColor(estadoColor || '');
    return {
      'background-color': `${color}20`,
      'color': color,
      'border': `1px solid ${color}40`
    };
  }

  getEstadoColor(estadoColor: string): string {
    switch (estadoColor.toLowerCase()) {
      case 'green':
      case '#10b981':
        return '#10b981';
      case 'blue':
      case '#3b82f6':
        return '#3b82f6';
      case 'yellow':
      case '#f59e0b':
        return '#f59e0b';
      case 'red':
      case '#ef4444':
        return '#ef4444';
      case 'gray':
      case '#6b7280':
        return '#6b7280';
      default:
        return '#6b7280';
    }
  }

  navegarAExpedientesCliente(): void {
    if (this.user) {
      this.router.navigate(['/dossiers'], {
        queryParams: { search: this.user.email }
      });
    }
  }

  private obtenerIniciales(nombre: string): string {
    return nombre
      .split(' ')
      .map(palabra => palabra.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2);
  }
}
