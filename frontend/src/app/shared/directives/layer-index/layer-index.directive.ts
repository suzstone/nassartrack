/**
 * Directiva que maneja el índice de capas (z-index) de elementos HTML.
 * Permite controlar el orden de apilamiento de elementos en la interfaz.
 *
 * @description
 * Esta directiva se utiliza para gestionar dinámicamente el z-index de elementos HTML.
 * Es especialmente útil cuando se necesita controlar el orden de apilamiento de elementos
 * superpuestos en la interfaz de usuario.
 *
 * @example
 * ```html
 * <div appLayerIndex="5">Elemento con z-index 5</div>
 * <div appLayerIndex="10">Elemento con z-index 10</div>
 * ```
 *
 * @usage
 * Para usar esta directiva, simplemente agregue el atributo [appLayerIndex] a cualquier
 * elemento HTML y asigne un valor numérico. El elemento con el valor más alto aparecerá
 * por encima de los elementos con valores más bajos.
 */
import { Directive, ElementRef, Input, OnDestroy, OnInit } from '@angular/core';
import { LayerIndexService } from './layer-index.service';

@Directive({
	selector: '[appLayerIndex]',
	standalone: true,
})
export class LayerIndexDirective implements OnInit, OnDestroy {
	/**
	 * Input que recibe el valor del índice de capa.
	 * Por defecto es 0 si no se especifica un valor.
	 *
	 * @param value - El valor numérico que determina el orden de apilamiento del elemento.
	 * Valores más altos hacen que el elemento aparezca por encima de elementos con valores más bajos.
	 */
	@Input('appLayerIndex') value: number = 0;

	/**
	 * Constructor de la directiva.
	 * @param elementRef - Referencia al elemento HTML donde se aplica la directiva
	 * @param layerIndexService - Servicio que gestiona los índices de capa y mantiene
	 * el registro de todos los elementos con z-index dinámico
	 */
	constructor(
		private elementRef: ElementRef<HTMLElement>,
		private layerIndexService: LayerIndexService
	) {}

	/**
	 * Se ejecuta cuando la directiva se inicializa.
	 * Registra el elemento en el servicio de índices de capa.
	 *
	 * @description
	 * Este método se llama automáticamente cuando la directiva se inicializa.
	 * Registra el elemento en el servicio para que pueda ser gestionado
	 * junto con otros elementos que utilizan esta directiva.
	 */
	ngOnInit(): void {
		this.layerIndexService.register(this.elementRef.nativeElement, this.value);
	}

	/**
	 * Se ejecuta cuando la directiva se destruye.
	 * Elimina el registro del elemento del servicio de índices de capa.
	 *
	 * @description
	 * Este método se llama automáticamente cuando la directiva se destruye.
	 * Es importante para limpiar los recursos y evitar memory leaks,
	 * eliminando el registro del elemento del servicio.
	 */
	ngOnDestroy(): void {
		this.layerIndexService.unregister(this.elementRef.nativeElement);
	}
}
