import { Injectable } from '@angular/core';
import { CanActivate, ActivatedRouteSnapshot, RouterStateSnapshot, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Injectable({
  providedIn: 'root'
})
export class SuperAdminEditGuard implements CanActivate {

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean {
    const userId = route.paramMap.get('id');

    // Si el ID es 1 (super administrador), no permitir edición
    if (userId === '1') {
      // Redirigir a la lista de usuarios con mensaje de error
      this.router.navigate(['/users'], {
        queryParams: {
          error: 'El super administrador no puede ser editado'
        }
      });
      return false;
    }

    return true;
  }
}
