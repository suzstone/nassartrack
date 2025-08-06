import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IconComponent } from '../icon/icon.component';
import { IconSize, NgClassType } from '../../../types';

/**
 * Tipos de apariencia disponibles para el botón
 * @typedef {('primary'|'secondary'|'tertiary'|'danger'|'danger-outline'|'success'|'success-outline'|'flat'|'flat-outline')} ButtonAppearance
 */
export type ButtonAppearance =
	| 'primary'
	| 'secondary'
	| 'tertiary'
	| 'danger'
	| 'danger-outline'
	| 'success'
	| 'success-outline'
	| 'flat'
	| 'flat-outline';

/**
 * Tamaños disponibles para el botón
 * @typedef {('xs'|'sm'|'md'|'lg')} ButtonSize
 */
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg';

/**
 * Posiciones disponibles para el ícono dentro del botón
 * @typedef {('left'|'right')} IconPosition
 */
export type IconPosition = 'left' | 'right';

/**
 * BaseButtonComponent
 *
 * Componente base reutilizable para la creación de botones en la aplicación.
 *
 * Este componente proporciona una interfaz consistente y flexible para la creación de botones,
 * soportando diferentes estilos visuales, tamaños y la integración de íconos. Está diseñado
 * para ser utilizado como base para todos los botones en la aplicación, asegurando una
 * experiencia de usuario coherente.
 *
 * @example
 * ```html
 * <app-base-button
 *   appearance="primary"
 *   size="md"
 *   [icon]="'user'"
 *   iconPosition="left"
 *   [disabled]="false">
 *   Click me
 * </app-base-button>
 * ```
 *
 * @inputs
 * - appearance: Define la apariencia visual del botón (primary, secondary, tertiary, danger, danger-outline, success, success-outline)
 * - size: Define el tamaño del botón (xs, sm, md, lg)
 * - disabled: Indica si el botón está deshabilitado
 * - icon: Ícono a mostrar en el botón (requiere NgClassType válido)
 * - iconSize: Tamaño del ícono a mostrar (requiere IconSize válido)
 * - iconPosition: Posición del ícono dentro del botón (left, right)
 */
@Component({
	selector: 'app-base-button',
	templateUrl: './base-button.component.html',
	styleUrls: ['./base-button.component.scss'],
	standalone: true,
	imports: [CommonModule, IconComponent],
})
export class BaseButtonComponent {
	/**
	 * Define la apariencia visual del botón.
	 * @type {ButtonAppearance}
	 * @default 'primary'
	 */
	@Input() appearance: ButtonAppearance = 'primary';

	/**
	 * Define el tamaño del botón.
	 * @type {ButtonSize}
	 * @default 'md'
	 */
	@Input() size: ButtonSize = 'md';

	/**
	 * Indica si el botón está deshabilitado.
	 * @type {boolean}
	 * @default false
	 */
	@Input() disabled = false;

	/**
	 * Ícono a mostrar en el botón.
	 * @type {NgClassType}
	 * @required
	 */
	@Input() icon!: NgClassType;

	/**
	 * Tamaño del ícono a mostrar.
	 * @type {IconSize}
	 * @required
	 */
	@Input() iconSize!: IconSize;

	/**
	 * Posición del ícono dentro del botón.
	 * @type {IconPosition}
	 * @default 'left'
	 */
	@Input() iconPosition: IconPosition = 'left';

	/**
	 * Indica si el botón solo muestra un ícono sin texto.
	 * @type {boolean}
	 * @default false
	 */
	@Input() iconOnly = false;

	/**
	 * Indica si el botón debe ser completamente redondo.
	 * @type {boolean}
	 * @default false
	 */
	@Input() rounded = false;

	/**
	 * Genera las clases CSS necesarias para el botón basadas en sus propiedades.
	 * @returns {string} Cadena de clases CSS concatenadas
	 * @description
	 * Combina las clases base del botón con las clases específicas de tamaño y apariencia.
	 * Para el tamaño 'md' usa la clase 'btn', para otros tamaños usa 'btn-{size}'.
	 */
	get buttonClasses(): string {
		const baseClasses = this.size === 'md' ? 'btn-md' : `btn-${this.size}`;
		const appearanceClass = `btn-${this.appearance}`;
		const iconOnlyClass = this.iconOnly ? 'btn-icon-only' : '';
		const roundedClass = this.rounded ? 'btn-rounded' : '';
		return `btn ${baseClasses} ${appearanceClass} ${iconOnlyClass} ${roundedClass}`.trim();
	}
}
