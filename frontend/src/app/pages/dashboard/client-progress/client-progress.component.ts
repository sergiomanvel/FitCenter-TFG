import { Component, OnInit, OnDestroy, ViewChild, ElementRef } from '@angular/core'; // ViewChild = referencia al canvas
import { CommonModule } from '@angular/common'; // date pipe, *ngIf, *ngFor
import { FormsModule } from '@angular/forms'; // ngModel en mi formulario de medición
import { Chart as ChartJS, registerables } from 'chart.js'; // gráfico de líneas (registerables = escalas, controladores…)
import { ClientProgressService } from '../../../core/services/client-progress.service'; // GET/POST progreso
import { ProgressEntry, ProgressFormModel, ProgressDiff, buildProgressComparison, emptyProgressForm, PROGRESS_BODY_FIELDS } from '../../../core/models/dashboard.models';

ChartJS.register( ...registerables ); // registro necesario en Chart.js v3+ para usar gráficos de línea

/** Mi formulario de peso, gráfica temporal y tabla de historial (solo rol client; el padre ya filtra). */
@Component({
  selector: 'app-client-progress',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './client-progress.component.html',
  styleUrl: './client-progress.component.css',
})
export class ClientProgressComponent implements OnInit, OnDestroy {
  // @ViewChild como setter: Angular lo invoca cuando el <canvas #weightChart>
  // entra o sale del DOM (controlado por el *ngIf).
  // Así sé exactamente cuándo el canvas está disponible para dibujar la gráfica.
  private weightChartRef?: ElementRef<HTMLCanvasElement>;
  @ViewChild('weightChart')
  set weightChartElement( ref: ElementRef<HTMLCanvasElement> | undefined ) {
    this.weightChartRef = ref;
    if ( ref && this.entries.length > 0 ) {
      this.drawChart();
    }
  }

  entries: ProgressEntry[] = [];
  loading = false;
  errorMsg = '';
  saving = false;
  form: ProgressFormModel = emptyProgressForm();
  comparison: ProgressDiff[] | null = null;

  private chart: ChartJS | null = null; // la destruyo en ngOnDestroy para evitar fugas de memoria

  constructor(private progressApi: ClientProgressService) {} // servicio con list() y add()

  ngOnInit(): void {
    this.setTodayOnForm(); // fecha por defecto = hoy
    this.load();
  }

  ngOnDestroy(): void {
    this.chart?.destroy(); // evito fugas de memoria y canvas duplicado al salir
    this.chart = null;
  }

  /** Array invertido para mostrar la medición más reciente al principio de la tabla. */
  get entriesDesc(): ProgressEntry[] {
    return [ ...this.entries ].reverse(); // spread copia antes de mutar el orden solo en la vista
  }

  /** Rellena form.measured_at con la fecha de hoy en formato YYYY-MM-DD (requerido por input type="date"). */
  private setTodayOnForm(): void {
    const d = new Date(); // fecha/hora del navegador
    const y = d.getFullYear();
    const m = String( d.getMonth() + 1 ).padStart( 2, '0' ); // mes 01-12
    const day = String( d.getDate() ).padStart( 2, '0' );
    this.form.measured_at = `${y}-${m}-${day}`; // compatible con <input type="date">
  }

  // Carga el historial. La gráfica se dibuja en el setter de @ViewChild cuando
  // el canvas ya está en el DOM, evitando el race condition que a veces dejaba
  // el bloque de "Evolución" vacío.
  private load(): void {
    this.loading = true;
    this.errorMsg = '';
    this.progressApi.list().subscribe({
      next: (res) => {
        this.loading = false;
        this.entries = res.ok && res.data?.entries ? res.data.entries : [];
        this.comparison = buildProgressComparison( this.entries );
        // Si el canvas ya está en el DOM (p.ej. tras un submit rápido), redibujamos directamente.
        this.drawChart();
      },
      error: () => {
        this.loading = false;
        this.errorMsg = 'No se pudo cargar el historial de peso';
      },
    });
  }

  /** Destruye la gráfica anterior y crea una nueva línea de peso con los datos actuales. */
  private drawChart(): void {
    this.chart?.destroy();
    this.chart = null;
    const canvas = this.weightChartRef?.nativeElement;
    if ( ! canvas || this.entries.length === 0 ) {
      return; // sin canvas o sin datos no creo la gráfica
    }

    const labels = this.entries.map( (e) => {
      const [ y, m, d ] = e.measured_at.split( '-' ); // YYYY-MM-DD → partes
      return y && m && d ? `${d}/${m}/${y}` : e.measured_at; // formato legible en eje X
    } );

    this.chart = new ChartJS( canvas, {
      type: 'line',
      data: {
        labels, // eje X: fechas
        datasets: [
          {
            label: 'Peso (kg)',
            data: this.entries.map( (e) => e.weight_kg ), // eje Y: peso
            borderColor: '#4f46e5',
            backgroundColor: 'rgba(79, 70, 229, 0.12)',
            tension: 0.25, // curva suave entre puntos
            fill: true, // área rellena bajo la línea
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false, // respeta el height del .chart-inner
        scales: {
          y: {
            beginAtZero: false, // escala automática acorde a los pesos reales
            ticks: { callback: (v) => `${v} kg` },
          },
        },
        plugins: { legend: { display: true } },
      },
    });
  }

  /** Valida el formulario y envía la medición. Si va bien, recarga el historial y la gráfica. */
  submit(): void {
    const w = parseFloat( String( this.form.weight_kg ).replace( ',', '.' ) ); // admito coma decimal
    if ( Number.isNaN( w ) || w < 30 || w > 250 ) {
      this.errorMsg = 'Introduce un peso válido entre 30 y 250 kg';
      return;
    }
    if ( ! this.form.measured_at ) {
      this.errorMsg = 'Selecciona una fecha';
      return;
    }

    this.saving = true;
    this.errorMsg = '';

    const payload: Record<string, unknown> = {
      weight_kg: w,
      measured_at: this.form.measured_at,
      notes: this.form.notes.trim() || undefined,
    };
    for ( const f of PROGRESS_BODY_FIELDS ) {
      const v = this.form[f] ? parseFloat( String( this.form[f] ).replace( ',', '.' ) ) : null;
      if ( v !== null && !Number.isNaN( v ) && v > 0 ) { payload[f] = v; }
    }

    this.progressApi
      .add( payload )
      .subscribe({
        next: (body) => {
          this.saving = false;
          if ( body.ok ) {
            this.form = emptyProgressForm();
            this.setTodayOnForm();
            this.load();
          } else {
            this.errorMsg = body.error ?? 'No se pudo guardar';
          }
        },
        error: (err) => {
          this.saving = false;
          const msg = err.error?.error;
          this.errorMsg = typeof msg === 'string' ? msg : 'Error al registrar la medición';
        },
      });
  }
}
