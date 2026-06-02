# Dockerfile multi-stage para desplegar FITCENTER en Railway.
# Stage 1: compila la SPA Angular con Node.
# Stage 2: imagen PHP 8.2 + Apache que sirve la SPA compilada y la API REST PHP.
# Justificación: defendible como producción (Apache real, mod_rewrite, PDO MySQL),
# reutiliza el .htaccess existente y mantiene el código intacto (solo añade infra).

# --- Stage 1: build Angular ---
FROM node:20-alpine AS frontend-build
WORKDIR /app/frontend

# Copio primero los manifiestos para aprovechar la caché de capas de Docker:
# si package.json no cambia, npm ci no se reejecuta.
COPY frontend/package.json frontend/package-lock.json* ./
RUN npm ci

# Copio el resto del frontend y compilo en modo producción (ng build).
# El builder @angular/build:application deja la SPA en dist/frontend/browser/.
COPY frontend/ ./
RUN npm run build

# --- Stage 2: PHP 8.2 + Apache ---
FROM php:8.2-apache

# Extensión PDO MySQL: imprescindible para api/src/Db/Database.php (conexión a MySQL).
RUN docker-php-ext-install pdo pdo_mysql

# Fix exhaustivo para "AH00534: apache2: Configuration error: More than one MPM loaded".
#
# Tras dos intentos previos los logs confirmaron que ni mpm_event ni mpm_worker
# estaban activos, y aun así Apache veía LoadModule mpm_* duplicado. Conclusión:
# el LoadModule extra estaba en algún .conf fuera de apache2.conf (en alguna
# build de php:8.2-apache Bookworm se mete también en conf-enabled/ o similar).
#
# Estrategia robusta:
#   1. Deshabilito los tres MPMs por si alguno tiene symlink activo (-f fuerza
#      aunque algún módulo lo declare como dependencia; || true ignora "already
#      disabled" para no romper el RUN).
#   2. Borro TODA línea LoadModule mpm_* de TODOS los .conf bajo /etc/apache2/.
#      El find recorre apache2.conf, conf-enabled/, mods-enabled/, sites-enabled/
#      y demás .conf para eliminar cargas hardcoded fuera del flujo de a2enmod.
#   3. Reactivo SOLO mpm_prefork con a2enmod (mod_php lo requiere). Esto recrea
#      el symlink mods-enabled/mpm_prefork.load, que es la ÚNICA carga del MPM
#      tras el barrido. Apache encuentra exactamente un LoadModule mpm_* y arranca.
#   4. grep final como diagnóstico: deja en los logs del build el listado real
#      de LoadModule mpm_* que queda activo. Si el bug reapareciera, sabremos
#      al instante en qué archivo está el duplicado sin más iteraciones a ciegas.
RUN a2dismod -f mpm_event mpm_worker mpm_prefork 2>/dev/null || true && \
    find /etc/apache2 -type f -name '*.conf' -exec sed -i '/LoadModule mpm_/d' {} + && \
    a2enmod mpm_prefork && \
    echo "=== LoadModule mpm_ activos tras el fix ===" && \
    grep -rn 'LoadModule mpm_' /etc/apache2/ || echo "(no LoadModule mpm_ found; mpm_prefork.load debería estar en mods-enabled/)"

# Habilito mod_rewrite: necesario para el .htaccess de la API y para el fallback SPA.
RUN a2enmod rewrite

# Aplico mi config de Apache: define DocumentRoot del SPA, Alias /api y fallback SPA.
COPY apache-fitcenter.conf /etc/apache2/sites-available/000-default.conf

# Copio la API PHP tal cual (sin Composer porque no hay dependencias externas).
COPY api/ /var/www/html/api/

# Copio la SPA compilada del stage anterior al DocumentRoot configurado en apache-fitcenter.conf.
COPY --from=frontend-build /app/frontend/dist/frontend/browser/ /var/www/html/public/

# Permisos para www-data (usuario por defecto de Apache en la imagen oficial).
RUN chown -R www-data:www-data /var/www/html

# Railway inyecta PORT en runtime. Antes de arrancar:
#   1) Limpio solo cargas MPM hardcoded en *.conf (NO toco *.load a mano).
#   2) Normalizo estado de módulos con a2dismod/a2enmod:
#        - desactivo mpm_event y mpm_worker
#        - desactivo mpm_prefork (si estuviera activo) y lo reactivo limpio
#        - dejo SOLO mpm_prefork habilitado (requisito de mod_php)
#   3) Valido config con apache2ctl -t.
#   4) Ajusto puerto dinámico y arranco en foreground.
CMD set -eu; \
    find /etc/apache2 -type f -name '*.conf' -exec sed -i '/LoadModule mpm_/d' {} +; \
    a2dismod -f mpm_event mpm_worker 2>/dev/null || true; \
    a2dismod -f mpm_prefork 2>/dev/null || true; \
    a2enmod mpm_prefork; \
    if ! apache2ctl -t >/tmp/apache-check.log 2>&1; then \
      echo 'apache2ctl -t falló con este detalle:'; \
      cat /tmp/apache-check.log; \
      exit 1; \
    fi; \
    echo '=== LoadModule mpm_ en runtime ==='; \
    grep -rn 'LoadModule mpm_' /etc/apache2/ || true; \
    sed -i "s/Listen 80\$/Listen ${PORT:-8080}/" /etc/apache2/ports.conf; \
    sed -i "s/<VirtualHost \*:80>/<VirtualHost *:${PORT:-8080}>/" /etc/apache2/sites-available/000-default.conf; \
    apache2-foreground
