import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, RouterModule, ActivatedRoute } from '@angular/router';
import { ExpedientesService, UpdateExpedienteDto, Expediente, EstadoExpediente, TipoAsesoria, Cliente, Abogado } from '../../../shared/services/expedientes.service';
import { AuthService } from '../../../shared/services/auth.service';
import { BaseButtonComponent } from '../../../shared/components/ui/base-button/base-button.component';
import { IconComponent } from '../../../shared/components/ui/icon/icon.component';
import { LoaderComponent } from '../../../shared/components/ui/loader/loader.component';
import { RoleIdBasedDirective } from '../../../shared/directives/role-id-based/role-id-based.directive';
import { catchError, finalize } from 'rxjs/operators';
import { of, Subscription } from 'rxjs';

@Component({
  selector: 'app-edit-dossier',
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
  templateUrl: './edit-dossier.component.html',
  styleUrls: ['./edit-dossier.component.scss'],
})
export class EditDossierComponent implements OnInit, OnDestroy {
  expedienteForm: FormGroup;
  expedienteId: number | null = null;
  loading = false;
  errorMessage = '';
  successMessage = '';
  expedienteData: Expediente | null = null;

  // Catálogos
  estados: EstadoExpediente[] = [];
  tiposAsesoria: TipoAsesoria[] = [];
  clientes: Cliente[] = [];
  abogados: Abogado[] = [];

  // Variables para controlar permisos
  isAdmin = false;
  canEditCliente = false;
  canEditAbogado = false;

  private subscription = new Subscription();

  constructor(
    private fb: FormBuilder,
    public authService: AuthService,
    public router: Router,
    private route: ActivatedRoute,
    private expedientesService: ExpedientesService
  ) {
    this.expedienteForm = this.fb.group({
      titulo: ['', Validators.required],
      descripcion: ['', Validators.required],
      cliente_id: [''],
      tipo_asesoria_id: ['', Validators.required],
      fecha_inicio: [''],
      fecha_cierre: [''],
      estado_id: ['', Validators.required],
      abogado_id: ['']
    });
  }

  ngOnInit(): void {
    this.checkPermissions();
    this.loadCatalogs();
    this.loadExpediente();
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

    this.isAdmin = currentUser.rol_id === 1;
    this.canEditCliente = this.isAdmin;
    this.canEditAbogado = this.isAdmin;

    // Actualizar validaciones del formulario según permisos
    this.updateFormValidations();
  }

  private updateFormValidations(): void {
    const clienteControl = this.expedienteForm.get('cliente_id');
    const abogadoControl = this.expedienteForm.get('abogado_id');

    if (clienteControl) {
      if (this.canEditCliente) {
        clienteControl.setValidators([Validators.required]);
      } else {
        clienteControl.clearValidators();
      }
      clienteControl.updateValueAndValidity();
    }

    if (abogadoControl) {
      if (this.canEditAbogado) {
        abogadoControl.setValidators([Validators.required]);
      } else {
        abogadoControl.clearValidators();
      }
      abogadoControl.updateValueAndValidity();
    }
  }

  private loadExpediente(): void {
    this.route.params.subscribe(params => {
      this.expedienteId = +params['id'];
      if (this.expedienteId) {
        this.loadExpedienteDetails();
      } else {
        this.errorMessage = 'ID de expediente no válido';
      }
    });
  }

  loadExpedienteDetails(): void {
    if (!this.expedienteId) return;

    this.loading = true;
    this.errorMessage = '';

    this.subscription.add(
      this.expedientesService.getExpedienteById(this.expedienteId).subscribe({
        next: (expediente) => {
          this.expedienteData = expediente;
          this.populateForm(expediente);
          this.loading = false;
        },
        error: (error) => {
          this.loading = false;
          if (error.status === 403) {
            this.errorMessage = 'No tienes permisos para editar este expediente';
          } else if (error.status === 404) {
            this.errorMessage = 'Expediente no encontrado';
          } else {
            this.errorMessage = 'Error al cargar los detalles del expediente. Por favor, inténtalo de nuevo.';
          }
          console.error('Error cargando expediente:', error);
        }
      })
    );
  }

