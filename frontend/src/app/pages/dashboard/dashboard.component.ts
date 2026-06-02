// Shell del dashboard: muestra la navegación y el contenido según el rol del usuario.
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common'; // *ngIf, *ngFor, pipes
import { FormsModule } from '@angular/forms'; // ngModel en formularios
import { RouterLink } from '@angular/router'; // routerLink en el botón de cerrar sesión
import { AuthService } from '../../core/services/auth.service';
import { DashboardApiService } from '../../core/services/dashboard-api.service';
import { TrainerItem, ClientItem, AdminClientItem, ClientDashboardData, ProgressEntry, ProgressFormModel, ProgressDiff, buildProgressComparison, emptyProgressForm, PROGRESS_BODY_FIELDS } from '../../core/models/dashboard.models';
import { ClientOverviewComponent } from './client-overview/client-overview.component';
import { ClientProgressComponent } from './client-progress/client-progress.component';
import { ClientExercisesComponent } from './client-exercises/client-exercises.component';
import { TrainerExercisesComponent } from './trainer-exercises/trainer-exercises.component';
import { ClientRecipesComponent } from './client-recipes/client-recipes.component';
import { TrainerRecipesComponent } from './trainer-recipes/trainer-recipes.component';

/** Pestañas del dashboard trainer y client. Las tres están operativas. */
type DashboardTab = 'progress' | 'exercises' | 'recipes';

