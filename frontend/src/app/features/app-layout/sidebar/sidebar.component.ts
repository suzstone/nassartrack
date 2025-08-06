import { CommonModule } from '@angular/common';
import { Component, OnInit, OnDestroy } from '@angular/core';
import { ClickOutsideDirective } from '../../../shared/directives/click-outside/click-outside.directive';
import { ClickStopDirective } from '../../../shared/directives/click-stop/click-stop.directive';
import { KeyDownDirective } from '../../../shared/directives/key-down/key-down.directive';
import { ClickPreventDirective } from '../../../shared/directives/click-prevent/click-prevent.directive';
import { NgLetDirective } from '../../../shared/directives/ng-let/ng-let.directive';
import { LayerIndexDirective } from '../../../shared/directives/layer-index/layer-index.directive';
import { RoleIdBasedDirective } from '../../../shared/directives/role-id-based/role-id-based.directive';
import { Subscription } from 'rxjs';
import { SidebarService } from '../../../shared/services/sidebar/sidebar.service';
import { AuthService } from '../../../shared/services/auth.service';
import { IconComponent } from '../../../shared/components/ui/icon/icon.component';
import { RouterModule } from '@angular/router';

@Component({
	selector: 'app-sidebar',
	standalone: true,
	imports: [
		CommonModule,
		ClickOutsideDirective,
		ClickStopDirective,
		ClickPreventDirective,
		KeyDownDirective,
		NgLetDirective,
		LayerIndexDirective,
		RoleIdBasedDirective,
		IconComponent,
		RouterModule,
	],
	templateUrl: './sidebar.component.html',
	styleUrl: './sidebar.component.scss',
})
export class SidebarComponent implements OnInit, OnDestroy {
	sidebarExpanded = false;

	private subscription: Subscription;

	constructor(
		private sidebarService: SidebarService,
		private authService: AuthService
	) {
		this.subscription = this.sidebarService.sidebarExpanded$.subscribe(expanded => {
			this.sidebarExpanded = expanded;
		});
	}

	ngOnInit(): void {}

	ngOnDestroy(): void {
		this.subscription.unsubscribe();
	}

	/**
	 * Alterna el estado del sidebar entre abierto/cerrado y expandido/colapsado
	 */
	toggleSidebar(): void {
		this.sidebarService.toggleSidebar();
	}

	/**
	 * Cierra el sidebar y lo colapsa
	 */
	closeSidebar(): void {
		this.sidebarService.closeSidebar();
	}

	/**
	 * Retorna el texto del botón según el rol del usuario
	 */
	getUsersButtonText(): string {
		const currentUser = this.authService.getCurrentUser();
		if (currentUser) {
			// rol_id: 1 = Administrador, rol_id: 2 = Abogado
			return currentUser.rol_id === 1 ? 'Usuarios' : 'Clientes';
		}
		return 'Usuarios'; // Por defecto
	}
}
