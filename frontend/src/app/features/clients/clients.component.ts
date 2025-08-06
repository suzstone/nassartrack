import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ClickOutsideDirective } from '../../shared/directives/click-outside/click-outside.directive';
import { IconComponent } from '../../shared/components/ui/icon/icon.component';
import { BaseOverlayComponent } from '../../shared/components/core/base-overlay/base-overlay.component';
import { BaseOverlayTriggerDirective } from '../../shared/directives/base-overlay-trigger/base-overlay-trigger.directive';
import { BaseButtonComponent } from '../../shared/components/ui/base-button/base-button.component';
import { faker } from '@faker-js/faker';

/**
 * ClientsComponent
 *
 * Componente para gestionar y mostrar la lista de clientes
 *
 * Este componente maneja la visualización de clientes en una tabla con funcionalidades
 * de filtrado, paginación y acciones como agregar, editar y eliminar clientes.
 * Utiliza Faker para generar datos de prueba realistas.
 *
 * @example
 * ```html
 * <app-clients></app-clients>
 * ```
 */

interface Cliente {
	id: number;
	nombre: string;
	email: string;
	ubicacion: string;
	expedientes: number;
	ultimoExpediente: string;
	estado: string;
	prioridad: string;
	esFavorito: boolean;
	imagen: string;
}

@Component({
	selector: 'app-clients',
	imports: [
		CommonModule,
		FormsModule,
		ClickOutsideDirective,
		IconComponent,
		BaseOverlayComponent,
		BaseOverlayTriggerDirective,
		BaseButtonComponent,
	],
	templateUrl: './clients.component.html',
	styleUrl: './clients.component.scss',
})
export class ClientsComponent implements OnInit {
	clientes: Cliente[] = [];
	clientesFiltrados: Cliente[] = [];
	elementosSeleccionados: number[] = [];
	todosSeleccionados = false;

	// Configuración de paginación
	paginaActual = 1;
	elementosPorPagina = 10;
	totalElementos = 0;

	// Configuración de filtros
	filtroTexto = '';
	filtroRangoFechas = 'Último Mes';
	filtroEstado = '';
	filtroEstadoSeleccionado = 'Por iniciar, Activo,...';
	estadosDisponibles = [
		'Por iniciar',
		'Activo',
		'En Revisión',
		'Pendiente',
		'Cerrado',
		'Archivado',
		'En Proceso',
		'Suspendido',
		'Completado',
	];

	ngOnInit(): void {
		this.generarClientesFalsos();
		this.aplicarFiltros();
	}

	/**
	 * Genera datos falsos de clientes usando Faker
	 */
	generarClientesFalsos(): void {
		const clientesGenerados: Cliente[] = [];

		for (let i = 1; i <= 248; i++) {
			const cliente: Cliente = {
				id: i,
				nombre: faker.person.fullName(),
				email: faker.internet.email(),
				ubicacion: this.generarUbicacionAleatoria(),
				expedientes: faker.number.int({ min: 1, max: 50 }),
				ultimoExpediente: `EXP-${faker.number.int({
					min: 2020,
					max: 2024,
				})}-${faker.number.int({ min: 1000, max: 9999 })}`,
				estado: this.generarEstadoAleatorio(),
				prioridad: this.generarPrioridadAleatoria(),
				esFavorito: faker.datatype.boolean({ probability: 0.3 }),
				imagen: this.generarImagenAvatar(),
			};

			clientesGenerados.push(cliente);
		}

		this.clientes = clientesGenerados;
		this.totalElementos = this.clientes.length;
	}

	/**
	 * Genera una imagen de avatar aleatoria
	 */
	generarImagenAvatar(): string {
		const opciones = [
			// Servicios más confiables y estables
			() => `https://i.pravatar.cc/40?img=${faker.number.int({ min: 1, max: 70 })}`, // Pravatar (más confiable)
			() => `https://robohash.org/${faker.string.alphanumeric(10)}?size=40x40&set=set4`, // RoboHash con gatos
			() => `https://robohash.org/${faker.string.alphanumeric(10)}?size=40x40&set=set3`, // RoboHash con robots
			() =>
				`https://api.dicebear.com/7.x/avataaars/svg?seed=${faker.string.alphanumeric(
					10
				)}&size=40`, // DiceBear Avataaars
			() =>
				`https://api.dicebear.com/7.x/bottts/svg?seed=${faker.string.alphanumeric(
					10
				)}&size=40`, // DiceBear Bottts
			() =>
				`https://api.dicebear.com/7.x/pixel-art/svg?seed=${faker.string.alphanumeric(
					10
				)}&size=40`, // DiceBear Pixel Art
			() =>
				`https://api.dicebear.com/7.x/identicon/svg?seed=${faker.string.alphanumeric(
					10
				)}&size=40`, // DiceBear Identicon
			() =>
				`https://api.dicebear.com/7.x/initials/svg?seed=${faker.string.alphanumeric(
					10
				)}&size=40`, // DiceBear Initials
			// Servicios de Faker como respaldo (pueden fallar pero son útiles)
			() => faker.image.avatar(),
			() => faker.image.avatarLegacy(),
		];

		const generadorAleatorio = faker.helpers.arrayElement(opciones);
		return generadorAleatorio();
	}

