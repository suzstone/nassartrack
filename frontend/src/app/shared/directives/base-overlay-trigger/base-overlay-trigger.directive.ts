import { CdkOverlayOrigin } from '@angular/cdk/overlay';
import {
	Directive,
	ElementRef,
	EventEmitter,
	HostListener,
	inject,
	Input,
	Output,
} from '@angular/core';
import { BaseOverlayComponent } from '../../components/core/base-overlay/base-overlay.component';

/**
 * Directiva que combina la funcionalidad de cdkOverlayOrigin y el manejo del click para el overlay.
 * Simplifica la implementación de overlays al eliminar la necesidad de declarar manualmente
 * el evento click y la referencia al trigger.
 *
 * @description
 * Esta directiva extiende CdkOverlayOrigin y proporciona una forma simplificada de implementar
 * overlays en Angular. Maneja automáticamente la lógica de mostrar/ocultar el overlay y
 * establece la referencia del trigger.
 *
 * @example
 * ```html
 * <button appBaseOverlayTrigger [overlay]="miOverlay">
 *   Trigger
 * </button>
 * <app-base-overlay #miOverlay>
 *   Contenido del overlay
 * </app-base-overlay>
 * ```
 *
 * @export
 * @class BaseOverlayTriggerDirective
 * @extends {CdkOverlayOrigin}
 */
@Directive({
	selector: '[appBaseOverlayTrigger]',
	providers: [{ provide: CdkOverlayOrigin, useExisting: BaseOverlayTriggerDirective }],
	exportAs: 'cdkOverlayOrigin',
})
export class BaseOverlayTriggerDirective extends CdkOverlayOrigin {
	/**
	 * Referencia al componente overlay que se controlará
	 * @description
	 * Esta propiedad debe ser una referencia al componente BaseOverlayComponent
	 * que se desea controlar. Se establece mediante el selector de la directiva.
	 *
	 * @type {BaseOverlayComponent}
	 * @memberof BaseOverlayTriggerDirective
	 */
	@Input('appBaseOverlayTrigger') overlay!: BaseOverlayComponent;

	/**
	 * Comportamiento del click en el trigger
	 * @description
	 * Define cómo debe comportarse el overlay cuando se hace click en el trigger:
	 * - 'toggle': Alterna entre abrir y cerrar el overlay (comportamiento por defecto)
	 * - 'open': Solo abre el overlay
	 * - 'close': Solo cierra el overlay
	 *
	 * @type {'toggle' | 'open' | 'close'}
	 * @memberof BaseOverlayTriggerDirective
	 */
	@Input() triggerClickBehaviour: 'toggle' | 'open' | 'close' = 'toggle';

	/**
	 * EventEmitter que se dispara cuando se hace click en el trigger
	 * @description
	 * Este evento se emite cada vez que se hace click en el elemento que tiene
	 * la directiva aplicada. Permite a los componentes padres reaccionar al click
	 * del trigger si es necesario.
	 *
	 * @type {EventEmitter<void>}
	 * @memberof BaseOverlayTriggerDirective
	 */
	@Output() triggerClick = new EventEmitter<void>();

	/**
	 * Crea una instancia de BaseOverlayTriggerDirective
	 * @memberof BaseOverlayTriggerDirective
	 */
	constructor() {
		super(inject(ElementRef));
	}

	/**
	 * Maneja el evento click en el elemento trigger
	 * @description
	 * Este método se ejecuta automáticamente cuando se hace click en el elemento
	 * que tiene la directiva aplicada. Establece la referencia del trigger en el
	 * overlay y maneja su visibilidad según el comportamiento configurado.
	 *
	 * @memberof BaseOverlayTriggerDirective
	 */
	@HostListener('click')
	onClick(): void {
		if (this.overlay) {
			this.overlay.trigger = this;

			// Manejar el comportamiento según triggerClickBehaviour
			switch (this.triggerClickBehaviour) {
				case 'open':
					void this.overlay.openOverlay();
					break;
				case 'close':
					void this.overlay.closeOverlay();
					break;
				case 'toggle':
				default:
					this.overlay.toggleOverlay();
					break;
			}
		}
		this.triggerClick.emit();
	}
}
