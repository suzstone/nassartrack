import { Injectable } from '@angular/core';
import { CanActivate, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { map } from 'rxjs/operators';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class UserCreationGuard implements CanActivate {
  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  canActivate(): Observable<boolean> {
    return this.authService.currentUser$.pipe(
      map(user => {
        if (!user) {
          this.router.navigate(['/login']);
          return false;
        }

        // Solo administradores (rol_id: 1) y abogados (rol_id: 2) pueden crear usuarios
        if (user.rol_id === 1 || user.rol_id === 2) {
          return true;
        }

        // Clientes (rol_id: 3) no pueden acceder a crear usuarios
        this.router.navigate(['/home']);
        return false;
      })
    );
  }
}
