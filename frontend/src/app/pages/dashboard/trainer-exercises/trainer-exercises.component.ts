import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ClientExercisesService } from '../../../core/services/client-exercises.service';
import { ExerciseEntry, ExerciseFormModel, emptyExerciseForm } from '../../../core/models/dashboard.models';

/**
 * Bloque de gestión de ejercicios del cliente seleccionado por el trainer.
 * Permite crear, editar y eliminar ejercicios reutilizando un único formulario sencillo.
 */
@Component({
  selector: 'app-trainer-exercises',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './trainer-exercises.component.html',
  styleUrl: './trainer-exercises.component.css',
})
export class TrainerExercisesComponent implements OnChanges {
  @Input() clientId: number | null = null;

  entries: ExerciseEntry[] = [];
  loading = false;
  saving = false;
  errorMsg = '';
  successMsg = '';

  form: ExerciseFormModel = emptyExerciseForm();
  removeDialog = {
    visible: false,
    exerciseId: null as number | null,
    exerciseName: '',
    busy: false,
  };

  constructor(private exApi: ClientExercisesService) {}

  ngOnChanges(changes: SimpleChanges): void {
    if ( changes['clientId'] ) {
      this.resetState();
      if ( this.clientId ) {
        this.load();
      }
    }
  }

  private resetState(): void {
    this.entries   = [];
    this.errorMsg  = '';
    this.successMsg = '';
    this.form = emptyExerciseForm();
    this.closeRemoveDialog();
  }

  /** Carga la lista de ejercicios del cliente actual. */
  private load(): void {
    if ( ! this.clientId ) { return; }
    this.loading = true;
    this.errorMsg = '';
    this.exApi.getForTrainer(this.clientId).subscribe({
      next: (res) => {
        this.loading = false;
        if ( res.ok && res.data?.entries ) {
          this.entries = res.data.entries;
        } else {
          this.errorMsg = res.error ?? 'No se pudieron cargar los ejercicios';
        }
      },
      error: (err) => {
        this.loading = false;
        this.errorMsg = err.error?.error ?? 'Error de conexión';
      },
    });
  }

  /** Carga un ejercicio existente en el formulario para editarlo. */
  edit(entry: ExerciseEntry): void {
    this.successMsg = '';
    this.errorMsg = '';
    this.form = {
      id:           entry.id,
      name:         entry.name,
      muscle_group: entry.muscle_group,
      image_url:    entry.image_url ?? '',
      series_count: String(entry.series_count),
      reps:         String(entry.reps),
      rest_seconds: String(entry.rest_seconds),
      notes:        entry.notes ?? '',
    };
  }

  /** Si la URL de la imagen falla en el navegador, la oculto en la card. */
  onImageError( entry: ExerciseEntry ): void {
    entry.image_url = null;
  }

  cancelEdit(): void {
    this.form = emptyExerciseForm();
    this.errorMsg = '';
    this.successMsg = '';
  }

  /** Crea o actualiza según haya id en el formulario. */
  submit(): void {
    if ( ! this.clientId ) { return; }
    this.successMsg = '';
    this.errorMsg = '';

    if ( ! this.form.name.trim() || ! this.form.muscle_group.trim() ) {
      this.errorMsg = 'Nombre y grupo muscular son obligatorios';
      return;
    }

    const series = parseInt(this.form.series_count, 10);
    const reps   = parseInt(this.form.reps, 10);
    const rest   = parseInt(this.form.rest_seconds, 10);

    if ( Number.isNaN(series) || series <= 0 ) {
      this.errorMsg = 'Las series deben ser un número entero mayor que 0';
      return;
    }
    if ( Number.isNaN(reps) || reps <= 0 ) {
      this.errorMsg = 'Las repeticiones deben ser un número entero mayor que 0';
      return;
    }
    if ( Number.isNaN(rest) || rest < 0 ) {
      this.errorMsg = 'El descanso debe ser un número entero igual o mayor que 0';
      return;
    }

    const payload: Record<string, unknown> = {
      client_id:    this.clientId,
      name:         this.form.name.trim(),
      muscle_group: this.form.muscle_group.trim(),
      image_url:    this.form.image_url.trim(),
      series_count: series,
      reps:         reps,
      rest_seconds: rest,
      notes:        this.form.notes.trim(),
    };

    this.saving = true;
    const action$ = this.form.id !== null
      ? this.exApi.updateForTrainer({ ...payload, exercise_id: this.form.id })
      : this.exApi.createForTrainer(payload);

    action$.subscribe({
      next: (res) => {
        this.saving = false;
        if ( res.ok ) {
          this.successMsg = this.form.id !== null ? 'Ejercicio actualizado' : 'Ejercicio creado';
          this.form = emptyExerciseForm();
          this.load();
        } else {
          this.errorMsg = res.error ?? 'No se pudo guardar el ejercicio';
        }
      },
      error: (err) => {
        this.saving = false;
        this.errorMsg = err.error?.error ?? 'Error de conexión';
      },
    });
  }

  /** Abre el modal de confirmación para borrar un ejercicio. */
  openRemoveDialog(entry: ExerciseEntry): void {
    this.removeDialog = {
      visible: true,
      exerciseId: entry.id,
      exerciseName: entry.name,
      busy: false,
    };
  }

  closeRemoveDialog(): void {
    this.removeDialog.visible = false;
    this.removeDialog.exerciseId = null;
    this.removeDialog.exerciseName = '';
    this.removeDialog.busy = false;
  }

  confirmRemove(): void {
    if ( ! this.clientId || null === this.removeDialog.exerciseId || this.removeDialog.busy ) {
      return;
    }

    this.removeDialog.busy = true;
    this.deleteEntry(this.removeDialog.exerciseId);
  }

  /** Borra un ejercicio tras confirmar desde el modal local. */
  private deleteEntry(exerciseId: number): void {
    if ( ! this.clientId ) { return; }

    this.successMsg = '';
    this.errorMsg = '';

    this.exApi.deleteForTrainer({ client_id: this.clientId, exercise_id: exerciseId }).subscribe({
      next: (res) => {
        this.closeRemoveDialog();
        if ( res.ok ) {
          this.successMsg = 'Ejercicio eliminado';
          if ( this.form.id === exerciseId ) {
            this.form = emptyExerciseForm();
          }
          this.load();
        } else {
          this.errorMsg = res.error ?? 'No se pudo eliminar el ejercicio';
        }
      },
      error: (err) => {
        this.closeRemoveDialog();
        this.errorMsg = err.error?.error ?? 'Error de conexión';
      },
    });
  }
}
