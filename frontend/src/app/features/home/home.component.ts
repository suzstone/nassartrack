import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IconComponent } from '../../shared/components/ui/icon/icon.component';
import { BaseOverlayComponent } from '../../shared/components/core/base-overlay/base-overlay.component';
import { BaseOverlayTriggerDirective } from '../../shared/directives/base-overlay-trigger/base-overlay-trigger.directive';
import { RoleBasedDirective } from '../../shared/directives/role-based/role-based.directive';
import { RoleIdBasedDirective } from '../../shared/directives/role-id-based/role-id-based.directive';
import { LoaderComponent } from '../../shared/components/ui/loader/loader.component';
import { ReportsService, UserRoleReport, EstadisticasGenerales, ReportsResponse, ExpedientesResponse, AsesoriasResponse } from '../../shared/services/reports.service';
import { ExpedientesService, Expediente } from '../../shared/services/expedientes.service';
import { AsesoriasService, Asesoria } from '../../shared/services/asesorias.service';
import { Observable } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { of } from 'rxjs';
import { RouterLink } from '@angular/router';
import { AuthService, User } from '../../shared/services/auth.service';

@Component({
	selector: 'app-home',
	imports: [
		CommonModule,
		IconComponent,
		BaseOverlayComponent,
		BaseOverlayTriggerDirective,
		RoleBasedDirective,
		RoleIdBasedDirective,
		LoaderComponent,
		RouterLink
	],
	templateUrl: './home.component.html',
	styleUrl: './home.component.scss',
})
export class HomeComponent implements OnInit {
	// Propiedades para reportes
	usuariosPorRol$: Observable<ReportsResponse> | undefined;
	estadisticasGenerales$: Observable<EstadisticasGenerales> | undefined;
	expedientesPorEstado$: Observable<ExpedientesResponse> | undefined;
	asesoriasPorTipo$: Observable<AsesoriasResponse> | undefined;

	// Propiedades para expedientes recientes
	expedientesRecientes$: Observable<Expediente[]> | undefined;

	// Propiedades para expedientes activos del usuario
	expedientesActivosUsuario$: Observable<{ count: number; expedientes: Expediente[] }> | undefined;

	// Propiedades para próximas asesorías
	proximasAsesorias$: Observable<Asesoria[]> | undefined;

	// Propiedades para información del usuario
	currentUser$: Observable<User | null> | undefined;

	// Estados de loading individuales para cada sección
	loadingUsuarios = false;
	loadingEstadisticas = false;
	loadingExpedientes = false;
	loadingAsesorias = false;
	loadingExpedientesRecientes = false;
	loadingExpedientesActivosUsuario = false;
	loadingProximasAsesorias = false;

	constructor(
		private reportsService: ReportsService,
		private expedientesService: ExpedientesService,
		private asesoriasService: AsesoriasService,
		private authService: AuthService
	) {}

	ngOnInit(): void {
		this.cargarReportes();
		this.cargarExpedientesRecientes();
		this.cargarExpedientesActivosUsuario();
		this.cargarProximasAsesorias();
		this.cargarInformacionUsuario();
	}

	/**
	 * Carga los reportes desde el backend
	 */
	cargarReportes(): void {
		// Iniciar loading para cada sección
		this.loadingUsuarios = true;
		this.loadingEstadisticas = true;
		this.loadingExpedientes = true;
		this.loadingAsesorias = true;

		// Cargar usuarios por rol
		this.usuariosPorRol$ = this.reportsService.getUsuariosPorRol().pipe(
			tap(() => this.loadingUsuarios = false)
		);

		// Cargar estadísticas generales
		this.estadisticasGenerales$ = this.reportsService.getEstadisticasGenerales().pipe(
			tap(() => this.loadingEstadisticas = false)
		);

		// Cargar expedientes por estado
		this.expedientesPorEstado$ = this.reportsService.getExpedientesPorEstado().pipe(
			tap(() => this.loadingExpedientes = false)
		);

		// Cargar asesorías por tipo
		this.asesoriasPorTipo$ = this.reportsService.getAsesoriasPorTipo().pipe(
			tap(() => this.loadingAsesorias = false)
		);
	}

