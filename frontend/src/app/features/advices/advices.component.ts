import { Component, OnInit, OnDestroy, ViewChild, TemplateRef, ViewContainerRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormGroup, FormBuilder, Validators } from '@angular/forms';
import { Router, RouterModule, ActivatedRoute } from '@angular/router';
import { Overlay } from '@angular/cdk/overlay';
import { TemplatePortal } from '@angular/cdk/portal';
import { ClickOutsideDirective } from '../../shared/directives/click-outside/click-outside.directive';
import { IconComponent } from '../../shared/components/ui/icon/icon.component';
import { BaseOverlayComponent } from '../../shared/components/core/base-overlay/base-overlay.component';
import { BaseOverlayTriggerDirective } from '../../shared/directives/base-overlay-trigger/base-overlay-trigger.directive';
import { BaseButtonComponent } from '../../shared/components/ui/base-button/base-button.component';
import { RoleBasedDirective } from '../../shared/directives/role-based/role-based.directive';
import { RoleIdBasedDirective } from '../../shared/directives/role-id-based/role-id-based.directive';
import { AsesoriasService, Asesoria, CreateAsesoriaDto, UpdateAsesoriaDto, CancelarAsesoriaDto, EjecutarAsesoriaDto } from '../../shared/services/asesorias.service';
import { AuthService } from '../../shared/services/auth.service';
import { catchError, finalize, debounceTime, distinctUntilChanged, tap } from 'rxjs/operators';
import { of, Subject, Observable } from 'rxjs';

interface ArchivoConExtras extends File {
	id?: number;
	url_archivo?: string;
	tamano_bytes?: number;
}

interface TipoAsesoria {
	id: number;
	nombre: string;
}

interface EstadoAsesoria {
	id: number;
	nombre: string;
}

