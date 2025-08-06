import {
	Directive,
	ElementRef,
	EventEmitter,
	Output,
	OnInit,
	OnDestroy,
	Input,
} from '@angular/core';
import { LayerIndexService } from '../layer-index';
import { Subscription } from 'rxjs';
import { FrameTickService } from '../../services/frame-tick/frame-tick.service';

/**
 * Directiva que detecta eventos de scroll fuera del elemento al que está aplicada.
 * Utiliza el FrameTickService para optimizar el rendimiento y sincronizar con el ciclo de renderizado.
 *
 * Esta directiva es útil para:
 * - Cerrar menús desplegables cuando el usuario hace scroll fuera
 * - Ocultar modales o popups al hacer scroll
 * - Implementar comportamientos de "click outside" pero para scroll
 *
 * Características principales:
 * - Detecta scrolls en cualquier elemento del documento
 * - Optimiza el rendimiento usando FrameTickService
 * - Integración con el sistema de capas (LayerIndexService)
 * - Permite ignorar scrolls en elementos específicos
 * - Emite eventos solo para el elemento más superficial en la pila de capas
 *
 * @example
 * ```html
 * <!-- Uso básico -->
 * <div appScrollOutside (scrollOutside)="onScrollOutside($event)">
 *   Contenido del menú
 * </div>
 *
 * <!-- Ignorando elementos específicos -->
 * <div appScrollOutside
 *      [scrollOutsideIgnoreElements]="[elementoAIgnorar]"
 *      [scrollOutsideIgnoreSelectors]="['.clase-a-ignorar', '#id-a-ignorar']"
 *      [scrollOutsideEnabled]="true"
 *      (scrollOutside)="onScrollOutside($event)">
 *   Contenido del menú
 * </div>
 * ```
 */
@Directive({
	selector: '[appScrollOutside]',
	standalone: true,
})
export class ScrollOutsideDirective implements OnInit, OnDestroy {
	/**
	 * EventEmitter que se dispara cuando se detecta un scroll fuera del elemento.
	 * Emite el evento original para que el componente padre pueda manejarlo.
	 *
	 * El evento solo se emite si:
	 * 1. El elemento no está registrado en el sistema de capas, o
	 * 2. El elemento es el más superficial en la pila de capas
	 */
	@Output() scrollOutside = new EventEmitter<Event>();

	/**
	 * Array de elementos cuyos eventos de scroll deben ser ignorados.
	 * Útil para excluir elementos específicos de la detección.
	 *
	 * @example
	 * ```typescript
	 * // En el componente
	 * @ViewChild('elementoAIgnorar') elementoAIgnorar: ElementRef;
	 *
	 * // En el template
	 * <div appScrollOutside [scrollOutsideIgnoreElements]="[elementoAIgnorar.nativeElement]">
	 * ```
	 */
	@Input() scrollOutsideIgnoreElements: HTMLElement[] = [];

	/**
	 * Array de selectores CSS de elementos cuyos eventos de scroll deben ser ignorados.
	 * Útil para excluir elementos por clase o ID.
	 *
	 * @example
	 * ```typescript
	 * // Ignorar elementos con clase 'menu' o ID 'sidebar'
	 * <div appScrollOutside [scrollOutsideIgnoreSelectors]="['.menu', '#sidebar']">
	 * ```
	 */
	@Input() scrollOutsideIgnoreSelectors: string[] = [];

	/**
	 * Habilita o deshabilita la detección de scroll.
	 * Útil para controlar dinámicamente el comportamiento de la directiva.
	 *
	 * @default true
	 */
	@Input() scrollOutsideEnabled = true;

	/**
	 * Indica si el elemento está registrado en el sistema de capas.
	 * Se actualiza automáticamente a través de la suscripción al LayerIndexService.
	 */
	private isLayerRegistered = false;

	/**
	 * Suscripción al servicio de capas para mantener actualizado el estado de registro.
	 */
	private subscription: Subscription;

