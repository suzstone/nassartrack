import { Component, OnInit, OnDestroy, ChangeDetectorRef, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, RouterModule, ActivatedRoute } from '@angular/router';
import { AuthService, UpdateUserRequest, Role, UserDetails } from '../../../shared/services/auth.service';
import { BaseButtonComponent } from '../../../shared/components/ui/base-button/base-button.component';
import { IconComponent } from '../../../shared/components/ui/icon/icon.component';
import { LoaderComponent } from '../../../shared/components/ui/loader/loader.component';
import { RoleIdBasedDirective } from '../../../shared/directives/role-id-based/role-id-based.directive';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-edit-user',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule,
    BaseButtonComponent,
    IconComponent,
    LoaderComponent,
    RoleIdBasedDirective
  ],
  templateUrl: './edit-user.component.html',
  styleUrls: ['./edit-user.component.scss'],
})
export class EditUserComponent implements OnInit, OnDestroy {
  userForm: FormGroup;
  roles: Role[] = [];
  loading = false;
  errorMessage = '';
  successMessage = '';
  userId: number | null = null;
  userDetails: UserDetails | null = null;
  private subscription = new Subscription();

  // Variables para controlar la visibilidad de campos específicos
  showAbogadoFields = false;
  showClienteFields = false;

  // Variables para controlar permisos de edición
  canEditRole = false;
  canEditUser = false;

