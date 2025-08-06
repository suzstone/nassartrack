import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AvatarComponent, AvatarSize } from '../avatar/avatar.component';

/**
 * Componente que muestra un grupo de avatares.
 * Permite mostrar múltiples avatares en un formato agrupado con un límite máximo de visualización.
 * Este componente es útil para mostrar grupos de usuarios, equipos o cualquier conjunto de imágenes
 * que necesiten ser mostradas de forma agrupada.
 *
 * @example
 * ```html
 * <!-- Uso básico -->
 * <app-avatar-group
 *   [avatars]="['url1', 'url2', 'url3']"
 *   [size]="'md'"
 *   [maxDisplay]="5">
 * </app-avatar-group>
 *
 * <!-- Con avatares sin imagen -->
 * <app-avatar-group
 *   [avatars]="['url1', null, 'url3']"
 *   [size]="'sm'"
 *   [maxDisplay]="3">
 * </app-avatar-group>
 * ```
 *
 * @description
 * El componente utiliza el sistema de diseño de avatares individuales y los agrupa
 * de manera visualmente atractiva. Cuando el número de avatares excede el maxDisplay,
 * se muestra un indicador adicional con el número de avatares restantes.
 */
@Component({
	selector: 'app-avatar-group',
	standalone: true,
	imports: [CommonModule, AvatarComponent],
	templateUrl: './avatar-group.component.html',
	styleUrls: ['./avatar-group.component.scss'],
})
export class AvatarGroupComponent {
	/**
	 * Array de URLs de imágenes para los avatares.
	 * Puede contener strings con las URLs o null para avatares sin imagen.
	 *
	 * @example
	 * ```typescript
	 * // Ejemplo de uso
	 * const avatares = [
	 *   'https://ejemplo.com/avatar1.jpg',
	 *   'https://ejemplo.com/avatar2.jpg',
	 *   null, // Avatar sin imagen
	 *   'https://ejemplo.com/avatar4.jpg'
	 * ];
	 * ```
	 */
	@Input() avatars: (string | null)[] = [];

	/**
	 * Tamaño de los avatares en el grupo.
	 * Utiliza el tipo AvatarSize definido en el componente Avatar.
	 * Por defecto es 'md' (medium).
	 *
	 * @example
	 * ```typescript
	 * // Tamaños disponibles
	 * type AvatarSize = 'sm' | 'md' | 'lg';
	 * ```
	 */
	@Input() size: AvatarSize = 'md';

	/**
	 * Número máximo de avatares a mostrar en el grupo.
	 * Si hay más avatares que este número, se mostrará un indicador adicional
	 * con el número de avatares restantes.
	 * Por defecto es 5.
	 *
	 * @example
	 * ```typescript
	 * // Si maxDisplay es 3 y hay 5 avatares
	 * // Se mostrarán 2 avatares + un indicador "+3"
	 * ```
	 */
	@Input() maxDisplay: number = 5;
}
