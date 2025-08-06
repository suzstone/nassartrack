import { Routes } from '@angular/router';
import { AuthGuard } from './shared/guards/auth.guard';
import { UserCreationGuard } from './shared/guards/user-creation.guard';
import { SuperAdminEditGuard } from './shared/guards/super-admin-edit.guard';
import { LoginGuard } from './shared/guards/login.guard';

/**
 * app.routes.ts
 *
 * Configuración de rutas principales de la aplicación
 *
 * Define todas las rutas de la aplicación incluyendo lazy loading de componentes,
 * rutas anidadas para el layout principal, y redirecciones automáticas.
 *
 * @example
 * ```typescript
 * // Ruta de login
 * /login -> LoginComponent
 *
 * // Rutas protegidas con layout
 * /home -> LayoutComponent > HomeComponent
 * /users -> LayoutComponent > UsersComponent
 *
 * // Redirecciones automáticas
 * / -> /login
 * /ruta-inexistente -> /login
 * ```
 */

export const routes: Routes = [
	{
		path: 'login',
		loadComponent: () => import('./features/login/login.component').then(m => m.LoginComponent),
		canActivate: [LoginGuard],
	},
	{
		path: '',
		redirectTo: 'login',
		pathMatch: 'full',
	},
	{
		path: '',
		loadComponent: () =>
			import('./features/app-layout/layout/layout.component').then(m => m.LayoutComponent),
		canActivate: [AuthGuard],
		children: [
			{
				path: 'components',
				loadComponent: () =>
					import('./features/_dev_/components/components.component').then(
						m => m.ComponentsComponent
					),
			},
			{
				path: 'home',
				loadComponent: () =>
					import('./features/home/home.component').then(m => m.HomeComponent),
			},
			{
				path: 'users',
				loadComponent: () =>
					import('./features/users/users.component').then(m => m.UsersComponent),
			},
			{
				path: 'users/create',
				loadComponent: () =>
					import('./features/users/create-user/create-user.component').then(m => m.CreateUserComponent),
				canActivate: [UserCreationGuard],
			},
			{
				path: 'users/:id/edit',
				loadComponent: () =>
					import('./features/users/edit-user/edit-user.component').then(m => m.EditUserComponent),
				canActivate: [SuperAdminEditGuard],
			},
			{
				path: 'users/:id/details',
				loadComponent: () =>
					import('./features/users/view-user-details/view-user-details.component').then(m => m.ViewUserDetailsComponent),
			},
			{
				path: 'clients',
				loadComponent: () =>
					import('./features/clients/clients.component').then(m => m.ClientsComponent),
			},
			{
				path: 'advices',
				loadComponent: () =>
					import('./features/advices/advices.component').then(m => m.AdvicesComponent),
			},
			{
				path: 'dossiers',
				loadComponent: () =>
					import('./features/dossiers/dossiers.component').then(m => m.DossiersComponent),
			},
			{
				path: 'dossiers/:numero/details',
				loadComponent: () =>
					import('./features/dossiers/dossier-details/dossier-details.component').then(m => m.DossierDetailsComponent),
			},
			{
				path: 'dossiers/:id/edit',
				loadComponent: () =>
					import('./features/dossiers/edit-dossier/edit-dossier.component').then(m => m.EditDossierComponent),
			},
			{
				path: 'dossiers/create',
				loadComponent: () =>
					import('./features/dossiers/create-dossier/create-dossier.component').then(m => m.CreateDossierComponent),
			},
		],
	},
	{
		path: '**',
		redirectTo: 'login',
	},
];
