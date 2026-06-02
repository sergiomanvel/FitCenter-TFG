import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ClientDashboardData } from '../../../core/models/dashboard.models';

/** Tarjeta "Mi información" con datos del cliente y enlace WhatsApp al entrenador. */
@Component({
  selector: 'app-client-overview', // uso <app-client-overview ... />
  standalone: true,
  imports: [CommonModule],
  templateUrl: './client-overview.component.html',
  styleUrl: './client-overview.component.css',
})
export class ClientOverviewComponent {
  @Input() clientData: ClientDashboardData | null = null; // null si aún no cargó o no hay perfil
  @Input() loading = false; // true mientras el padre espera GET /client/dashboard
  @Input() error = ''; // mensaje si la petición falló

  /**
   * Genera la URL de WhatsApp con solo dígitos del teléfono del entrenador.
   * Devuelve null si no hay teléfono guardado (el template oculta el botón).
   */
  getTrainerWhatsappUrl(): string | null {
    if ( ! this.clientData?.trainer_phone ) {
      return null; // sin teléfono no hay enlace
    }
    const digits = this.clientData.trainer_phone.replace( /\D/g, '' ); // elimina espacios, +, guiones
    return digits ? `https://wa.me/${digits}` : null;
  }
}
