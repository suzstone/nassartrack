import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule, ActivatedRoute } from '@angular/router';
import { ClickOutsideDirective } from '../../shared/directives/click-outside/click-outside.directive';
import { IconComponent } from '../../shared/components/ui/icon/icon.component';
import { BaseOverlayComponent } from '../../shared/components/core/base-overlay/base-overlay.component';
import { BaseOverlayTriggerDirective } from '../../shared/directives/base-overlay-trigger/base-overlay-trigger.directive';
import { BaseButtonComponent } from '../../shared/components/ui/base-button/base-button.component';
import { RoleBasedDirective } from '../../shared/directives/role-based/role-based.directive';
import { RoleIdBasedDirective } from '../../shared/directives/role-id-based/role-id-based.directive';
import { ExpedientesService, Expediente } from '../../shared/services/expedientes.service';
import { AuthService } from '../../shared/services/auth.service';
import { catchError, finalize, debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { of, Subject } from 'rxjs';

@Component({
  selector: 'app-dossiers',
  templateUrl: './dossiers.component.html',
  styleUrls: ['./dossiers.component.scss'],
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    ClickOutsideDirective,
    IconComponent,
    BaseOverlayComponent,
    BaseOverlayTriggerDirective,
    BaseButtonComponent,
    RoleBasedDirective,
    RoleIdBasedDirective
  ],
  standalone: true
})
export class DossiersComponent implements OnInit, OnDestroy {
  expedientes: Expediente[] = [];
  expedientesFiltrados: Expediente[] = [];
  elementosSeleccionados: number[] = [];
  todosSeleccionados = false;
  loading = false;
  errorMessage = '';

  // Configuración de paginación
  paginaActual = 1;
  elementosPorPagina = 10;
  totalElementos = 0;

  // Configuración de filtros
  filtroTexto = '';
  filtroEstado = '';
  filtroEstadoSeleccionado = 'Todos los estados';
  estadosDisponibles = ['Abierto', 'En Proceso', 'Cerrado', 'Archivado'];

  // Subject para debounce del buscador
  private searchSubject = new Subject<string>();