@Component({
  selector: 'app-dashboard', // etiqueta <app-dashboard> en el router-outlet
  standalone: true, // no dependo de un NgModule
  imports: [
    CommonModule, FormsModule, RouterLink,
    ClientOverviewComponent, ClientProgressComponent,
    ClientExercisesComponent, TrainerExercisesComponent,
    ClientRecipesComponent, TrainerRecipesComponent,
  ], // dependencias del template
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardComponent implements OnInit {
  role: 'admin' | 'trainer' | 'client' | null = null; // rol leído del AuthService tras el login
  trainers: TrainerItem[] = []; // solo para admin
  adminClients: AdminClientItem[] = []; // solo para admin (listado global)
  loadingAdminClients = true;
  clients: ClientItem[] = []; // solo para trainer
  clientData: ClientDashboardData | null = null; // solo para client
  loading = true; // true hasta que termina la primera petición
  error = ''; // error de red o de la API

  trainerForm = { name: '', email: '', phone: '', password: '' };
  savingTrainer = false;
  trainerSuccess = '';
  trainerError = '';
  trainerUpdateSuccess = '';
  trainerUpdateError = '';
  trainerDeleteError = '';

  clientForm = { name: '', email: '', phone: '', password: '', trainer_id: 0 };
  savingClient = false;
  clientSuccess = '';
  clientError = '';
  clientUpdateSuccess = '';
  clientUpdateError = '';
  clientDeleteError = '';
  private adminMessageTimeout: ReturnType<typeof setTimeout> | null = null;

  selectedClient: ClientItem | null = null;
  clientEntries: ProgressEntry[] = [];
  loadingProgress = false;
  progressError = '';

  /** Pestaña activa para client y trainer (cuando hay un cliente seleccionado). */
  clientTab: DashboardTab = 'progress';
  trainerTab: DashboardTab = 'progress';

  /**
   * Sección visible del panel admin: tablero, entrenadores o clientes.
   * Es estado de UI dentro del componente, no una ruta separada.
   */
  adminSection: 'tablero' | 'entrenadores' | 'clientes' = 'tablero';

  /** Controla si se muestran los formularios de alta (colapsables). */
  showNewTrainerForm = false;
  showNewClientForm = false;

  /**
   * Estado del modal de confirmación de borrado (entrenador o cliente).
   * Evita usar confirm() nativo del navegador para mantener coherencia visual.
   * El campo `type` decide qué endpoint llamar dentro de confirmDelete().
   */
  confirmDialog: {
    visible: boolean;
    title: string;
    message: string;
    type: 'trainer' | 'client' | '';
    targetId: number | null;
    targetName: string;
    busy: boolean;
  } = {
    visible: false,
    title: '',
    message: '',
    type: '',
    targetId: null,
    targetName: '',
    busy: false,
  };

  progressForm: ProgressFormModel = emptyProgressForm();
  savingProgress = false;
  progressSuccess = '';
  trainerComparison: ProgressDiff[] | null = null;

  constructor(
    private api: DashboardApiService,
    public auth: AuthService // público para que el template acceda a currentUser
  ) {}

  ngOnInit(): void {
    this.role = this.auth.getRole();
    if ( this.role === 'admin' ) {
      this.loadTrainers();
      this.loadAdminClients();
    } else if ( this.role === 'trainer' ) {
      this.loadClients();
    } else if ( this.role === 'client' ) {
      this.loadClientDashboard();
    } else {
      this.loading = false; // sin rol conocido, no hay datos que cargar
    }
  }

  /** Carga la lista de entrenadores para el panel admin. */
  private loadTrainers(): void {
    this.api.getTrainers().subscribe({
      next: (res) => {
        this.loading = false;
        if ( res.ok && res.data?.trainers ) {
          this.trainers = res.data.trainers;
        }
      },
      error: () => {
        this.loading = false;
        this.error = 'Error al cargar entrenadores';
      },
    });
  }

  /** Carga el listado global de clientes para el admin. */
  private loadAdminClients(): void {
    this.loadingAdminClients = true;
    this.api.getAdminClients().subscribe({
      next: (res) => {
        this.loadingAdminClients = false;
        if ( res.ok && res.data?.clients ) {
          this.adminClients = res.data.clients;
        }
      },
      error: () => {
        this.loadingAdminClients = false;
      },
    });
  }

  /** Carga los clientes asignados al entrenador logueado. */
  private loadClients(): void {
    this.api.getTrainerClients().subscribe({
      next: (res) => {
        this.loading = false;
        if ( res.ok && res.data?.clients ) {
          this.clients = res.data.clients;
        }
      },
      error: () => {
        this.loading = false;
        this.error = 'Error al cargar clientes';
      },
    });
  }

  /** Carga el perfil del cliente; los subcomponentes overview y progress lo reciben por @Input. */
  private loadClientDashboard(): void {
    this.api.getClientDashboard().subscribe({
      next: (res) => {
        this.loading = false;
        if ( res.ok && res.data?.client ) {
          this.clientData = res.data.client;
        }
      },
      error: () => {
        this.loading = false;
        this.error = 'Error al cargar tu información';
      },
    });
  }

  /**
   * Limpia todos los mensajes del panel admin antes de mostrar uno nuevo.
   * Evita que se acumulen avisos de operaciones anteriores.
   */
  private clearAdminMessages(): void {
    this.clearAdminMessageTimeout();
    this.trainerSuccess = '';
    this.trainerError = '';
    this.trainerUpdateSuccess = '';
    this.trainerUpdateError = '';
    this.trainerDeleteError = '';
    this.clientSuccess = '';
    this.clientError = '';
    this.clientUpdateSuccess = '';
    this.clientUpdateError = '';
    this.clientDeleteError = '';
  }

  /** Cancela el temporizador anterior para que no borre un mensaje recién aparecido. */
  private clearAdminMessageTimeout(): void {
    if ( this.adminMessageTimeout !== null ) {
      clearTimeout( this.adminMessageTimeout );
      this.adminMessageTimeout = null;
    }
  }

  /** Oculta automáticamente los mensajes admin a los 5 segundos. */
  private scheduleAdminMessageClear(): void {
    this.clearAdminMessageTimeout();
    this.adminMessageTimeout = setTimeout(() => {
      this.clearAdminMessages();
    }, 5000);
  }

  /** Envía el formulario de alta de entrenador y recarga la lista si va bien. */
  onCreateTrainer(): void {
    this.clearAdminMessages();

    if ( !this.trainerForm.name.trim() || !this.trainerForm.email.trim() || !this.trainerForm.password ) {
      this.trainerError = 'Nombre, email y contraseña son obligatorios';
      this.scheduleAdminMessageClear();
      return;
    }

    this.savingTrainer = true;
    this.api.createTrainer(this.trainerForm).subscribe({
      next: (res) => {
        this.savingTrainer = false;
        if ( res.ok ) {
          this.trainerSuccess = res.data?.message ?? 'Entrenador creado';
          this.scheduleAdminMessageClear();
          this.trainerForm = { name: '', email: '', phone: '', password: '' };
          this.loadTrainers();
        } else {
          this.trainerError = res.error ?? 'Error desconocido';
          this.scheduleAdminMessageClear();
        }
      },
      error: (err) => {
        this.savingTrainer = false;
        this.trainerError = err.error?.error ?? 'Error de conexión';
        this.scheduleAdminMessageClear();
      },
    });
  }

  /** Envía el formulario de alta de cliente y muestra el resultado. */
  onCreateClient(): void {
    this.clearAdminMessages();

    if ( !this.clientForm.name.trim() || !this.clientForm.email.trim() || !this.clientForm.password || !this.clientForm.trainer_id ) {
      this.clientError = 'Nombre, email, contraseña y entrenador son obligatorios';
      this.scheduleAdminMessageClear();
      return;
    }

    this.savingClient = true;
    this.api.createClient(this.clientForm).subscribe({
      next: (res) => {
        this.savingClient = false;
        if ( res.ok ) {
          this.clientSuccess = res.data?.message ?? 'Cliente creado';
          this.scheduleAdminMessageClear();
          this.clientForm = { name: '', email: '', phone: '', password: '', trainer_id: 0 };
          this.loadAdminClients();
        } else {
          this.clientError = res.error ?? 'Error desconocido';
          this.scheduleAdminMessageClear();
        }
      },
      error: (err) => {
        this.savingClient = false;
        this.clientError = err.error?.error ?? 'Error de conexión';
        this.scheduleAdminMessageClear();
      },
    });
  }

  /** Guarda nombre y teléfono editados de un entrenador y recarga la lista. */
  onUpdateTrainer(trainer: TrainerItem): void {
    this.clearAdminMessages();

    if ( !trainer.name.trim() ) {
      this.trainerUpdateError = 'El nombre del entrenador es obligatorio';
      this.scheduleAdminMessageClear();
      return;
    }

    this.api.updateTrainer({ trainer_id: trainer.id, name: trainer.name, phone: trainer.phone ?? '' }).subscribe({
      next: (res) => {
        if ( res.ok ) {
          this.trainerUpdateSuccess = res.data?.message ?? 'Entrenador actualizado correctamente';
          this.scheduleAdminMessageClear();
          this.loadTrainers();
        } else {
          this.trainerUpdateError = res.error ?? 'No se pudo actualizar el entrenador';
          this.scheduleAdminMessageClear();
        }
      },
      error: (err) => {
        this.trainerUpdateError = err.error?.error ?? 'Error de conexión';
        this.scheduleAdminMessageClear();
      },
    });
  }

  /** Guarda nombre, teléfono y entrenador de un cliente y recarga la lista. */
  onUpdateClient(client: AdminClientItem): void {
    this.clearAdminMessages();

    if ( !client.name.trim() || !client.trainer_id ) {
      this.clientUpdateError = 'Nombre y entrenador son obligatorios';
      this.scheduleAdminMessageClear();
      return;
    }

    this.api.updateClient({
      client_id: client.id,
      name: client.name,
      phone: client.phone ?? '',
      trainer_id: client.trainer_id,
    }).subscribe({
      next: (res) => {
        if ( res.ok ) {
          this.clientUpdateSuccess = res.data?.message ?? 'Cliente actualizado correctamente';
          this.scheduleAdminMessageClear();
          this.loadAdminClients();
        } else {
          this.clientUpdateError = res.error ?? 'No se pudo actualizar el cliente';
          this.scheduleAdminMessageClear();
        }
      },
      error: (err) => {
        this.clientUpdateError = err.error?.error ?? 'Error de conexión';
        this.scheduleAdminMessageClear();
      },
    });
  }

  /** Abre el modal de confirmación antes de eliminar un entrenador. */
  openDeleteTrainerDialog(trainer: TrainerItem): void {
    this.confirmDialog = {
      visible: true,
      title: 'Eliminar entrenador',
      message: `¿Eliminar al entrenador "${trainer.name || trainer.email}"? Esta acción no se puede deshacer.`,
      type: 'trainer',
      targetId: trainer.id,
      targetName: trainer.name || trainer.email,
      busy: false,
    };
  }

  /** Abre el modal de confirmación antes de eliminar un cliente. */
  openDeleteClientDialog(client: AdminClientItem): void {
    this.confirmDialog = {
      visible: true,
      title: 'Eliminar cliente',
      message: `¿Eliminar al cliente "${client.name || client.email}"? Se borrarán también su progreso, ejercicios y recetas.`,
      type: 'client',
      targetId: client.id,
      targetName: client.name || client.email,
      busy: false,
    };
  }

  /** Cierra el modal sin ejecutar ninguna acción. */
  closeConfirmDialog(): void {
    this.confirmDialog.visible = false;
    this.confirmDialog.busy = false;
  }

  /** Ejecuta el borrado real tras confirmar en el modal. */
  confirmDelete(): void {
    if ( this.confirmDialog.busy || this.confirmDialog.targetId === null ) {
      return;
    }
    this.confirmDialog.busy = true;

    if ( this.confirmDialog.type === 'trainer' ) {
      this.performDeleteTrainer(this.confirmDialog.targetId);
    } else if ( this.confirmDialog.type === 'client' ) {
      this.performDeleteClient(this.confirmDialog.targetId);
    } else {
      this.closeConfirmDialog();
    }
  }

  /** Borra el entrenador. Si tiene clientes asignados, el backend responde con error (409). */
  private performDeleteTrainer(trainerId: number): void {
    this.api.deleteTrainer(trainerId).subscribe({
      next: (res) => {
        this.clearAdminMessages();
        if ( res.ok ) {
          this.trainerUpdateSuccess = res.data?.message ?? 'Entrenador eliminado correctamente';
          this.scheduleAdminMessageClear();
          this.loadTrainers();
          this.loadAdminClients();
        } else {
          this.trainerDeleteError = res.error ?? 'No se pudo eliminar el entrenador';
          this.scheduleAdminMessageClear();
        }
        this.closeConfirmDialog();
      },
      error: (err) => {
        this.clearAdminMessages();
        this.trainerDeleteError = err.error?.error ?? 'Error de conexión';
        this.scheduleAdminMessageClear();
        this.closeConfirmDialog();
      },
    });
  }

  /** Borra el cliente y su usuario. La BD elimina en cascada progreso, ejercicios y recetas. */
  private performDeleteClient(clientId: number): void {
    this.api.deleteClient(clientId).subscribe({
      next: (res) => {
        this.clearAdminMessages();
        if ( res.ok ) {
          this.clientUpdateSuccess = res.data?.message ?? 'Cliente eliminado correctamente';
          this.scheduleAdminMessageClear();
          this.loadAdminClients();
        } else {
          this.clientDeleteError = res.error ?? 'No se pudo eliminar el cliente';
          this.scheduleAdminMessageClear();
        }
        this.closeConfirmDialog();
      },
      error: (err) => {
        this.clearAdminMessages();
        this.clientDeleteError = err.error?.error ?? 'Error de conexión';
        this.scheduleAdminMessageClear();
        this.closeConfirmDialog();
      },
    });
  }

  /** Carga el historial de progreso del cliente seleccionado por el trainer. */
  onViewProgress(client: ClientItem): void {
    this.selectedClient = client;
    this.clientEntries = [];
    this.trainerComparison = null;
    this.progressError = '';
    this.loadingProgress = true;
    this.trainerTab = 'progress';

    this.api.getTrainerClientProgress(client.id).subscribe({
      next: (res) => {
        this.loadingProgress = false;
        if ( res.ok && res.data?.entries ) {
          this.clientEntries = res.data.entries;
          this.trainerComparison = buildProgressComparison( this.clientEntries );
        } else {
          this.progressError = res.error ?? 'Error al cargar progreso';
        }
      },
      error: (err) => {
        this.loadingProgress = false;
        this.progressError = err.error?.error ?? 'Error de conexión';
      },
    });
  }

  /** Registra una medición de progreso para el cliente seleccionado. */
  onCreateProgress(): void {
    this.progressSuccess = '';
    this.progressError = '';

    if ( !this.selectedClient || !this.progressForm.weight_kg ) {
      this.progressError = 'El peso es obligatorio';
      return;
    }

    const payload: Record<string, unknown> = {
      client_id: this.selectedClient.id,
      weight_kg: this.progressForm.weight_kg,
      measured_at: this.progressForm.measured_at,
      notes: this.progressForm.notes,
    };
    for ( const f of PROGRESS_BODY_FIELDS ) {
      if ( this.progressForm[f] ) { payload[f] = this.progressForm[f]; }
    }

    this.savingProgress = true;
    this.api.createTrainerClientProgress(payload).subscribe({
      next: (res) => {
        this.savingProgress = false;
        if ( res.ok ) {
          this.progressSuccess = 'Medición registrada correctamente';
          this.progressForm = emptyProgressForm();
          this.onViewProgress(this.selectedClient!);
        } else {
          this.progressError = res.error ?? 'Error al registrar la medición';
        }
      },
      error: (err) => {
        this.savingProgress = false;
        this.progressError = err.error?.error ?? 'Error de conexión';
      },
    });
  }

  /** Cierra la vista del cliente seleccionado y limpia el estado relacionado. */
  closeSelectedClient(): void {
    this.selectedClient = null;
    this.clientEntries = [];
    this.trainerComparison = null;
    this.trainerTab = 'progress';
  }

  /** Limpia la sesión; el RouterLink redirige a /login. */
  logout(): void {
    this.auth.logout();
  }

  /**
   * Scroll suave a una sección del dashboard por su id.
   * No uso href="#id" porque con base href="/" el navegador redirige a /login.
   */
  scrollToSection( sectionId: string ): void {
    const target = document.getElementById( sectionId );
    if ( target ) {
      target.scrollIntoView( { behavior: 'smooth', block: 'start' } );
    }
  }

  scrollToTop(): void {
    window.scrollTo( { top: 0, behavior: 'smooth' } );
  }

  /**
   * Cuenta los clientes asignados a un entrenador para mostrar el badge en el tablero admin.
   */
  clientsCountByTrainer( trainerId: number ): number {
    return this.adminClients.filter( c => c.trainer_id === trainerId ).length;
  }

  /**
   * Genera la URL de WhatsApp con solo dígitos.
   * Devuelve null si el cliente no tiene teléfono (el template oculta el botón).
   */
  getClientWhatsappUrl( client: ClientItem ): string | null {
    if ( ! client.phone ) {
      return null;
    }
    const digits = client.phone.replace( /\D/g, '' );
    return digits ? `https://wa.me/${digits}` : null;
  }

  /**
   * Devuelve las iniciales del nombre (máx. 2) para los avatares.
   * Si no hay nombre, devuelve "?".
   */
  getInitials( name: string | undefined | null ): string {
    if ( !name ) { return '?'; }
    const parts = name.trim().split( /\s+/ ).slice( 0, 2 );
    return parts.map( p => p.charAt( 0 ) ).join( '' ).toUpperCase() || '?';
  }
}