	/**
	 * Carga los expedientes recientes del usuario en sesión
	 */
	cargarExpedientesRecientes(): void {
		this.loadingExpedientesRecientes = true;
		this.expedientesRecientes$ = this.expedientesService.getExpedientesRecientes(4).pipe(
			tap(() => this.loadingExpedientesRecientes = false)
		);
	}

	/**
	 * Carga los expedientes activos del usuario en sesión
	 */
	cargarExpedientesActivosUsuario(): void {
		this.loadingExpedientesActivosUsuario = true;
		this.expedientesActivosUsuario$ = this.expedientesService.getExpedientesActivosUsuario().pipe(
			tap(() => this.loadingExpedientesActivosUsuario = false),
			catchError(error => {
				console.error('Error cargando expedientes activos del usuario:', error);
				this.loadingExpedientesActivosUsuario = false;
				return of({ count: 0, expedientes: [] });
			})
		);
	}

	/**
	 * Carga las próximas asesorías del usuario en sesión
	 */
	cargarProximasAsesorias(): void {
		this.loadingProximasAsesorias = true;
		this.proximasAsesorias$ = this.asesoriasService.getProximasAsesorias(4).pipe(
			tap(() => this.loadingProximasAsesorias = false),
			catchError(error => {
				console.error('Error cargando próximas asesorías:', error);
				this.loadingProximasAsesorias = false;
				throw error;
			})
		);
	}

	/**
	 * Carga la información del usuario autenticado
	 */
	cargarInformacionUsuario(): void {
		this.currentUser$ = this.authService.currentUser$;
	}

	/**
	 * Obtiene el color de fondo según el estado del expediente
	 */
	getEstadoColor(estado: string): string {
		switch (estado?.toLowerCase()) {
			case 'abierto':
				return 'bg-green-50 dark:bg-green-500/10';
			case 'en proceso':
				return 'bg-blue-50 dark:bg-blue-500/10';
			case 'pendiente':
				return 'bg-yellow-50 dark:bg-yellow-500/10';
			case 'cerrado':
				return 'bg-gray-50 dark:bg-gray-500/10';
			default:
				return 'bg-gray-50 dark:bg-gray-500/10';
		}
	}

	/**
	 * Obtiene el color del texto según el estado del expediente
	 */
	getEstadoTextColor(estado: string): string {
		switch (estado?.toLowerCase()) {
			case 'abierto':
				return 'text-green-500';
			case 'en proceso':
				return 'text-blue-500';
			case 'pendiente':
				return 'text-yellow-500';
			case 'cerrado':
				return 'text-gray-500';
			default:
				return 'text-gray-500';
		}
	}

	/**
	 * Obtiene el color del badge según el estado del expediente
	 */
	getEstadoBadgeColor(estado: string): string {
		switch (estado?.toLowerCase()) {
			case 'abierto':
				return 'bg-green-500/20 text-green-700 dark:text-green-400';
			case 'en proceso':
				return 'bg-blue-500/20 text-blue-700 dark:text-blue-400';
			case 'pendiente':
				return 'bg-yellow-500/20 text-yellow-700 dark:text-yellow-400';
			case 'cerrado':
				return 'bg-gray-500/20 text-gray-700 dark:text-gray-400';
			default:
				return 'bg-gray-500/20 text-gray-700 dark:text-gray-400';
		}
	}

	/**
	 * Obtiene el color del icono según el estado del expediente
	 */
	getEstadoIconColor(estado: string): string {
		switch (estado?.toLowerCase()) {
			case 'abierto':
				return 'bg-green-500';
			case 'en proceso':
				return 'bg-blue-500';
			case 'pendiente':
				return 'bg-yellow-500';
			case 'cerrado':
				return 'bg-gray-500';
			default:
				return 'bg-gray-500';
		}
	}

