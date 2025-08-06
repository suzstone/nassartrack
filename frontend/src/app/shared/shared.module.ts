import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LayerIndexDirective } from './directives/layer-index/layer-index.directive';
import { SquareButtonComponent } from './components/ui/square-button/square-button.component';
import { BaseButtonComponent } from './components/ui/base-button/base-button.component';
import { BaseOverlayTriggerDirective } from './directives/base-overlay-trigger/base-overlay-trigger.directive';
import { LoaderComponent } from './components/ui/loader/loader.component';

@NgModule({
  imports: [
    CommonModule,
    LayerIndexDirective,
    SquareButtonComponent,
    BaseButtonComponent,
    BaseOverlayTriggerDirective,
    LoaderComponent
  ],
  exports: [
    LayerIndexDirective,
    SquareButtonComponent,
    BaseButtonComponent,
    BaseOverlayTriggerDirective,
    LoaderComponent
  ]
})
export class SharedModule { }
