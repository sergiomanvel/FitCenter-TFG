import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ClientRecipesService } from '../../../core/services/client-recipes.service';
import { RecipeEntry, splitRecipeSteps } from '../../../core/models/dashboard.models';

/**
 * Listado solo lectura de recetas para el rol client.
 * Reutiliza el servicio compartido y muestra cards con la planificación nutricional asignada.
 */
@Component({
  selector: 'app-client-recipes',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './client-recipes.component.html',
  styleUrl: './client-recipes.component.css',
})
export class ClientRecipesComponent implements OnInit {
  entries: RecipeEntry[] = [];
  loading = false;
  errorMsg = '';

  constructor(private recipesApi: ClientRecipesService) {}

  ngOnInit(): void {
    this.load();
  }

  /** Pasos de preparación como array de strings para pintar la lista numerada. */
  stepsOf( entry: RecipeEntry ): string[] {
    return splitRecipeSteps( entry.preparation_steps );
  }

  /** Si la URL de la imagen falla en el navegador, la oculto sin afectar al resto. */
  onImageError( entry: RecipeEntry ): void {
    entry.image_url = null;
  }

  private load(): void {
    this.loading = true;
    this.errorMsg = '';
    this.recipesApi.listForClient().subscribe({
      next: (res) => {
        this.loading = false;
        if ( res.ok && res.data?.entries ) {
          this.entries = res.data.entries;
        } else {
          this.errorMsg = res.error ?? 'No se pudieron cargar tus recetas';
        }
      },
      error: (err) => {
        this.loading = false;
        this.errorMsg = err.error?.error ?? 'Error de conexión';
      },
    });
  }
}