	/**
	 * Formatea la fecha de creación del expediente
	 */
	formatearFecha(fecha: string): string {
		if (!fecha) return '';

		const date = new Date(fecha);
		const now = new Date();
		const diffTime = now.getTime() - date.getTime();
		const diffDays = Math.ceil(Math.abs(diffTime) / (1000 * 60 * 60 * 24));

		// Determinar si es fecha pasada o futura
		const esFechaFutura = diffTime < 0;

		if (diffDays === 1) {
			return 'Hoy';
		} else if (diffDays === 2) {
			return esFechaFutura ? 'Mañana' : 'Ayer';
		} else if (diffDays <= 7) {
			if (esFechaFutura) {
				return `Dentro de ${diffDays - 1} días`;
			} else {
				return `Hace ${diffDays - 1} días`;
			}
		} else {
			return date.toLocaleDateString('es-ES', {
				year: 'numeric',
				month: 'short',
				day: 'numeric'
			});
		}
	}

	/**
	 * Obtiene las iniciales del nombre completo
	 */
	getIniciales(nombres: string, apellidos: string): string {
		if (!nombres || !apellidos) return 'NA';
		return `${nombres.charAt(0)}${apellidos.charAt(0)}`.toUpperCase();
	}

	/**
	 * Obtiene el color de fondo según el estado de la asesoría
	 */
	getEstadoAsesoriaColor(estado: string): string {
		switch (estado?.toLowerCase()) {
			case 'confirmada':
			case 'confirmado':
				return 'bg-blue-500/20';
			case 'pendiente':
			case 'pendiente':
				return 'bg-yellow-500/20';
			case 'cancelada':
			case 'cancelado':
				return 'bg-red-500/20';
			case 'completada':
			case 'completado':
				return 'bg-green-500/20';
			default:
				return 'bg-gray-500/20';
		}
	}

	/**
	 * Obtiene el color del texto según el estado de la asesoría
	 */
	getEstadoAsesoriaTextColor(estado: string): string {
		switch (estado?.toLowerCase()) {
			case 'confirmada':
			case 'confirmado':
				return 'text-blue-700 dark:text-blue-400';
			case 'pendiente':
			case 'pendiente':
				return 'text-yellow-700 dark:text-yellow-400';
			case 'cancelada':
			case 'cancelado':
				return 'text-red-700 dark:text-red-400';
			case 'completada':
			case 'completado':
				return 'text-green-700 dark:text-green-400';
			default:
				return 'text-gray-700 dark:text-gray-400';
		}
	}

	/**
	 * Formatea la fecha de la asesoría para mostrar hora y día
	 */
	formatearFechaAsesoria(fecha: string): string {
		if (!fecha) return '';

		const date = new Date(fecha);
		const now = new Date();
		const diffTime = now.getTime() - date.getTime();
		const diffDays = Math.ceil(Math.abs(diffTime) / (1000 * 60 * 60 * 24));

		// Formatear hora
		const hora = date.toLocaleTimeString('es-ES', {
			hour: '2-digit',
			minute: '2-digit'
		});

		// Determinar si es fecha pasada o futura
		const esFechaFutura = diffTime < 0;

		// Determinar el día
		if (diffDays === 1) {
			return `${hora} • Hoy`;
		} else if (diffDays === 2) {
			return esFechaFutura ? `${hora} • Mañana` : `${hora} • Ayer`;
		} else if (diffDays <= 7) {
			if (esFechaFutura) {
				return `${hora} • Dentro de ${diffDays - 1} días`;
			} else {
				return `${hora} • Hace ${diffDays - 1} días`;
			}
		} else {
			return `${hora} • ${date.toLocaleDateString('es-ES', {
				year: 'numeric',
				month: 'short',
				day: 'numeric'
			})}`;
		}
	}

	/**
	 * Ver detalles de una asesoría específica
	 */
	verDetallesAsesoria(asesoriaId: number): void {
		console.log('Ver detalles de asesoría:', asesoriaId);
		// TODO: Implementar lógica para ver detalles de la asesoría
	}

