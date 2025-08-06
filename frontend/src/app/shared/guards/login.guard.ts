import { Injectable } from '@angular/core';
import { CanActivate, Router } from '@angular/router';
import { Observable, map, take, of } from 'rxjs';
import { AuthService } from '../services/auth.service';

@Injectable({
  providedIn: 'root'
})
export class LoginGuard implements CanActivate {

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  canActivate(): Observable<boolean> {
    console.log('🔐 LoginGuard - Verificando acceso al login...');

    // Refrescar el estado de autenticación antes de verificar
    this.authService.refreshAuthState();

    return this.authService.currentUser$.pipe(
      take(1),
      map(user => {
        console.log('🔐 LoginGuard - Usuario actual:', user);
        console.log('🔐 LoginGuard - Token:', this.authService.getToken());
        console.log('🔐 LoginGuard - isAuthenticated:', this.authService.isAuthenticated());

        if (user) {
          console.log('🔐 LoginGuard - Usuario autenticado, redirigiendo a /home');
          // Si el usuario está autenticado, redirigir a home
          this.router.navigate(['/home']);
          return false;
        } else {
          console.log('🔐 LoginGuard - Usuario NO autenticado, permitiendo acceso al login');
          // Si no está autenticado, permitir acceso al login
          return true;
        }
      })
    );
  }
}
