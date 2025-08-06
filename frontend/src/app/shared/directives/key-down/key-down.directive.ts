import {
	Directive,
	ElementRef,
	EventEmitter,
	HostListener,
	Input,
	Output,
	OnInit,
	OnDestroy,
} from '@angular/core';
import { LayerIndexService } from '../layer-index';
import { Subscription } from 'rxjs';

/**
 * Imports siempre al inicio sin agregar comentarios
 *
 * KeyDownDirective
 *
 * Directiva que permite escuchar eventos de teclado específicos a nivel de ventana.
 *
 * Esta directiva se puede aplicar a cualquier elemento del DOM y emitirá un evento
 * cuando se presione la tecla especificada. Se integra con el sistema de capas para
 * asegurar que solo el elemento más superficial en la pila de capas responda a los
 * eventos de teclado.
 *
 * @example
 * ```html
 * <div [appKeyDown]="'Escape'" (keyDownTriggered)="onEscapePressed($event)">
 *   Contenido
 * </div>
 * ```
 *
 * @inputs
 * - appKeyDown: string - La tecla específica a escuchar (ej: 'Escape', 'Enter', 'ArrowUp')
 *
 * @outputs
 * - keyDownTriggered: EventEmitter<KeyboardEvent> - Se emite cuando se presiona la tecla especificada
 *
 * @requires LayerIndexService - Servicio que gestiona el índice de capas para elementos superpuestos
 */
@Directive({
	selector: '[appKeyDown]',
})
export class KeyDownDirective implements OnInit, OnDestroy {
	/**
	 * Input que recibe la tecla a escuchar.
	 * Debe ser el nombre exacto de la tecla (ej: 'Escape', 'Enter', 'ArrowUp', etc.)
	 * @see https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/key/Key_Values
	 */
	@Input('appKeyDown') appKeyDown!: string;

	/**
	 * EventEmitter que se dispara cuando se presiona la tecla especificada.
	 * Emite el evento KeyboardEvent completo para permitir acceso a toda la información
	 * del evento si es necesario.
	 *
	 * El evento solo se emite si:
	 * 1. El elemento no está registrado en el sistema de capas, o
	 * 2. El elemento es el más superficial en la pila de capas
	 */
	@Output() keyDownTriggered = new EventEmitter<KeyboardEvent>();

	/**
	 * Indica si el elemento está registrado en el sistema de capas
	 */
	private isLayerRegistered = false;

	/**
	 * Suscripción al servicio de capas para mantener actualizado el estado de registro
	 */
	private subscription: Subscription;

	/**
	 * Constructor de la directiva
	 * @param elementRef - Referencia al elemento del DOM donde se aplica la directiva
	 * @param layerIndexService - Servicio que gestiona el índice de capas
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
	 * Escucha el evento keydown a nivel de ventana.
	 * Este método se ejecuta cada vez que se presiona una tecla en la ventana.
	 *
	 * Lógica de emisión de eventos:
	 * 1. Verifica si la tecla presionada coincide con la tecla especificada
	 * 2. Si el elemento no está registrado en el sistema de capas, emite el evento
	 * 3. Si está registrado, verifica si es el elemento más superficial
	 * 4. Solo emite el evento si es el elemento más superficial
	 *
	 * @param event - El evento KeyboardEvent que contiene información sobre la tecla presionada
	 */
	@HostListener('window:keydown', ['$event'])
	onKeydown(event: KeyboardEvent): void {
		if (event.key === this.appKeyDown) {
			// Si no está registrado, emite el evento
			if (!this.isLayerRegistered) {
				this.keyDownTriggered.emit(event);
				return;
			}

			// Si está registrado, verifica si es el más superficial
			const isTopMost = this.layerIndexService.isTopMost(this.elementRef.nativeElement);

			// Solo emite el evento si es el elemento más superficial
			if (isTopMost) {
				this.keyDownTriggered.emit(event);
			}
		}
	}
}
