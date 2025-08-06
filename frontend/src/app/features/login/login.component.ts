import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../shared/services/auth.service';

@Component({
	selector: 'app-login',
	standalone: true,
	imports: [CommonModule, ReactiveFormsModule],
	templateUrl: './login.component.html',
	styleUrl: './login.component.scss',
})
export class LoginComponent {
	loginForm: FormGroup;
	isLoading = false;
	errorMessage = '';

	constructor(
		private router: Router,
		private authService: AuthService,
		private fb: FormBuilder
	) {
		this.loginForm = this.fb.group({
			email: ['', [Validators.required, Validators.email]],
			password: ['', [Validators.required]]
		});
	}

	iniciarSesion(): void {
		if (this.loginForm.valid) {
			this.isLoading = true;
			this.errorMessage = '';

			this.authService.login(this.loginForm.value).subscribe({
				next: (response) => {
					this.isLoading = false;
					this.router.navigate(['/home']);
				},
				error: (error) => {
					this.isLoading = false;
					this.errorMessage = 'Credenciales inválidas. Por favor, verifica tu email y contraseña.';
					console.error('Error de login:', error);
				}
			});
		} else {
			this.markFormGroupTouched();
		}
	}

	private markFormGroupTouched(): void {
		Object.keys(this.loginForm.controls).forEach(key => {
			const control = this.loginForm.get(key);
			control?.markAsTouched();
		});
	}

	getErrorMessage(fieldName: string): string {
		const field = this.loginForm.get(fieldName);
		if (field?.errors && field.touched) {
			if (field.errors['required']) {
				return `${fieldName === 'email' ? 'El correo electrónico' : 'La contraseña'} es requerido`;
			}
			if (field.errors['email']) {
				return 'El correo electrónico no es válido';
			}
			// Removed minlength validation
		}
		return '';
	}
}
