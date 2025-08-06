import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IconSize, NgClassType } from '../../../types';

/**
 * IconComponent
 *
 * Componente reutilizable para mostrar iconos de Font Awesome con soporte para diferentes tamaños y estilos.
 *
 * Este componente proporciona una interfaz unificada para mostrar iconos de Font Awesome con
 * soporte para diferentes tamaños, colores y estilos. Incluye características como:
 * - Personalización de tamaño (xs, sm, md, lg, xl)
 * - Soporte para modo oscuro
 * - Clases CSS personalizables
 * - Manejo automático de dimensiones
 *
 * @example
 * ```html
 * <app-icon
 *   icon="fa-solid fa-user"
 *   size="md"
 *   color="text-blue-500"
 *   [ngClass]="{'animate-spin': true}">
 * </app-icon>
 * ```
 *
 * @inputs
 * - size: Tamaño del icono ('xs' | 'sm' | 'md' | 'lg' | 'xl')
 * - icon: Clase del icono de Font Awesome (ej: 'fa-solid fa-user')
 * - color: Clases de color con soporte para modo oscuro
 * - ngClass: Clases CSS adicionales para el icono
 * - wrapperNgClass: Clases CSS adicionales para el contenedor
 */
@Component({
	selector: 'app-icon', // Se usa como <app-icon> en los templates
	templateUrl: './icon.component.html',
	styleUrls: ['./icon.component.scss'],
	standalone: true, // Componente independiente que no requiere un módulo
	imports: [CommonModule], // Importa funcionalidades comunes de Angular
})
export class IconComponent {
	/**
	 * Input para el tamaño del icono
	 * Valores posibles: 'xs' | 'sm' | 'md' | 'lg' | 'xl'
	 * Default: 'md'
	 */
	@Input() size: IconSize = 'md';

	/**
	 * Input para el nombre de la clase del icono
	 * Ejemplo: 'fa-solid fa-user'
	 */
	@Input() icon: NgClassType = 'fa-regular fa-notdef';

	/**
	 * Input para las clases de color
	 * Incluye soporte para modo oscuro por defecto
	 * Default: 'text-gray-500/80 dark:text-gray-400/80'
	 */
	@Input() color: NgClassType = 'text-gray-500/80 dark:text-gray-400/80';

	/**
	 * Input para clases CSS adicionales
	 * Se combina con icon y color
	 */
	@Input() ngClass: NgClassType = {};

	/**
	 * Input para clases CSS adicionales para el contenedor del icono
	 */
	@Input() wrapperNgClass: NgClassType = {};

	/**
	 * Combina todas las clases CSS de los diferentes inputs
	 * Convierte strings a objetos para mantener consistencia
	 * @returns Objeto con todas las clases combinadas
	 */
	get allClasses(): NgClassType {
		return {
			...(typeof this.icon === 'string' ? { [this.icon]: true } : this.icon),
			...(typeof this.color === 'string' ? { [this.color]: true } : this.color),
			...(typeof this.ngClass === 'string' ? { [this.ngClass]: true } : this.ngClass),
		};
	}

	/**
	 * Devuelve las clases CSS para el tamaño del icono
	 * Define dimensiones específicas para cada tamaño
	 * @returns String con las clases de tamaño
	 */
	get sizeClasses(): string {
		const sizes = {
			xs: 'w-3 h-3 min-w-3 min-h-3 max-w-3 max-h-3', // Extra pequeño
			sm: 'w-4 h-4 min-w-4 min-h-4 max-w-4 max-h-4', // Pequeño
			md: 'w-5 h-5 min-w-5 min-h-5 max-w-5 max-h-5', // Mediano (default)
			lg: 'w-6 h-6 min-w-6 min-h-6 max-w-6 max-h-6', // Grande
			xl: 'w-8 h-8 min-w-8 min-h-8 max-w-8 max-h-8', // Extra grande
		};
		return sizes[this.size];
	}

	/**
	 * Devuelve el tamaño de fuente en rem
	 * Define tamaños específicos para cada variante
	 * @returns String con el tamaño de fuente en rem
	 */
	get fontSize(): string {
		const sizes = {
			xs: '0.75rem', // 12px
			sm: '0.85rem', // 13.6px
			md: '1rem', // 16px
			lg: '1.25rem', // 20px
			xl: '1.5rem', // 24px
		};
		return sizes[this.size];
	}
}
