import { Component, OnInit, OnDestroy, ChangeDetectorRef, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService, CreateUserRequest, Role } from '../../../shared/services/auth.service';
import { BaseButtonComponent } from '../../../shared/components/ui/base-button/base-button.component';
import { IconComponent } from '../../../shared/components/ui/icon/icon.component';
import { LoaderComponent } from '../../../shared/components/ui/loader/loader.component';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-create-user',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule,
    BaseButtonComponent,
    IconComponent,
    LoaderComponent
  ],
  templateUrl: './create-user.component.html',
  styles: [],
})
export class CreateUserComponent implements OnInit, OnDestroy {
  userForm: FormGroup;
  roles: Role[] = [];
  loading = false;
  errorMessage = '';
  successMessage = '';
  private subscription = new Subscription();

  // Variables para controlar la visibilidad de campos específicos
  showAbogadoFields = false;
  showClienteFields = false;

  constructor(
    private fb: FormBuilder,
    public authService: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {
    this.userForm = this.fb.group({
      nombres: ['', Validators.required],
      apellidos: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required]],
      confirmPassword: ['', [Validators.required]],
      rol_id: ['', Validators.required],
      telefono: [''],
      direccion: [''],
      fecha_nacimiento: [''],
      documento_tipo: [''],
      documento_numero: [''],
      // Campos específicos para abogados
      inpre_numero: [''],
      materia: [''],
      universidad: [''],
      anios_experiencia: [0],
      colegiado: [false],
      descripcion: [''],
      // Campos específicos para clientes
      profesion: [''],
      estado_civil: [''],
      empresa: [''],
      fuente_contacto: ['']
    }, { validators: this.passwordMatchValidator });
  }

  ngOnInit(): void {
    this.loadRoles();

    // Si es abogado, establecer automáticamente el rol de cliente
    const currentUser = this.authService.getCurrentUser();
    if (currentUser?.rol_id === 2) {
      this.userForm.patchValue({ rol_id: 3 }); // 3 = Cliente
      this.updateRoleFields(3);
    }

    // Suscribirse a cambios en el campo rol_id
    this.subscription.add(
      this.userForm.get('rol_id')?.valueChanges.subscribe(value => {
        console.log('Rol cambiado a:', value);
        this.updateRoleFields(value);
      })
    );
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }

  loadRoles(): void {
    this.authService.getRoles().subscribe({
      next: (roles) => {
        // Filtrar roles según el usuario logueado
        const currentUser = this.authService.getCurrentUser();
        if (currentUser) {
          if (currentUser.rol_id === 1) {
            // Administrador puede crear todos los roles
            this.roles = roles;
          } else if (currentUser.rol_id === 2) {
            // Abogado solo puede crear clientes
            this.roles = roles.filter(role => role.id === 3); // Solo clientes
          }
        } else {
          this.roles = [];
        }
      },
      error: (error) => {
        console.error('Error cargando roles:', error);
        this.errorMessage = 'Error al cargar los roles disponibles';
      }
    });
  }

  onRoleChange(): void {
    const selectedRole = this.userForm.get('rol_id')?.value;
    console.log('Rol seleccionado:', selectedRole); // Debug
    this.updateRoleFields(selectedRole);
  }

  updateRoleFields(selectedRole: number): void {
    console.log('Actualizando campos para rol:', selectedRole);

    // Actualizar variables de visibilidad
    this.showAbogadoFields = selectedRole == 2;
    this.showClienteFields = selectedRole == 3;

    console.log('showAbogadoFields:', this.showAbogadoFields);
    console.log('showClienteFields:', this.showClienteFields);

    // Limpiar campos específicos cuando cambia el rol
    if (selectedRole !== 2) {
      this.userForm.patchValue({
        inpre_numero: '',
        materia: '',
        universidad: '',
        anios_experiencia: 0,
        colegiado: false,
        descripcion: ''
      });
    }

    if (selectedRole !== 3) {
      this.userForm.patchValue({
        profesion: '',
        estado_civil: '',
        empresa: '',
        fuente_contacto: ''
      });
    }

    // Forzar la detección de cambios
    this.cdr.detectChanges();
  }

  passwordMatchValidator(form: FormGroup) {
    const password = form.get('password');
    const confirmPassword = form.get('confirmPassword');

    if (password && confirmPassword && password.value !== confirmPassword.value) {
      confirmPassword.setErrors({ passwordMismatch: true });
      return { passwordMismatch: true };
    }

    if (confirmPassword && confirmPassword.errors?.['passwordMismatch']) {
      delete confirmPassword.errors['passwordMismatch'];
      if (Object.keys(confirmPassword.errors).length === 0) {
        confirmPassword.setErrors(null);
      }
    }

    return null;
  }

  onSubmit(): void {
    if (this.userForm.valid) {
      this.loading = true;
      this.errorMessage = '';
      this.successMessage = '';

      const userData: CreateUserRequest = {
        nombres: this.userForm.get('nombres')?.value,
        apellidos: this.userForm.get('apellidos')?.value,
        email: this.userForm.get('email')?.value,
        password: this.userForm.get('password')?.value,
        rol_id: this.userForm.get('rol_id')?.value,
        telefono: this.userForm.get('telefono')?.value,
        direccion: this.userForm.get('direccion')?.value,
        fecha_nacimiento: this.userForm.get('fecha_nacimiento')?.value,
        documento_tipo: this.userForm.get('documento_tipo')?.value,
        documento_numero: this.userForm.get('documento_numero')?.value,
        // Campos específicos para abogados
        inpre_numero: this.userForm.get('inpre_numero')?.value,
        materia: this.userForm.get('materia')?.value,
        universidad: this.userForm.get('universidad')?.value,
        anios_experiencia: this.userForm.get('anios_experiencia')?.value,
        colegiado: this.userForm.get('colegiado')?.value,
        descripcion: this.userForm.get('descripcion')?.value,
        // Campos específicos para clientes
        profesion: this.userForm.get('profesion')?.value,
        estado_civil: this.userForm.get('estado_civil')?.value,
        empresa: this.userForm.get('empresa')?.value,
        fuente_contacto: this.userForm.get('fuente_contacto')?.value
      };

      this.authService.createUser(userData).subscribe({
        next: (response) => {
          this.loading = false;
          const rolCreado = response.rol_id === 2 ? 'Abogado' : response.rol_id === 3 ? 'Cliente' : 'Usuario';
          this.successMessage = `${rolCreado} ${response.nombres} ${response.apellidos} creado exitosamente`;

          // Redirigir después de 2 segundos
          setTimeout(() => {
            this.router.navigate(['/users']);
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
}
