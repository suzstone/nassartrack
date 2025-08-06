import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SidebarComponent } from '../../app-layout/sidebar/sidebar.component';
import { HeaderComponent } from '../../app-layout/header/header.component';
import { BaseButtonComponent } from '../../../shared/components/ui/base-button/base-button.component';
import { AvatarComponent } from '../../../shared/components/ui/avatar/avatar.component';
import { UserInfoComponent } from '../../../shared/components/ui/user-info/user-info.component';
import { AvatarGroupComponent } from '../../../shared/components/ui/avatar-group/avatar-group.component';
import { IconComponent } from '../../../shared/components/ui/icon/icon.component';
import { DevToolsComponent } from '../../../shared/components/core/dev-tools/dev-tools.component';
import { DevToolDirective } from '../../../shared/directives/dev-tool/dev-tool.directive';

@Component({
	selector: 'app-components',
	imports: [
		CommonModule,
		RouterOutlet,
		SidebarComponent,
		HeaderComponent,
		BaseButtonComponent,
		AvatarComponent,
		UserInfoComponent,
		AvatarGroupComponent,
		IconComponent,
		DevToolsComponent,
		DevToolDirective,
	],
	templateUrl: './components.component.html',
	styleUrl: './components.component.scss',
})
export class ComponentsComponent {}
