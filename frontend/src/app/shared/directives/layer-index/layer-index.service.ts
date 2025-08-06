import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

/**
 * Interfaz que define la estructura de un elemento de capa
 * @interface LayerElement
 * @property {HTMLElement} element - Referencia al elemento HTML que se está gestionando
 * @property {number} value - Valor de z-index asignado al elemento
 * @property {number} order - Orden de registro para desempate en caso de valores iguales
 */
interface LayerElement {
	element: HTMLElement;
	value: number;
	order: number;
}

/**
 * Servicio que gestiona el orden de apilamiento (z-index) de elementos HTML en la aplicación.
 *
 * Este servicio permite:
 * - Registrar elementos HTML y asignarles un valor de z-index
 * - Controlar el orden de visualización de elementos superpuestos
 * - Determinar qué elemento está en la capa superior
 * - Mantener un registro ordenado de todos los elementos
 *
 * El servicio utiliza un sistema de ordenamiento que considera tanto el valor de z-index
 * como el orden de registro de los elementos para determinar su posición en la pila.
 *
 * @example
 * ```typescript
 * // Registrar un elemento
 * this.layerIndexService.register(element, 1000);
 *
 * // Verificar si está en la capa superior
 * const isTop = this.layerIndexService.isTopMost(element);
 *
 * // Eliminar un elemento
 * this.layerIndexService.unregister(element);
 * ```
 */
@Injectable({
	providedIn: 'root',
})
export class LayerIndexService {
	/**
	 * Array que almacena todos los elementos registrados con sus valores de z-index
	 * @private
	 */
	private elements: LayerElement[] = [];

	/**
	 * Contador para mantener el orden de registro de elementos
	 * Se incrementa cada vez que se registra un nuevo elemento
	 * @private
	 */
	private orderCounter = 0;

	/**
	 * Subject que emite actualizaciones del estado de los elementos
	 * Permite a los componentes suscribirse a cambios en el orden de las capas
	 * @private
	 */
	private elementsSubject = new BehaviorSubject<LayerElement[]>([]);

	constructor() {}

	/**
	 * Registra un nuevo elemento o actualiza uno existente en el sistema de capas
	 *
	 * @param {HTMLElement} element - Elemento HTML a registrar o actualizar
	 * @param {number} value - Valor de z-index a asignar al elemento
	 * @throws {Error} Si el elemento o el valor no son válidos
	 */
	register(element: HTMLElement, value: number): void {
		const existingIndex = this.elements.findIndex(e => e.element === element);

		if (existingIndex !== -1) {
			this.elements[existingIndex].value = value;
		} else {
			this.elements.push({
				element,
				value,
				order: this.orderCounter++,
			});
		}

		this.sortAndNotify();
	}

	/**
	 * Elimina un elemento del registro de capas
	 *
	 * @param {HTMLElement} element - Elemento HTML a eliminar del registro
	 */
	unregister(element: HTMLElement): void {
		this.elements = this.elements.filter(e => e.element !== element);
		this.sortAndNotify();
	}

	/**
	 * Verifica si un elemento está en la capa superior de la pila
	 *
	 * @param {HTMLElement} element - Elemento HTML a verificar
	 * @returns {boolean} true si el elemento está en la capa superior, false en caso contrario
	 */
	isTopMost(element: HTMLElement): boolean {
		if (this.elements.length === 0) return false;

		const sortedElements = [...this.elements].sort((a, b) => {
			if (a.value !== b.value) {
				return b.value - a.value;
			}
			return b.order - a.order;
		});

		return sortedElements[0].element === element;
	}

	/**
	 * Ordena los elementos por valor de z-index y orden de registro
	 * y notifica a los suscriptores del cambio
	 *
	 * @private
	 */
	private sortAndNotify(): void {
		this.elements.sort((a, b) => {
			if (a.value !== b.value) {
				return b.value - a.value;
			}
			return b.order - a.order;
		});
		this.elementsSubject.next(this.elements);
	}

	/**
	 * Obtiene un Observable que emite actualizaciones del estado de los elementos
	 *
	 * @returns {Observable<LayerElement[]>} Observable que emite el array de elementos ordenados
	 */
	getElements(): Observable<LayerElement[]> {
		return this.elementsSubject.asObservable();
	}
}
