import {
	Directive,
	ElementRef,
	EventEmitter,
	HostListener,
	Output,
	OnInit,
	OnDestroy,
	Input,
} from '@angular/core';
import { LayerIndexService } from '../layer-index';
import { Subscription } from 'rxjs';

/**
 * Directiva que detecta clics fuera del elemento al que está aplicada.
 * Útil para implementar funcionalidades como cerrar menús desplegables,
 * modales o cualquier elemento que necesite cerrarse al hacer clic fuera.
 *
 * @example
 * <!-- Uso básico -->
 * <div appClickOutside (clickOutside)="onClickOutside($event)">
 *   Contenido del menú
 * </div>
 *
 * <!-- Ignorando elementos específicos -->
 * <div appClickOutside
 *      [clickOutsideIgnoreElements]="[elementoAIgnorar]"
 *      (clickOutside)="onClickOutside($event)">
 *   Contenido del menú
 * </div>
 *
 * <!-- Two-way binding para clickOutsideIgnoreElements -->
 * <div appClickOutside
 *      [(clickOutsideIgnoreElements)]="elementosAIgnorar"
 *      (clickOutside)="onClickOutside($event)">
 *   Contenido del menú
 * </div>
 * ```
 *
 * Características principales:
 * - Detecta clics fuera del elemento
 * - Integración con el sistema de capas (LayerIndexService)
 * - Emite eventos solo para el elemento más superficial en la pila de capas
 * - Permite ignorar clicks en elementos específicos y sus hijos
 * - Soporte para two-way binding en clickOutsideIgnoreElements
 *
 * @property {EventEmitter<Event>} clickOutside - Evento que se emite cuando se detecta un clic fuera del elemento
 * @property {HTMLElement[]} clickOutsideIgnoreElements - Array de elementos cuyos clicks deben ser ignorados (two-way binding)
 *
 * @requires LayerIndexService - Servicio que gestiona el índice de capas para elementos superpuestos
 */
@Directive({
	selector: '[appClickOutside]',
	standalone: true,
})
export class ClickOutsideDirective implements OnInit, OnDestroy {
	/**
	 * EventEmitter que se dispara cuando se detecta un clic fuera del elemento.
	 * Emite el evento original para que el componente padre pueda manejarlo.
	 *
	 * El evento solo se emite si:
	 * 1. El elemento no está registrado en el sistema de capas, o
	 * 2. El elemento es el más superficial en la pila de capas
	 */
	@Output() clickOutside = new EventEmitter<Event>();

	/**
	 * EventEmitter para two-way binding de clickOutsideIgnoreElements
	 */
	@Output() clickOutsideIgnoreElementsChange = new EventEmitter<HTMLElement[] | null>();

	/**
	 * Array de elementos a ignorar al detectar clicks fuera
	 */
	private _clickOutsideIgnoreElements: HTMLElement[] | null = [];

	/**
	 * Getter para clickOutsideIgnoreElements
	 */
	@Input() get clickOutsideIgnoreElements(): HTMLElement[] | null {
		return this._clickOutsideIgnoreElements;
	}

	/**
	 * Setter para clickOutsideIgnoreElements con two-way binding
	 */
	set clickOutsideIgnoreElements(value: HTMLElement[] | null) {
		// Asegurarse de que siempre sea un array válido o null
		if (value && !Array.isArray(value)) {
			console.warn('ClickOutsideDirective: clickOutsideIgnoreElements debe ser un array o null');
			this._clickOutsideIgnoreElements = [];
		} else {
			this._clickOutsideIgnoreElements = value;
		}
		this.clickOutsideIgnoreElementsChange.emit(this._clickOutsideIgnoreElements);
	}

	/**
	 * Indica si el elemento está registrado en el sistema de capas
	 */
	private isLayerRegistered = false;

	/**
	 * Suscripción al servicio de capas para mantener actualizado el estado de registro
	 */
	private subscription: Subscription;

	/**
	 * Constructor de la directiva.
	 * @param elementRef Referencia al elemento del DOM donde se aplica la directiva
	 * @param layerIndexService Servicio que gestiona el índice de capas
	 */
	constructor(
		private elementRef: ElementRef<HTMLElement>,
		private layerIndexService: LayerIndexService
	) {
		// Suscribe al servicio de capas para mantener actualizado el estado de registro
		this.subscription = this.layerIndexService.getElements().subscribe(elements => {
			this.isLayerRegistered = elements.some(
				layer => layer.element === this.elementRef.nativeElement
			);
		});
	}

	ngOnInit(): void {
		// Inicialización adicional si es necesaria
	}

	ngOnDestroy(): void {
		// Limpieza de la suscripción al destruir la directiva
		if (this.subscription) {
			this.subscription.unsubscribe();
		}
	}

	/**
	 * Verifica si el click ocurrió dentro de alguno de los elementos a ignorar
	 * @param target Elemento donde ocurrió el click
	 * @returns true si el click debe ser ignorado
	 */
	private shouldIgnoreClick(target: HTMLElement): boolean {
		if (!this.clickOutsideIgnoreElements) {
			return false;
		}
		return this.clickOutsideIgnoreElements?.some(element => element.contains(target)) || false;
	}

	/**
	 * Escucha los clics en todo el documento.
	 * @param event Evento de clic capturado
	 */
	@HostListener('document:click', ['$event'])
	public onDocumentClick(event: Event): void {
		const target = event.target as HTMLElement;

		// Si el click debe ser ignorado, retornamos
		if (this.shouldIgnoreClick(target)) {
			return;
		}

		// Verifica si el clic ocurrió fuera del elemento
		if (!this.elementRef.nativeElement.contains(event.target as Node)) {
			// Si no está registrado, emite el evento
			if (!this.isLayerRegistered) {
				this.clickOutside.emit(event);
				return;
			}

			// Si está registrado, verifica si es el más superficial
			const isTopMost = this.layerIndexService.isTopMost(this.elementRef.nativeElement);

			// Solo emite el evento si es el elemento más superficial
			if (isTopMost) {
				this.clickOutside.emit(event);
			}
		}
	}
}
