import { Directive, EventEmitter, HostListener, Output } from '@angular/core';

/**
 * Directiva personalizada que detiene la propagación del evento click
 * y emite el evento solo para el elemento donde se aplica.
 *
 * Esta directiva es útil cuando se necesita evitar que un evento click
 * se propague a elementos padres, especialmente en situaciones donde
 * hay elementos anidados con sus propios manejadores de eventos.
 *
 * @example
 * ```html
 * <!-- Uso básico -->
 * <button appClickStop (clickStop)="onClick($event)">Click me</button>
 *
 * <!-- Uso con elementos anidados -->
 * <div (click)="onParentClick()">
 *   <button appClickStop (clickStop)="onChildClick()">Click me</button>
 * </div>
 * ```
 *
 * @description
 * La directiva intercepta el evento click nativo, detiene su propagación
 * y emite un nuevo evento que puede ser manejado por el componente padre.
 * Esto es particularmente útil en:
 * - Menús desplegables
 * - Modales y diálogos
 * - Elementos interactivos anidados
 * - Cualquier situación donde se necesite aislar eventos click
 */
@Directive({
	selector: '[appClickStop]',
})
export class ClickStopDirective {
	/**
	 * EventEmitter que emite el evento click cuando ocurre en el elemento
	 * donde se aplica la directiva.
	 *
	 * @description
	 * Este evento no se propagará a los elementos padres, permitiendo
	 * un manejo aislado del click en el elemento específico.
	 *
	 * @type {EventEmitter<Event>}
	 */
	@Output() clickStop = new EventEmitter<Event>();

	/**
	 * Método que se ejecuta cuando ocurre un evento click en el elemento
	 * donde se aplica la directiva.
	 *
	 * @param event - El evento click original del DOM
	 * @description
	 * Este método:
	 * 1. Detiene la propagación del evento click
	 * 2. Emite un nuevo evento que puede ser manejado por el componente
	 */
	@HostListener('click', ['$event'])
	public onClick(event: Event): void {
		// Detiene la propagación del evento click hacia los elementos padres
		event.stopPropagation();
		// Emite el evento click para que pueda ser manejado por el componente
		this.clickStop.emit(event);
	}
}