  constructor(
    private fb: FormBuilder,
    public authService: AuthService,
    public router: Router,
    private route: ActivatedRoute,
    private cdr: ChangeDetectorRef
  ) {
    this.userForm = this.fb.group({
      nombres: ['', Validators.required],
      apellidos: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      password: [''],
      confirmPassword: [''],
      rol_id: [''],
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
    this.checkPermissions();
    this.loadUser();
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }

  private checkPermissions(): void {
    const currentUser = this.authService.getCurrentUser();
    if (!currentUser) {
      this.router.navigate(['/login']);
      return;
    }

    // Solo administradores pueden cambiar roles
    this.canEditRole = currentUser.rol_id == 1;

    // Abogados solo pueden editar clientes
    if (currentUser.rol_id == 2) {
      this.canEditUser = true;
    } else if (currentUser.rol_id == 1) {
      // Administradores pueden editar cualquier usuario
      this.canEditUser = true;
    } else {
      this.canEditUser = false;
    }

    // Actualizar validaciones del formulario según permisos
    this.updateFormValidations();
  }

  private loadUser(): void {
    this.route.params.subscribe(params => {
      this.userId = +params['id'];

      // Verificar si se está intentando editar al super administrador (ID 1)
      if (this.userId === 1) {
        this.errorMessage = 'El super administrador no puede ser editado';
        this.loading = false;
        return;
      }

      if (this.userId) {
        this.loadUserDetails();
      }
    });
  }

  loadUserDetails(): void {
    if (!this.userId) return;

    this.loading = true;
    this.subscription.add(
      this.authService.getUserById(this.userId).subscribe({
        next: (user) => {
          this.userDetails = user;
          this.populateForm(user);
          this.loading = false;
          this.cdr.detectChanges();
        },
        error: (error) => {
          this.loading = false;
          this.errorMessage = 'Error al cargar los detalles del usuario. Por favor, inténtalo de nuevo.';
          console.error('Error cargando usuario:', error);
        }
      })
    );
  }

  private populateForm(user: UserDetails): void {
    console.log('Poblando formulario con datos:', user);

    // Convertir fecha de nacimiento de ISO a YYYY-MM-DD para el input date
    let fechaNacimiento = user.fecha_nacimiento;
    if (fechaNacimiento) {
      const fecha = new Date(fechaNacimiento);
      if (!isNaN(fecha.getTime())) {
        // Extraer solo la parte de fecha (YYYY-MM-DD) sin la zona horaria
        const year = fecha.getFullYear();
        const month = String(fecha.getMonth() + 1).padStart(2, '0');
        const day = String(fecha.getDate()).padStart(2, '0');
        fechaNacimiento = `${year}-${month}-${day}`;
      }
    }

    this.userForm.patchValue({
      nombres: user.nombres,
      apellidos: user.apellidos,
      email: user.email,
      rol_id: user.rol_id,
      telefono: user.telefono || '',
      direccion: user.direccion || '',
      fecha_nacimiento: fechaNacimiento || '',
      documento_tipo: user.documento_tipo || '',
      documento_numero: user.documento_numero || '',
      // Campos específicos para abogados
      inpre_numero: user.inpre_numero || '',
      materia: user.materia || '',
      universidad: user.universidad || '',
      anios_experiencia: user.anios_experiencia || 0,
      colegiado: user.colegiado || false,
      descripcion: user.descripcion || '',
      // Campos específicos para clientes
      profesion: user.profesion || '',
      estado_civil: user.estado_civil || '',
      empresa: user.empresa || '',
      fuente_contacto: user.fuente_contacto || ''
    });

    this.updateFieldVisibility(user.rol_id);
  }

  private updateFieldVisibility(roleId: number): void {
    this.showAbogadoFields = roleId == 2;
    this.showClienteFields = roleId == 3;
  }

  private updateFormValidations(): void {
    const rolControl = this.userForm.get('rol_id');
    if (rolControl) {
      if (this.canEditRole) {
        rolControl.setValidators([Validators.required]);
      } else {
        rolControl.clearValidators();
      }
      rolControl.updateValueAndValidity();
    }
  }

  onRoleChange(): void {
    const roleId = this.userForm.get('rol_id')?.value;
    this.updateFieldVisibility(roleId);
  }

  passwordMatchValidator(form: FormGroup) {
    const password = form.get('password')?.value;
    const confirmPassword = form.get('confirmPassword')?.value;

    if (password && confirmPassword && password !== confirmPassword) {
      form.get('confirmPassword')?.setErrors({ passwordMismatch: true });
      return { passwordMismatch: true };
    }

    if (password && !confirmPassword) {
      form.get('confirmPassword')?.setErrors({ required: true });
      return { required: true };
    }

    return null;
  }

  canEditThisUser(): boolean {
    if (!this.userDetails || !this.canEditUser) return false;

    const currentUser = this.authService.getCurrentUser();
    if (!currentUser) return false;

    // El super administrador (ID 1) no puede ser editado
    if (this.userId === 1) return false;

    // Administradores pueden editar cualquier usuario excepto el super administrador
    if (currentUser.rol_id == 1) return true;

    // Abogados solo pueden editar clientes
    if (currentUser.rol_id == 2) {
      return this.userDetails.rol_id == 3; // Cliente
    }

    return false;
  }

  onSubmit(): void {
    if (this.userForm.valid && this.canEditThisUser()) {
      this.loading = true;
      this.errorMessage = '';
      this.successMessage = '';

      const formValue = this.userForm.value;
      const userData: UpdateUserRequest = {
        nombres: formValue.nombres,
        apellidos: formValue.apellidos,
        email: formValue.email,
        password: formValue.password || undefined,
        rol_id: this.canEditRole ? formValue.rol_id : this.userDetails?.rol_id,
        telefono: formValue.telefono,
        direccion: formValue.direccion,
        fecha_nacimiento: formValue.fecha_nacimiento,
        documento_tipo: formValue.documento_tipo,
        documento_numero: formValue.documento_numero,
        // Campos específicos para abogados
        inpre_numero: formValue.inpre_numero,
        materia: formValue.materia,
        universidad: formValue.universidad,
        anios_experiencia: formValue.anios_experiencia,
        colegiado: formValue.colegiado,
        descripcion: formValue.descripcion,
        // Campos específicos para clientes
        profesion: formValue.profesion,
        estado_civil: formValue.estado_civil,
        empresa: formValue.empresa,
        fuente_contacto: formValue.fuente_contacto
      };

             // Remover campos undefined y convertir cadenas vacías a undefined para campos opcionales
       Object.keys(userData).forEach(key => {
         const value = userData[key as keyof UpdateUserRequest];
         if (value === undefined || value === '') {
           delete userData[key as keyof UpdateUserRequest];
         }
       });

      console.log('Datos a enviar al backend:', userData);

      if (this.userId) {
        this.subscription.add(
          this.authService.updateUser(this.userId, userData).subscribe({
            next: (response) => {
              this.loading = false;
              const rolActualizado = response.rol_id == 2 ? 'Abogado' : response.rol_id == 3 ? 'Cliente' : 'Usuario';
              this.successMessage = `${rolActualizado} ${response.nombres} ${response.apellidos} actualizado exitosamente`;

              // Redirigir después de 2 segundos
              setTimeout(() => {
                this.router.navigate(['/users']);
              }, 2000);
            },
            error: (error) => {
              this.loading = false;
              if (error.status == 409) {
                this.errorMessage = 'El email ya está registrado por otro usuario';
              } else {
                this.errorMessage = 'Error al actualizar el usuario. Intente nuevamente.';
              }
              console.error('Error actualizando usuario:', error);
            }
          })
        );
      }
    }
  }

  loadRoles(): void {
    this.subscription.add(
      this.authService.getRoles().subscribe({
        next: (roles) => {
          this.roles = roles;
        },
        error: (error) => {
          this.errorMessage = 'Error al cargar los roles disponibles';
          console.error('Error cargando roles:', error);
        }
      })
    );
  }
}
