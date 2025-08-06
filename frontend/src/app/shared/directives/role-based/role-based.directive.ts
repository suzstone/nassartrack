import { Directive, Input, TemplateRef, ViewContainerRef, OnInit, OnDestroy } from '@angular/core';
import { AuthService } from '../../services/auth.service';
import { Subscription } from 'rxjs';

@Directive({
  selector: '[appRoleBased]',
  standalone: true
})
export class RoleBasedDirective implements OnInit, OnDestroy {
  @Input() appRoleBased: string | string[] = '';
  @Input() appRoleBasedOperator: 'AND' | 'OR' = 'OR';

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
    if (!user || !this.appRoleBased) {
      return false;
    }

    const requiredRoles = Array.isArray(this.appRoleBased)
      ? this.appRoleBased
      : [this.appRoleBased];

    if (this.appRoleBasedOperator === 'AND') {
      return requiredRoles.every(role => this.authService.hasRole(role));
    } else {
      return requiredRoles.some(role => this.authService.hasRole(role));
    }
  }
}