  private populateForm(expediente: Expediente): void {
    // Convertir fechas de ISO a YYYY-MM-DD para los inputs date
    let fechaInicio = expediente.fecha_inicio;
    if (fechaInicio) {
      const fecha = new Date(fechaInicio);
      if (!isNaN(fecha.getTime())) {
        const year = fecha.getFullYear();
        const month = String(fecha.getMonth() + 1).padStart(2, '0');
        const day = String(fecha.getDate()).padStart(2, '0');
        fechaInicio = `${year}-${month}-${day}`;
      }
    }

    let fechaCierre = expediente.fecha_cierre;
    if (fechaCierre) {
      const fecha = new Date(fechaCierre);
      if (!isNaN(fecha.getTime())) {
        const year = fecha.getFullYear();
        const month = String(fecha.getMonth() + 1).padStart(2, '0');
        const day = String(fecha.getDate()).padStart(2, '0');
        fechaCierre = `${year}-${month}-${day}`;
      }
    }

    this.expedienteForm.patchValue({
      titulo: expediente.titulo,
      descripcion: expediente.descripcion,
      cliente_id: expediente.cliente_id,
      tipo_asesoria_id: expediente.tipo_asesoria_id,
      fecha_inicio: fechaInicio || '',
      fecha_cierre: fechaCierre || '',
      estado_id: expediente.estado_id,
      abogado_id: expediente.creado_por
    });
  }

  private loadCatalogs(): void {
    // Cargar estados
    this.subscription.add(
      this.expedientesService.getEstadosExpediente().subscribe({
        next: (estados) => {
          this.estados = estados;
        },
        error: (error) => {
          console.error('Error cargando estados:', error);
        }
      })
    );

    // Cargar tipos de asesoría
    this.subscription.add(
      this.expedientesService.getTiposAsesoria().subscribe({
        next: (tipos) => {
          this.tiposAsesoria = tipos;
        },
        error: (error) => {
          console.error('Error cargando tipos de asesoría:', error);
        }
      })
    );

    // Cargar clientes solo si es administrador
    if (this.canEditCliente) {
      this.subscription.add(
        this.expedientesService.getClientes().subscribe({
          next: (clientes) => {
            this.clientes = clientes;
          },
          error: (error) => {
            console.error('Error cargando clientes:', error);
          }
        })
      );
    }

    // Cargar abogados solo si es administrador
    if (this.canEditAbogado) {
      this.subscription.add(
        this.expedientesService.getAbogados().subscribe({
          next: (abogados) => {
            this.abogados = abogados;
          },
          error: (error) => {
            console.error('Error cargando abogados:', error);
          }
        })
      );
    }
  }

  onSubmit(): void {
    if (this.expedienteForm.valid && this.expedienteId) {
      this.loading = true;
      this.errorMessage = '';
      this.successMessage = '';

      const formValue = this.expedienteForm.value;
      const expedienteData: UpdateExpedienteDto = {
        titulo: formValue.titulo,
        descripcion: formValue.descripcion,
        tipo_asesoria_id: formValue.tipo_asesoria_id,
        fecha_inicio: formValue.fecha_inicio,
        fecha_cierre: formValue.fecha_cierre,
        estado_id: formValue.estado_id
      };

      // Solo incluir cliente_id y abogado_id si el usuario tiene permisos
      if (this.canEditCliente) {
        expedienteData.cliente_id = formValue.cliente_id;
      }

      if (this.canEditAbogado) {
        expedienteData.abogado_id = formValue.abogado_id;
      }

      // Remover campos undefined y convertir cadenas vacías a undefined
      Object.keys(expedienteData).forEach(key => {
        const value = expedienteData[key as keyof UpdateExpedienteDto];
        if (value === undefined || value === '') {
          delete expedienteData[key as keyof UpdateExpedienteDto];
        }
      });

      console.log('Datos a enviar al backend:', expedienteData);

      this.subscription.add(
        this.expedientesService.updateExpediente(this.expedienteId, expedienteData).subscribe({
          next: (response) => {
            this.loading = false;
            this.successMessage = `Expediente "${response.titulo}" actualizado exitosamente`;

            // Redirigir después de 2 segundos
            setTimeout(() => {
              this.router.navigate(['/dossiers']);
            }, 2000);
          },
          error: (error) => {
            this.loading = false;
            if (error.status === 403) {
              this.errorMessage = 'No tienes permisos para editar este expediente';
            } else if (error.status === 404) {
              this.errorMessage = 'Expediente no encontrado';
            } else {
              this.errorMessage = 'Error al actualizar el expediente. Intente nuevamente.';
            }
            console.error('Error actualizando expediente:', error);
          }
        })
      );
    }
  }

  canEditThisExpediente(): boolean {
    if (!this.expedienteData) return false;

    const currentUser = this.authService.getCurrentUser();
    if (!currentUser) return false;

    // Administradores pueden editar cualquier expediente
    if (currentUser.rol_id === 1) return true;

    // Abogados solo pueden editar expedientes que crearon
    if (currentUser.rol_id === 2) {
      return this.expedienteData.creado_por === currentUser.id;
    }

    return false;
  }
}
