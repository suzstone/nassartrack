import { Injectable } from '@angular/core';
import { CanActivate, Router } from '@angular/router';
import { Observable, map, take } from 'rxjs';
import { AuthService } from '../services/auth.service';

@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate {

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  canActivate(): Observable<boolean> {
    // TODO: Deshabilitar temporalmente para desarrollo
    // return this.authService.currentUser$.pipe(
    //   take(1),
    //   map(user => {
    //     if (user) {
    //       return true;
    //     } else {
    //       this.router.navigate(['/login']);
    //       return false;
    //     }
    //   })
    // );

    // Permitir acceso durante desarrollo
    return this.authService.currentUser$.pipe(
      take(1),
      map(user => {
        // Comentar la siguiente línea para habilitar acceso sin autenticación
        // if (!user) {
        //   this.router.navigate(['/login']);
        //   return false;
        // }
        return true;
      })
    );
  }
}