	/**
	 * Genera un estado aleatorio para el expediente
	 */
	generarEstadoAleatorio(): string {
		const estados = [
			'Activo',
			'En Revisión',
			'Pendiente',
			'Cerrado',
			'Archivado',
			'En Proceso',
			'Suspendido',
			'Completado',
		];
		return faker.helpers.arrayElement(estados);
	}

	/**
	 * Genera una prioridad aleatoria para el expediente
	 */
	generarPrioridadAleatoria(): string {
		const prioridades = ['Alta', 'Media', 'Baja', 'Crítica', 'Normal'];
		return faker.helpers.arrayElement(prioridades);
	}

	/**
	 * Genera una ubicación aleatoria con bandera y ciudad
	 */
	generarUbicacionAleatoria(): string {
		const ubicaciones = [
			{ bandera: '🇪🇸', ciudad: 'Madrid', pais: 'España' },
			{ bandera: '🇪🇸', ciudad: 'Barcelona', pais: 'España' },
			{ bandera: '🇪🇸', ciudad: 'Valencia', pais: 'España' },
			{ bandera: '🇪🇸', ciudad: 'Sevilla', pais: 'España' },
			{ bandera: '🇪🇸', ciudad: 'Bilbao', pais: 'España' },
			{ bandera: '🇲🇽', ciudad: 'Ciudad de México', pais: 'México' },
			{ bandera: '🇲🇽', ciudad: 'Guadalajara', pais: 'México' },
			{ bandera: '🇲🇽', ciudad: 'Monterrey', pais: 'México' },
			{ bandera: '🇦🇷', ciudad: 'Buenos Aires', pais: 'Argentina' },
			{ bandera: '🇦🇷', ciudad: 'Córdoba', pais: 'Argentina' },
			{ bandera: '🇨🇱', ciudad: 'Santiago', pais: 'Chile' },
			{ bandera: '🇨🇴', ciudad: 'Bogotá', pais: 'Colombia' },
			{ bandera: '🇨🇴', ciudad: 'Medellín', pais: 'Colombia' },
			{ bandera: '🇵🇪', ciudad: 'Lima', pais: 'Perú' },
			{ bandera: '🇻🇪', ciudad: 'Caracas', pais: 'Venezuela' },
			{ bandera: '🇺🇸', ciudad: 'Nueva York', pais: 'Estados Unidos' },
			{ bandera: '🇺🇸', ciudad: 'Los Ángeles', pais: 'Estados Unidos' },
			{ bandera: '🇺🇸', ciudad: 'Miami', pais: 'Estados Unidos' },
			{ bandera: '🇨🇦', ciudad: 'Toronto', pais: 'Canadá' },
			{ bandera: '🇨🇦', ciudad: 'Montreal', pais: 'Canadá' },
			{ bandera: '🇬🇧', ciudad: 'Londres', pais: 'Reino Unido' },
			{ bandera: '🇫🇷', ciudad: 'París', pais: 'Francia' },
			{ bandera: '🇩🇪', ciudad: 'Berlín', pais: 'Alemania' },
			{ bandera: '🇮🇹', ciudad: 'Roma', pais: 'Italia' },
			{ bandera: '🇯🇵', ciudad: 'Tokio', pais: 'Japón' },
			{ bandera: '🇨🇳', ciudad: 'Pekín', pais: 'China' },
			{ bandera: '🇦🇺', ciudad: 'Sídney', pais: 'Australia' },
		];

		const ubicacion = faker.helpers.arrayElement(ubicaciones);
		return `${ubicacion.bandera} ${ubicacion.ciudad}, ${ubicacion.pais}`;
	}