	/**
	 * Editar una asesoría específica
	 */
	editarAsesoria(asesoriaId: number): void {
		console.log('Editar asesoría:', asesoriaId);
		// TODO: Implementar lógica para editar la asesoría
	}

	/**
	 * Cancelar una asesoría específica
	 */
	cancelarAsesoria(asesoriaId: number): void {
		console.log('Cancelar asesoría:', asesoriaId);
		// TODO: Implementar lógica para cancelar la asesoría
	}

	/**
	 * Eliminar una asesoría específica
	 */
	eliminarAsesoria(asesoriaId: number): void {
		console.log('Eliminar asesoría:', asesoriaId);
		// TODO: Implementar lógica para eliminar la asesoría
	}

	// Métodos para Expedientes
	/**
	 * Ver detalles de un expediente específico
	 */
	verExpediente(expedienteId: number): void {
		console.log('Ver expediente:', expedienteId);
		// TODO: Implementar navegación a detalles del expediente
	}

	/**
	 * Editar un expediente específico
	 */
	editarExpediente(expedienteId: number): void {
		console.log('Editar expediente:', expedienteId);
		// TODO: Implementar navegación a edición del expediente
	}

	/**
	 * Agregar documento a un expediente
	 */
	agregarDocumento(expedienteId: number): void {
		console.log('Agregar documento al expediente:', expedienteId);
		// TODO: Implementar lógica para agregar documento al expediente
	}

	/**
	 * Eliminar un expediente específico
	 */
	eliminarExpediente(expedienteId: number): void {
		console.log('Eliminar expediente:', expedienteId);
		// TODO: Implementar lógica para eliminar el expediente
	}

	// Métodos para Documentos
	/**
	 * Ver detalles de un documento específico
	 */
	verDocumento(): void {
		console.log('Ver documento');
		// TODO: Implementar lógica para ver detalles del documento
	}

	/**
	 * Descargar un documento específico
	 */
	descargarDocumento(): void {
		console.log('Descargar documento');
		// TODO: Implementar lógica para descargar el documento
	}

	/**
	 * Editar un documento específico
	 */
	editarDocumento(): void {
		console.log('Editar documento');
		// TODO: Implementar lógica para editar el documento
	}

	/**
	 * Eliminar un documento específico
	 */
	eliminarDocumento(): void {
		console.log('Eliminar documento');
		// TODO: Implementar lógica para eliminar el documento
	}

	// Métodos para Clientes
	/**
	 * Ver detalles de un cliente específico
	 */
	verCliente(): void {
		console.log('Ver cliente');
		// TODO: Implementar lógica para ver detalles del cliente
	}

	/**
	 * Editar un cliente específico
	 */
	editarCliente(): void {
		console.log('Editar cliente');
		// TODO: Implementar lógica para editar el cliente
	}

	/**
	 * Agendar asesoría para un cliente
	 */
	agendarAsesoria(): void {
		console.log('Agendar asesoría para cliente');
		// TODO: Implementar lógica para agendar asesoría
	}

	/**
	 * Eliminar un cliente específico
	 */
	eliminarCliente(): void {
		console.log('Eliminar cliente');
		// TODO: Implementar lógica para eliminar el cliente
	}

	/**
	 * Obtiene el saludo según la hora del día
	 */
	getSaludo(): string {
		const hora = new Date().getHours();
		if (hora < 12) {
			return '¡Buenos días';
		} else if (hora < 18) {
			return '¡Buenas tardes';
		} else {
			return '¡Buenas noches';
		}
	}

	/**
	 * Obtiene la especialidad del usuario (solo para abogados)
	 */
	getEspecialidadUsuario(user: User | null): string {
		if (!user) return '';

		// Solo mostrar especialidad para abogados (rol_id = 2)
		if (user.rol_id === 2) {
			// Aquí podrías obtener la especialidad desde el perfil completo del usuario
			// Por ahora usamos el rol como especialidad
			return `Especialidad: ${user.rol}`;
		}

		return '';
	}
}
