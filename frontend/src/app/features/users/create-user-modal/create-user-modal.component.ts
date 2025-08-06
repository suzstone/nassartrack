import { Component, OnInit, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService, CreateUserRequest, Role } from '../../../shared/services/auth.service';
import { BaseButtonComponent } from '../../../shared/components/ui/base-button/base-button.component';
import { IconComponent } from '../../../shared/components/ui/icon/icon.component';
import { LoaderComponent } from '../../../shared/components/ui/loader/loader.component';

@Component({
  selector: 'app-create-user-modal',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    BaseButtonComponent,
    IconComponent,
    LoaderComponent
  ],
  template: `
    <div class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div class="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto">
        <!-- Header -->
        <div class="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 class="text-xl font-semibold text-gray-900 dark:text-gray-100">
            Crear Nuevo Usuario
          </h2>
          <button
            (click)="closeModal()"
            class="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <app-icon icon="fa-solid fa-times" size="lg"></app-icon>
          </button>
        </div>

        <!-- Form -->
        <form [formGroup]="userForm" (ngSubmit)="onSubmit()" class="p-6">
          <div class="space-y-4">
            <!-- Nombres -->
            <div>
              <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Nombres *
              </label>
              <input
                type="text"
                formControlName="nombres"
                class="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-violet-500 dark:bg-gray-700 dark:text-white"
                placeholder="Ingrese los nombres"
              />
              <div *ngIf="userForm.get('nombres')?.invalid && userForm.get('nombres')?.touched" class="text-red-500 text-sm mt-1">
                Los nombres son requeridos
              </div>
            </div>

            <!-- Apellidos -->
            <div>
              <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Apellidos *
              </label>
              <input
                type="text"
                formControlName="apellidos"
                class="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-violet-500 dark:bg-gray-700 dark:text-white"
                placeholder="Ingrese los apellidos"
              />
              <div *ngIf="userForm.get('apellidos')?.invalid && userForm.get('apellidos')?.touched" class="text-red-500 text-sm mt-1">
                Los apellidos son requeridos
              </div>
            </div>

            <!-- Email -->
            <div>
              <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Email *
              </label>
              <input
                type="email"
                formControlName="email"
                class="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-violet-500 dark:bg-gray-700 dark:text-white"
                placeholder="usuario@ejemplo.com"
              />
              <div *ngIf="userForm.get('email')?.invalid && userForm.get('email')?.touched" class="text-red-500 text-sm mt-1">
                <span *ngIf="userForm.get('email')?.errors?.['required']">El email es requerido</span>
                <span *ngIf="userForm.get('email')?.errors?.['email']">El email no es válido</span>
              </div>
            </div>

            <!-- Contraseña -->
            <div>
              <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Contraseña *
              </label>
              <input
                type="password"
                formControlName="password"
                class="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-violet-500 dark:bg-gray-700 dark:text-white"
                placeholder="Ingrese la contraseña"
              />
              <div *ngIf="userForm.get('password')?.invalid && userForm.get('password')?.touched" class="text-red-500 text-sm mt-1">
                <span *ngIf="userForm.get('password')?.errors?.['required']">La contraseña es requerida</span>
                <!-- Sin validación de longitud mínima -->
              </div>
            </div>

            <!-- Rol -->
            <div>
              <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Rol *
              </label>
              <select
                formControlName="rol_id"
                class="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-violet-500 dark:bg-gray-700 dark:text-white"
              >
                <option value="">Seleccione un rol</option>
                <option *ngFor="let role of roles" [value]="role.id">
                  {{ role.nombre }}
                </option>
              </select>
              <div *ngIf="userForm.get('rol_id')?.invalid && userForm.get('rol_id')?.touched" class="text-red-500 text-sm mt-1">
                El rol es requerido
              </div>
            </div>

            <!-- Teléfono -->
            <div>
              <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Teléfono
              </label>
              <input
                type="tel"
                formControlName="telefono"
                class="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-violet-500 dark:bg-gray-700 dark:text-white"
                placeholder="+58 424-123-4567"
              />
            </div>

            <!-- Dirección -->
            <div>
              <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Dirección
              </label>
              <textarea
                formControlName="direccion"
                rows="2"
                class="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-violet-500 dark:bg-gray-700 dark:text-white"
                placeholder="Ingrese la dirección"
              ></textarea>
            </div>

            <!-- Fecha de Nacimiento -->
            <div>
              <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Fecha de Nacimiento
              </label>
              <input
                type="date"
                formControlName="fecha_nacimiento"
                class="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-violet-500 dark:bg-gray-700 dark:text-white"
              />
            </div>

            <!-- Tipo de Documento -->
            <div>
              <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Tipo de Documento
              </label>
              <select
                formControlName="documento_tipo"
                class="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-violet-500 dark:bg-gray-700 dark:text-white"
              >
                <option value="">Seleccione tipo</option>
                <option value="V">Venezolano (V)</option>
                <option value="E">Extranjero (E)</option>
                <option value="P">Pasaporte (P)</option>
              </select>
            </div>

            <!-- Número de Documento -->
            <div>
              <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Número de Documento
              </label>
              <input
                type="text"
                formControlName="documento_numero"
                class="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-violet-500 dark:bg-gray-700 dark:text-white"
                placeholder="12345678"
              />
            </div>
          </div>

          <!-- Error Message -->
          <div *ngIf="errorMessage" class="mt-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
            {{ errorMessage }}
          </div>

          <!-- Success Message -->
          <div *ngIf="successMessage" class="mt-4 p-3 bg-green-100 border border-green-400 text-green-700 rounded">
            {{ successMessage }}
          </div>

          <!-- Actions -->
          <div class="flex justify-end gap-3 mt-6">
            <app-base-button
              appearance="flat"
              (click)="closeModal()"
              [disabled]="loading"
            >
              Cancelar
            </app-base-button>
            <app-base-button
              type="submit"
              [disabled]="userForm.invalid || loading"
            >
              <app-loader *ngIf="loading" size="sm"></app-loader>
              <span *ngIf="!loading">Crear Usuario</span>
            </app-base-button>
          </div>
        </form>
      </div>
    </div>
  `,
  styles: []
})
export class CreateUserModalComponent implements OnInit {
  @Output() userCreated = new EventEmitter<any>();
  @Output() modalClosed = new EventEmitter<void>();

