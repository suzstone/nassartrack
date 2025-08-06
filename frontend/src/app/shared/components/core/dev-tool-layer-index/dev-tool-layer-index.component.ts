import { Component, OnInit } from '@angular/core';
import { LayerIndexService } from '../../../directives/layer-index/layer-index.service';
import { CommonModule } from '@angular/common';
import { DevToolDirective } from '../../../directives/dev-tool/dev-tool.directive';

@Component({
	selector: 'app-dev-tool-layer-index-service',
	templateUrl: './dev-tool-layer-index.component.html',
	styleUrls: ['./dev-tool-layer-index.component.scss'],
	standalone: true,
	imports: [CommonModule, DevToolDirective],
})
export class DevToolLayerIndexServiceComponent implements OnInit {
	elements: any[] = [];

	constructor(private layerIndexService: LayerIndexService) {}

	ngOnInit(): void {
		this.layerIndexService.getElements().subscribe(elements => {
			this.elements = elements.map(element => ({
				...element,
				isHighlighted: false,
			}));
		});
	}

	toggleElementBorder(element: any): void {
		if (element.element) {
			element.isHighlighted = !element.isHighlighted;
			element.element.style.border = element.isHighlighted ? 'dashed 4px red' : 'none';
		}
	}
}
