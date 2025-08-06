import { Component, OnInit } from '@angular/core';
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
import { UsersService, User, UsersResponse } from '../../shared/services/users.service';
import { AuthService } from '../../shared/services/auth.service';
import { catchError, finalize } from 'rxjs/operators';
import { of } from 'rxjs';

/**
 * UsersComponent
 *
 * Componente para gestionar y mostrar la lista de usuarios del sistema
 *
 * Este componente maneja la visualización de usuarios del sistema (administradores, abogados, clientes)
 * en una tabla con funcionalidades de filtrado, paginación y acciones como agregar, editar y eliminar usuarios.
 * Utiliza Faker para generar datos de prueba realistas.
 *
 * @example
 * ```html
 * <app-users></app-users>
 * ```
 */

interface Usuario {
	id: number;
	nombre: string;
	email: string;
	rol: string;
	estado: string;
	ultimoAcceso: string;
	fechaCreacion: string;
	telefono: string;
	departamento: string;
	imagen: string;
}

@Component({
	selector: 'app-users',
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
	templateUrl: './users.component.html',
	styleUrl: './users.component.scss',
})
export class UsersComponent implements OnInit {
	usuarios: Usuario[] = [];
	usuariosFiltrados: Usuario[] = [];
	elementosSeleccionados: number[] = [];
	todosSeleccionados = false;
	loading = false;
	error = '';

	// Configuración de paginación
	paginaActual = 1;
	elementosPorPagina = 10;
	totalElementos = 0;

	// Configuración de filtros
	filtroTexto = '';
	filtroRol = '';
	filtroRolSeleccionado = 'Todos los roles';
	rolesDisponibles = ['Administrador', 'Abogado', 'Cliente'];

	constructor(
		private usersService: UsersService,
		private router: Router,
		private route: ActivatedRoute,
		private authService: AuthService
	) {}

	ngOnInit(): void {
		this.cargarUsuarios();
		this.checkQueryParams();
	}

