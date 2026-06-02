// Rutas: login es pública, el resto están protegidas por accessGuard.
// Las tres rutas privadas (admin, trainer, client) usan el mismo DashboardComponent.
import { Routes } from '@angular/router';
import { accessGuard } from './core/guards/access.guard';
import { LoginComponent } from './pages/login/login.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';

export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  { path: 'admin', component: DashboardComponent, canActivate: [accessGuard], data: { roles: ['admin'] } },
  { path: 'trainer', component: DashboardComponent, canActivate: [accessGuard], data: { roles: ['trainer'] } },
  { path: 'client', component: DashboardComponent, canActivate: [accessGuard], data: { roles: ['client'] } },
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: '**', redirectTo: 'login' },
];
