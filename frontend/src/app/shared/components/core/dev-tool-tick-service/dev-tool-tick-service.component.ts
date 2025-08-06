import { Component } from '@angular/core';
import { DevToolDirective } from '../../../directives/dev-tool/dev-tool.directive';
import { CommonModule } from '@angular/common';
import { FrameTickService } from '../../../services/frame-tick/frame-tick.service';

@Component({
	selector: 'app-dev-tool-tick-service',
	templateUrl: './dev-tool-tick-service.component.html',
	styleUrl: './dev-tool-tick-service.component.scss',
	standalone: true,
	imports: [CommonModule, DevToolDirective],
})
export class DevToolTickServiceComponent {
	constructor(private frameTickService: FrameTickService) {}

	get callbacks() {
		return this.frameTickService.registeredCallbacks;
	}

	get frameId() {
		return this.frameTickService.frameId;
	}
}
