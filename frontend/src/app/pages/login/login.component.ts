// Pantalla de login: recibe email y contraseña, llama a la API y redirige según el rol.
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService, AuthResponse } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css',
})
export class LoginComponent {
  email = '';
  password = '';
  error = '';
  loading = false;

  constructor(
    private auth: AuthService,
    private router: Router
  ) {}

  /** Valida los campos, llama a la API y redirige según el rol. */
  onSubmit(): void {
    // Limpio el error anterior.
    this.error = '';

    // Valido que no estén vacíos antes de llamar a la API.
    if (!this.email.trim() || !this.password) {
      this.error = 'Introduce email y contraseña';
      return;
    }

    // Activo el estado de carga para deshabilitar el botón.
    this.loading = true;

    this.auth.login(this.email.trim(), this.password).subscribe((response: AuthResponse) => {
      this.loading = false;

      // Redirige a la ruta del rol correspondiente.
      if (response.ok && response.data?.user) {
        const role = response.data.user.role;
        if (role === 'admin') {
          this.router.navigate(['/admin']);
        } else if (role === 'trainer') {
          this.router.navigate(['/trainer']);
        } else {
          this.router.navigate(['/client']);
        }
        return;
      }

      this.error = response.error ?? 'Error al iniciar sesión';
    });
  }
}
