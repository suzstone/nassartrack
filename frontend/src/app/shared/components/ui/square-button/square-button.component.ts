import { Component, Input, ViewChild, ElementRef } from '@angular/core';
import { BaseOverlayComponent } from '../../core/base-overlay/base-overlay.component';
import { CommonModule } from '@angular/common';
import { IconComponent } from '../icon/icon.component';

/**
 * SquareButtonComponent
 *
 * Componente de botón cuadrado que puede mostrar un ícono y un badge.
 *
 * Este componente proporciona un botón de forma cuadrada que puede contener un ícono
 * y opcionalmente mostrar un badge de "nuevo". Es un componente standalone que puede
 * ser utilizado en cualquier parte de la aplicación.
 *
 * @example
 * ```html
 * <app-square-button
 *   icon="home"
 *   [newBadge]="true"
 *   extraClasses="custom-class">
 * </app-square-button>
 * ```
 *
 * @inputs
 * - icon: string - Nombre del ícono a mostrar en el botón
 * - baseOverlayComponentRef: BaseOverlayComponent | null - Referencia al componente overlay base
 * - extraClasses: string - Clases CSS adicionales para personalizar el estilo
 * - newBadge: boolean - Indica si se debe mostrar un badge de "nuevo"
 */

@Component({
	selector: 'app-square-button',
	templateUrl: './square-button.component.html',
	styleUrls: ['./square-button.component.scss'],
	standalone: true,
	imports: [CommonModule, IconComponent],
})
export class SquareButtonComponent {
	/** Nombre del ícono a mostrar en el botón */
	@Input() icon: string = '';

	/** Referencia al componente overlay base */
	@Input() baseOverlayComponentRef: BaseOverlayComponent | null = null;

	/** Clases CSS adicionales para personalizar el estilo */
	@Input() extraClasses: string = '';

	/** Indica si se debe mostrar un badge de "nuevo" */
	@Input() newBadge: boolean = false;

	@ViewChild('contentRef') contentRef!: ElementRef;
}
