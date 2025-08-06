import { Component, ElementRef, HostListener, QueryList, ViewChildren } from '@angular/core';
import { DevToolService } from '../../../directives/dev-tool/dev-tool.service';
import { CdkAccordionModule } from '@angular/cdk/accordion';
import { DragDropModule } from '@angular/cdk/drag-drop';
import { CommonModule } from '@angular/common';
import { DevToolDirective } from '../../../directives/dev-tool/dev-tool.directive';
import { DevToolTickServiceComponent } from '../dev-tool-tick-service/dev-tool-tick-service.component';
import { DevToolLayerIndexServiceComponent } from '../dev-tool-layer-index/dev-tool-layer-index.component';

/**
 * Componente que proporciona una interfaz para las herramientas de desarrollo.
 * Este componente permite mostrar y gestionar las herramientas de desarrollo registradas
 * en la aplicación, con funcionalidades para activar/desactivar el modo debug y
 * gestionar la visualización de las herramientas.
 *
 * @example
 * ```html
 * <app-dev-tools></app-dev-tools>
 * ```
 */
@Component({
	selector: 'app-dev-tools',
	templateUrl: './dev-tools.component.html',
	styleUrl: './dev-tools.component.scss',
	standalone: true,
	imports: [
		CommonModule,
		CdkAccordionModule,
		DragDropModule,
		DevToolDirective,
		DevToolTickServiceComponent,
		DevToolLayerIndexServiceComponent,
	],
})
export class DevToolsComponent {
	/**
	 * Referencia a los elementos del área de depuración en el template.
	 * Se utiliza para gestionar el z-index de las áreas de depuración.
	 */
	@ViewChildren('debugArea') debugAreas: QueryList<ElementRef> | undefined;

	/**
	 * Estado que indica si el modo de depuración está activo.
	 * Controla la visibilidad de las herramientas de desarrollo.
	 */
	debugActive: boolean = false;

	constructor() {}

	/**
	 * Manejador de eventos para la activación/desactivación del modo debug.
	 * Se activa con la tecla F9 o con un gesto de 5 dedos en dispositivos táctiles.
	 *
	 * @param $event - Evento que disparó el manejador
	 */
	@HostListener('document:keydown.f9', ['$event'])
	@HostListener('document:touchstart', ['$event'])
	onKeydownHandler($event: any) {
		if ($event.type == 'touchstart') {
			if ($event.touches.length > 5) this.debugActive = !this.debugActive;
			return;
		}

		this.debugActive = !this.debugActive;
	}

	/**
	 * Getter que proporciona acceso a las herramientas de desarrollo registradas.
	 * @returns Array de herramientas de desarrollo registradas
	 */
	get devTools() {
		return DevToolService.tools;
	}

	/**
	 * Manejador para el inicio del arrastre de una herramienta.
	 * Ajusta el z-index de las áreas de depuración para asegurar que la herramienta
	 * que se está arrastrando esté por encima de las demás.
	 *
	 * @param event - Evento de arrastre
	 */
	toolDragStarted(event: any) {
		this.debugAreas?.forEach(element => {
			(element.nativeElement as HTMLElement).style.zIndex = '';
		});

		const element = (event.source.element.nativeElement as HTMLElement)
			.parentNode as HTMLElement;
		element.style.zIndex = String(2000 + 1);
	}

	/**
	 * Manejador para el clic en una herramienta.
	 * Ajusta el z-index de las áreas de depuración para asegurar que la herramienta
	 * seleccionada esté por encima de las demás.
	 *
	 * @param event - Evento de clic
	 */
	toolClicked(event: any) {
		this.debugAreas?.forEach(element => {
			(element.nativeElement as HTMLElement).style.zIndex = '';
		});

		const element = event.parentNode as HTMLElement;
		element.style.zIndex = String(2000 + 1);
	}
}
