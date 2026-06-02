# FITCENTER — TFG DAW

Plataforma web **entrenador–cliente** con roles **admin**, **trainer** y **client**.  
Stack: **Angular 20** (SPA) + **API REST PHP** + **MySQL**.

## Requisitos

- **Local:** XAMPP (Apache, PHP 8.2, MySQL), Node.js 20, npm
- **Producción:** cuenta Railway, servicio web **Docker** (usa el `Dockerfile` de la raíz) + MySQL gestionado

## Arranque rápido (local)

1. Clonar en `htdocs/` (p. ej. `C:\xampp\htdocs\ProyectoTFG`).
2. Crear BD `proyecto_tfg` e importar:
   - [`database/schema.sql`](database/schema.sql) (esquema + datos demo mínimos), o
   - [`database/proyecto_tfg.sql`](database/proyecto_tfg.sql) (volcado completo; recomendable con [`database/tools/import-utf8mb4.ps1`](database/tools/import-utf8mb4.ps1) en Windows para UTF-8).
3. Si la BD ya existía sin tablas nuevas, aplicar migraciones `migration_002` … `migration_007` en orden.
4. API: `http://localhost/ProyectoTFG/api/public` (credenciales por defecto en [`api/src/Config/config.php`](api/src/Config/config.php)).
5. Frontend:
   ```bash
   cd frontend
   npm install
   npm start
   ```
   Abrir `http://localhost:4200`.

**Datos de prueba (instalación local):** usuarios de ejemplo en `database/schema.sql` o en el volcado `database/proyecto_tfg.sql` (credenciales documentadas en comentarios técnicos del SQL, no expuestas en la interfaz).

## Producción (Railway)

El despliegue usa **dos servicios** en el mismo proyecto: MySQL (plugin) y un servicio web que construye el **`Dockerfile`** raíz (multi-stage: compila Angular + `php:8.2-apache` con `Alias /api`).

- Variables en el servicio web: `DB_*` enlazadas al MySQL, `API_BASE_PATH=/api`, `CORS_ORIGIN=*`.
- Importar `database/schema.sql` o `database/proyecto_tfg.sql` en el MySQL gestionado.
- La SPA se sirve en `/`; la API en `/api` (misma URL pública).

## Estructura

```
api/           # Backend PHP (Router, controladores, servicios)
frontend/      # SPA Angular
database/      # schema.sql, migraciones, volcado, tools/
Dockerfile     # Despliegue Railway (obligatorio para la arquitectura actual)
apache-fitcenter.conf
```

## Fuera de alcance (TFG)

Tests automatizados, CI/CD, JWT real (se usa `X-Auth-User` en base64), subida de ficheros de imagen.