	/**
	 * Callback actual para el FrameTickService.
	 * Se actualiza con cada evento de scroll para optimizar el rendimiento.
	 */
	private frameCallback: (() => void) | null = null;

	/**
	 * Variable para almacenar el evento actual de scroll.
	 * Se usa en el callback del FrameTickService para procesar el evento en el siguiente frame.
	 */
	private currentEvent: Event | null = null;

	/**
	 * Referencia a la función onScroll vinculada al contexto de la directiva.
	 * Se utiliza para mantener la misma referencia de la función tanto al agregar
	 * como al remover el event listener, evitando problemas de memoria y asegurando
	 * una correcta limpieza de los listeners.
	 */
	private boundOnScroll: (event: Event) => void;

	/**
	 * Constructor de la directiva.
	 * @param elementRef Referencia al elemento del DOM donde se aplica la directiva
	 * @param layerIndexService Servicio que gestiona el índice de capas
	 * @param frameTickService Servicio que optimiza el rendimiento de las animaciones
	 */
	constructor(
		private elementRef: ElementRef<HTMLElement>,
		private layerIndexService: LayerIndexService,
		private frameTickService: FrameTickService
	) {
		// Vinculamos el método onScroll al contexto de la directiva una sola vez
		// para mantener una referencia consistente al agregar/remover el listener
		this.boundOnScroll = this.onScroll.bind(this);

		// Suscribe al servicio de capas para mantener actualizado el estado de registro
		this.subscription = this.layerIndexService.getElements().subscribe(elements => {
			this.isLayerRegistered = elements.some(
				layer => layer.element === this.elementRef.nativeElement
			);
		});
	}

	/**
	 * Inicializa la directiva.
	 * Agrega el listener de scroll al documento con captura para detectar eventos en cualquier elemento.
	 */
	ngOnInit(): void {
		document.addEventListener('scroll', this.boundOnScroll, true);
	}

	/**
	 * Limpia los recursos al destruir la directiva.
	 * Cancela suscripciones y remueve listeners para evitar memory leaks.
	 */
	ngOnDestroy(): void {
		if (this.subscription) {
			this.subscription.unsubscribe();
		}
		if (this.frameCallback) {
			this.frameTickService.removeCallback(this.frameCallback);
		}
		document.removeEventListener('scroll', this.boundOnScroll, true);
	}

	/**
	 * Verifica si el scroll ocurrió dentro de alguno de los elementos a ignorar.
	 * @param target Elemento donde ocurrió el scroll
	 * @returns true si el scroll debe ser ignorado
	 */
	private shouldIgnoreScroll(target: HTMLElement): boolean {
		if (this.scrollOutsideIgnoreElements.some(element => element.contains(target))) {
			return true;
		}

		return this.scrollOutsideIgnoreSelectors.some(selector => {
			const elements = document.querySelectorAll(selector);
			return Array.from(elements).some(element => element.contains(target));
		});
	}

	/**
	 * Maneja los eventos de scroll.
	 * Optimiza el rendimiento usando FrameTickService para procesar el evento en el siguiente frame.
	 * @param event Evento de scroll capturado
	 */
	private onScroll(event: Event): void {
		if (!this.scrollOutsideEnabled) {
			return;
		}

		this.currentEvent = event;

		if (this.frameCallback) {
			this.frameTickService.removeCallback(this.frameCallback);
		}

		this.frameCallback = () => {
			if (!this.currentEvent) return;

			const target = this.currentEvent.target as HTMLElement;

			if (this.shouldIgnoreScroll(target)) {
				return;
			}

			if (!this.elementRef.nativeElement.contains(this.currentEvent.target as Node)) {
				if (!this.isLayerRegistered) {
					this.scrollOutside.emit(this.currentEvent);
					return;
				}

				const isTopMost = this.layerIndexService.isTopMost(this.elementRef.nativeElement);

				if (isTopMost) {
					this.scrollOutside.emit(this.currentEvent);
				}
			}

			this.currentEvent = null;
		};

		this.frameTickService.addCallback(this.frameCallback);
	}
}