	private checkQueryParams(): void {
		this.route.queryParams.subscribe(params => {
			if (params['error']) {
				this.error = params['error'];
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
			if (params['rol']) {
				this.filtroRol = params['rol'];
				this.filtroRolSeleccionado = params['rol'];
			}
			if (params['page']) {
				this.paginaActual = parseInt(params['page']) || 1;
			}

			// Aplicar filtros si hay parámetros
			if (params['search'] || params['rol'] || params['page']) {
				this.aplicarFiltros();
			}
		});
	}

	/**
	 * Retorna el título de la página según el rol del usuario
	 */
	getPageTitle(): string {
		const currentUser = this.authService.getCurrentUser();
		if (currentUser) {
			if (currentUser.rol_id === 1) {
				return 'Usuarios del Sistema';
			} else if (currentUser.rol_id === 2) {
				return 'Clientes';
			} else {
				return 'Clientes del Sistema';
			}
		}
		return 'Usuarios del Sistema';
	}

	/**
	 * Retorna el texto del botón agregar según el rol del usuario
	 */
	getAddButtonText(): string {
		const currentUser = this.authService.getCurrentUser();
		if (currentUser) {
			return currentUser.rol_id === 1 ? 'Agregar Usuario' : 'Agregar Cliente';
		}
		return 'Agregar Usuario';
	}

	/**
	 * Verifica si el usuario actual es abogado
	 */
	isAbogado(): boolean {
		const currentUser = this.authService.getCurrentUser();
		return currentUser?.rol_id === 2;
	}

	/**
	 * Verifica si un usuario puede ser eliminado
	 */
	puedeEliminarUsuario(usuario: Usuario): boolean {
		// No se puede eliminar al Super Administrador (ID 1)
		if (usuario.id == 1) {
			return false;
		}

		// No se puede eliminar al usuario actual
		const currentUser = this.authService.getCurrentUser();
		if (currentUser && usuario.id === currentUser.id) {
			return false;
		}

		// Si es abogado, solo puede eliminar clientes (rol_id: 3)
		if (currentUser?.rol_id === 2) {
			return usuario.rol === 'Cliente';
		}

		// Administradores pueden eliminar cualquier usuario (excepto los casos anteriores)
		return true;
	}

	/**
	 * Verifica si el usuario actual puede editar el usuario especificado
	 */
	puedeEditarUsuario(usuario: Usuario): boolean {
		const currentUser = this.authService.getCurrentUser();
		if (!currentUser) return false;

		// El super administrador (ID 1) no puede ser editado
		if (usuario.id === 1) return false;

		// Administradores pueden editar cualquier usuario excepto el super administrador
		if (currentUser.rol_id === 1) return true;

		// Abogados solo pueden editar clientes
		if (currentUser.rol_id === 2) {
			return usuario.rol === 'Cliente';
		}

		return false;
	}

	/**
	 * Carga usuarios reales desde la API
	 */
	cargarUsuarios(): void {
		this.loading = true;
		this.error = '';

		// Si es abogado, solo cargar clientes
		const currentUser = this.authService.getCurrentUser();
		const params = {
			page: this.paginaActual,
			limit: this.elementosPorPagina,
			search: this.filtroTexto,
			role: currentUser?.rol_id === 2 ? 'Cliente' : this.filtroRol // Si es abogado, filtrar solo clientes
		};

		this.usersService.getUsers(params)
			.pipe(
				catchError(error => {
					console.error('Error cargando usuarios:', error);
					this.error = 'Error al cargar los usuarios. Por favor, inténtalo de nuevo.';
					return of({ users: [], total: 0, page: 1, limit: 10, totalPages: 0 });
				}),
				finalize(() => {
					this.loading = false;
				})
			)
			.subscribe((response: UsersResponse) => {
				this.usuarios = this.transformarUsuarios(response.users);
				this.totalElementos = response.total;
				this.usuariosFiltrados = this.usuarios;
			});
	}

	/**
	 * Transforma los usuarios de la API al formato del componente
	 */
	transformarUsuarios(users: User[]): Usuario[] {
		return users.map(user => ({
			id: user.id,
			nombre: `${user.nombres} ${user.apellidos}`.trim(),
			email: user.email,
			rol: user.rol_nombre,
			estado: user.estado,
			ultimoAcceso: this.formatearFecha(user.ultimo_acceso),
			fechaCreacion: this.formatearFecha(user.fecha_creacion),
			telefono: user.telefono || 'No especificado',
			departamento: this.obtenerDepartamento(user.rol_nombre),
			imagen: 'assets/img/placeholders/profile-placeholder.png'
		}));
	}

	/**
	 * Formatea una fecha para mostrar
	 */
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

	/**
	 * Obtiene el departamento basado en el rol
	 */
	obtenerDepartamento(rol: string): string {
		switch (rol) {
			case 'Administrador':
				return 'Administración';
			case 'Abogado':
				return 'Legal';
			case 'Cliente':
				return 'Cliente';
			default:
				return 'Sin departamento';
		}
	}



	/**
	 * Aplica filtros a la lista de usuarios
	 */
	aplicarFiltros(): void {
		this.paginaActual = 1; // Resetear a la primera página
		this.updateQueryParams();
		this.cargarUsuarios();
	}

	private updateQueryParams(): void {
		const queryParams: any = {};

		if (this.filtroTexto) {
			queryParams.search = this.filtroTexto;
		}
		if (this.filtroRol) {
			queryParams.rol = this.filtroRol;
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

	/**
	 * Obtiene los usuarios de la página actual
	 */
	get usuariosPaginados(): Usuario[] {
		return this.usuarios;
	}

	/**
	 * Obtiene el total de páginas
	 */
	get totalPaginas(): number {
		return Math.ceil(this.totalElementos / this.elementosPorPagina);
	}

	/**
	 * Obtiene el rango de elementos mostrados
	 */
	get rangoElementos(): { inicio: number; fin: number } {
		if (this.totalElementos === 0) {
			return { inicio: 0, fin: 0 };
		}
		const inicio = (this.paginaActual - 1) * this.elementosPorPagina + 1;
		const fin = Math.min(this.paginaActual * this.elementosPorPagina, this.totalElementos);
		return { inicio, fin };
	}

	/**
	 * Cambia a la página anterior
	 */
	paginaAnterior(): void {
		if (this.paginaActual > 1) {
			this.paginaActual--;
			this.updateQueryParams();
			this.cargarUsuarios();
		}
	}

	/**
	 * Cambia a la página siguiente
	 */
	paginaSiguiente(): void {
		if (this.paginaActual < this.totalPaginas) {
			this.paginaActual++;
			this.updateQueryParams();
			this.cargarUsuarios();
		}
	}

	/**
	 * Selecciona o deselecciona todos los elementos
	 */
	seleccionarTodos(): void {
		if (this.todosSeleccionados) {
			this.elementosSeleccionados = [];
		} else {
			// Filtrar usuarios que pueden ser eliminados según el rol del usuario actual
			this.elementosSeleccionados = this.usuarios
				.filter(usuario => this.puedeEliminarUsuario(usuario))
				.map(usuario => usuario.id);
		}
		this.todosSeleccionados = !this.todosSeleccionados;
	}

	/**
	 * Selecciona o deselecciona un usuario específico
	 */
	seleccionarUsuario(id: number): void {
		const index = this.elementosSeleccionados.indexOf(id);
		if (index > -1) {
			this.elementosSeleccionados.splice(index, 1);
		} else {
			this.elementosSeleccionados.push(id);
		}

		// Actualizar estado de "seleccionar todos" considerando solo usuarios eliminables
		const usuariosSeleccionables = this.usuarios.filter(usuario => this.puedeEliminarUsuario(usuario));
		this.todosSeleccionados =
			this.elementosSeleccionados.length === usuariosSeleccionables.length;
	}

	/**
	 * Verifica si un usuario está seleccionado
	 */
	estaSeleccionado(id: number): boolean {
		return this.elementosSeleccionados.includes(id);
	}

	/**
	 * Obtiene el número de elementos seleccionados
	 */
	get elementosSeleccionadosCount(): number {
		return this.elementosSeleccionados.length;
	}



	/**
	 * Elimina los usuarios seleccionados
	 */
	eliminarSeleccionados(): void {
		if (this.elementosSeleccionados.length === 0) {
			return;
		}

		// Filtrar usuarios que no pueden ser eliminados
		const usuariosEliminables = this.elementosSeleccionados.filter(id => {
			const usuario = this.usuarios.find(u => u.id === id);
			return usuario && this.puedeEliminarUsuario(usuario);
		});

		const usuariosNoEliminables = this.elementosSeleccionados.filter(id => {
			const usuario = this.usuarios.find(u => u.id === id);
			return usuario && !this.puedeEliminarUsuario(usuario);
		});

		if (usuariosNoEliminables.length > 0) {
			alert('Algunos usuarios no pueden ser eliminados (incluyendo al Super Administrador)');
		}

		if (usuariosEliminables.length === 0) {
			return;
		}

		if (confirm(`¿Estás seguro de que deseas eliminar ${usuariosEliminables.length} usuario(s)?`)) {
			this.loading = true;

			this.usersService.deleteMultipleUsers(usuariosEliminables)
				.pipe(
					catchError(error => {
						console.error('Error al eliminar usuarios:', error);
						this.error = 'Error al eliminar los usuarios seleccionados';
						return of(null);
					}),
					finalize(() => {
						this.loading = false;
					})
				)
				.subscribe(response => {
					if (response) {
						console.log('Usuarios eliminados exitosamente:', response.message);
						this.elementosSeleccionados = [];
						this.todosSeleccionados = false;
						this.cargarUsuarios();
					}
				});
		}
	}





	/**
	 * Aplica filtro de texto
	 */
	aplicarFiltroTexto(texto: string): void {
		this.filtroTexto = texto;
		this.aplicarFiltros();
	}

	/**
	 * Selecciona un rol para filtrar
	 */
	seleccionarRol(rol: string): void {
		this.filtroRol = rol;
		if (rol === '') {
			this.filtroRolSeleccionado = 'Todos los roles';
		} else {
			this.filtroRolSeleccionado = rol;
		}
		this.aplicarFiltros();
	}



	/**
	 * Obtiene las clases CSS para el estado del usuario
	 */
	getEstadoClasses(estado: string): string {
		switch (estado) {
			case 'Activo':
				return 'bg-green-500/20 text-green-700 dark:bg-green-500/30 dark:text-green-300';
			case 'Inactivo':
				return 'bg-gray-500/20 text-gray-700 dark:bg-gray-500/30 dark:text-gray-300';
			case 'Pendiente':
				return 'bg-yellow-500/20 text-yellow-700 dark:bg-yellow-500/30 dark:text-yellow-300';
			case 'Suspendido':
				return 'bg-orange-500/20 text-orange-700 dark:bg-orange-500/30 dark:text-orange-300';
			case 'Bloqueado':
				return 'bg-red-500/20 text-red-700 dark:bg-red-500/30 dark:text-red-300';
			default:
				return 'bg-gray-500/20 text-gray-700 dark:bg-gray-500/30 dark:text-gray-300';
		}
	}

	/**
	 * Obtiene el rol correcto para mostrar
	 */
	getRolDisplay(usuario: Usuario): string {
		// Si el usuario tiene id 1, mostrar "Super Administrador"
		if (usuario.id === 1) {
			return 'Super Administrador';
		}
		return usuario.rol;
	}

	/**
	 * Obtiene las clases CSS para el rol del usuario
	 */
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
			case 'Asistente':
				return 'bg-cyan-500/20 text-cyan-700 dark:bg-cyan-500/30 dark:text-cyan-300';
			case 'Secretario':
				return 'bg-indigo-500/20 text-indigo-700 dark:bg-indigo-500/30 dark:text-indigo-300';
			default:
				return 'bg-gray-500/20 text-gray-700 dark:bg-gray-500/30 dark:text-gray-300';
		}
	}

	/**
	 * Obtiene el color del icono para cada estado
	 */
	getEstadoIconColor(estado: string): string {
		switch (estado) {
			case 'Activo':
				return 'text-green-500';
			case 'Inactivo':
				return 'text-gray-500';
			case 'Pendiente':
				return 'text-yellow-500';
			case 'Suspendido':
				return 'text-orange-500';
			case 'Bloqueado':
				return 'text-red-500';
			default:
				return 'text-gray-500';
		}
	}

	/**
	 * Obtiene el color del icono para cada rol
	 */
	getRolIconColor(rol: string): string {
		switch (rol) {
			case 'Super Administrador':
				return 'text-red-500';
			case 'Administrador':
				return 'text-purple-500';
			case 'Abogado':
				return 'text-blue-500';
			case 'Cliente':
				return 'text-green-500';
			case 'Asistente':
				return 'text-cyan-500';
			case 'Secretario':
				return 'text-indigo-500';
			default:
				return 'text-gray-500';
		}
	}

	/**
	 * Maneja el error de carga de imagen y establece un placeholder
	 */
	onImageError(event: Event, usuario: Usuario): void {
		const img = event.target as HTMLImageElement;
		img.src = 'assets/img/placeholders/profile-placeholder.png';
	}

	/**
	 * Maneja la carga exitosa de imagen
	 */
	onImageLoad(event: Event, usuario: Usuario): void {
		// La imagen se cargó correctamente, no necesitamos hacer nada
		console.log(`Imagen cargada exitosamente para usuario ${usuario.id}`);
	}

	/**
	 * Obtiene las iniciales del nombre del usuario
	 */
	private obtenerIniciales(nombre: string): string {
		return nombre
			.split(' ')
			.map(palabra => palabra.charAt(0))
			.join('')
			.toUpperCase()
			.slice(0, 2);
	}

	/**
	 * Función trackBy para optimizar el rendimiento del ngFor
	 */
	trackByUsuarioId(index: number, usuario: Usuario): number {
		return usuario.id;
	}

	/**
	 * Edita un usuario específico
	 */
	editarUsuario(usuario: Usuario): void {
		console.log('Editar usuario:', usuario);

		// Verificar si es el super administrador
		if (usuario.id === 1) {
			alert('El super administrador no puede ser editado por razones de seguridad');
			return;
		}

		if (this.puedeEditarUsuario(usuario)) {
			this.router.navigate(['/users', usuario.id, 'edit']);
		} else {
			alert('No tienes permisos para editar este usuario');
		}
	}

	/**
	 * Elimina un usuario específico
	 */
	eliminarUsuario(usuario: Usuario): void {
		// Verificar si el usuario puede ser eliminado
		if (!this.puedeEliminarUsuario(usuario)) {
			if (usuario.id == 1) {
				alert('No se puede eliminar al Super Administrador del sistema');
			} else {
				alert('No se puede eliminar este usuario');
			}
			return;
		}

		if (confirm(`¿Estás seguro de que deseas eliminar al usuario ${usuario.nombre}?`)) {
			this.loading = true;

			this.usersService.deleteUser(usuario.id)
				.pipe(
					catchError(error => {
						console.error('Error al eliminar usuario:', error);
						this.error = 'Error al eliminar el usuario';
						return of(null);
					}),
					finalize(() => {
						this.loading = false;
					})
				)
				.subscribe(() => {
					console.log('Usuario eliminado exitosamente');
					this.cargarUsuarios();
				});
		}
	}

	/**
	 * Duplica un usuario
	 */
	duplicarUsuario(usuario: Usuario): void {
		console.log('Duplicar usuario:', usuario);
		// Implementar lógica para duplicar usuario
	}

	/**
	 * Ve los detalles de un usuario
	 */
	verDetallesUsuario(usuario: Usuario): void {
		console.log('Ver detalles del usuario:', usuario);
		this.router.navigate(['/users', usuario.id, 'details']);
	}

	/**
	 * Cambia la contraseña del usuario
	 */
	cambiarPassword(usuario: Usuario): void {
		console.log('Cambiar contraseña del usuario:', usuario);
		// Implementar lógica para cambiar contraseña
	}

	/**
	 * Activa o desactiva un usuario
	 */
	toggleEstadoUsuario(usuario: Usuario): void {
		console.log('Cambiar estado del usuario:', usuario);
		// Implementar lógica para cambiar estado
	}

	/**
	 * Asigna permisos al usuario
	 */
	asignarPermisos(usuario: Usuario): void {
		console.log('Asignar permisos al usuario:', usuario);
		// Implementar lógica para asignar permisos
	}
}
