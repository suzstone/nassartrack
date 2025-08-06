import {
	Component,
	Input,
	Output,
	EventEmitter,
	ElementRef,
	ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { IconComponent } from '../../../../shared/components/ui/icon/icon.component';
@Component({
	selector: 'app-header-item-button',
	standalone: true,
	imports: [CommonModule, IconComponent],
	templateUrl: './header-item-button.component.html',
	styleUrls: ['./header-item-button.component.scss'],
})
export class HeaderItemButtonComponent {
	@Input() icon: string = '';
	@Input() extraClasses: { [key: string]: boolean } = {};
	@Input() newBadge: boolean = false;
	@ViewChild('contentRef') contentRef!: ElementRef;

	/*onClick(): void {
		console.log('clicked');
		this.clicked.emit();
	}*/
}