@Component({
  selector: 'app-advices',
  templateUrl: './advices.component.html',
  styleUrls: ['./advices.component.scss'],
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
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
export class AdvicesComponent implements OnInit, OnDestroy {
  asesorias: Asesoria[] = [];
  asesoriasFiltradas: Asesoria[] = [];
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

  // Propiedades adicionales para la modal de crear actividad
  successMessage = '';
  loadingActividad = false;

  // Propiedades para la modal de crear actividad
  actividadForm!: FormGroup;
  tiposAsesoria: TipoAsesoria[] = [];
  estadosAsesoria: EstadoAsesoria[] = [];
  clientes: any[] = [];
  expedientes: any[] = [];
  loadingTiposAsesoria = false;
  loadingEstadosAsesoria = false;
  loadingClientes = false;
  loadingExpedientes = false;
  tipoActividadSeleccionado = '';
  archivosCargados: ArchivoConExtras[] = [];
  editandoActividad = false;
  actividadEnEdicion: any = null;
  asesoriaEnEdicion: Asesoria | null = null; // Nueva propiedad para la asesoría en edición
  screenOverlayRef: any;
  private clienteSubscription: any; // Para poder desuscribir la suscripción del cliente
  @ViewChild('screenContent', { static: true }) screenContent!: TemplateRef<any>;

  constructor(
    private asesoriasService: AsesoriasService,
    private router: Router,
    private route: ActivatedRoute,
    private authService: AuthService,
    private fb: FormBuilder,
    private cdkOverlay: Overlay,
    private viewContainerRef: ViewContainerRef
  ) {}

  ngOnInit(): void {
    this.loadAsesorias();
    this.checkQueryParams();
    this.initActividadForm();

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
        return 'Gestión de Asesorías';
      case 2: // Abogado
        return 'Mis Asesorías';
      case 3: // Cliente
        return 'Mis Casos';
      default:
        return 'Asesorías';
    }
  }

  getAddButtonText(): string {
    const currentUser = this.authService.getCurrentUser();
    const userRole = currentUser?.rol_id;
    switch (userRole) {
      case 1: // Administrador
        return 'Crear Asesoría';
      case 2: // Abogado
        return 'Crear Asesoría';
      default:
        return 'Crear Asesoría';
    }
  }



  loadAsesorias(): void {
    this.loading = true;
    this.errorMessage = '';

    this.asesoriasService.getAsesorias(this.filtroTexto, this.filtroEstado, this.paginaActual, this.elementosPorPagina).subscribe({
      next: (response) => {
        this.asesorias = response.asesorias;
        this.asesoriasFiltradas = response.asesorias;
        this.totalElementos = response.total;
        this.loading = false;
      },
      error: (error) => {
        console.error('Error cargando asesorías:', error);
        this.errorMessage = error.error?.message || 'Error cargando asesorías';
        this.loading = false;
      }
    });
  }

  aplicarFiltros(): void {
    this.paginaActual = 1; // Resetear a la primera página
    this.updateQueryParams();
    this.loadAsesorias();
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

  get asesoriasPaginadas(): Asesoria[] {
    return this.asesoriasFiltradas;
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
      this.loadAsesorias();
    }
  }

  paginaSiguiente(): void {
    if (this.paginaActual < this.totalPaginas) {
      this.paginaActual++;
      this.updateQueryParams();
      this.loadAsesorias();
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

    // Resetear las horas para comparar solo las fechas
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const targetDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());

    const diffTime = today.getTime() - targetDate.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      return 'Hoy';
    } else if (diffDays === 1) {
      return 'Ayer';
    } else if (diffDays > 1 && diffDays <= 7) {
      return `Hace ${diffDays} días`;
    } else {
      return date.toLocaleDateString('es-ES', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    }
  }

  // Función para formatear fecha para input datetime-local
  formatDateForInput(fecha: string): string {
    if (!fecha) return '';

    try {
      const date = new Date(fecha);
      if (isNaN(date.getTime())) {
        return '';
      }

      // Formatear para input datetime-local: yyyy-MM-ddThh:mm
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const hours = String(date.getHours()).padStart(2, '0');
      const minutes = String(date.getMinutes()).padStart(2, '0');

      return `${year}-${month}-${day}T${hours}:${minutes}`;
    } catch (error) {
      console.error('Error formateando fecha para input:', error);
      return '';
    }
  }

  trackByAsesoriaId(index: number, asesoria: Asesoria): number {
    return asesoria.id;
  }

  viewAsesoria(id: number): void {
    this.router.navigate(['/advices', id, 'details']);
  }

  editarAsesoria(asesoria: Asesoria): void {
    this.asesoriaEnEdicion = asesoria; // Asignar la asesoría a la propiedad
    this.editandoActividad = true; // Activar el modo de edición
    this.abrirOverlayCrearActividad(); // Abrir el overlay con los datos de la asesoría
  }

    eliminarAsesoria(asesoria: Asesoria): void {
    if (!this.puedeEliminarAsesoria(asesoria)) {
      return;
    }

    const confirmacion = confirm(`¿Estás seguro de que quieres eliminar la asesoría "${asesoria.titulo}"?`);
    if (!confirmacion) return;

    this.asesoriasService.deleteAsesoria(asesoria.id).subscribe({
      next: (response) => {
        if (response.success) {
          // Recargar la lista de asesorías
          this.loadAsesorias();
          // Limpiar selección si la asesoría eliminada estaba seleccionada
          const index = this.elementosSeleccionados.indexOf(asesoria.id);
          if (index > -1) {
            this.elementosSeleccionados.splice(index, 1);
            this.actualizarEstadoSeleccionTodos();
          }
        } else {
          alert(`Error: ${response.message}`);
        }
      },
      error: (error) => {
        console.error('Error eliminando asesoría:', error);
        alert('Error al eliminar la asesoría. Por favor, intenta de nuevo.');
      }
    });
  }

  /**
   * Cancela una asesoría (cambia estado a "Cerrado")
   */
  cancelarAsesoria(asesoria: Asesoria): void {
    if (confirm(`¿Estás seguro de que deseas cancelar la asesoría "${asesoria.titulo}"?`)) {
      const dto: CancelarAsesoriaDto = {
        id_asesoria: asesoria.id
      };

      this.asesoriasService.cancelarAsesoria(dto).subscribe({
        next: (response) => {
          console.log('Asesoría cancelada exitosamente:', response);
          // Recargar la lista de asesorías para actualizar el estado
          this.loadAsesorias();
        },
        error: (error) => {
          console.error('Error cancelando asesoría:', error);
          alert('Error al cancelar la asesoría. Por favor, inténtalo de nuevo.');
        }
      });
    }
  }

  /**
   * Ejecuta una asesoría (cambia estado a "Ejecutada")
   */
  ejecutarAsesoria(asesoria: Asesoria): void {
    if (confirm(`¿Estás seguro de que deseas marcar como ejecutada la asesoría "${asesoria.titulo}"?`)) {
      const dto: EjecutarAsesoriaDto = {
        id_asesoria: asesoria.id
      };

      this.asesoriasService.ejecutarAsesoria(dto).subscribe({
        next: (response) => {
          console.log('Asesoría ejecutada exitosamente:', response);
          // Recargar la lista de asesorías para actualizar el estado
          this.loadAsesorias();
        },
        error: (error) => {
          console.error('Error ejecutando asesoría:', error);
          alert('Error al ejecutar la asesoría. Por favor, inténtalo de nuevo.');
        }
      });
    }
  }

  navigateToCreate(): void {
    this.router.navigate(['/advices/create']);
  }

  // Métodos de selección múltiple
  seleccionarTodos(): void {
    if (this.todosSeleccionados) {
      // Deseleccionar todos
      this.elementosSeleccionados = [];
    } else {
      // Seleccionar todos los elementos de la página actual
      this.elementosSeleccionados = this.asesoriasPaginadas
        .filter(asesoria => this.puedeEliminarAsesoria(asesoria))
        .map(asesoria => asesoria.id);
    }
    this.todosSeleccionados = !this.todosSeleccionados;
  }

  seleccionarAsesoria(id: number): void {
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
    const asesoriasSeleccionables = this.asesoriasPaginadas.filter(asesoria =>
      this.puedeEliminarAsesoria(asesoria)
    );
    this.todosSeleccionados = asesoriasSeleccionables.length > 0 &&
      asesoriasSeleccionables.every(asesoria =>
        this.elementosSeleccionados.includes(asesoria.id)
      );
  }

  puedeEliminarAsesoria(asesoria: Asesoria): boolean {
    const currentUser = this.authService.getCurrentUser();
    if (!currentUser) return false;

    // Administradores pueden eliminar cualquier asesoría
    if (currentUser.rol_id === 1) return true;

    // Abogados solo pueden eliminar asesorías donde son el abogado
    if (currentUser.rol_id === 2) {
      return asesoria.id_abogado === currentUser.id;
    }

    return false;
  }

  /**
   * Verifica si el usuario actual es abogado
   */
  isAbogado(): boolean {
    const currentUser = this.authService.getCurrentUser();
    return currentUser?.rol_id === 2;
  }

    eliminarSeleccionados(): void {
    if (this.elementosSeleccionados.length === 0) return;

    const confirmacion = confirm(`¿Estás seguro de que quieres eliminar ${this.elementosSeleccionados.length} asesoría(s)?`);
    if (!confirmacion) return;

    this.asesoriasService.deleteAsesoriasMultiple(this.elementosSeleccionados).subscribe({
      next: (response) => {
        if (response.success) {
          // Recargar la lista de asesorías
          this.loadAsesorias();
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
        console.error('Error eliminando asesorías:', error);
        alert('Error al eliminar las asesorías. Por favor, intenta de nuevo.');
      }
    });
  }

  // Métodos para la modal de crear actividad
  abrirOverlayCrearActividad() {
    this.openScreenOverlay();

    // Solo cargar si no están ya cargados
    if (this.tiposAsesoria.length === 0) {
      this.cargarTiposAsesoria();
    }
    if (this.estadosAsesoria.length === 0) {
      this.cargarEstadosAsesoria();
    }
    if (this.clientes.length === 0) {
      this.cargarClientes();
    }
    this.limpiarArchivos();

    // Limpiar mensajes anteriores
    this.errorMessage = '';
    this.successMessage = '';
    this.loadingActividad = false;

        if (this.editandoActividad && this.asesoriaEnEdicion) {
      console.log('Modo edición - Asesoría en edición:', this.asesoriaEnEdicion);

      // DESUSCRIBIR LA SUSCRIPCIÓN DEL CLIENTE PARA EVITAR QUE SE DISPARE
      if (this.clienteSubscription) {
        this.clienteSubscription.unsubscribe();
        console.log('Suscripción del cliente desuscrita en modo edición');
      }

      // CARGAR EXPEDIENTES PRIMERO
      if (this.asesoriaEnEdicion.id_cliente) {
        console.log('Cargando expedientes para cliente:', this.asesoriaEnEdicion.id_cliente);

        this.cargarExpedientes(this.asesoriaEnEdicion.id_cliente).subscribe((expedientes) => {
          console.log('Expedientes cargados:', expedientes);

          // ESTABLECER TODOS LOS VALORES DE UNA VEZ
          if (this.asesoriaEnEdicion) {
            const expedienteValue = this.asesoriaEnEdicion.expediente_id || this.asesoriaEnEdicion.id_expediente;
            console.log('Estableciendo expediente:', expedienteValue);

            this.actividadForm.patchValue({
              titulo: this.asesoriaEnEdicion.titulo,
              descripcion: this.asesoriaEnEdicion.descripcion,
              tipoAsesoria: this.asesoriaEnEdicion.id_tipo_asesoria,
              estado: this.asesoriaEnEdicion.id_estado_asesoria,
              fechaAsesoria: this.formatDateForInput(this.asesoriaEnEdicion.fecha),
              cliente: this.asesoriaEnEdicion.id_cliente,
              expediente: expedienteValue
            });

            console.log('Valor final del expediente:', this.actividadForm.get('expediente')?.value);

            // Forzar la detección de cambios para que el select se actualice
            setTimeout(() => {
              console.log('Forzando detección de cambios para el expediente');
              this.actividadForm.get('expediente')?.updateValueAndValidity();
            }, 50);

                         // NO CARGAR ARCHIVOS EXISTENTES - SOLO PERMITIR AGREGAR NUEVOS
          }
        });
      }

      this.tipoActividadSeleccionado = 'asesoria';
      this.archivosCargados = [];
    } else {
      console.log('Modo creación');

      // Modo de creación - limpiar formulario
      this.actividadForm.reset({
        tipoActividad: 'asesoria',
        estado: 1
      });
      this.tipoActividadSeleccionado = 'asesoria';
    }
  }

  private limpiarArchivos(): void {
    this.archivosCargados = [];
    this.actividadForm.patchValue({
      archivos: [],
    });
  }

  private initActividadForm(): void {
    this.actividadForm = this.fb.group({
      tipoActividad: ['asesoria', Validators.required], // Fijo en asesoría
      titulo: ['', Validators.required],
      descripcion: [''],
      // Campos específicos para asesoría
      cliente: ['', Validators.required],
      expediente: ['', Validators.required], // Ahora es obligatorio
      tipoAsesoria: ['', Validators.required],
      fechaAsesoria: ['', Validators.required],
      estado: [1], // Estado inicial: Abierto (ID 1)
      // Campo para archivos
      archivos: [[]],
    });

    // Establecer el tipo de actividad inicial
    this.tipoActividadSeleccionado = 'asesoria';

    // Escuchar cambios en el tipo de actividad
    this.actividadForm.get('tipoActividad')?.valueChanges.subscribe(tipo => {
      this.tipoActividadSeleccionado = tipo;
      this.actualizarCamposFormulario();
    });

        // Escuchar cambios en el cliente para cargar expedientes
    this.clienteSubscription = this.actividadForm.get('cliente')?.valueChanges.subscribe(clienteId => {
      // NO HACER NADA SI ESTAMOS EN MODO EDICIÓN
      if (this.editandoActividad) {
        console.log('Modo edición activo - ignorando cambio de cliente');
        return;
      }

      if (clienteId) {
        this.cargarExpedientes(clienteId).subscribe(() => {
          // SOLO LIMPIAR EXPEDIENTE SI NO ESTAMOS EN MODO EDICIÓN
          if (!this.editandoActividad) {
            this.actividadForm.patchValue({ expediente: '' });
          }
        });
      } else {
        this.expedientes = [];
      }
    });
  }

  private cargarTiposAsesoria(): void {
    this.loadingTiposAsesoria = true;
    this.asesoriasService
      .getTiposAsesoria()
      .pipe(
        catchError(error => {
          console.error('Error cargando tipos de asesoría:', error);
          return of([]);
        }),
        finalize(() => {
          this.loadingTiposAsesoria = false;
        })
      )
      .subscribe(tipos => {
        this.tiposAsesoria = tipos;
      });
  }

  private cargarEstadosAsesoria(): void {
    this.loadingEstadosAsesoria = true;
    this.asesoriasService
      .getEstadosAsesoria()
      .pipe(
        catchError(error => {
          console.error('Error cargando estados de asesoría:', error);
          return of([]);
        }),
        finalize(() => {
          this.loadingEstadosAsesoria = false;
        })
      )
      .subscribe(estados => {
        this.estadosAsesoria = estados;
      });
  }

  private cargarClientes(): void {
    this.loadingClientes = true;
    this.asesoriasService
      .getClientes()
      .pipe(
        catchError(error => {
          console.error('Error cargando clientes:', error);
          return of([]);
        }),
        finalize(() => {
          this.loadingClientes = false;
        })
      )
      .subscribe(clientes => {
        this.clientes = clientes;
      });
  }

  private cargarExpedientes(clienteId: number): Observable<any[]> {
    this.loadingExpedientes = true;
    console.log('Iniciando carga de expedientes para cliente:', clienteId);
    // Aquí necesitamos crear un método en el servicio para obtener expedientes por cliente
    // Por ahora usaremos un endpoint temporal
    return this.asesoriasService
      .getExpedientesPorCliente(clienteId)
      .pipe(
        catchError(error => {
          console.error('Error cargando expedientes del cliente:', error);
          return of([]);
        }),
        finalize(() => {
          this.loadingExpedientes = false;
          console.log('Carga de expedientes finalizada');
        }),
        tap(expedientes => {
          console.log('Expedientes recibidos del backend:', expedientes);
          this.expedientes = expedientes;
          console.log('Expedientes asignados al componente:', this.expedientes);
        })
      );
  }

  private cargarArchivosExistentes(asesoriaId: number): void {
    console.log('Cargando archivos existentes para asesoría:', asesoriaId);

    this.asesoriasService.getArchivosAsesoria(asesoriaId).subscribe({
      next: (archivos) => {
        console.log('Archivos existentes cargados:', archivos);

        // Convertir archivos del backend al formato del componente
        this.archivosCargados = archivos.map(archivo => ({
          id: archivo.id,
          name: archivo.nombre_archivo,
          size: archivo.tamano_bytes,
          type: archivo.tipo_mime,
          url_archivo: archivo.url_archivo,
          tamano_bytes: archivo.tamano_bytes
        } as ArchivoConExtras));

        console.log('Archivos convertidos:', this.archivosCargados);
      },
      error: (error) => {
        console.error('Error cargando archivos existentes:', error);
        // Si no hay archivos o hay error, mantener la lista vacía
        this.archivosCargados = [];
      }
    });
  }

  private actualizarCamposFormulario(): void {
    const tituloControl = this.actividadForm.get('titulo');
    const descripcionControl = this.actividadForm.get('descripcion');
    const tipoAsesoriaControl = this.actividadForm.get('tipoAsesoria');
    const fechaAsesoriaControl = this.actividadForm.get('fechaAsesoria');

    // Para asesoría siempre mostrar todos los campos
    tituloControl?.setValidators([Validators.required]);
    descripcionControl?.setValidators([]);
    tipoAsesoriaControl?.setValidators([Validators.required]);
    fechaAsesoriaControl?.setValidators([Validators.required]);

    // Actualizar validaciones
    tituloControl?.updateValueAndValidity();
    descripcionControl?.updateValueAndValidity();
    tipoAsesoriaControl?.updateValueAndValidity();
    fechaAsesoriaControl?.updateValueAndValidity();
  }

  mostrarCampo(campo: string): boolean {
    switch (campo) {
      case 'titulo':
        return true; // Siempre mostrar título
      case 'descripcion':
        return true; // Siempre mostrar descripción
      case 'cliente':
      case 'expediente':
      case 'tipoAsesoria':
      case 'fechaAsesoria':
      case 'estado':
        return this.tipoActividadSeleccionado === 'asesoria';
      case 'archivos':
        return this.tipoActividadSeleccionado === 'asesoria';
      default:
        return false;
    }
  }

  obtenerOpcionesTipoActividad(): { value: string; label: string }[] {
    return [
      { value: 'asesoria', label: 'Asesoría' }
    ];
  }

  onFileSelected(event: any): void {
    const files: FileList = event.target.files;
    if (files) {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];

        // Validar tamaño del archivo (100MB máximo)
        if (file.size > 100 * 1024 * 1024) {
          this.errorMessage = `El archivo "${file.name}" excede el tamaño máximo de 100MB.`;
          continue;
        }

        // Validar tipo de archivo
        const allowedTypes = [
          'application/pdf',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'image/jpeg',
          'image/jpg',
          'image/png'
        ];

        if (!allowedTypes.includes(file.type)) {
          this.errorMessage = `El archivo "${file.name}" no es un tipo de archivo válido.`;
          continue;
        }

        // Agregar archivo a la lista
        const archivoConExtras: ArchivoConExtras = file;
        this.archivosCargados.push(archivoConExtras);
        console.log('Archivo agregado:', archivoConExtras);
        console.log('Total de archivos cargados:', this.archivosCargados.length);
      }
    }
  }

  eliminarArchivo(index: number): void {
    this.archivosCargados.splice(index, 1);
  }

  formatearTamanioArchivo(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  crearActividad(): void {
    if (this.actividadForm.valid) {
      // Validación adicional para asesoría
      const fechaAsesoria = this.actividadForm.get('fechaAsesoria')?.value;
      const expediente = this.actividadForm.get('expediente')?.value;

      if (!fechaAsesoria) {
        this.errorMessage = 'La fecha de la asesoría es obligatoria.';
        return;
      }

      if (!expediente) {
        this.errorMessage = 'El expediente es obligatorio.';
        return;
      }

      // Validar que la fecha no sea anterior a hoy
      const fechaSeleccionada = new Date(fechaAsesoria);
      const hoy = new Date();
      hoy.setHours(0, 0, 0, 0); // Resetear a inicio del día

      if (fechaSeleccionada < hoy) {
        this.errorMessage = 'La fecha de la asesoría no puede ser anterior a hoy.';
        return;
      }

      this.loadingActividad = true;
      this.errorMessage = '';
      this.successMessage = '';

      const formValue = this.actividadForm.value;
      const currentUser = this.authService.getCurrentUser();

      // Preparar datos para el backend
      const dto: CreateAsesoriaDto = {
        titulo: formValue.titulo,
        descripcion: formValue.descripcion || '',
        id_tipo_asesoria: formValue.tipoAsesoria,
        id_estado_asesoria: formValue.estado || 1,
        fecha: formValue.fechaAsesoria ? new Date(formValue.fechaAsesoria).toISOString() : '',
        id_abogado: currentUser?.id || 0,
        id_cliente: formValue.cliente,
        id_expediente: formValue.expediente // Ya no puede ser null porque es obligatorio
      };

      // Procesar archivos si existen
      if (this.archivosCargados.length > 0) {
        dto.archivos = this.archivosCargados.map(archivo => ({
          nombre_archivo: archivo.name,
          url_archivo: `uploads/${archivo.name}`, // URL temporal, en producción se subiría a un servidor
          tipo_mime: archivo.type,
          tamano_bytes: archivo.size
        }));
      }

      // Crear asesoría en el backend
      this.asesoriasService.createAsesoria(dto).subscribe({
        next: (asesoria) => {
          this.loadingActividad = false;
          this.successMessage = 'Asesoría creada exitosamente';

          // Cerrar overlay después de 2 segundos y recargar
          setTimeout(() => {
            this.closeOverlay();
            this.loadAsesorias();
          }, 2000);
        },
        error: (error) => {
          this.loadingActividad = false;
          console.error('Error al crear asesoría:', error);

          if (error.status === 400) {
            this.errorMessage = 'Datos inválidos. Verifique la información ingresada.';
          } else if (error.status === 403) {
            this.errorMessage = 'No tiene permisos para crear asesorías.';
          } else {
            this.errorMessage = 'Error al crear la asesoría. Intente nuevamente.';
          }
        }
      });
    } else {
      console.log('Formulario inválido:', this.actividadForm.errors);
      this.errorMessage = 'Por favor, complete todos los campos requeridos correctamente.';
    }
  }

  actualizarActividad(): void {
    if (!this.asesoriaEnEdicion) {
      this.errorMessage = 'No hay asesoría seleccionada para editar.';
      return;
    }

    if (this.actividadForm.valid) {
      const formValue = this.actividadForm.value;
      const currentUser = this.authService.getCurrentUser();

      // Preparar datos para el backend - NO incluir cliente ni expediente
      const dto: UpdateAsesoriaDto = {
        titulo: formValue.titulo,
        descripcion: formValue.descripcion || '',
        id_tipo_asesoria: formValue.tipoAsesoria,
        id_estado_asesoria: formValue.estado || 1,
        fecha: formValue.fechaAsesoria ? new Date(formValue.fechaAsesoria).toISOString() : '',
        // IMPORTANTE: NO incluir id_cliente ni id_expediente porque no se pueden modificar en edición
      };

      // Procesar archivos si existen
      console.log('Archivos cargados en el componente:', this.archivosCargados);

      if (this.archivosCargados.length > 0) {
        // Filtrar solo archivos nuevos (sin id) y convertir al formato del backend
        const archivosNuevos = this.archivosCargados
          .filter(archivo => !archivo.id) // Solo archivos nuevos
          .map(archivo => ({
            nombre_archivo: archivo.name,
            url_archivo: `uploads/${archivo.name}`, // URL temporal, en producción se subiría a un servidor
            tipo_mime: archivo.type,
            tamano_bytes: archivo.size
          }));

        console.log('Archivos nuevos a enviar:', archivosNuevos);

        if (archivosNuevos.length > 0) {
          dto.archivos = archivosNuevos;
          console.log('DTO con archivos:', dto);
        }
      }

      this.loadingActividad = true;
      this.errorMessage = '';
      this.successMessage = '';

      // Actualizar asesoría en el backend
      this.asesoriasService.updateAsesoria(this.asesoriaEnEdicion.id, dto).subscribe({
        next: (asesoria) => {
          this.loadingActividad = false;
          this.successMessage = 'Asesoría actualizada exitosamente';

          // Cerrar overlay después de 2 segundos y recargar
          setTimeout(() => {
            this.closeOverlay();
            this.loadAsesorias();
            // Limpiar estado de edición
            this.editandoActividad = false;
            this.asesoriaEnEdicion = null;
          }, 2000);
        },
        error: (error) => {
          this.loadingActividad = false;
          console.error('Error al actualizar asesoría:', error);

          if (error.status === 400) {
            this.errorMessage = 'Datos inválidos. Verifique la información ingresada.';
          } else if (error.status === 403) {
            this.errorMessage = 'No tiene permisos para actualizar asesorías.';
          } else {
            this.errorMessage = 'Error al actualizar la asesoría. Intente nuevamente.';
          }
        }
      });
    } else {
      console.log('Formulario inválido:', this.actividadForm.errors);
      this.errorMessage = 'Por favor, complete todos los campos requeridos correctamente.';
    }
  }

  private openScreenOverlay() {
    const overlayRef = this.cdkOverlay.create({
      positionStrategy: this.cdkOverlay.position().global().centerHorizontally().centerVertically(),
      scrollStrategy: this.cdkOverlay.scrollStrategies.block(),
      hasBackdrop: true,
      backdropClass: 'cdk-overlay-dark-backdrop'
    });

    const templatePortal = new TemplatePortal(this.screenContent, this.viewContainerRef);
    overlayRef.attach(templatePortal);
    this.screenOverlayRef = overlayRef;

    // Cerrar overlay al hacer clic en el backdrop
    overlayRef.backdropClick().subscribe(() => {
      this.closeOverlay();
    });
  }

    public closeOverlay() {
    if (this.screenOverlayRef) {
      this.screenOverlayRef.dispose();
      this.screenOverlayRef = null;
    }
    // Limpiar estado de edición al cerrar el overlay
    this.editandoActividad = false;
    this.asesoriaEnEdicion = null;

    // NO RECREAR LA SUSCRIPCIÓN - DEJARLA DESUSCRITA PARA EVITAR PROBLEMAS
    console.log('Cerrando overlay sin recrear suscripción del cliente');
  }


}
