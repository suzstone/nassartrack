import { Directive, Input, TemplateRef, ViewContainerRef, OnInit, OnDestroy } from '@angular/core';
import { AuthService } from '../../services/auth.service';
import { Subscription } from 'rxjs';

@Directive({
  selector: '[appRoleIdBased]',
  standalone: true
})
export class RoleIdBasedDirective implements OnInit, OnDestroy {
  @Input() appRoleIdBased: number | number[] = 0;
  @Input() appRoleIdBasedOperator: 'AND' | 'OR' = 'OR';

  private subscription: Subscription = new Subscription();
  private hasView = false;

  constructor(
    private templateRef: TemplateRef<any>,
    private viewContainer: ViewContainerRef,
    private authService: AuthService
  ) {}

  ngOnInit() {
    this.subscription.add(
      this.authService.currentUser$.subscribe(user => {
        this.updateView(user);
      })
    );
  }

  ngOnDestroy() {
    this.subscription.unsubscribe();
  }

  private updateView(user: any) {

    const hasPermission = this.checkPermission(user);

    if (hasPermission && !this.hasView) {
      this.viewContainer.createEmbeddedView(this.templateRef);
      this.hasView = true;
    } else if (!hasPermission && this.hasView) {
      this.viewContainer.clear();
      this.hasView = false;
    }
  }

  private checkPermission(user: any): boolean {
    if (!user || !this.appRoleIdBased) {
      return false;
    }

    const requiredRoleIds = Array.isArray(this.appRoleIdBased)
      ? this.appRoleIdBased
      : [this.appRoleIdBased];

    if (this.appRoleIdBasedOperator === 'AND') {
      return requiredRoleIds.every(roleId => user.rol_id === roleId);
    } else {
      return requiredRoleIds.some(roleId => user.rol_id === roleId);
    }
  }
}
