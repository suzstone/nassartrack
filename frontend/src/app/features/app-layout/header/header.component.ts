import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { SidebarService } from '../../../shared/services/sidebar/sidebar.service';
import { ThemeService } from '../../../shared/services/theme/theme.service';
import { AuthService, User } from '../../../shared/services/auth.service';
import { ClickStopDirective } from '../../../shared/directives/click-stop/click-stop.directive';
import { KeyDownDirective } from '../../../shared/directives/key-down/key-down.directive';
import { LayerIndexDirective } from '../../../shared/directives/layer-index/layer-index.directive';
import { BaseOverlayComponent } from '../../../shared/components/core/base-overlay/base-overlay.component';
import { OverlayModule } from '@angular/cdk/overlay';
import { CdkOverlayOrigin } from '@angular/cdk/overlay';
import { NgIf, CommonModule } from '@angular/common';
import { BaseOverlayTriggerDirective } from '../../../shared/directives/base-overlay-trigger/base-overlay-trigger.directive';
import { NotificationPopupComponent } from '../notification-popup/notification-popup.component';
import { HeaderItemButtonComponent } from './header-item-button/header-item-button.component';
import { IconComponent } from '../../../shared/components/ui/icon/icon.component';
import { faker } from '@faker-js/faker';
import { Observable } from 'rxjs';

@Component({
	selector: 'app-header',
	standalone: true,
	imports: [
		ClickStopDirective,
		BaseOverlayComponent,
		OverlayModule,
		CommonModule,
		BaseOverlayTriggerDirective,
		NotificationPopupComponent,
		HeaderItemButtonComponent,
		IconComponent,
	],
	templateUrl: './header.component.html',
	styleUrl: './header.component.scss',
})
export class HeaderComponent implements OnInit {
	isInfoOverlayOpen = false;
	userAvatar: string = '';
	currentUser$: Observable<User | null>;

	constructor(
		public sidebarService: SidebarService,
		public themeService: ThemeService,
		private router: Router,
		private authService: AuthService
	) {
		this.currentUser$ = this.authService.currentUser$;
	}

	ngOnInit(): void {
		this.userAvatar = 'assets/img/placeholders/profile-placeholder.png';
	}

	toggleSidebar(): void {
		this.sidebarService.toggleSidebar();
	}

	toggleDarkMode(): void {
		this.themeService.toggleDarkMode();
	}

	cerrarSesion(): void {
		this.authService.logout().subscribe(() => {
			this.router.navigate(['/login']);
		});
	}

	/**
	 * Genera una imagen de avatar aleatoria
	 */
	generarImagenAvatar(): string {
		const opciones = [
			// Servicios más confiables y estables
			() => `https://i.pravatar.cc/40?img=${faker.number.int({ min: 1, max: 70 })}`, // Pravatar (más confiable)
			() => `https://robohash.org/${faker.string.alphanumeric(10)}?size=40x40&set=set4`, // RoboHash con gatos
			() => `https://robohash.org/${faker.string.alphanumeric(10)}?size=40x40&set=set3`, // RoboHash con robots
			() =>
				`https://api.dicebear.com/7.x/avataaars/svg?seed=${faker.string.alphanumeric(
					10
				)}&size=40`, // DiceBear Avataaars
			() =>
				`https://api.dicebear.com/7.x/bottts/svg?seed=${faker.string.alphanumeric(
					10
				)}&size=40`, // DiceBear Bottts
			() =>
				`https://api.dicebear.com/7.x/pixel-art/svg?seed=${faker.string.alphanumeric(
					10
				)}&size=40`, // DiceBear Pixel Art
			() =>
				`https://api.dicebear.com/7.x/identicon/svg?seed=${faker.string.alphanumeric(
					10
				)}&size=40`, // DiceBear Identicon
			() =>
				`https://api.dicebear.com/7.x/initials/svg?seed=${faker.string.alphanumeric(
					10
				)}&size=40`, // DiceBear Initials
			// Servicios de Faker como respaldo (pueden fallar pero son útiles)
			() => faker.image.avatar(),
			() => faker.image.avatarLegacy(),
		];

		const generadorAleatorio = faker.helpers.arrayElement(opciones);
		return generadorAleatorio();
	}

	/**
	 * Maneja el error de carga de imagen y establece un placeholder
	 */
	onImageError(event: Event): void {
		const img = event.target as HTMLImageElement;
		img.src = 'assets/img/placeholders/profile-placeholder.png';
	}

	/**
	 * Extrae las iniciales del nombre para usar en placeholders
	 */
	obtenerIniciales(nombre: string): string {
		return nombre
			.split(' ')
			.map(palabra => palabra.charAt(0))
			.join('')
			.toUpperCase()
			.slice(0, 2);
	}
}
