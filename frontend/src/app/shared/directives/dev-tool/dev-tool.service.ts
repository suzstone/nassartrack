import { Injectable, TemplateRef } from '@angular/core';
import { Subject } from 'rxjs';

/**
 * Servicio que gestiona las herramientas de desarrollo (dev tools) en la aplicación.
 * Permite registrar y desregistrar herramientas de desarrollo que pueden ser utilizadas
 * durante el desarrollo y depuración de la aplicación.
 *
 * @example
 * ```typescript
 * // Registrar una herramienta
 * DevToolService.registerTool(uuid, 'Mi Herramienta', 'app-component', templateRef);
 *
 * // Desregistrar una herramienta
 * DevToolService.unregisterTool(uuid);
 * ```
 */
@Injectable({
	providedIn: 'root',
})
export class DevToolService {
	/**
	 * Array estático que almacena todas las herramientas de desarrollo registradas.
	 * Cada herramienta contiene:
	 * - uuid: Identificador único de la herramienta
	 * - toolName: Nombre descriptivo de la herramienta
	 * - hostComponent: Componente que aloja la herramienta
	 * - template: Referencia al template de la herramienta
	 */
	static tools: {
		uuid: string;
		toolName: string;
		hostComponent: string;
		template: TemplateRef<any>;
	}[] = [];

	/**
	 * Subject que emite eventos cuando se registra o desregistra una herramienta.
	 * Útil para notificar a los componentes suscritos sobre cambios en las herramientas disponibles.
	 */
	static toolRegistered = new Subject<any>();

	/**
	 * Registra una nueva herramienta de desarrollo en el sistema.
	 *
	 * @param uuid - Identificador único de la herramienta
	 * @param toolName - Nombre descriptivo de la herramienta
	 * @param hostComponent - Componente que aloja la herramienta
	 * @param template - Referencia al template de la herramienta
	 */
	static registerTool(
		uuid: string,
		toolName: string,
		hostComponent: string,
		template: TemplateRef<any>
	): void {
		const tool = {
			uuid: uuid,
			toolName: toolName,
			hostComponent: hostComponent,
			template: template,
		};

		this.tools.push(tool);
		this.toolRegistered.next({});
	}

	/**
	 * Desregistra una herramienta de desarrollo del sistema.
	 *
	 * @param uuid - Identificador único de la herramienta a desregistrar
	 */
	static unregisterTool(uuid: string): void {
		this.tools.splice(this.tools.findIndex(tool => tool.uuid == uuid));
		this.toolRegistered.next({});
	}
}
