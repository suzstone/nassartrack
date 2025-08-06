import { Injectable, NgZone } from '@angular/core';

/**
 * Servicio que maneja la ejecución de callbacks en cada frame de animación.
 * Utiliza requestAnimationFrame para optimizar el rendimiento y sincronizar
 * con el ciclo de renderizado del navegador.
 *
 * Este servicio es útil para:
 * - Animaciones suaves y eficientes
 * - Actualizaciones de estado que necesitan sincronizarse con el ciclo de renderizado
 * - Operaciones que deben ejecutarse en cada frame de animación
 *
 * Características principales:
 * - Ejecuta callbacks fuera de la zona de Angular para mejor rendimiento
 * - Gestiona automáticamente el ciclo de vida de la animación
 * - Permite agregar y remover callbacks dinámicamente
 *
 * @example
 * ```typescript
 * constructor(private frameTick: FrameTickService) {
 *   // Registrar un callback
 *   this.frameTick.addCallback(() => {
 *     // Tu código aquí
 *   });
 * }
 * ```
 */
@Injectable({
	providedIn: 'root',
})
export class FrameTickService {
	/** ID del frame de animación actual, null si no hay animación activa */
	private animationFrameId: number | null = null;

	/** Lista de callbacks a ejecutar en cada frame */
	private callbacks: (() => void)[] = [];

	/**
	 * Constructor del servicio
	 * @param ngZone Servicio de zona de Angular para ejecutar código fuera de la zona
	 */
	constructor(private ngZone: NgZone) {}

	/**
	 * Inicia el ciclo de animación si no está activo.
	 * Ejecuta el tick fuera de la zona de Angular para mejor rendimiento.
	 *
	 * @internal
	 * Este método se llama automáticamente al agregar callbacks
	 */
	start() {
		if (this.animationFrameId === null) {
			this.ngZone.runOutsideAngular(() => this.tick());
		}
	}

	/**
	 * Función que se ejecuta en cada frame de animación.
	 * Ejecuta todos los callbacks registrados y programa el siguiente frame.
	 *
	 * @internal
	 * Esta función se ejecuta fuera de la zona de Angular para optimizar el rendimiento
	 */
	private tick = () => {
		this.callbacks.forEach(cb => cb());
		this.animationFrameId = requestAnimationFrame(this.tick);
	};

	/**
	 * Registra un nuevo callback para ser ejecutado en cada frame.
	 * Inicia automáticamente el ciclo de animación si es necesario.
	 *
	 * @param callback Función a ejecutar en cada frame
	 * @returns void
	 *
	 * @example
	 * ```typescript
	 * this.frameTick.addCallback(() => {
	 *   // Actualizar posición de un elemento
	 *   this.updatePosition();
	 * });
	 * ```
	 */
	addCallback(callback: () => void) {
		this.callbacks.push(callback);
		this.start();
		console.log('addCallback');
	}

	/**
	 * Elimina un callback previamente registrado.
	 * Si no quedan callbacks, detiene el ciclo de animación.
	 *
	 * @param callback Función a eliminar de la lista de callbacks
	 * @returns void
	 *
	 * @example
	 * ```typescript
	 * const myCallback = () => {
	 *   // Lógica del callback
	 * };
	 * this.frameTick.addCallback(myCallback);
	 * // Más tarde...
	 * this.frameTick.removeCallback(myCallback);
	 * ```
	 */
	removeCallback(callback: () => void) {
		this.callbacks = this.callbacks.filter(cb => cb !== callback);

		if (this.callbacks.length === 0 && this.animationFrameId !== null) {
			cancelAnimationFrame(this.animationFrameId);
			this.animationFrameId = null;
		}
	}

	public get frameId() {
		return this.animationFrameId;
	}

	public get registeredCallbacks() {
		return this.callbacks;
	}
}
