import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

/**
 * Define los tamaños disponibles para el avatar
 * @property {string} xs - Extra pequeño (24px)
 * @property {string} sm - Pequeño (28px)
 * @property {string} md - Mediano (32px)
 * @property {string} lg - Grande (40px)
 * @property {string} xl - Extra grande (64px)
 * @property {string} custom - Tamaño personalizado
 */
export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'custom';

/**
 * Componente de Avatar que muestra una imagen de perfil con diferentes tamaños
 * y maneja la carga de imágenes con fallback a una imagen por defecto.
 *
 * @example
 * ```html
 * <!-- Uso básico -->
 * <app-avatar src="ruta/a/imagen.jpg"></app-avatar>
 *
 * <!-- Con tamaño específico -->
 * <app-avatar src="ruta/a/imagen.jpg" size="lg"></app-avatar>
 *
 * <!-- Con texto alternativo personalizado -->
 * <app-avatar src="ruta/a/imagen.jpg" alt="Foto de perfil de Juan"></app-avatar>
 * ```
 *
 * @description
 * Este componente proporciona una forma consistente de mostrar avatares en la aplicación.
 * Incluye manejo automático de errores de carga de imágenes y diferentes tamaños predefinidos.
 *
 * @features
 * - Múltiples tamaños predefinidos (xs, sm, md, lg, xl)
 * - Soporte para tamaño personalizado
 * - Fallback automático a imagen por defecto
 * - Manejo de errores de carga
 * - Totalmente responsive
 */
@Component({
	selector: 'app-avatar',
	standalone: true,
	imports: [CommonModule],
	templateUrl: './avatar.component.html',
	styleUrls: ['./avatar.component.scss'],
})
export class AvatarComponent {
	// Ruta de la imagen por defecto que se mostrará si no se proporciona una imagen o si hay error
	private readonly DEFAULT_IMAGE = '/assets/img/placeholders/profile-placeholder.png';
	private _src: string = '';

	/**
	 * Setter para la URL de la imagen del avatar
	 * @param {string} value - URL de la imagen a mostrar
	 * @description
	 * Si no se proporciona una URL o es vacía, se usa la imagen por defecto
	 * ubicada en '/assets/img/placeholders/profile-placeholder.png'
	 */
	@Input() set src(value: string) {
		this._src = value || this.DEFAULT_IMAGE;
	}
	get src(): string {
		return this._src;
	}

	// Texto alternativo para la imagen del avatar
	alt: string = 'Avatar';

	// Tamaño del avatar, por defecto es 'md'
	@Input() size: AvatarSize = 'md';

	/**
	 * Genera las clases CSS de Tailwind para el tamaño del avatar
	 * @returns {string} Clases CSS correspondientes al tamaño seleccionado
	 * @description
	 * Retorna las clases de Tailwind necesarias para establecer el tamaño del avatar.
	 * Para el tamaño 'custom', retorna una cadena vacía para permitir estilos personalizados.
	 */
	get sizeClasses(): string {
		const sizes = {
			xs: 'w-6 h-6 min-w-6 min-h-6 max-w-6 max-h-6', // 24px
			sm: 'w-7 h-7 min-w-7 min-h-7 max-w-7 max-h-7', // 28px
			md: 'w-8 h-8 min-w-8 min-h-8 max-w-8 max-h-8', // 32px
			lg: 'w-10 h-10 min-w-10 min-h-10 max-w-10 max-h-10', // 40px
			xl: 'w-16 h-16 min-w-16 min-h-16 max-w-16 max-h-16', // 64px
		};

		return this.size === 'custom' ? '' : sizes[this.size];
	}

	/**
	 * Maneja el error de carga de la imagen
	 * @description
	 * Se ejecuta automáticamente cuando hay un error al cargar la imagen.
	 * Establece la imagen por defecto como fallback.
	 */
	onImageError(): void {
		this._src = this.DEFAULT_IMAGE;
	}
}
