import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

/**
 * Servicio que maneja la gestión del tema de la aplicación (modo claro/oscuro).
 * Proporciona funcionalidades para:
 * - Detectar y aplicar la preferencia de tema del sistema
 * - Persistir la preferencia del usuario en localStorage
 * - Alternar entre modo claro y oscuro
 * - Notificar cambios en el tema a través de un Observable
 */
@Injectable({
	providedIn: 'root',
})
export class ThemeService {
	/**
	 * BehaviorSubject que mantiene el estado actual del modo oscuro
	 * @private
	 */
	private darkModeSubject = new BehaviorSubject<boolean>(false);

	/**
	 * Observable público que emite el estado actual del modo oscuro
	 * Los componentes pueden suscribirse a este observable para reaccionar a cambios en el tema
	 */
	darkMode$ = this.darkModeSubject.asObservable();

	constructor() {
		this.initializeTheme();
	}

	/**
	 * Inicializa el tema basado en la preferencia guardada en localStorage o la preferencia del sistema
	 * @private
	 */
	private initializeTheme(): void {
		const savedTheme = localStorage.getItem('darkMode');
		if (savedTheme !== null) {
			this.setDarkMode(savedTheme === 'true');
		} else {
			// Si no hay tema guardado, usar la preferencia del sistema
			const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
			this.setDarkMode(prefersDark);
		}
	}

	/**
	 * Alterna entre modo claro y oscuro
	 * Actualiza el estado y persiste la preferencia en localStorage
	 */
	toggleDarkMode(): void {
		this.setDarkMode(!this.darkModeSubject.value);
	}

	/**
	 * Establece el modo oscuro y actualiza las clases CSS y el colorScheme del documento
	 * @param isDark - true para modo oscuro, false para modo claro
	 * @private
	 */
	private setDarkMode(isDark: boolean): void {
		this.darkModeSubject.next(isDark);
		if (isDark) {
			document.documentElement.classList.add('dark');
			document.documentElement.style.colorScheme = 'dark';
		} else {
			document.documentElement.classList.remove('dark');
			document.documentElement.style.colorScheme = 'light';
		}
		localStorage.setItem('darkMode', isDark.toString());
	}
}