  constructor(
    private expedientesService: ExpedientesService,
    private router: Router,
    private route: ActivatedRoute,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.loadExpedientes();
    this.checkQueryParams();

    // Configurar debounce para el buscador
    this.searchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged()
    ).subscribe(searchTerm => {
      this.filtroTexto = searchTerm;
      this.aplicarFiltros();
    });
  }

  ngOnDestroy(): void {
    this.searchSubject.complete();
  }

  private checkQueryParams(): void {
    this.route.queryParams.subscribe(params => {
      if (params['error']) {
        this.errorMessage = params['error'];
        // Limpiar el parámetro de la URL
        this.router.navigate([], {
          relativeTo: this.route,
          queryParams: {},
          replaceUrl: true
        });
      }

      // Cargar filtros desde query params
      if (params['search']) {
        this.filtroTexto = params['search'];
      }
      if (params['estado']) {
        this.filtroEstado = params['estado'];
        this.filtroEstadoSeleccionado = params['estado'];
      }
      if (params['page']) {
        this.paginaActual = parseInt(params['page']) || 1;
      }

      // Aplicar filtros si hay parámetros
      if (params['search'] || params['estado'] || params['page']) {
        this.aplicarFiltros();
      }
    });
  }

  getPageTitle(): string {
    const currentUser = this.authService.getCurrentUser();
    const userRole = currentUser?.rol_id;
    switch (userRole) {
      case 1: // Administrador
        return 'Gestión de Expedientes';
      case 2: // Abogado
        return 'Mis Expedientes';
      case 3: // Cliente
        return 'Mis Casos';
      default:
        return 'Expedientes';
    }
  }

  getAddButtonText(): string {
    const currentUser = this.authService.getCurrentUser();
    const userRole = currentUser?.rol_id;
    switch (userRole) {
      case 1: // Administrador
        return 'Crear Expediente';
      case 2: // Abogado
        return 'Crear Expediente';
      default:
        return 'Crear Expediente';
    }
  }



  loadExpedientes(): void {
    this.loading = true;
    this.errorMessage = '';

    this.expedientesService.getExpedientes(this.filtroTexto, this.filtroEstado, this.paginaActual, this.elementosPorPagina).subscribe({
      next: (response) => {
        this.expedientes = response.expedientes;
        this.expedientesFiltrados = response.expedientes;
        this.totalElementos = response.total;
        this.loading = false;
      },
      error: (error) => {
        console.error('Error cargando expedientes:', error);
        this.errorMessage = error.error?.message || 'Error cargando expedientes';
        this.loading = false;
      }
    });
  }

  aplicarFiltros(): void {
    this.paginaActual = 1; // Resetear a la primera página
    this.updateQueryParams();
    this.loadExpedientes();
  }

  private updateQueryParams(): void {
    const queryParams: any = {};

    if (this.filtroTexto) {
      queryParams.search = this.filtroTexto;
    }
    if (this.filtroEstado) {
      queryParams.estado = this.filtroEstado;
    }
    if (this.paginaActual > 1) {
      queryParams.page = this.paginaActual;
    }

    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: Object.keys(queryParams).length > 0 ? queryParams : {},
      replaceUrl: true
    });
  }

  get expedientesPaginados(): Expediente[] {
    return this.expedientesFiltrados;
  }

  get totalPaginas(): number {
    return Math.ceil(this.totalElementos / this.elementosPorPagina);
  }

  get rangoElementos(): { inicio: number; fin: number } {
    if (this.totalElementos === 0) {
      return { inicio: 0, fin: 0 };
    }
    const inicio = (this.paginaActual - 1) * this.elementosPorPagina + 1;
    const fin = Math.min(this.paginaActual * this.elementosPorPagina, this.totalElementos);
    return { inicio, fin };
  }

  paginaAnterior(): void {
    if (this.paginaActual > 1) {
      this.paginaActual--;
      this.updateQueryParams();
      this.loadExpedientes();
    }
  }

  paginaSiguiente(): void {
    if (this.paginaActual < this.totalPaginas) {
      this.paginaActual++;
      this.updateQueryParams();
      this.loadExpedientes();
    }
  }

  aplicarFiltroTexto(texto: string): void {
    this.searchSubject.next(texto);
  }

  seleccionarEstado(estado: string): void {
    this.filtroEstado = estado;
    this.filtroEstadoSeleccionado = estado || 'Todos los estados';
    this.aplicarFiltros();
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

  getEstadoIconColor(estado: string): string {
    switch (estado.toLowerCase()) {
      case 'abierto':
        return 'text-green-500';
      case 'en proceso':
        return 'text-blue-500';
      case 'cerrado':
        return 'text-gray-500';
      case 'archivado':
        return 'text-yellow-500';
      default:
        return 'text-gray-500';
    }
  }

  formatDate(fecha: string): string {
    if (!fecha) return '';

    const date = new Date(fecha);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 1) {
      return 'Hoy';
    } else if (diffDays === 2) {
      return 'Ayer';
    } else if (diffDays <= 7) {
      return `Hace ${diffDays - 1} días`;
    } else {
      return date.toLocaleDateString('es-ES', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    }
  }

  trackByExpedienteId(index: number, expediente: Expediente): number {
    return expediente.id;
  }

  viewExpediente(id: number): void {
    this.router.navigate(['/dossiers', id, 'details']);
  }

  editarExpediente(expediente: Expediente): void {
    this.router.navigate(['/dossiers', expediente.id, 'edit']);
  }

    eliminarExpediente(expediente: Expediente): void {
    if (!this.puedeEliminarExpediente(expediente)) {
      return;
    }

    const confirmacion = confirm(`¿Estás seguro de que quieres eliminar el expediente "${expediente.titulo}"?`);
    if (!confirmacion) return;

    this.expedientesService.deleteExpediente(expediente.id).subscribe({
      next: (response) => {
        if (response.success) {
          // Recargar la lista de expedientes
          this.loadExpedientes();
          // Limpiar selección si el expediente eliminado estaba seleccionado
          const index = this.elementosSeleccionados.indexOf(expediente.id);
          if (index > -1) {
            this.elementosSeleccionados.splice(index, 1);
            this.actualizarEstadoSeleccionTodos();
          }
        } else {
          alert(`Error: ${response.message}`);
        }
      },
      error: (error) => {
        console.error('Error eliminando expediente:', error);
        alert('Error al eliminar el expediente. Por favor, intenta de nuevo.');
      }
    });
  }

  navigateToCreate(): void {
    this.router.navigate(['/dossiers/create']);
  }

  // Métodos de selección múltiple
  seleccionarTodos(): void {
    if (this.todosSeleccionados) {
      // Deseleccionar todos
      this.elementosSeleccionados = [];
    } else {
      // Seleccionar todos los elementos de la página actual
      this.elementosSeleccionados = this.expedientesPaginados
        .filter(expediente => this.puedeEliminarExpediente(expediente))
        .map(expediente => expediente.id);
    }
    this.todosSeleccionados = !this.todosSeleccionados;
  }

  seleccionarExpediente(id: number): void {
    const index = this.elementosSeleccionados.indexOf(id);
    if (index > -1) {
      this.elementosSeleccionados.splice(index, 1);
    } else {
      this.elementosSeleccionados.push(id);
    }
    this.actualizarEstadoSeleccionTodos();
  }

  estaSeleccionado(id: number): boolean {
    return this.elementosSeleccionados.includes(id);
  }

  get elementosSeleccionadosCount(): number {
    return this.elementosSeleccionados.length;
  }

  actualizarEstadoSeleccionTodos(): void {
    const expedientesSeleccionables = this.expedientesPaginados.filter(expediente =>
      this.puedeEliminarExpediente(expediente)
    );
    this.todosSeleccionados = expedientesSeleccionables.length > 0 &&
      expedientesSeleccionables.every(expediente =>
        this.elementosSeleccionados.includes(expediente.id)
      );
  }

  puedeEliminarExpediente(expediente: Expediente): boolean {
    const currentUser = this.authService.getCurrentUser();
    if (!currentUser) return false;

    // Administradores pueden eliminar cualquier expediente
    if (currentUser.rol_id === 1) return true;

    // Abogados solo pueden eliminar expedientes que crearon
    if (currentUser.rol_id === 2) {
      return expediente.creado_por === currentUser.id;
    }

    return false;
  }

    eliminarSeleccionados(): void {
    if (this.elementosSeleccionados.length === 0) return;

    const confirmacion = confirm(`¿Estás seguro de que quieres eliminar ${this.elementosSeleccionados.length} expediente(s)?`);
    if (!confirmacion) return;

    this.expedientesService.deleteExpedientesMultiple(this.elementosSeleccionados).subscribe({
      next: (response) => {
        if (response.success) {
          // Recargar la lista de expedientes
          this.loadExpedientes();
          // Limpiar la selección
          this.elementosSeleccionados = [];
          this.todosSeleccionados = false;
          // Mostrar mensaje de éxito
          alert(response.message);
        } else {
          alert(`Error: ${response.message}`);
        }
      },
      error: (error) => {
        console.error('Error eliminando expedientes:', error);
        alert('Error al eliminar los expedientes. Por favor, intenta de nuevo.');
      }
    });
  }

	/**
	 * Navega a los detalles del expediente con búsqueda predefinida
	 * @param expedienteId ID del expediente
	 * @param terminoBusqueda Término de búsqueda opcional
	 * @param tab Tab activo opcional ('actividades', 'documentos', 'asesorias')
	 */
	navegarConBusqueda(expedienteId: number, terminoBusqueda?: string, tab?: string): void {
		const queryParams: any = {};

		if (terminoBusqueda) {
			queryParams.search = terminoBusqueda;
		}

		if (tab && ['actividades', 'documentos', 'asesorias'].includes(tab)) {
			queryParams.tab = tab;
		}

		this.router.navigate(['/dossiers', expedienteId, 'details'], {
			queryParams: queryParams
		});
	}
}
