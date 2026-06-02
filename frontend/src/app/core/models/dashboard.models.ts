/**
 * Envuelve la respuesta JSON estándar de la API: { ok, data?, error? }.
 * El backend (Response::success/error en PHP) siempre devuelve este formato.
 * T es el tipo del campo data (p. ej. { trainers: TrainerItem[] }).
 */
export type ApiResponse<T> = {
  ok: boolean;
  data?: T;
  error?: string;
};

/** Fila de entrenador que recibo de GET /admin/trainers (JOIN con users para el email). */
export interface TrainerItem {
  id: number; // trainers.id
  name: string; // nombre visible
  email: string; // login del usuario vinculado
  phone: string | null; // teléfono opcional
}

/** Cliente asignado al entrenador logueado (GET /trainer/clients). */
export interface ClientItem {
  id: number; // clients.id
  name: string;
  email: string;
  phone: string | null;
}

/** Cliente visto desde admin con el nombre de su entrenador (GET /admin/clients). */
export interface AdminClientItem {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  trainer_id: number;
  trainer_name: string;
}

/** Resumen del perfil cliente + datos del entrenador (GET /client/dashboard). */
export interface ClientDashboardData {
  name: string; // nombre del cliente
  trainer_name: string; // nombre del entrenador asignado
  trainer_phone: string | null; // lo uso para construir enlace wa.me en el componente overview
}

/** Modelo del formulario de progreso (ngModel). Todos string para compatibilidad con inputs. */
export interface ProgressFormModel {
  measured_at: string;
  weight_kg: string;
  notes: string;
  upper_arm_cm: string;
  chest_cm: string;
  stomach_cm: string;
  waist_cm: string;
  hip_cm: string;
  glute_cm: string;
  thigh_cm: string;
}

/** Campos opcionales de medidas corporales (mismo orden que en el formulario). */
export const PROGRESS_BODY_FIELDS: (keyof ProgressFormModel)[] = [
  'upper_arm_cm', 'chest_cm', 'stomach_cm', 'waist_cm', 'hip_cm', 'glute_cm', 'thigh_cm',
];

/** Devuelve un ProgressFormModel vacío (para resetear formularios). */
export function emptyProgressForm(): ProgressFormModel {
  return {
    measured_at: '', weight_kg: '', notes: '',
    upper_arm_cm: '', chest_cm: '', stomach_cm: '',
    waist_cm: '', hip_cm: '', glute_cm: '', thigh_cm: '',
  };
}

/** Diferencia calculada entre dos mediciones consecutivas (para bloque de comparativa). */
export interface ProgressDiff {
  label: string;
  current: number;
  diff: number;
  unit: string;
}

/** Compara las dos mediciones más recientes de un array ordenado ASC por fecha. */
export function buildProgressComparison( entries: ProgressEntry[] ): ProgressDiff[] | null {
  if ( entries.length < 2 ) { return null; }

  const latest   = entries[entries.length - 1];
  const previous = entries[entries.length - 2];
  const diffs: ProgressDiff[] = [];

  diffs.push({
    label: 'Peso', current: latest.weight_kg,
    diff: +( latest.weight_kg - previous.weight_kg ).toFixed( 1 ), unit: 'kg',
  });

  const fields: { key: keyof ProgressEntry; label: string }[] = [
    { key: 'upper_arm_cm', label: 'Brazo' },
    { key: 'chest_cm',     label: 'Pecho' },
    { key: 'stomach_cm',   label: 'Estómago' },
    { key: 'waist_cm',     label: 'Cintura' },
    { key: 'hip_cm',       label: 'Cadera' },
    { key: 'glute_cm',     label: 'Glúteo' },
    { key: 'thigh_cm',     label: 'Muslo' },
  ];

  for ( const f of fields ) {
    const cur  = latest[f.key]   as number | null;
    const prev = previous[f.key] as number | null;
    if ( cur !== null && prev !== null ) {
      diffs.push({ label: f.label, current: cur, diff: +( cur - prev ).toFixed( 1 ), unit: 'cm' });
    }
  }

  return diffs;
}

/** Un ejercicio asignado a un cliente (tabla client_exercises).
 *  image_url se añadió en migration_007_exercise_images: opcional, URL absoluta o ruta relativa. */
export interface ExerciseEntry {
  id: number;
  client_id: number;
  name: string;
  muscle_group: string;
  image_url: string | null;
  series_count: number;
  reps: number;
  rest_seconds: number;
  notes: string | null;
  created_at?: string;
}

/** Modelo del formulario de ejercicio (ngModel con strings; el backend valida tipos). */
export interface ExerciseFormModel {
  id: number | null; // null si es alta nueva
  name: string;
  muscle_group: string;
  image_url: string;
  series_count: string;
  reps: string;
  rest_seconds: string;
  notes: string;
}

/** Devuelve un ExerciseFormModel vacío (para resetear formularios). */
export function emptyExerciseForm(): ExerciseFormModel {
  return {
    id: null,
    name: '',
    muscle_group: '',
    image_url: '',
    series_count: '',
    reps: '',
    rest_seconds: '60',
    notes: '',
  };
}

/** Una receta asignada a un cliente (tabla client_recipes).
 *  image_url y preparation_steps se añadieron en migration_006_recipe_images_and_steps.
 *  preparation_steps es un único string con los pasos separados por salto de línea. */
export interface RecipeEntry {
  id: number;
  client_id: number;
  name: string;
  meal_type: string;
  image_url: string | null;
  description: string;
  ingredients: string;
  preparation_steps: string | null;
  notes: string | null;
  created_at?: string;
}

/** Modelo del formulario de receta (misma estructura que el de ejercicios). */
export interface RecipeFormModel {
  id: number | null; // null si es alta nueva
  name: string;
  meal_type: string;
  image_url: string;
  description: string;
  ingredients: string;
  preparation_steps: string;
  notes: string;
}

/** Devuelve un RecipeFormModel vacío (para resetear formularios). */
export function emptyRecipeForm(): RecipeFormModel {
  return {
    id: null,
    name: '',
    meal_type: '',
    image_url: '',
    description: '',
    ingredients: '',
    preparation_steps: '',
    notes: '',
  };
}

/** Trocea preparation_steps en líneas no vacías para renderizar listas numeradas. */
export function splitRecipeSteps( raw: string | null | undefined ): string[] {
  if ( ! raw ) { return []; }
  return raw.split( /\r?\n/ ).map( s => s.trim() ).filter( s => s.length > 0 );
}

/** Una fila de la tabla client_progress (peso + medidas corporales opcionales). */
export interface ProgressEntry {
  id: number;
  measured_at: string;
  weight_kg: number;
  notes: string | null;
  upper_arm_cm: number | null;
  chest_cm: number | null;
  stomach_cm: number | null;
  waist_cm: number | null;
  hip_cm: number | null;
  glute_cm: number | null;
  thigh_cm: number | null;
}
