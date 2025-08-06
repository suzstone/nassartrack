import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SquareButtonComponent } from '../../../shared/components/ui/square-button/square-button.component';
import { BaseOverlayComponent } from '../../../shared/components/core/base-overlay/base-overlay.component';
import { BaseOverlayTriggerDirective } from '../../../shared/directives/base-overlay-trigger/base-overlay-trigger.directive';
import { UserInfoComponent } from '../../../shared/components/ui/user-info/user-info.component';
import { IconComponent } from '../../../shared/components/ui/icon/icon.component';

@Component({
	selector: 'app-notification-popup',
	standalone: true,
	imports: [
		CommonModule,
		SquareButtonComponent,
		BaseOverlayComponent,
		BaseOverlayTriggerDirective,
		UserInfoComponent,
		IconComponent,
	],
	templateUrl: './notification-popup.component.html',
	styleUrls: ['./notification-popup.component.scss'],
})
export class NotificationPopupComponent {}
