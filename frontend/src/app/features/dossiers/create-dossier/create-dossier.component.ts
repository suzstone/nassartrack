import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ExpedientesService, CreateExpedienteDto, Cliente, TipoAsesoria, Abogado } from '../../../shared/services/expedientes.service';
import { AuthService } from '../../../shared/services/auth.service';
import { IconComponent } from '../../../shared/components/ui/icon/icon.component';
import { BaseButtonComponent } from '../../../shared/components/ui/base-button/base-button.component';
import { LoaderComponent } from '../../../shared/components/ui/loader/loader.component';

@Component({
  selector: 'app-create-dossier',
  templateUrl: './create-dossier.component.html',
  styleUrls: ['./create-dossier.component.scss'],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterModule,
    IconComponent,
    BaseButtonComponent,
    LoaderComponent
  ],
  standalone: true
})
export class CreateDossierComponent implements OnInit {
  expedienteForm: FormGroup;
  loading = false;
  errorMessage = '';
  successMessage = '';

  clientes: Cliente[] = [];
  tiposAsesoria: TipoAsesoria[] = [];
  abogados: Abogado[] = [];
  isAdmin = false;

  constructor(
    private fb: FormBuilder,
    private expedientesService: ExpedientesService,
    private authService: AuthService,
    private router: Router
  ) {
    this.expedienteForm = this.fb.group({
      titulo: ['', [Validators.required, Validators.minLength(3)]],
      descripcion: ['', [Validators.required, Validators.minLength(10)]],
      cliente_id: ['', Validators.required],
      tipo_asesoria_id: ['', Validators.required],
      fecha_inicio: [''],
      abogado_id: [''] // Campo requerido para administradores
    });
  }

  ngOnInit(): void {
    this.checkUserRole();
    this.loadCatalogos();
  }

  private checkUserRole(): void {
    const currentUser = this.authService.getCurrentUser();
    this.isAdmin = currentUser?.rol_id === 1;

    // Si es administrador, hacer el campo abogado_id requerido
    if (this.isAdmin) {
      this.expedienteForm.get('abogado_id')?.setValidators([Validators.required]);
    }
  }

  async loadCatalogos(): Promise<void> {
    try {
      // Cargar clientes
      this.expedientesService.getClientes().subscribe({
        next: (clientes) => {
          this.clientes = clientes;
        },
        error: (error) => {
          console.error('Error cargando clientes:', error);
          this.errorMessage = 'Error cargando la lista de clientes';
        }
      });

      // Cargar tipos de asesoría
      this.expedientesService.getTiposAsesoria().subscribe({
        next: (tipos) => {
          this.tiposAsesoria = tipos;
        },
        error: (error) => {
          console.error('Error cargando tipos de asesoría:', error);
          this.errorMessage = 'Error cargando los tipos de asesoría';
        }
      });

      // Cargar abogados solo si es administrador
      if (this.isAdmin) {
        this.expedientesService.getAbogados().subscribe({
          next: (abogados) => {
            this.abogados = abogados;
          },
          error: (error) => {
            console.error('Error cargando abogados:', error);
            this.errorMessage = 'Error cargando la lista de abogados';
          }
        });
      }
    } catch (error) {
      console.error('Error cargando catálogos:', error);
      this.errorMessage = 'Error cargando los catálogos';
    }
  }

  onSubmit(): void {
    if (this.expedienteForm.valid) {
      this.loading = true;
      this.errorMessage = '';
      this.successMessage = '';

      const expedienteData: CreateExpedienteDto = {
        titulo: this.expedienteForm.get('titulo')?.value,
        descripcion: this.expedienteForm.get('descripcion')?.value,
        cliente_id: this.expedienteForm.get('cliente_id')?.value,
        tipo_asesoria_id: this.expedienteForm.get('tipo_asesoria_id')?.value,
        fecha_inicio: this.expedienteForm.get('fecha_inicio')?.value || undefined,
        abogado_id: this.expedienteForm.get('abogado_id')?.value || undefined
      };

      this.expedientesService.createExpediente(expedienteData).subscribe({
        next: (response) => {
          this.successMessage = 'Expediente creado exitosamente';
          this.loading = false;

          // Redirigir después de un breve delay
          setTimeout(() => {
            this.router.navigate(['/dossiers']);
          }, 1500);
        },
        error: (error) => {
          console.error('Error creando expediente:', error);
          this.errorMessage = error.error?.message || 'Error creando el expediente';
          this.loading = false;
        }
      });
    } else {
      this.markFormGroupTouched();
    }
  }

  private markFormGroupTouched(): void {
    Object.keys(this.expedienteForm.controls).forEach(key => {
      const control = this.expedienteForm.get(key);
      control?.markAsTouched();
    });
  }

  getFieldError(fieldName: string): string {
    const field = this.expedienteForm.get(fieldName);
    if (field?.invalid && field?.touched) {
      if (field.errors?.['required']) {
        return 'Este campo es requerido';
      }
      if (field.errors?.['minlength']) {
        const requiredLength = field.errors['minlength'].requiredLength;
        return `Mínimo ${requiredLength} caracteres`;
      }
    }
    return '';
  }

  getClienteNombre(cliente: Cliente): string {
    return `${cliente.nombres} ${cliente.apellidos}`;
  }

  getAbogadoNombre(abogado: Abogado): string {
    return `${abogado.nombres} ${abogado.apellidos}`;
  }
}
