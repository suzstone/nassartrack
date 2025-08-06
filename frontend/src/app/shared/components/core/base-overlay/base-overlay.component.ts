import {
	CdkOverlayOrigin,
	ConnectedPosition,
	FlexibleConnectedPositionStrategy,
	OverlayModule,
} from '@angular/cdk/overlay';
import { Component, ElementRef, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { ClickOutsideDirective } from '../../../directives/click-outside/click-outside.directive';
import { LayerIndexDirective } from '../../../directives/layer-index/layer-index.directive';
import { ScrollOutsideDirective } from '../../../directives/scroll-outside/scroll-outside.directive';

/**
 * Componente base para crear overlays en la aplicación.
 * Este componente proporciona la funcionalidad básica para mostrar/ocultar
 * contenido en un overlay usando Angular CDK.
 *
 * @description
 * El BaseOverlayComponent es un componente reutilizable que implementa la funcionalidad
 * básica de overlays usando Angular CDK. Permite mostrar contenido flotante sobre
 * otros elementos de la interfaz, con control total sobre su posicionamiento y comportamiento.
 *
 * @example
 * ```html
 * <button #trigger="cdkOverlayOrigin" cdkOverlayOrigin>
 *   Abrir Overlay
 * </button>
 *
 * <app-base-overlay [trigger]="trigger">
 *   <div>Contenido del overlay</div>
 * </app-base-overlay>
 * ```
 *
 * @dependencies
 * - @angular/cdk/overlay
 * - ClickOutsideDirective
 * - LayerIndexDirective
 * - ScrollOutsideDirective
 */
@Component({
	selector: 'app-base-overlay',
	templateUrl: './base-overlay.component.html',
	styleUrls: ['./base-overlay.component.scss'],
	imports: [OverlayModule, ClickOutsideDirective, LayerIndexDirective, ScrollOutsideDirective],
})
export class BaseOverlayComponent {
	/**
	 * Referencia al elemento del overlay
	 */
	@ViewChild('overlayElement', { static: false }) overlayElementRef!: ElementRef<HTMLElement>;

	/**
	 * Referencia al elemento que activará el overlay.
	 * Debe ser una instancia de CdkOverlayOrigin.
	 *
	 * @required
	 * @example
	 * ```html
	 * <button #trigger="cdkOverlayOrigin" cdkOverlayOrigin>
	 *   <app-base-overlay [trigger]="trigger">
	 * ```
	 */
	@Input() trigger!: CdkOverlayOrigin;

	/**
	 * Estado actual del overlay (abierto/cerrado).
	 *
	 * @internal
	 * @default false
	 */
	isOpen = false;

	/**
	 * Posiciones de conexión para el overlay.
	 * Define cómo se posicionará el overlay en relación con el trigger.
	 * Si no se proporciona, se usará la posición automática por defecto.
	 *
	 * @optional
	 * @example
	 * ```typescript
	 * positions: ConnectedPosition[] = [
	 *   {
	 *     originX: 'start',
	 *     originY: 'bottom',
	 *     overlayX: 'start',
	 *     overlayY: 'top'
	 *   }
	 * ];
	 * ```
	 */
	@Input() positions?: ConnectedPosition[];

	/**
	 * Estrategia de posicionamiento para el overlay.
	 * Si no se proporciona, se usará la estrategia por defecto basada en las posiciones.
	 *
	 * @optional
	 */
	@Input() positionStrategy?: FlexibleConnectedPositionStrategy;

	/**
	 * Determina si el overlay se debe cerrar cuando se hace clic fuera de él.
	 *
	 * @optional
	 * @default true
	 * @example
	 * ```html
	 * <app-base-overlay [shouldCloseOnClickOutside]="false">
	 * ```
	 */
	@Input() shouldCloseOnClickOutside = true;

	/**
	 * Determina si el overlay se debe cerrar cuando se hace scroll fuera de él.
	 *
	 * @optional
	 * @default true
	 * @example
	 * ```html
	 * <app-base-overlay [shouldCloseOnScrollOutside]="false">
	 * ```
	 */
	@Input() shouldCloseOnScrollOutside = true;

	/**
	 * Evento emitido cuando el overlay se abre.
	 *
	 * @event
	 * @example
	 * ```html
	 * <app-base-overlay (overlayOpen)="onOverlayOpen()">
	 * ```
	 */
	@Output() overlayOpen = new EventEmitter<void>();

	/**
	 * Evento emitido cuando el overlay se cierra.
	 *
	 * @event
	 * @example
	 * ```html
	 * <app-base-overlay (overlayClose)="onOverlayClose()">
	 * ```
	 */
	@Output() overlayClose = new EventEmitter<void>();

	constructor() {}

	/**
	 * Obtiene el origen del overlay.
	 * @returns La referencia al elemento trigger.
	 * @internal
	 */
	get overlayOrigin(): CdkOverlayOrigin {
		return this.trigger;
	}

	/**
	 * Alterna el estado del overlay entre abierto y cerrado.
	 * Emite eventos correspondientes según el nuevo estado.
	 *
	 * @example
	 * ```typescript
	 * // En el componente padre
	 * toggleOverlay() {
	 *   this.baseOverlay.toggleOverlay();
	 * }
	 * ```
	 */
	toggleOverlay() {
		this.isOpen = !this.isOpen;
		if (this.isOpen) {
			this.overlayOpen.emit();
		} else {
			this.overlayClose.emit();
		}
	}

	/**
	 * Abre el overlay si está cerrado.
	 * Emite el evento overlayOpen.
	 *
	 * @example
	 * ```typescript
	 * // En el componente padre
	 * openOverlay() {
	 *   this.baseOverlay.openOverlay();
	 * }
	 * ```
	 */
	openOverlay() {
		if (!this.isOpen) {
			this.isOpen = true;
			this.overlayOpen.emit();
		}
	}

	/**
	 * Cierra el overlay si está abierto.
	 *
	 * @param async Si es true, el método será asíncrono y esperará un tick antes de completar
	 * @returns Promise<void> si async es true, void si es false
	 *
	 * @example
	 * ```typescript
	 * // Cierre síncrono
	 * this.baseOverlay.closeOverlay();
	 *
	 * // Cierre asíncrono
	 * await this.baseOverlay.closeOverlay(true);
	 * ```
	 */
	closeOverlay(async: boolean = false): void | Promise<void> {
		const closeLogic = () => {
			this.isOpen = false;
			this.overlayClose.emit();
		};

		if (this.isOpen) {
			if (async) {
				setTimeout(() => {
					closeLogic();
				}, 0);
			} else {
				closeLogic();
			}
		}
	}

	/**
	 * Maneja el evento de clic fuera del overlay.
	 * Cierra el overlay si shouldCloseOnClickOutside es true.
	 *
	 * @internal
	 */
	onClickOutside() {
		if (this.shouldCloseOnClickOutside && this.isOpen) {
			void this.closeOverlay();
		}
	}

	/**
	 * Maneja el evento de scroll fuera del overlay.
	 * Cierra el overlay si shouldCloseOnScrollOutside es true.
	 *
	 * @internal
	 */
	onScrollOutside() {
		if (this.shouldCloseOnScrollOutside && this.isOpen) {
			void this.closeOverlay();
		}
	}

	/**
	 * Verifica si el overlay contiene el elemento especificado.
	 *
	 * @param element El elemento HTML a verificar
	 * @returns true si el overlay contiene el elemento, false en caso contrario
	 *
	 * @example
	 * ```typescript
	 * const isContained = this.baseOverlay.containsElement(someElement);
	 * if (isContained) {
	 *   // El elemento está dentro del overlay
	 * }
	 * ```
	 */
	containsElement(element: HTMLElement): boolean {
		if (!this.overlayElementRef?.nativeElement) {
			return false;
		}

		return this.overlayElementRef.nativeElement.contains(element);
	}
}
