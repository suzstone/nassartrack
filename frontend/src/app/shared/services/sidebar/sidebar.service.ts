import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

/**
 * Servicio que maneja el estado y la funcionalidad del sidebar de la aplicación.
 * Permite controlar la expansión/colapso del sidebar y mantiene su estado en localStorage.
 *
 * @export
 * @class SidebarService
 */
@Injectable({
	providedIn: 'root',
})
export class SidebarService {
	/**
	 * BehaviorSubject que mantiene el estado actual del sidebar (expandido/colapsado)
	 * @private
	 */
	private sidebarExpandedSubject = new BehaviorSubject<boolean>(false);

	/**
	 * Observable público que emite el estado actual del sidebar
	 * @public
	 */
	sidebarExpanded$ = this.sidebarExpandedSubject.asObservable();

	constructor() {
		this.initializeSidebarState();
	}

	/**
	 * Inicializa el estado del sidebar basado en el valor guardado en localStorage.
	 * Si existe un estado guardado, lo restaura y actualiza las clases CSS correspondientes.
	 * @private
	 */
	private initializeSidebarState(): void {
		const savedState = localStorage.getItem('sidebarExpanded');
		if (savedState !== null) {
			this.sidebarExpandedSubject.next(savedState === 'true');
			this.updateSidebarClass(savedState === 'true');
		}
	}

	/**
	 * Alterna el estado del sidebar entre abierto/cerrado y expandido/colapsado.
	 * Actualiza el estado en el BehaviorSubject y las clases CSS correspondientes.
	 * @public
	 */
	toggleSidebar(): void {
		const currentState = this.sidebarExpandedSubject.value;
		this.sidebarExpandedSubject.next(!currentState);
		this.updateSidebarClass(!currentState);
	}

	/**
	 * Cierra el sidebar y lo colapsa.
	 * Actualiza el estado en el BehaviorSubject y las clases CSS correspondientes.
	 * @public
	 */
	closeSidebar(): void {
		this.sidebarExpandedSubject.next(false);
		this.updateSidebarClass(false);
	}

	/**
	 * Actualiza las clases CSS del body y el estado en localStorage según el estado del sidebar.
	 * @private
	 * @param {boolean} isOpen - Indica si el sidebar debe estar expandido (true) o colapsado (false)
	 */
	private updateSidebarClass(isOpen: boolean): void {
		if (isOpen) {
			document.querySelector('body')!.classList.add('sidebar-expanded');
			localStorage.setItem('sidebarExpanded', 'true');
		} else {
			document.querySelector('body')!.classList.remove('sidebar-expanded');
			localStorage.setItem('sidebarExpanded', 'false');
		}
	}
}
