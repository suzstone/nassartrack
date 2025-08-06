import { Directive, EventEmitter, HostListener, Output } from '@angular/core';

/**
 * Directiva personalizada para prevenir el comportamiento por defecto de eventos de clic
 * y emitir el evento para su manejo personalizado.
 *
 * Esta directiva es útil cuando se necesita:
 * - Prevenir la navegación por defecto en enlaces
 * - Evitar el comportamiento predeterminado de formularios
 * - Implementar lógica personalizada de clic
 *
 * @example
 * ```html
 * <!-- Uso básico -->
 * <button appClickPrevent (clickPrevent)="onClick($event)">Click me</button>
 *
 * <!-- Uso con enlace -->
 * <a href="/ruta" appClickPrevent (clickPrevent)="onLinkClick($event)">Enlace</a>
 * ```
 */
@Directive({
	selector: '[appClickPrevent]',
})
export class ClickPreventDirective {
	/**
	 * EventEmitter que emite el evento de clic después de prevenir su comportamiento por defecto.
	 * Permite que el componente padre maneje el evento de manera personalizada.
	 *
	 * @type {EventEmitter<Event>}
	 * @example
	 * ```typescript
	 * // En el componente padre
	 * onLinkClick(event: Event): void {
	 *   // Manejar el evento de clic personalizado
	 *   console.log('Clik prevenido:', event);
	 * }
	 * ```
	 */
	@Output() clickPrevent = new EventEmitter<Event>();

	/**
	 * Decorador que escucha el evento 'click' en el elemento host.
	 * Previene el comportamiento por defecto y emite el evento para su manejo personalizado.
	 *
	 * @param {Event} event - El evento de clic original
	 * @returns {void}
	 */
	@HostListener('click', ['$event'])
	onClick(event: Event): void {
		// Previene el comportamiento por defecto del evento (ej: navegación en enlaces)
		event.preventDefault();
		// Emite el evento para que el componente padre pueda manejarlo
		this.clickPrevent.emit(event);
	}
}
