import { Directive, Input, TemplateRef, ViewContainerRef } from '@angular/core';

/**
 * Interfaz que define la estructura del contexto para la directiva NgLet
 * @template T - Tipo genérico para el valor que se almacenará
 */
interface LetContext<T = any> {
	$implicit: { value: T }; // Valor accesible directamente en el template
	ngLet: { value: T }; // Valor accesible a través de la directiva
}

/**
 * Directiva estructural personalizada que permite declarar variables locales en el template de Angular.
 *
 * Esta directiva es útil para crear variables temporales que solo existen en el scope del template
 * donde se utiliza, sin necesidad de declararlas en el componente.
 *
 * @example
 * ```html
 * <!-- Uso básico -->
 * <div *ngLet="false as varName">
 *   <button (click)="varName.value = true">Activar</button>
 * </div>
 *
 * <!-- Uso con valores complejos -->
 * <div *ngLet="user$ | async as user">
 *   <p>Nombre: {{user.name}}</p>
 * </div>
 * ```
 *
 * @description
 * La directiva crea un contexto local que mantiene el estado de la variable.
 * El valor puede ser accedido de dos formas:
 * 1. A través de la variable local declarada (ej: varName.value)
 * 2. A través del contexto implícito
 *
 * @selector [ngLet]
 *
 * @property {any} ngLet - Input que permite asignar el valor a la variable local.
 *                        Actualiza tanto el valor implícito como el valor de ngLet en el contexto.
 *
 * @interface LetContext<T>
 * @property {$implicit: {value: T}} - Valor accesible directamente en el template
 * @property {ngLet: {value: T}} - Valor accesible a través de la directiva
 */
@Directive({
	selector: '[ngLet]',
})
export class NgLetDirective {
	/**
	 * Contexto que mantiene el estado de la variable local
	 * Inicializado con valores nulos que serán actualizados por el input
	 */
	private context: LetContext = {
		$implicit: { value: null },
		ngLet: { value: null },
	};

	/**
	 * Constructor de la directiva
	 * @param viewContainer - Referencia al contenedor de vistas donde se insertará el template
	 * @param templateRef - Referencia al template que se renderizará
	 */
	constructor(
		private viewContainer: ViewContainerRef,
		private templateRef: TemplateRef<LetContext>
	) {
		// Crea una vista embebida con el contexto inicial
		this.viewContainer.createEmbeddedView(this.templateRef, this.context);
	}

	/**
	 * Input que permite asignar un valor a la variable local
	 * Actualiza tanto el valor implícito como el valor de ngLet
	 * @param value - Valor que se asignará a la variable local
	 */
	@Input()
	set ngLet(value: any) {
		this.context.ngLet.value = value;
		this.context.$implicit.value = value;
	}
}