	/**
	 * Aplica filtros a la lista de clientes
	 */
	aplicarFiltros(): void {
		let clientesFiltrados = [...this.clientes];

		// Aplicar filtro de texto
		if (this.filtroTexto.trim()) {
			const texto = this.filtroTexto.toLowerCase();
			clientesFiltrados = clientesFiltrados.filter(
				cliente =>
					cliente.nombre.toLowerCase().includes(texto) ||
					cliente.email.toLowerCase().includes(texto) ||
					cliente.ubicacion.toLowerCase().includes(texto) ||
					cliente.ultimoExpediente.toLowerCase().includes(texto)
			);
		}

		// Aplicar filtro de estado
		if (this.filtroEstado) {
			clientesFiltrados = clientesFiltrados.filter(
				cliente => cliente.estado === this.filtroEstado
			);
		}

		this.clientesFiltrados = clientesFiltrados;
		this.totalElementos = this.clientesFiltrados.length;
		this.paginaActual = 1; // Resetear a la primera página
	}

	/**
	 * Obtiene los clientes de la página actual
	 */
	get clientesPaginados(): Cliente[] {
		const inicio = (this.paginaActual - 1) * this.elementosPorPagina;
		const fin = inicio + this.elementosPorPagina;
		return this.clientesFiltrados.slice(inicio, fin);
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
		}
	}

	/**
	 * Cambia a la página siguiente
	 */
	paginaSiguiente(): void {
		if (this.paginaActual < this.totalPaginas) {
			this.paginaActual++;
		}
	}

	/**
	 * Selecciona o deselecciona todos los elementos
	 */
	seleccionarTodos(): void {
		if (this.todosSeleccionados) {
			this.elementosSeleccionados = [];
		} else {
			this.elementosSeleccionados = this.clientesPaginados.map(cliente => cliente.id);
		}
		this.todosSeleccionados = !this.todosSeleccionados;
	}

	/**
	 * Selecciona o deselecciona un cliente específico
	 */
	seleccionarCliente(id: number): void {
		const index = this.elementosSeleccionados.indexOf(id);
		if (index > -1) {
			this.elementosSeleccionados.splice(index, 1);
		} else {
			this.elementosSeleccionados.push(id);
		}

		// Actualizar estado de "seleccionar todos"
		this.todosSeleccionados =
			this.elementosSeleccionados.length === this.clientesPaginados.length;
	}

	/**
	 * Verifica si un cliente está seleccionado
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
	 * Formatea el total gastado como moneda
	 */
	formatearMoneda(cantidad: number): string {
		return new Intl.NumberFormat('es-ES', {
			style: 'currency',
			currency: 'USD',
		}).format(cantidad);
	}

	/**
	 * Cambia el estado de favorito de un cliente
	 */
	toggleFavorito(cliente: Cliente): void {
		cliente.esFavorito = !cliente.esFavorito;
	}

	/**
	 * Elimina los clientes seleccionados
	 */
	eliminarSeleccionados(): void {
		this.clientes = this.clientes.filter(
			cliente => !this.elementosSeleccionados.includes(cliente.id)
		);
		this.elementosSeleccionados = [];
		this.todosSeleccionados = false;
		this.aplicarFiltros();
	}

	/**
	 * Agrega un nuevo cliente
	 */
	agregarCliente(): void {
		// Implementar lógica para agregar cliente
		console.log('Agregar nuevo cliente');
	}

	/**
	 * Aplica filtro de texto
	 */
	aplicarFiltroTexto(texto: string): void {
		this.filtroTexto = texto;
		this.aplicarFiltros();
	}

	/**
	 * Selecciona un estado para filtrar
	 */
	seleccionarEstado(estado: string): void {
		this.filtroEstado = estado;
		if (estado === '') {
			this.filtroEstadoSeleccionado = 'Por iniciar, Activo,...';
		} else {
			this.filtroEstadoSeleccionado = estado;
		}
		this.aplicarFiltros();
	}

	/**
	 * Cambia el rango de fechas del filtro
	 */
	cambiarRangoFechas(rango: string): void {
		this.filtroRangoFechas = rango;
		this.aplicarFiltros();
	}

	/**
	 * Obtiene las clases CSS para el estado del expediente
	 */
	getEstadoClasses(estado: string): string {
		switch (estado) {
			case 'Activo':
				return 'bg-green-500/20 text-green-700 dark:bg-green-500/30 dark:text-green-300';
			case 'En Revisión':
				return 'bg-yellow-500/20 text-yellow-700 dark:bg-yellow-500/30 dark:text-yellow-300';
			case 'Pendiente':
				return 'bg-orange-500/20 text-orange-700 dark:bg-orange-500/30 dark:text-orange-300';
			case 'Cerrado':
				return 'bg-gray-500/20 text-gray-700 dark:bg-gray-500/30 dark:text-gray-300';
			case 'Archivado':
				return 'bg-slate-500/20 text-slate-700 dark:bg-slate-500/30 dark:text-slate-300';
			case 'En Proceso':
				return 'bg-blue-500/20 text-blue-700 dark:bg-blue-500/30 dark:text-blue-300';
			case 'Suspendido':
				return 'bg-red-500/20 text-red-700 dark:bg-red-500/30 dark:text-red-300';
			case 'Completado':
				return 'bg-emerald-500/20 text-emerald-700 dark:bg-emerald-500/30 dark:text-emerald-300';
			default:
				return 'bg-gray-500/20 text-gray-700 dark:bg-gray-500/30 dark:text-gray-300';
		}
	}

	/**
	 * Obtiene las clases CSS para la prioridad del expediente
	 */
	getPrioridadClasses(prioridad: string): string {
		switch (prioridad) {
			case 'Crítica':
				return 'bg-red-500/20 text-red-700 dark:bg-red-500/30 dark:text-red-300';
			case 'Alta':
				return 'bg-orange-500/20 text-orange-700 dark:bg-orange-500/30 dark:text-orange-300';
			case 'Media':
				return 'bg-yellow-500/20 text-yellow-700 dark:bg-yellow-500/30 dark:text-yellow-300';
			case 'Normal':
				return 'bg-blue-500/20 text-blue-700 dark:bg-blue-500/30 dark:text-blue-300';
			case 'Baja':
				return 'bg-green-500/20 text-green-700 dark:bg-green-500/30 dark:text-green-300';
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
			case 'En Revisión':
				return 'text-yellow-500';
			case 'Pendiente':
				return 'text-orange-500';
			case 'Cerrado':
				return 'text-gray-500';
			case 'Archivado':
				return 'text-slate-500';
			case 'En Proceso':
				return 'text-blue-500';
			case 'Suspendido':
				return 'text-red-500';
			case 'Completado':
				return 'text-emerald-500';
			default:
				return 'text-gray-500';
		}
	}

	/**
	 * Maneja el error de carga de imagen y establece un placeholder
	 */
	onImageError(event: Event, cliente: Cliente): void {
		const img = event.target as HTMLImageElement;

		// Verificar si ya intentamos con un placeholder para evitar loops infinitos
		if (img.src.includes('ui-avatars.com') || img.src.includes('dicebear.com/7.x/initials')) {
			// Si ya falló el placeholder, usar un fallback local
			img.src = '/assets/img/placeholders/profile-placeholder.png';
			return;
		}

		// Intentar con UI Avatars primero
		const iniciales = this.obtenerIniciales(cliente.nombre);
		img.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(
			iniciales
		)}&background=random&color=fff&size=40&rounded=true&bold=true`;
	}

	/**
	 * Maneja la carga exitosa de imagen
	 */
	onImageLoad(event: Event, cliente: Cliente): void {
		// La imagen se cargó correctamente, no necesitamos hacer nada
		console.log(`Imagen cargada exitosamente para cliente ${cliente.id}`);
	}

	/**
	 * Obtiene las iniciales del nombre del cliente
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
	trackByClienteId(index: number, cliente: Cliente): number {
		return cliente.id;
	}

	/**
	 * Edita un cliente específico
	 */
	editarCliente(cliente: Cliente): void {
		console.log('Editar cliente:', cliente);
		// Implementar lógica para editar cliente
	}

	/**
	 * Elimina un cliente específico
	 */
	eliminarCliente(cliente: Cliente): void {
		console.log('Eliminar cliente:', cliente);
		// Implementar lógica para eliminar cliente
		this.clientes = this.clientes.filter(c => c.id !== cliente.id);
		this.aplicarFiltros();
	}

	/**
	 * Duplica un cliente
	 */
	duplicarCliente(cliente: Cliente): void {
		console.log('Duplicar cliente:', cliente);
		// Implementar lógica para duplicar cliente
	}

	/**
	 * Ve los detalles de un cliente
	 */
	verDetallesCliente(cliente: Cliente): void {
		console.log('Ver detalles del cliente:', cliente);
		// Implementar lógica para ver detalles
	}

	/**
	 * Crea un nuevo expediente para el cliente
	 */
	crearExpediente(cliente: Cliente): void {
		console.log('Crear expediente para cliente:', cliente);
		// Implementar lógica para crear expediente
	}

	/**
	 * Agenda una asesoría para el cliente
	 */
	agendarAsesoria(cliente: Cliente): void {
		console.log('Agendar asesoría para cliente:', cliente);
		// Implementar lógica para agendar asesoría
	}
}
