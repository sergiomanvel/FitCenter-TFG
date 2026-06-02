import { Component, ElementRef, Input, OnChanges, SimpleChanges, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ClientRecipesService } from '../../../core/services/client-recipes.service';
import {
  RecipeEntry,
  RecipeFormModel,
  emptyRecipeForm,
  splitRecipeSteps,
} from '../../../core/models/dashboard.models';

/**
 * Bloque de gestión de recetas del cliente seleccionado por el trainer.
 * Permite crear, editar y eliminar recetas con el mismo formulario que los ejercicios.
 */
@Component({
  selector: 'app-trainer-recipes',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './trainer-recipes.component.html',
  styleUrl: './trainer-recipes.component.css',
})
export class TrainerRecipesComponent implements OnChanges {
  @Input() clientId: number | null = null;

  entries: RecipeEntry[] = [];
  loading = false;
  saving = false;
  errorMsg = '';
  successMsg = '';

  form: RecipeFormModel = emptyRecipeForm();
  removeDialog = {
    visible: false,
    recipeId: null as number | null,
    recipeName: '',
    busy: false,
  };

  /** Referencia al formulario para hacer scroll desde el CTA del empty state. */
  @ViewChild('recipeForm') formRef?: ElementRef<HTMLFormElement>;

  /** Tipos de comida disponibles. "Media mañana" al final por compatibilidad con datos antiguos. */
  readonly mealTypes: string[] = [
    'Desayuno',
    'Comida',
    'Cena',
    'Snack',
    'Merienda',
    'Pre-entreno',
    'Post-entreno',
    'Media mañana',
  ];

  constructor(private recipesApi: ClientRecipesService) {}

  /** Pasos como array para pintar la lista numerada en cada card. */
  stepsOf( entry: RecipeEntry ): string[] {
    return splitRecipeSteps( entry.preparation_steps );
  }

  /** Oculta la imagen si la URL no carga (sin afectar al resto de campos). */
  onImageError( entry: RecipeEntry ): void {
    entry.image_url = null;
  }

  ngOnChanges(changes: SimpleChanges): void {
    if ( changes['clientId'] ) {
      this.resetState();
      if ( this.clientId ) {
        this.load();
      }
    }
  }

  private resetState(): void {
    this.entries    = [];
    this.errorMsg   = '';
    this.successMsg = '';
    this.form = emptyRecipeForm();
    this.closeRemoveDialog();
  }

  /** Carga la lista de recetas del cliente actual. */
  private load(): void {
    if ( ! this.clientId ) { return; }
    this.loading = true;
    this.errorMsg = '';
    this.recipesApi.getForTrainer(this.clientId).subscribe({
      next: (res) => {
        this.loading = false;
        if ( res.ok && res.data?.entries ) {
          this.entries = res.data.entries;
        } else {
          this.errorMsg = res.error ?? 'No se pudieron cargar las recetas';
        }
      },
      error: (err) => {
        this.loading = false;
        this.errorMsg = err.error?.error ?? 'Error de conexión';
      },
    });
  }

  /** Carga una receta existente en el formulario para editarla. */
  edit(entry: RecipeEntry): void {
    this.successMsg = '';
    this.errorMsg   = '';
    this.form = {
      id:                entry.id,
      name:              entry.name,
      meal_type:         entry.meal_type,
      image_url:         entry.image_url ?? '',
      description:       entry.description,
      ingredients:       entry.ingredients,
      preparation_steps: entry.preparation_steps ?? '',
      notes:             entry.notes ?? '',
    };
    this.scrollToForm();
  }

  cancelEdit(): void {
    this.form = emptyRecipeForm();
    this.errorMsg   = '';
    this.successMsg = '';
  }

  /** Botón del estado vacío: deja el formulario en modo alta y hace scroll hasta él. */
  startCreate(): void {
    this.form = emptyRecipeForm();
    this.errorMsg   = '';
    this.successMsg = '';
    this.scrollToForm();
  }

  private scrollToForm(): void {
    queueMicrotask(() => {
      this.formRef?.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  /** Crea o actualiza según haya id en el formulario. */
  submit(): void {
    if ( ! this.clientId ) { return; }
    this.successMsg = '';
    this.errorMsg   = '';

    const name              = this.form.name.trim();
    const meal_type         = this.form.meal_type.trim();
    const description       = this.form.description.trim();
    const ingredients       = this.form.ingredients.trim();
    const image_url         = this.form.image_url.trim();
    const preparation_steps = this.form.preparation_steps.trim();

    if ( '' === name )        { this.errorMsg = 'El nombre de la receta es obligatorio'; return; }
    if ( '' === meal_type )   { this.errorMsg = 'Selecciona un tipo de comida'; return; }
    if ( '' === description ) { this.errorMsg = 'La descripción es obligatoria'; return; }
    if ( '' === ingredients ) { this.errorMsg = 'Los ingredientes son obligatorios'; return; }

    const payload: Record<string, unknown> = {
      client_id:         this.clientId,
      name,
      meal_type,
      image_url,
      description,
      ingredients,
      preparation_steps,
      notes: this.form.notes.trim(),
    };

    this.saving = true;
    const action$ = this.form.id !== null
      ? this.recipesApi.updateForTrainer({ ...payload, recipe_id: this.form.id })
      : this.recipesApi.createForTrainer(payload);

    action$.subscribe({
      next: (res) => {
        this.saving = false;
        if ( res.ok ) {
          this.successMsg = this.form.id !== null ? 'Receta actualizada' : 'Receta creada';
          this.form = emptyRecipeForm();
          this.load();
        } else {
          this.errorMsg = res.error ?? 'No se pudo guardar la receta';
        }
      },
      error: (err) => {
        this.saving = false;
        this.errorMsg = err.error?.error ?? 'Error de conexión';
      },
    });
  }

  /** Abre el modal de confirmación para borrar una receta. */
  openRemoveDialog(entry: RecipeEntry): void {
    this.removeDialog = {
      visible: true,
      recipeId: entry.id,
      recipeName: entry.name,
      busy: false,
    };
  }

  closeRemoveDialog(): void {
    this.removeDialog.visible = false;
    this.removeDialog.recipeId = null;
    this.removeDialog.recipeName = '';
    this.removeDialog.busy = false;
  }

  confirmRemove(): void {
    if ( ! this.clientId || null === this.removeDialog.recipeId || this.removeDialog.busy ) {
      return;
    }

    this.removeDialog.busy = true;
    this.deleteEntry(this.removeDialog.recipeId);
  }

  /** Borra una receta tras confirmar desde el modal local. */
  private deleteEntry(recipeId: number): void {
    if ( ! this.clientId ) { return; }

    this.successMsg = '';
    this.errorMsg   = '';

    this.recipesApi.deleteForTrainer({ client_id: this.clientId, recipe_id: recipeId }).subscribe({
      next: (res) => {
        this.closeRemoveDialog();
        if ( res.ok ) {
          this.successMsg = 'Receta eliminada';
          if ( this.form.id === recipeId ) {
            this.form = emptyRecipeForm();
          }
          this.load();
        } else {
          this.errorMsg = res.error ?? 'No se pudo eliminar la receta';
        }
      },
      error: (err) => {
        this.closeRemoveDialog();
        this.errorMsg = err.error?.error ?? 'Error de conexión';
      },
    });
  }
}