  userForm: FormGroup;
  roles: Role[] = [];
  loading = false;
  errorMessage = '';
  successMessage = '';

  constructor(
    private fb: FormBuilder,
    private authService: AuthService
  ) {
    this.userForm = this.fb.group({
      nombres: ['', Validators.required],
      apellidos: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required]],
      rol_id: ['', Validators.required],
      telefono: [''],
      direccion: [''],
      fecha_nacimiento: [''],
      documento_tipo: [''],
      documento_numero: ['']
    });
  }

  ngOnInit(): void {
    this.loadRoles();
  }

  loadRoles(): void {
    this.authService.getRoles().subscribe({
      next: (roles) => {
        this.roles = roles;
      },
      error: (error) => {
        console.error('Error cargando roles:', error);
        this.errorMessage = 'Error al cargar los roles disponibles';
      }
    });
  }

  onSubmit(): void {
    if (this.userForm.valid) {
      this.loading = true;
      this.errorMessage = '';
      this.successMessage = '';

      const userData: CreateUserRequest = this.userForm.value;

      this.authService.createUser(userData).subscribe({
        next: (response) => {
          this.loading = false;
          this.successMessage = `Usuario ${response.nombres} ${response.apellidos} creado exitosamente`;

          // Emitir evento de usuario creado
          this.userCreated.emit(response);

          // Cerrar modal después de 2 segundos
          setTimeout(() => {
            this.closeModal();
          }, 2000);
        },
        error: (error) => {
          this.loading = false;
          if (error.status === 409) {
            this.errorMessage = 'El email ya está registrado en el sistema';
          } else {
            this.errorMessage = 'Error al crear el usuario. Intente nuevamente.';
          }
          console.error('Error creando usuario:', error);
        }
      });
    }
  }

  closeModal(): void {
    this.modalClosed.emit();
  }
}
