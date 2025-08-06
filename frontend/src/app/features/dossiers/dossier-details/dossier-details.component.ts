import { Component, OnInit, TemplateRef, ViewChild, ViewContainerRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { IconComponent } from '../../../shared/components/ui/icon/icon.component';
import { BaseButtonComponent } from '../../../shared/components/ui/base-button/base-button.component';
import { LoaderComponent } from '../../../shared/components/ui/loader/loader.component';

import {
	ExpedientesService,
	Expediente,
	TipoAsesoria,
	EstadoAsesoria,
} from '../../../shared/services/expedientes.service';
import { AuthService } from '../../../shared/services/auth.service';
import { ActividadesService, CrearActividadDto, EliminarArchivoDto, EliminarAsesoriaDto, CancelarAsesoriaDto, EliminarActividadDto, ActualizarActividadDto, EjecutarAsesoriaDto } from '../../../shared/services/actividades.service';

import { catchError, finalize } from 'rxjs/operators';
import { of } from 'rxjs';
import { RoleIdBasedDirective } from '../../../shared/directives/role-id-based/role-id-based.directive';
import { Overlay, OverlayConfig } from '@angular/cdk/overlay';
import { TemplatePortal } from '@angular/cdk/portal';
import { BaseOverlayComponent } from "../../../shared/components/core/base-overlay/base-overlay.component";
import { BaseOverlayTriggerDirective } from '../../../shared/directives/base-overlay-trigger/base-overlay-trigger.directive';

/**
 * Interfaz para archivos con propiedades adicionales del backend
 */
interface ArchivoConExtras extends File {
	id?: number;
	url_archivo?: string;
	tamano_bytes?: number;
}

/**
 * DossierDetailsComponent
 *
 * Componente para mostrar los detalles de un expediente específico
 *
 * Este componente maneja la visualización detallada de un expediente,
 * incluyendo información del caso, documentos, historial de acciones,
 * y funcionalidades relacionadas con el expediente.
 *
 * @example
 * ```html
 * <app-dossier-details></app-dossier-details>
 * ```
 */

@Component({
	selector: 'app-dossier-details',
	imports: [
    CommonModule,
    RouterModule,
    ReactiveFormsModule,
    IconComponent,
    BaseButtonComponent,
    LoaderComponent,
    RoleIdBasedDirective,
    BaseOverlayComponent,
	BaseOverlayTriggerDirective
],
	templateUrl: './dossier-details.component.html',
	styleUrl: './dossier-details.component.scss',
})
export class DossierDetailsComponent implements OnInit {
	numeroExpediente: string = '';
	loading = false;
	error = '';
	dossierData: Expediente | null = null;
	inboxSidebarOpen = true; // Controla la visibilidad del sidebar
	accesoDenegado = false;

	// Propiedades para el formulario de crear actividad
	actividadForm!: FormGroup;
	tiposAsesoria: TipoAsesoria[] = [];
	estadosAsesoria: EstadoAsesoria[] = [];
	loadingTiposAsesoria = false;
	loadingEstadosAsesoria = false;
	tipoActividadSeleccionado = '';
	archivosCargados: ArchivoConExtras[] = [];

	// Propiedades para el estado del formulario
	loadingActividad = false;
	errorMessage = '';
	successMessage = '';

	// Propiedades para editar actividad
	editandoActividad = false;
	actividadEnEdicion: any = null;

	// Propiedades para el sistema de tabs
	tabActivo = 'actividades'; // 'actividades', 'asesorias', 'documentos'

	// Propiedades para las actividades
	actividades: any[] = [];
	actividadesFiltradas: any[] = [];
	loadingActividades = false;
	errorActividades = '';
	terminoBusqueda = '';

	// Propiedades para los documentos
	documentos: any[] = [];
	documentosFiltrados: any[] = [];

	// Propiedades para las asesorías
	asesorias: any[] = [];
	asesoriasFiltradas: any[] = [];

	// Propiedades para rastrear el estado de carga de datos
	datosCargados = false;
	busquedaPendiente = '';


	screenOverlayRef: any;
	@ViewChild('screenContent', { static: true }) screenContent!: TemplateRef<any>;

		abrirOverlayCrearActividad() {
		this.openScreenOverlay();
		// Solo cargar si no están ya cargados
		if (this.tiposAsesoria.length === 0) {
			this.cargarTiposAsesoria();
		}
		if (this.estadosAsesoria.length === 0) {
			this.cargarEstadosAsesoria();
		}
		this.limpiarArchivos();

		// Limpiar mensajes anteriores
		this.errorMessage = '';
		this.successMessage = '';
		this.loadingActividad = false;

		// Limpiar el formulario
		this.actividadForm.reset();
		this.tipoActividadSeleccionado = '';
	}

	abrirOverlayEditarActividad(actividad: any) {
		this.editandoActividad = true;
		this.actividadEnEdicion = actividad;
		this.openScreenOverlay();

		// Solo cargar si no están ya cargados
		if (this.tiposAsesoria.length === 0) {
			this.cargarTiposAsesoria();
		}
		if (this.estadosAsesoria.length === 0) {
			this.cargarEstadosAsesoria();
		}
		this.limpiarArchivos();

		// Limpiar mensajes anteriores
		this.errorMessage = '';
		this.successMessage = '';
		this.loadingActividad = false;

		// Cargar datos de la actividad en el formulario
		this.cargarDatosActividadEnFormulario(actividad);
	}

	/**
	 * Limpia la lista de archivos cargados
	 */
	private limpiarArchivos(): void {
		this.archivosCargados = [];
		this.actividadForm.patchValue({
			archivos: [],
		});
	}

	/**
	 * Inicializa el formulario de actividad
	 */
	private initActividadForm(): void {
		this.actividadForm = this.fb.group({
			tipoActividad: ['', Validators.required],
			titulo: ['', Validators.required],
			descripcion: [''],
			// Campos específicos para asesoría
			tipoAsesoria: [''],
			fechaAsesoria: ['', Validators.required], // Agregar validación requerida
			estado: [1], // Estado inicial: Abierto (ID 1)
			// Campo para archivos
			archivos: [[]],
		});

		// Escuchar cambios en el tipo de actividad
		this.actividadForm.get('tipoActividad')?.valueChanges.subscribe(tipo => {
			this.tipoActividadSeleccionado = tipo;
			this.actualizarCamposFormulario();
		});
	}

	/**
	 * Carga los tipos de asesoría desde el backend
	 */
	private cargarTiposAsesoria(): void {
		this.loadingTiposAsesoria = true;
		this.expedientesService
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

	/**
	 * Carga los estados de asesoría desde el backend
	 */
	private cargarEstadosAsesoria(): void {
		this.loadingEstadosAsesoria = true;
		this.expedientesService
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

	/**
	 * Actualiza los campos del formulario según el tipo de actividad seleccionado
	 */
	private actualizarCamposFormulario(): void {
		const tituloControl = this.actividadForm.get('titulo');
		const descripcionControl = this.actividadForm.get('descripcion');
		const tipoAsesoriaControl = this.actividadForm.get('tipoAsesoria');
		const fechaAsesoriaControl = this.actividadForm.get('fechaAsesoria');

		switch (this.tipoActividadSeleccionado) {
			case 'actualizacion':
				// Solo título y descripción
				tituloControl?.setValidators([Validators.required]);
				descripcionControl?.setValidators([]);
				tipoAsesoriaControl?.setValidators([]);
				fechaAsesoriaControl?.setValidators([]);
				break;
			case 'carga_documento':
				// Título, descripción y archivos
				tituloControl?.setValidators([Validators.required]);
				descripcionControl?.setValidators([]);
				tipoAsesoriaControl?.setValidators([]);
				fechaAsesoriaControl?.setValidators([]);
				break;
			case 'asesoria':
				// Título, descripción, tipo de asesoría, fecha y estado
				tituloControl?.setValidators([Validators.required]);
				descripcionControl?.setValidators([]);
				tipoAsesoriaControl?.setValidators([Validators.required]);
				fechaAsesoriaControl?.setValidators([Validators.required]);
				break;
			default:
				// Validación básica
				tituloControl?.setValidators([Validators.required]);
				descripcionControl?.setValidators([]);
				tipoAsesoriaControl?.setValidators([]);
				fechaAsesoriaControl?.setValidators([]);
		}

		// Actualizar validaciones
		tituloControl?.updateValueAndValidity();
		descripcionControl?.updateValueAndValidity();
		tipoAsesoriaControl?.updateValueAndValidity();
		fechaAsesoriaControl?.updateValueAndValidity();
	}

	/**
	 * Verifica si se debe mostrar un campo específico
	 */
	mostrarCampo(campo: string): boolean {
		switch (campo) {
			case 'titulo':
				return true; // Siempre mostrar título (para acciones o asesorias)
			case 'descripcion':
				return true; // Siempre mostrar descripción (para acciones o asesorias)
			case 'tipoAsesoria':
			case 'fechaAsesoria':
			case 'estado':
				return this.tipoActividadSeleccionado === 'asesoria';
			case 'archivos':
				return (
					this.tipoActividadSeleccionado === 'carga_documento' ||
					this.tipoActividadSeleccionado === 'asesoria'
				);
			default:
				return true;
		}
	}

	/**
	 * Verifica si el usuario actual es un cliente
	 */
	esCliente(): boolean {
		const currentUser = this.authService.getCurrentUser();
		return currentUser?.rol_id === 3; // Rol 3 = Cliente
	}

	/**
	 * Obtiene las opciones de tipo de actividad disponibles según el rol del usuario
	 */
	obtenerOpcionesTipoActividad(): { value: string; label: string }[] {
		const opciones = [
			{ value: 'actualizacion', label: 'Actualización' },
			{ value: 'carga_documento', label: 'Carga de Documento' },
			{ value: 'asesoria', label: 'Asesoría' }
		];

		// Si es cliente, solo mostrar actualización y carga de documentos
		if (this.esCliente()) {
			return opciones.filter(opcion => opcion.value !== 'asesoria');
		}

		return opciones;
	}

	/**
	 * Maneja la selección de archivos
	 */
	onFileSelected(event: any): void {
		const files = event.target.files;
		if (files) {
			const archivosArray = Array.from(files) as ArchivoConExtras[];

			// Validar tamaño de archivos (máximo 100MB por archivo)
			const archivosValidos = archivosArray.filter(archivo => {
				const maxSize = 100 * 1024 * 1024; // 100MB en bytes
				if (archivo.size > maxSize) {
					alert(`El archivo "${archivo.name}" excede el tamaño máximo de 100MB`);
					return false;
				}
				return true;
			});

			// Agregar archivos válidos a la lista
			this.archivosCargados = [...this.archivosCargados, ...archivosValidos];

			// Actualizar el formulario
			this.actividadForm.patchValue({
				archivos: this.archivosCargados,
			});

			// Limpiar el input para permitir seleccionar el mismo archivo nuevamente
			event.target.value = '';
		}
	}

	/**
	 * Elimina un archivo de la lista
	 */
	eliminarArchivo(index: number): void {
		this.archivosCargados.splice(index, 1);
		this.actividadForm.patchValue({
			archivos: this.archivosCargados,
		});
	}

	/**
	 * Formatea el tamaño del archivo para mostrar
	 */
	formatearTamanioArchivo(bytes: number): string {
		if (bytes === 0) return '0 Bytes';

		const k = 1024;
		const sizes = ['Bytes', 'KB', 'MB', 'GB'];
		const i = Math.floor(Math.log(bytes) / Math.log(k));

		return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
	}

	/**
	 * Carga los datos de una actividad en el formulario para edición
	 */
	private cargarDatosActividadEnFormulario(actividad: any): void {
		// Determinar el tipo de actividad basado en los datos existentes
		let tipoActividad: string;

		// Si tiene asesoría, automáticamente es tipo "asesoria" (sin importar si tiene archivos)
		if (actividad.asesoria) {
			tipoActividad = 'asesoria';
		} else if (actividad.archivos && actividad.archivos.length > 0) {
			tipoActividad = 'carga_documento';
		} else {
			tipoActividad = 'actualizacion';
		}

		console.log('DEBUG - Actividad recibida:', actividad);
		console.log('DEBUG - Tipo detectado:', tipoActividad);
		console.log('DEBUG - Datos de asesoría:', actividad.asesoria);

		// Establecer el tipo de actividad (sin permitir cambios)
		this.tipoActividadSeleccionado = tipoActividad;
		this.actividadForm.patchValue({
			tipoActividad: tipoActividad
		});

		// Cargar datos específicos según el tipo
		if (tipoActividad === 'asesoria' && actividad.asesoria) {
			// Para asesorías, el título y descripción van en la tabla asesorias
			// El título de la actividad es estático "Se agenda asesoría", no se edita
			console.log('DEBUG - Cargando datos de asesoría:', {
				titulo: actividad.asesoria.titulo,
				descripcion: actividad.asesoria.descripcion
			});

			this.actividadForm.patchValue({
				titulo: actividad.asesoria.titulo, // Título de la asesoría (editable)
				descripcion: actividad.asesoria.descripcion, // Descripción de la asesoría (editable)
				tipoAsesoria: actividad.asesoria.id_tipo_asesoria,
				fechaAsesoria: this.formatearFechaParaInput(actividad.asesoria.fecha),
				estado: actividad.asesoria.id_estado_asesoria
			});
		} else {
			// Para otros tipos (actualizacion, carga_documento), el título y descripción van en acciones_expedientes
			console.log('DEBUG - Cargando datos de actividad normal:', {
				titulo: actividad.titulo,
				descripcion: actividad.descripcion
			});

			this.actividadForm.patchValue({
				titulo: actividad.titulo,
				descripcion: actividad.descripcion
			});
		}

		// No precargar archivos existentes en el formulario de edición
		// Los archivos existentes se mantienen en la base de datos y no se muestran en el formulario
		this.archivosCargados = [];

		// Actualizar validaciones del formulario
		this.actualizarCamposFormulario();
	}

	/**
	 * Formatea una fecha para el input datetime-local
	 */
	private formatearFechaParaInput(fecha: Date): string {
		const fechaObj = new Date(fecha);
		const year = fechaObj.getFullYear();
		const month = String(fechaObj.getMonth() + 1).padStart(2, '0');
		const day = String(fechaObj.getDate()).padStart(2, '0');
		const hours = String(fechaObj.getHours()).padStart(2, '0');
		const minutes = String(fechaObj.getMinutes()).padStart(2, '0');

		return `${year}-${month}-${day}T${hours}:${minutes}`;
	}

	constructor(
		private route: ActivatedRoute,
		private router: Router,
		private expedientesService: ExpedientesService,
		private authService: AuthService,
		private actividadesService: ActividadesService,
		private fb: FormBuilder,
		private cdkOverlay: Overlay,
		private viewContainerRef: ViewContainerRef
	) {}

	ngOnInit(): void {
		this.loadDossierDetails();
		this.initActividadForm();
		// Cargar tipos y estados de asesoría al inicio para que estén disponibles
		this.cargarTiposAsesoria();
		this.cargarEstadosAsesoria();

		// Leer query parameters para establecer el valor de búsqueda y tab activo
		this.route.queryParams.subscribe(params => {
			// Establecer tab activo si se proporciona
			if (params['tab'] && ['actividades', 'documentos', 'asesorias'].includes(params['tab'])) {
				this.tabActivo = params['tab'];
			}

			// Establecer término de búsqueda si se proporciona
			if (params['search']) {
				this.terminoBusqueda = params['search'];
				// Guardar la búsqueda pendiente para ejecutarla cuando los datos estén cargados
				this.busquedaPendiente = params['search'];
			}
		});
	}

	private loadDossierDetails(): void {
		this.route.params.subscribe(params => {
			this.numeroExpediente = params['numero'];
			if (this.numeroExpediente) {
				this.cargarDetallesExpediente();
			} else {
				this.error = 'Número de expediente no válido';
			}
		});
	}

	cargarDetallesExpediente(): void {
		this.loading = true;
		this.error = '';
		this.accesoDenegado = false;

		const expedienteId = parseInt(this.numeroExpediente);
		if (isNaN(expedienteId)) {
			this.error = 'Número de expediente inválido';
			this.loading = false;
			return;
		}

		this.expedientesService
			.getExpedienteById(expedienteId)
			.pipe(
				catchError(error => {
					console.error('Error cargando detalles del expediente:', error);
					if (error.status === 403) {
						this.accesoDenegado = true;
						this.error = 'No tienes permisos para ver este expediente';
					} else if (error.status === 404) {
						this.error = 'Expediente no encontrado';
					} else {
						this.error =
							'Error al cargar los detalles del expediente. Por favor, inténtalo de nuevo.';
					}
					return of(null);
				}),
				finalize(() => {
					this.loading = false;
				})
			)
					.subscribe((expediente: Expediente | null) => {
			if (expediente) {
				// Verificar permisos de acceso
				if (this.tieneAccesoAlExpediente(expediente)) {
					this.dossierData = expediente;
					// Cargar actividades después de cargar el expediente
					this.cargarActividades();
				} else {
					this.accesoDenegado = true;
					this.error = 'No tienes permisos para ver este expediente';
				}
			}
		});
	}

	/**
	 * Carga las actividades del expediente
	 */
	cargarActividades(): void {
		if (!this.dossierData) return;

		this.loadingActividades = true;
		this.errorActividades = '';

		this.actividadesService
			.obtenerActividadesPorExpediente(this.dossierData.id)
			.pipe(
				catchError(error => {
					console.error('Error cargando actividades:', error);
					this.errorActividades = 'Error al cargar las actividades del expediente';
					return of([]);
				}),
				finalize(() => {
					this.loadingActividades = false;
				})
			)
					.subscribe((actividades) => {
			this.actividades = actividades;
			this.actividadesFiltradas = actividades;
			this.procesarDocumentos();
			this.procesarAsesorias();

			// Marcar que los datos están cargados
			this.datosCargados = true;

			// Ejecutar búsqueda pendiente si existe
			if (this.busquedaPendiente) {
				this.ejecutarBusqueda(this.busquedaPendiente);
				this.busquedaPendiente = ''; // Limpiar búsqueda pendiente
			}
		});
	}

	/**
	 * Procesa y agrupa todos los documentos de las actividades por fecha y hora
	 */
	procesarDocumentos(): void {
		const todosLosDocumentos: any[] = [];

		// Recopilar todos los documentos de todas las actividades
		this.actividades.forEach(actividad => {
			if (actividad.archivos && actividad.archivos.length > 0) {
				actividad.archivos.forEach((archivo: any) => {
					todosLosDocumentos.push({
						...archivo,
						actividad_id: actividad.id,
						actividad_titulo: actividad.titulo,
						actividad_fecha: actividad.fecha_creacion,
						creador: actividad.creador
					});
				});
			}
		});

		// Ordenar documentos por fecha (más reciente primero)
		this.documentos = todosLosDocumentos.sort((a, b) =>
			new Date(b.actividad_fecha).getTime() - new Date(a.actividad_fecha).getTime()
		);

		// Inicializar documentos filtrados con todos los documentos
		this.documentosFiltrados = [...this.documentos];
	}

	/**
	 * Procesa y agrupa todas las asesorías de las actividades
	 */
	procesarAsesorias(): void {
		const todasLasAsesorias: any[] = [];

		// Recopilar todas las asesorías de todas las actividades
		this.actividades.forEach(actividad => {
			if (actividad.asesoria) {
				// Buscar el estado de la asesoría para obtener el color
				const estadoAsesoria = this.estadosAsesoria.find(estado => estado.id === actividad.asesoria.id_estado_asesoria);

				todasLasAsesorias.push({
					...actividad.asesoria,
					actividad_id: actividad.id,
					actividad_titulo: actividad.titulo,
					actividad_fecha: actividad.fecha_creacion,
					creador: actividad.creador,
					estado_color: estadoAsesoria?.color || '#6b7280' // Usar el color del estado o un color por defecto
				});
			}
		});

		// Ordenar asesorías por fecha (más reciente primero)
		this.asesorias = todasLasAsesorias.sort((a, b) =>
			new Date(b.fecha).getTime() - new Date(a.fecha).getTime()
		);

		// Inicializar asesorías filtradas con todas las asesorías
		this.asesoriasFiltradas = [...this.asesorias];
	}

	/**
	 * Obtiene el nombre del usuario que creó la actividad
	 */
	obtenerNombreUsuario(actividad: any): string {
		if (actividad.creador) {
			return `${actividad.creador.nombres} ${actividad.creador.apellidos}`;
		}
		return `Usuario ${actividad.creado_por}`;
	}

	/**
	 * Obtiene el email del usuario que creó la actividad
	 */
	obtenerEmailUsuario(actividad: any): string {
		if (actividad.creador) {
			return actividad.creador.email;
		}
		return `usuario${actividad.creado_por}@ejemplo.com`;
	}

	/**
	 * Formatea la fecha de creación de la actividad
	 */
	formatearFechaActividad(fecha: Date): string {
		const fechaObj = new Date(fecha);
		return fechaObj.toLocaleDateString('es-ES', {
			day: '2-digit',
			month: '2-digit',
			year: 'numeric',
			hour: '2-digit',
			minute: '2-digit'
		});
	}

	/**
	 * Obtiene el estado de la asesoría
	 */
	obtenerEstadoAsesoria(estadoId: number): string {
		const estado = this.estadosAsesoria.find(e => e.id === estadoId);
		return estado ? estado.nombre : 'Desconocido';
	}

	/**
	 * Obtiene el tipo de asesoría
	 */
	obtenerTipoAsesoria(tipoId: number): string {
		const tipo = this.tiposAsesoria.find(t => t.id === tipoId);
		return tipo ? tipo.nombre : 'Desconocido';
	}

	/**
	 * Formatea la fecha de la asesoría
	 */
	formatearFechaAsesoria(fecha: Date): string {
		const fechaObj = new Date(fecha);
		return fechaObj.toLocaleDateString('es-ES', {
			day: '2-digit',
			month: '2-digit',
			year: 'numeric',
			hour: '2-digit',
			minute: '2-digit'
		});
	}



	/**
	 * Verifica si el usuario actual tiene acceso al expediente
	 */
	tieneAccesoAlExpediente(expediente: Expediente): boolean {
		const currentUser = this.authService.getCurrentUser();
		if (!currentUser) return false;

		// Administradores pueden ver todos los expedientes
		if (currentUser.rol_id === 1) {
			return true;
		}

		// Abogados pueden ver todos los expedientes
		if (currentUser.rol_id === 2) {
			return true;
		}

		// Clientes solo pueden ver sus propios expedientes
		if (currentUser.rol_id === 3) {
			return expediente.cliente_id === currentUser.id;
		}

		return false;
	}

	volverALista(): void {
		this.router.navigate(['/dossiers']);
	}

	editarExpediente(): void {
		if (this.dossierData) {
			// TODO: Implementar navegación a edición cuando se implemente
			console.log('Editar expediente:', this.dossierData.id);
		}
	}

	eliminarExpediente(): void {
		if (!this.dossierData) return;

		if (
			confirm(
				`¿Estás seguro de que deseas eliminar el expediente "${this.dossierData.titulo}"?`
			)
		) {
			this.loading = true;
			this.expedientesService
				.deleteExpediente(this.dossierData.id)
				.pipe(
					catchError(error => {
						console.error('Error eliminando expediente:', error);
						this.error =
							'Error al eliminar el expediente. Por favor, inténtalo de nuevo.';
						return of(null);
					}),
					finalize(() => {
						this.loading = false;
					})
				)
				.subscribe(response => {
					if (response?.success) {
						this.router.navigate(['/dossiers']);
					}
				});
		}
	}

	/**
	 * Verifica si el usuario puede editar el expediente
	 */
	puedeEditarExpediente(): boolean {
		if (!this.dossierData) return false;

		const currentUser = this.authService.getCurrentUser();
		if (!currentUser) return false;

		// Administradores pueden editar cualquier expediente
		if (currentUser.rol_id === 1) {
			return true;
		}

		// Abogados pueden editar expedientes que ellos crearon o que les fueron asignados
		if (currentUser.rol_id === 2) {
			return this.dossierData.creado_por === currentUser.id;
		}

		// Clientes no pueden editar expedientes
		return false;
	}

	/**
	 * Verifica si el usuario puede eliminar el expediente
	 */
	puedeEliminarExpediente(): boolean {
		if (!this.dossierData) return false;

		const currentUser = this.authService.getCurrentUser();
		if (!currentUser) return false;

		// Administradores pueden eliminar cualquier expediente
		if (currentUser.rol_id === 1) {
			return true;
		}

		// Abogados pueden eliminar expedientes que ellos crearon
		if (currentUser.rol_id === 2) {
			return this.dossierData.creado_por === currentUser.id;
		}

		// Clientes no pueden eliminar expedientes
		return false;
	}

	// Métodos para asesorías (placeholder)
	verDetallesAsesoria(): void {
		console.log('Ver detalles de asesoría');
	}

	editarAsesoria(asesoria: any): void {
		// Buscar la actividad asociada a esta asesoría
		const actividadAsociada = this.actividades.find(actividad =>
			actividad.asesoria && actividad.asesoria.id === asesoria.id
		);

		if (actividadAsociada) {
			// Usar el mismo método que se usa para editar actividad
			this.abrirOverlayEditarActividad(actividadAsociada);
		} else {
			console.error('No se encontró la actividad asociada a la asesoría');
		}
	}



	cancelarAsesoria(): void {
		console.log('Cancelar asesoría');
	}

	eliminarAsesoria(asesoria?: any): void {
		if (!asesoria) {
			console.log('Eliminar asesoría');
			return;
		}

		// Buscar la actividad asociada a esta asesoría
		const actividadAsociada = this.actividades.find(actividad =>
			actividad.asesoria && actividad.asesoria.id === asesoria.id
		);

		if (actividadAsociada) {
			// Usar el mismo método que se usa para eliminar asesoría en actividades
			this.eliminarAsesoriaActividad(
				actividadAsociada.id,
				asesoria.id,
				asesoria.titulo || 'Asesoría'
			);
		} else {
			console.error('No se encontró la actividad asociada a la asesoría');
		}
	}

	// Método para alternar el estado del sidebar
	toggleSidebar(): void {
		this.inboxSidebarOpen = !this.inboxSidebarOpen;
	}

	/**
	 * Formatea la fecha para mostrar
	 */
	formatearFecha(fecha: string): string {
		if (!fecha) return '';
		const date = new Date(fecha);
		return date.toLocaleDateString('es-ES', {
			year: 'numeric',
			month: 'long',
			day: 'numeric',
		});
	}

	/**
	 * Obtiene el estilo del badge del estado (igual que en la tabla)
	 */
	getEstadoBadgeStyle(estadoColor?: string): any {
		const color = this.getEstadoColor(estadoColor || '');
		return {
			'background-color': `${color}20`,
			color: color,
			border: `1px solid ${color}40`,
		};
	}

	/**
	 * Obtiene el color del estado (igual que en la tabla)
	 */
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

	/**
	 * Obtiene el color del icono del estado (igual que en la tabla)
	 */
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

	onImageError(event: Event): void {
		const img = event.target as HTMLImageElement;
		img.src = 'assets/img/placeholders/profile-placeholder.png';
	}

	/**
	 * Maneja la creación de una nueva actividad
	 */
	crearActividad(): void {
		if (this.actividadForm.valid && this.dossierData) {
			// Validación adicional para asesoría
			if (this.actividadForm.get('tipoActividad')?.value === 'asesoria') {
				const fechaAsesoria = this.actividadForm.get('fechaAsesoria')?.value;
				if (!fechaAsesoria) {
					this.errorMessage = 'La fecha de la asesoría es obligatoria.';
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
			}

			this.loadingActividad = true;
			this.errorMessage = '';
			this.successMessage = '';

			const formValue = this.actividadForm.value;

			// Preparar datos para el backend
			const dto: CrearActividadDto = {
				id_expediente: this.dossierData.id,
				tipo_actividad: formValue.tipoActividad,
				creado_por: this.authService.getCurrentUser()?.id || 0
			};

			// Agregar campos según el tipo de actividad
			if (formValue.tipoActividad === 'actualizacion' || formValue.tipoActividad === 'carga_documento') {
				dto.titulo = formValue.titulo;
				dto.descripcion = formValue.descripcion;
			}

			// Campos específicos para asesoría
			if (formValue.tipoActividad === 'asesoria') {
				dto.tipo_asesoria = formValue.tipoAsesoria;
				dto.fecha_asesoria = formValue.fechaAsesoria;
				dto.estado_asesoria = formValue.estado;
				dto.titulo_asesoria = formValue.titulo; // Título para la tabla asesorias
				dto.descripcion_asesoria = formValue.descripcion; // Descripción para la tabla asesorias
			}

			// Procesar archivos si existen
			if (this.archivosCargados.length > 0) {
				dto.archivos = this.archivosCargados.map(archivo => ({
					nombre_archivo: archivo.name,
					url_archivo: `uploads/${archivo.name}`, // URL temporal, en producción se subiría a un servidor
					tipo_mime: archivo.type,
					tamano_bytes: archivo.size
				}));
			}

			// Crear actividad en el backend
			this.actividadesService.crearActividad(dto).subscribe({
				next: (actividad) => {
					this.loadingActividad = false;

					// Determinar el tipo de actividad para el mensaje
					let tipoActividad = '';
					switch (formValue.tipoActividad) {
						case 'actualizacion':
							tipoActividad = 'Actualización';
							break;
						case 'carga_documento':
							tipoActividad = 'Carga de Documento';
							break;
						case 'asesoria':
							tipoActividad = 'Asesoría';
							break;
						default:
							tipoActividad = 'Actividad';
					}

					this.successMessage = `${tipoActividad} creada exitosamente`;

					// Cerrar overlay después de 2 segundos
					setTimeout(() => {
						this.closeOverlay();
						// Recargar actividades del expediente
						this.cargarActividades();
					}, 2000);
				},
				error: (error) => {
					this.loadingActividad = false;
					console.error('Error al crear actividad:', error);

					if (error.status === 400) {
						this.errorMessage = 'Datos inválidos. Verifique la información ingresada.';
					} else if (error.status === 403) {
						this.errorMessage = 'No tiene permisos para crear actividades en este expediente.';
					} else {
						this.errorMessage = 'Error al crear la actividad. Intente nuevamente.';
					}
				}
			});
		} else {
			console.log('Formulario inválido:', this.actividadForm.errors);
			// Mostrar mensaje de error más específico
			if (!this.actividadForm.valid) {
				this.errorMessage = 'Por favor, complete todos los campos requeridos correctamente.';
			}
		}
	}

	/**
	 * Maneja la actualización de una actividad existente
	 */
	actualizarActividad(): void {
		if (this.actividadForm.valid && this.dossierData && this.actividadEnEdicion) {
			// Validación adicional para asesoría
			if (this.actividadForm.get('tipoActividad')?.value === 'asesoria') {
				const fechaAsesoria = this.actividadForm.get('fechaAsesoria')?.value;
				if (!fechaAsesoria) {
					this.errorMessage = 'La fecha de la asesoría es obligatoria.';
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
			}

			this.loadingActividad = true;
			this.errorMessage = '';
			this.successMessage = '';

			const formValue = this.actividadForm.value;

			// Preparar datos para el backend
			const dto: ActualizarActividadDto = {
				id_actividad: this.actividadEnEdicion.id,
				id_expediente: this.dossierData.id,
				tipo_actividad: formValue.tipoActividad,
				creado_por: this.authService.getCurrentUser()?.id || 0
			};

			// Agregar campos según el tipo de actividad
			if (formValue.tipoActividad === 'actualizacion' || formValue.tipoActividad === 'carga_documento') {
				dto.titulo = formValue.titulo;
				dto.descripcion = formValue.descripcion;
			}

			// Campos específicos para asesoría
			if (formValue.tipoActividad === 'asesoria') {
				dto.tipo_asesoria = formValue.tipoAsesoria;
				dto.fecha_asesoria = formValue.fechaAsesoria;
				dto.estado_asesoria = formValue.estado;
				dto.titulo_asesoria = formValue.titulo;
				dto.descripcion_asesoria = formValue.descripcion;
			}

			// Procesar archivos nuevos si existen
			const archivosNuevos = this.archivosCargados.filter(archivo => !archivo.id);
			if (archivosNuevos.length > 0) {
				dto.archivos = archivosNuevos.map(archivo => ({
					nombre_archivo: archivo.name,
					url_archivo: `uploads/${archivo.name}`,
					tipo_mime: archivo.type,
					tamano_bytes: archivo.size
				}));
			}

			// Actualizar actividad en el backend
			this.actividadesService.actualizarActividad(dto).subscribe({
				next: (actividad) => {
					this.loadingActividad = false;

					// Determinar el tipo de actividad para el mensaje
					let tipoActividad = '';
					switch (formValue.tipoActividad) {
						case 'actualizacion':
							tipoActividad = 'Actualización';
							break;
						case 'carga_documento':
							tipoActividad = 'Carga de Documento';
							break;
						case 'asesoria':
							tipoActividad = 'Asesoría';
							break;
						default:
							tipoActividad = 'Actividad';
					}

					this.successMessage = `${tipoActividad} actualizada exitosamente`;

					// Cerrar overlay después de 2 segundos
					setTimeout(() => {
						this.closeOverlay();
						// Recargar actividades del expediente
						this.cargarActividades();
					}, 2000);
				},
				error: (error) => {
					this.loadingActividad = false;
					console.error('Error al actualizar actividad:', error);

					if (error.status === 400) {
						this.errorMessage = 'Datos inválidos. Verifique la información ingresada.';
					} else if (error.status === 403) {
						this.errorMessage = 'No tiene permisos para actualizar actividades en este expediente.';
					} else if (error.status === 404) {
						this.errorMessage = 'La actividad no fue encontrada.';
					} else {
						this.errorMessage = 'Error al actualizar la actividad. Intente nuevamente.';
					}
				}
			});
		} else {
			console.log('Formulario inválido:', this.actividadForm.errors);
			if (!this.actividadForm.valid) {
				this.errorMessage = 'Por favor, complete todos los campos requeridos correctamente.';
			}
		}
	}

	private openScreenOverlay() {
		const overlayConfig = new OverlayConfig({
			hasBackdrop: true,
			backdropClass: 'cdk-overlay-dark-backdrop',
			positionStrategy: this.cdkOverlay.position()
				.global()
				.centerHorizontally()
				.centerVertically(),
		});

		this.screenOverlayRef = this.cdkOverlay.create(overlayConfig);

		// Crear template portal con el contenido
		const templateRef = this.screenContent;
		if (templateRef) {
			const portal = new TemplatePortal(templateRef, this.viewContainerRef);
			this.screenOverlayRef.attach(portal);
		}

		// Cerrar al hacer click en backdrop
		this.screenOverlayRef.backdropClick().subscribe(() => {
			this.closeOverlay();
		});

		// Cerrar con la tecla Escape
		this.screenOverlayRef.keydownEvents().subscribe((event: KeyboardEvent) => {
			if (event.key === 'Escape') {
				this.closeOverlay();
			}
		});
	}

	public closeOverlay() {
		if (this.screenOverlayRef) {
			this.screenOverlayRef.dispose();
			this.screenOverlayRef = undefined;
		}

		// Resetear estado de edición
		this.editandoActividad = false;
		this.actividadEnEdicion = null;
	}

	/**
	 * Cambia el tab activo
	 */
	cambiarTab(tab: string): void {
		this.tabActivo = tab;

		// Si hay un término de búsqueda activo, ejecutar la búsqueda en el nuevo tab
		if (this.terminoBusqueda.trim()) {
			this.ejecutarBusqueda(this.terminoBusqueda);
		} else {
			// Si no hay término de búsqueda, restablecer los filtros según el tab activo
			switch (tab) {
				case 'actividades':
					this.actividadesFiltradas = [...this.actividades];
					break;
				case 'documentos':
					this.documentosFiltrados = [...this.documentos];
					break;
				case 'asesorias':
					this.asesoriasFiltradas = [...this.asesorias];
					break;
			}
		}

		// Actualizar query parameters
		this.actualizarQueryParams();
	}

	/**
	 * Verifica si un tab está activo
	 */
	esTabActivo(tab: string): boolean {
		return this.tabActivo === tab;
	}

	/**
	 * Establece el valor de búsqueda desde query parameters
	 */
	public establecerBusqueda(termino: string): void {
		this.terminoBusqueda = termino;
		this.ejecutarBusqueda(termino);
	}

	/**
	 * Actualiza los query parameters para mantener la URL sincronizada
	 */
	private actualizarQueryParams(): void {
		const queryParams: any = {};

		// Agregar tab activo siempre, incluyendo 'actividades'
		queryParams.tab = this.tabActivo;

		// Agregar término de búsqueda si existe
		if (this.terminoBusqueda.trim()) {
			queryParams.search = this.terminoBusqueda;
		}

		// Actualizar la URL sin recargar la página
		this.router.navigate([], {
			relativeTo: this.route,
			queryParams: queryParams,
			queryParamsHandling: 'merge',
			replaceUrl: true
		});
	}

	/**
	 * Filtra las actividades según el término de búsqueda
	 */
	filtrarActividades(termino: string): void {
		this.terminoBusqueda = termino;

		if (!termino.trim()) {
			this.actividadesFiltradas = this.actividades;
			return;
		}

				const terminoLower = termino.toLowerCase();
		this.actividadesFiltradas = this.actividades.filter(actividad => {
			// Buscar en título
			if (actividad.titulo?.toLowerCase().includes(terminoLower)) return true;

			// Buscar en descripción
			if (actividad.descripcion?.toLowerCase().includes(terminoLower)) return true;

			// Buscar en nombre del creador
			if (actividad.creador?.nombres?.toLowerCase().includes(terminoLower)) return true;
			if (actividad.creador?.apellidos?.toLowerCase().includes(terminoLower)) return true;
			if (actividad.creador?.email?.toLowerCase().includes(terminoLower)) return true;

			// Buscar en fecha de creación de la actividad
			if (this.formatearFechaActividad(actividad.fecha_creacion).toLowerCase().includes(terminoLower)) return true;

			// Buscar en datos de asesoría
			if (actividad.asesoria?.titulo?.toLowerCase().includes(terminoLower)) return true;
			if (actividad.asesoria?.descripcion?.toLowerCase().includes(terminoLower)) return true;

			// Buscar en estado de la asesoría
			if (actividad.asesoria && this.obtenerEstadoAsesoria(actividad.asesoria.id_estado_asesoria).toLowerCase().includes(terminoLower)) return true;

			// Buscar en tipo de asesoría
			if (actividad.asesoria && this.obtenerTipoAsesoria(actividad.asesoria.id_tipo_asesoria).toLowerCase().includes(terminoLower)) return true;

			// Buscar en fecha de la asesoría
			if (actividad.asesoria && this.formatearFechaAsesoria(actividad.asesoria.fecha).toLowerCase().includes(terminoLower)) return true;

			// Buscar en archivos (nombre y tamaño)
			if (actividad.archivos?.some((archivo: any) => {
				if (archivo.nombre_archivo?.toLowerCase().includes(terminoLower)) return true;
				if (this.formatearTamanioArchivo(archivo.tamano_bytes).toLowerCase().includes(terminoLower)) return true;
				return false;
			})) return true;

			return false;
		});
	}

	/**
	 * Filtra los documentos según el término de búsqueda
	 */
	filtrarDocumentos(termino: string): void {
		if (!termino.trim()) {
			this.documentosFiltrados = this.documentos;
			return;
		}

		const terminoLower = termino.toLowerCase();
		this.documentosFiltrados = this.documentos.filter(documento => {
			// Buscar en nombre del archivo
			if (documento.nombre_archivo?.toLowerCase().includes(terminoLower)) return true;

			// Buscar en tipo MIME
			if (documento.tipo_mime?.toLowerCase().includes(terminoLower)) return true;

			// Buscar en tamaño del archivo
			if (this.formatearTamanioArchivo(documento.tamano_bytes).toLowerCase().includes(terminoLower)) return true;

			// Buscar en nombre del creador
			if (documento.creador?.nombres?.toLowerCase().includes(terminoLower)) return true;
			if (documento.creador?.apellidos?.toLowerCase().includes(terminoLower)) return true;
			if (documento.creador?.email?.toLowerCase().includes(terminoLower)) return true;

			// Buscar en fecha de la actividad
			if (this.formatearFechaActividad(documento.actividad_fecha).toLowerCase().includes(terminoLower)) return true;

			// Buscar en título de la actividad
			if (documento.actividad_titulo?.toLowerCase().includes(terminoLower)) return true;

			return false;
		});
	}

	/**
	 * Filtra las asesorías según el término de búsqueda
	 */
	filtrarAsesorias(termino: string): void {
		if (!termino.trim()) {
			this.asesoriasFiltradas = this.asesorias;
			return;
		}

		const terminoLower = termino.toLowerCase();
		this.asesoriasFiltradas = this.asesorias.filter(asesoria => {
			// Buscar en título de la asesoría
			if (asesoria.titulo?.toLowerCase().includes(terminoLower)) return true;

			// Buscar en descripción de la asesoría
			if (asesoria.descripcion?.toLowerCase().includes(terminoLower)) return true;

			// Buscar en tipo de asesoría
			if (this.obtenerTipoAsesoria(asesoria.id_tipo_asesoria).toLowerCase().includes(terminoLower)) return true;

			// Buscar en estado de la asesoría
			if (this.obtenerEstadoAsesoria(asesoria.id_estado_asesoria).toLowerCase().includes(terminoLower)) return true;

			// Buscar en fecha de la asesoría
			if (this.formatearFechaAsesoria(asesoria.fecha).toLowerCase().includes(terminoLower)) return true;

			// Buscar en nombre del creador
			if (asesoria.creador?.nombres?.toLowerCase().includes(terminoLower)) return true;
			if (asesoria.creador?.apellidos?.toLowerCase().includes(terminoLower)) return true;
			if (asesoria.creador?.email?.toLowerCase().includes(terminoLower)) return true;

			// Buscar en título de la actividad relacionada
			if (asesoria.actividad_titulo?.toLowerCase().includes(terminoLower)) return true;

			return false;
		});
	}

	/**
	 * Resalta el texto que coincide con el término de búsqueda de documentos
	 */
	resaltarTextoDocumentos(texto: string): string {
		if (!this.terminoBusqueda.trim() || !texto) {
			return texto;
		}

		const termino = this.terminoBusqueda.toLowerCase();
		const textoLower = texto.toLowerCase();
		const index = textoLower.indexOf(termino);

		if (index === -1) {
			return texto;
		}

		const parteAntes = texto.substring(0, index);
		const parteCoincidente = texto.substring(index, index + this.terminoBusqueda.length);
		const parteDespues = texto.substring(index + this.terminoBusqueda.length);

		return `${parteAntes}<mark class="bg-yellow-200 dark:bg-yellow-800/50 px-0.5 rounded">${parteCoincidente}</mark>${parteDespues}`;
	}

	/**
	 * Resalta el texto que coincide con el término de búsqueda de asesorías
	 */
	resaltarTextoAsesorias(texto: string): string {
		if (!this.terminoBusqueda.trim() || !texto) {
			return texto;
		}

		const termino = this.terminoBusqueda.toLowerCase();
		const textoLower = texto.toLowerCase();
		const index = textoLower.indexOf(termino);

		if (index === -1) {
			return texto;
		}

		const parteAntes = texto.substring(0, index);
		const parteCoincidente = texto.substring(index, index + this.terminoBusqueda.length);
		const parteDespues = texto.substring(index + this.terminoBusqueda.length);

		return `${parteAntes}<mark class="bg-yellow-200 dark:bg-yellow-800/50 px-0.5 rounded">${parteCoincidente}</mark>${parteDespues}`;
	}

	/**
	 * Obtiene el placeholder del campo de búsqueda según el tab activo
	 */
	getPlaceholderBusqueda(): string {
		switch (this.tabActivo) {
			case 'actividades':
				return 'Buscar en actividades...';
			case 'asesorias':
				return 'Buscar en asesorías...';
			case 'documentos':
				return 'Buscar en documentos...';
			default:
				return 'Buscar...';
		}
	}

	/**
	 * Resalta el texto que coincide con el término de búsqueda
	 */
	resaltarTexto(texto: string): string {
		if (!this.terminoBusqueda.trim() || !texto) {
			return texto;
		}

		const termino = this.terminoBusqueda.toLowerCase();
		const textoLower = texto.toLowerCase();
		const index = textoLower.indexOf(termino);

		if (index === -1) {
			return texto;
		}

		const parteAntes = texto.substring(0, index);
		const parteCoincidente = texto.substring(index, index + this.terminoBusqueda.length);
		const parteDespues = texto.substring(index + this.terminoBusqueda.length);

		return `${parteAntes}<mark class="bg-yellow-200 dark:bg-yellow-800/50 px-0.5 rounded">${parteCoincidente}</mark>${parteDespues}`;
	}

	/**
	 * Maneja el evento de búsqueda
	 */
	onBuscar(event: any): void {
		const termino = event.target.value;
		this.terminoBusqueda = termino;
		this.ejecutarBusqueda(termino);
		// Actualizar query parameters
		this.actualizarQueryParams();
	}

	/**
	 * Ejecuta la búsqueda según el tab activo
	 */
	private ejecutarBusqueda(termino: string): void {
		// Verificar que los datos estén cargados antes de ejecutar la búsqueda
		if (!this.datosCargados) {
			// Si los datos no están cargados, guardar la búsqueda pendiente
			this.busquedaPendiente = termino;
			return;
		}

		switch (this.tabActivo) {
			case 'actividades':
				this.filtrarActividades(termino);
				break;
			case 'documentos':
				this.filtrarDocumentos(termino);
				break;
			case 'asesorias':
				this.filtrarAsesorias(termino);
				break;
		}
	}

		/**
	 * Elimina un archivo de una actividad
	 */
	eliminarArchivoActividad(actividadId: number, archivoId: number, nombreArchivo: string): void {
		if (confirm(`¿Estás seguro de que deseas eliminar el archivo "${nombreArchivo}"?`)) {
			const dto: EliminarArchivoDto = {
				id_archivo: archivoId,
				id_actividad: actividadId
			};

			this.actividadesService.eliminarArchivo(dto).subscribe({
				next: (response) => {
					console.log('Archivo eliminado exitosamente:', response);
					// Actualizar la UI localmente
					const actividad = this.actividades.find(a => a.id === actividadId);
					if (actividad && actividad.archivos) {
						actividad.archivos = actividad.archivos.filter((a: any) => a.id !== archivoId);
						// Actualizar también las actividades filtradas
						this.actividadesFiltradas = [...this.actividadesFiltradas];
					}
					// Actualizar las listas de documentos para el tab de documentos
					this.documentos = this.documentos.filter(documento => documento.id !== archivoId);
					this.documentosFiltrados = this.documentosFiltrados.filter(documento => documento.id !== archivoId);
				},
				error: (error) => {
					console.error('Error eliminando archivo:', error);
					alert('Error al eliminar el archivo. Por favor, inténtalo de nuevo.');
				}
			});
		}
	}

		/**
	 * Elimina una asesoría
	 */
	eliminarAsesoriaActividad(actividadId: number, asesoriaId: number, tituloAsesoria: string): void {
		if (confirm(`¿Estás seguro de que deseas eliminar la asesoría "${tituloAsesoria}"?`)) {
			const dto: EliminarAsesoriaDto = {
				id_asesoria: asesoriaId,
				id_actividad: actividadId
			};

			this.actividadesService.eliminarAsesoria(dto).subscribe({
				next: (response) => {
					console.log('Asesoría eliminada exitosamente:', response);
					// Actualizar la UI localmente
					const actividad = this.actividades.find(a => a.id === actividadId);
					if (actividad) {
						actividad.asesoria = null;
						// Actualizar también las actividades filtradas
						this.actividadesFiltradas = [...this.actividadesFiltradas];
					}

					// Actualizar las listas de asesorías para el tab de asesorías
					this.asesorias = this.asesorias.filter(asesoria => asesoria.id !== asesoriaId);
					this.asesoriasFiltradas = this.asesoriasFiltradas.filter(asesoria => asesoria.id !== asesoriaId);
				},
				error: (error) => {
					console.error('Error eliminando asesoría:', error);
					alert('Error al eliminar la asesoría. Por favor, inténtalo de nuevo.');
				}
			});
		}
	}

		/**
	 * Cancela una asesoría (cambia estado a "Cerrado")
	 */
	cancelarAsesoriaActividad(actividadId: number, asesoriaId: number, tituloAsesoria: string): void {
		if (confirm(`¿Estás seguro de que deseas cancelar la asesoría "${tituloAsesoria}"?`)) {
			const dto: CancelarAsesoriaDto = {
				id_asesoria: asesoriaId,
				id_actividad: actividadId
			};

			this.actividadesService.cancelarAsesoria(dto).subscribe({
				next: (response) => {
					console.log('Asesoría cancelada exitosamente:', response);
					// Actualizar la UI localmente
					const actividad = this.actividades.find(a => a.id === actividadId);
					if (actividad && actividad.asesoria) {
						actividad.asesoria.id_estado_asesoria = 4; // Estado "Cerrado"
						// Actualizar también las actividades filtradas
						this.actividadesFiltradas = [...this.actividadesFiltradas];
					}

					// Actualizar las listas de asesorías para el tab de asesorías
					const asesoria = this.asesorias.find(a => a.id === asesoriaId);
					if (asesoria) {
						asesoria.id_estado_asesoria = 4; // Estado "Cerrado"
						this.asesorias = [...this.asesorias];
					}

					const asesoriaFiltrada = this.asesoriasFiltradas.find(a => a.id === asesoriaId);
					if (asesoriaFiltrada) {
						asesoriaFiltrada.id_estado_asesoria = 4; // Estado "Cerrado"
						this.asesoriasFiltradas = [...this.asesoriasFiltradas];
					}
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
	ejecutarAsesoriaActividad(actividadId: number, asesoriaId: number, tituloAsesoria: string): void {
		if (confirm(`¿Estás seguro de que deseas marcar como ejecutada la asesoría "${tituloAsesoria}"?`)) {
			const dto: EjecutarAsesoriaDto = {
				id_asesoria: asesoriaId,
				id_actividad: actividadId
			};

			this.actividadesService.ejecutarAsesoria(dto).subscribe({
				next: (response) => {
					console.log('Asesoría ejecutada exitosamente:', response);
					// Actualizar la UI localmente
					const actividad = this.actividades.find(a => a.id === actividadId);
					if (actividad && actividad.asesoria) {
						actividad.asesoria.id_estado_asesoria = 5; // Estado "Ejecutada"
						// Actualizar también las actividades filtradas
						this.actividadesFiltradas = [...this.actividadesFiltradas];
					}

					// Actualizar las listas de asesorías para el tab de asesorías
					const asesoria = this.asesorias.find(a => a.id === asesoriaId);
					if (asesoria) {
						asesoria.id_estado_asesoria = 5; // Estado "Ejecutada"
						this.asesorias = [...this.asesorias];
					}

					const asesoriaFiltrada = this.asesoriasFiltradas.find(a => a.id === asesoriaId);
					if (asesoriaFiltrada) {
						asesoriaFiltrada.id_estado_asesoria = 5; // Estado "Ejecutada"
						this.asesoriasFiltradas = [...this.asesoriasFiltradas];
					}
				},
				error: (error) => {
					console.error('Error ejecutando asesoría:', error);
					alert('Error al ejecutar la asesoría. Por favor, inténtalo de nuevo.');
				}
			});
		}
	}

	eliminarActividad(actividadId: number, tituloActividad: string): void {
		if (confirm(`¿Estás seguro de que deseas eliminar la actividad "${tituloActividad}"? Esta acción eliminará toda la información relacionada (archivos, asesorías, etc.) y no se puede deshacer.`)) {
			const dto: EliminarActividadDto = {
				id_actividad: actividadId
			};

			this.actividadesService.eliminarActividad(dto).subscribe({
				next: (response) => {
					console.log('Actividad eliminada exitosamente:', response);
					// Remover la actividad de ambas listas
					this.actividades = this.actividades.filter(a => a.id !== actividadId);
					this.actividadesFiltradas = this.actividadesFiltradas.filter(a => a.id !== actividadId);

					// Actualizar las listas de asesorías para el tab de asesorías
					this.asesorias = this.asesorias.filter(asesoria => asesoria.actividad_id !== actividadId);
					this.asesoriasFiltradas = this.asesoriasFiltradas.filter(asesoria => asesoria.actividad_id !== actividadId);

					// Actualizar las listas de documentos para el tab de documentos
					this.documentos = this.documentos.filter(documento => documento.actividad_id !== actividadId);
					this.documentosFiltrados = this.documentosFiltrados.filter(documento => documento.actividad_id !== actividadId);
				},
				error: (error) => {
					console.error('Error eliminando actividad:', error);
					alert('Error al eliminar la actividad. Por favor, inténtalo de nuevo.');
				}
			});
		}
	}
}
