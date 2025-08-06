import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AvatarComponent, AvatarSize } from '../avatar/avatar.component';

/**
 * UserInfoComponent
 *
 * Componente que muestra la información básica de un usuario incluyendo su avatar, nombre y correo electrónico.
 *
 * Este componente es reutilizable y permite personalizar el tamaño de visualización a través de diferentes
 * opciones predefinidas. Se integra con el componente Avatar para mostrar la imagen del usuario y
 * proporciona una presentación consistente de la información del usuario en toda la aplicación.
 *
 * @example
 * ```html
 * <app-user-info
 *   name="Juan Pérez"
 *   email="juan@ejemplo.com"
 *   size="md">
 * </app-user-info>
 * ```
 *
 * @inputs
 * - name: Nombre completo del usuario
 * - email: Correo electrónico del usuario
 * - size: Tamaño de visualización del componente (xs, sm, md, lg, xl, custom)
 */
@Component({
	selector: 'app-user-info',
	templateUrl: './user-info.component.html',
	styleUrls: ['./user-info.component.scss'],
	standalone: true,
	imports: [CommonModule, AvatarComponent],
})
export class UserInfoComponent {
	@Input() name: string = '';
	@Input() email: string = '';
	@Input() size: AvatarSize = 'md';

	/**
	 * Obtiene las clases CSS para el texto basado en el tamaño seleccionado.
	 *
	 * @returns {string} Clases CSS correspondientes al tamaño del texto
	 */
	get textClasses(): string {
		const sizes = {
			xs: 'text-[0.5rem]',
			sm: 'text-[0.625rem]',
			md: 'text-xs',
			lg: 'text-sm',
			xl: 'text-base',
		};

		return this.size === 'custom' ? 'text-xs' : sizes[this.size];
	}
}
