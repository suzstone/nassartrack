import {
	Directive,
	TemplateRef,
	Self,
	ElementRef,
	Input,
	Output,
	EventEmitter,
	OnDestroy,
} from '@angular/core';
import { ViewContainerRef } from '@angular/core';
import { DevToolService } from './dev-tool.service';
import { v4 as uuidv4 } from 'uuid';

/**
 * Directiva que permite registrar componentes como herramientas de desarrollo.
 * Esta directiva se utiliza para marcar componentes que deben ser registrados
 * como herramientas de desarrollo en el sistema.
 *
 * @example
 * ```html
 * <div appDevTool [registerTool]="'Mi Herramienta'">
 *   <!-- Contenido de la herramienta -->
 * </div>
 * ```
 */
@Directive({
	selector: '[appDevTool]',
	exportAs: 'appDevTool',
	standalone: true,
})
export class DevToolDirective implements OnDestroy {
	/**
	 * Identificador único generado para esta instancia de la herramienta.
	 * Se utiliza para rastrear y desregistrar la herramienta cuando se destruye.
	 */
	private uuid: string = uuidv4();

	/**
	 * Constructor de la directiva.
	 *
	 * @param templateRef - Referencia al template donde se aplica la directiva
	 * @param viewContainerRef - Referencia al contenedor de la vista
	 */
	constructor(
		private templateRef: TemplateRef<any>,
		private viewContainerRef: ViewContainerRef
	) {}

	/**
	 * Setter que registra la herramienta en el sistema cuando se proporciona un nombre.
	 * Genera un nombre determinista basado en el nombre de la herramienta y el componente host.
	 *
	 * @param toolName - Nombre de la herramienta a registrar
	 */
	@Input() set registerTool(toolName: string) {
		const hostComponent = String(
			(this.viewContainerRef as any)['_hostLView'][0].tagName || ''
		).toLowerCase();
		const deterministicName = `${toolName.replaceAll(' ', '-').toLowerCase()}-${hostComponent}`;
		DevToolService.registerTool(this.uuid, toolName, hostComponent, this.templateRef);
	}

	/**
	 * Método del ciclo de vida que se ejecuta cuando la directiva se destruye.
	 * Se encarga de desregistrar la herramienta del sistema.
	 */
	ngOnDestroy() {
		DevToolService.unregisterTool(this.uuid);
	}
}
