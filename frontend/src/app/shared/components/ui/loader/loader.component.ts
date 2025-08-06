import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-loader',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="text-center py-4">
      <div
        class="animate-spin rounded-full border-b-2 border-violet-500 mx-auto"
        [ngClass]="sizeClasses"
      ></div>
      <p *ngIf="message" class="text-sm text-gray-500 mt-2">{{ message }}</p>
    </div>
  `,
  styles: []
})
export class LoaderComponent {
  @Input() size: 'sm' | 'md' | 'lg' = 'md';
  @Input() message: string = '';

  get sizeClasses(): string {
    switch (this.size) {
      case 'sm':
        return 'h-4 w-4';
      case 'md':
        return 'h-6 w-6';
      case 'lg':
        return 'h-8 w-8';
      default:
        return 'h-6 w-6';
    }
  }
}
