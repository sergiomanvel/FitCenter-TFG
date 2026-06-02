import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ClientExercisesService } from '../../../core/services/client-exercises.service';
import { ExerciseEntry } from '../../../core/models/dashboard.models';

/**
 * Listado solo lectura de ejercicios para el rol client.
 * Reutiliza el servicio compartido y muestra cards con la rutina asignada por el trainer.
 */
@Component({
  selector: 'app-client-exercises',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './client-exercises.component.html',
  styleUrl: './client-exercises.component.css',
})
export class ClientExercisesComponent implements OnInit {
  entries: ExerciseEntry[] = [];
  loading = false;
  errorMsg = '';

  constructor(private exApi: ClientExercisesService) {}

  ngOnInit(): void {
    this.load();
  }

  /** Si la URL de la imagen no carga, la oculto y dejo el placeholder. */
  onImageError( entry: ExerciseEntry ): void {
    entry.image_url = null;
  }

  private load(): void {
    this.loading = true;
    this.errorMsg = '';
    this.exApi.listForClient().subscribe({
      next: (res) => {
        this.loading = false;
        if ( res.ok && res.data?.entries ) {
          this.entries = res.data.entries;
        } else {
          this.errorMsg = res.error ?? 'No se pudieron cargar tus ejercicios';
        }
      },
      error: (err) => {
        this.loading = false;
        this.errorMsg = err.error?.error ?? 'Error de conexión';
      },
    });
  }
}
