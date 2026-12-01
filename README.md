# Laboratorios de Física II — versión Laravel + MySQL

Aplicación de los laboratorios 1, 3 y 4 de Física II (UTN FRRe), preparada para alojarse en un servidor PHP. Incluye mediciones, cálculos y gráficos, con exportación de un informe editable en Word y de tablas, resultados y gráficos en Excel.

## Tecnologías

- Laravel 13 y PHP 8.3 o superior para el servidor y la API.
- Cada grupo tiene un código aleatorio propio. Sus datos se guardan en la base configurada en Laravel, se sincronizan entre dispositivos y vencen tras 12 horas sin actividad. No se almacenan las mediciones en el navegador; cada pestaña conserva solo el código de acceso.
- Cada equipo crea un código de acceso para su grupo. Cualquier integrante puede usarlo desde otro dispositivo para recuperar la sesión; los cambios se sincronizan periódicamente.
- Las ediciones en campos distintos se fusionan sin reemplazar todo el laboratorio. Si dos integrantes cambian el mismo campo a la vez, prevalece la última edición recibida.
- Las sesiones vencen tras 12 horas sin actividad y se limpian cada 15 minutos mediante el scheduler de Laravel.
- Los informes se descargan localmente: DOCX editable con el desarrollo del laboratorio y XLSX con solo los datos medidos, resultados numéricos y gráficos.
- React, TypeScript y Vite para la interfaz interactiva. La interfaz se compila a archivos estáticos y Laravel la entrega desde su carpeta `public/`.

Los grupos se guardan en la base MySQL bajo un código aleatorio que permite recuperar sus datos desde otro dispositivo. Quien conozca el código puede leer y actualizar ese grupo; compartan el código solo con los integrantes del grupo.

## Ejecutar en desarrollo

Requisitos: PHP 8.3+, Composer, Node.js 20.19+ y MySQL (o SQLite para desarrollo local).

```bash
composer install
npm install
cp .env.example .env
php artisan key:generate
```

Configurar en `.env` `DB_CONNECTION=mysql`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME` y `DB_PASSWORD` con la base MySQL creada previamente. Después:

```bash
php artisan migrate
npm run build
php artisan serve
```

Abrir http://127.0.0.1:8000. Durante desarrollo de la interfaz se puede usar `npm run dev` en otra terminal.

## Publicar en Hostinger

1. Crear una base de datos MySQL y un usuario en el panel de Hostinger.
2. Compilar los recursos en tu computadora con `npm ci && npm run build`, y subir el proyecto completo fuera de `public_html` si el plan lo permite. Subir también la carpeta `public/build/` generada. En el hosting instalar las dependencias PHP con `composer2 install --no-dev --optimize-autoloader` (Hostinger documenta Composer 2 para planes Web Premium, Business y Cloud).
3. En Web y Cloud Hosting, Hostinger usa normalmente `public_html` como raíz y no permite cambiarla. Dejar el proyecto Laravel fuera de esa carpeta y copiar dentro de `public_html/` solo el contenido de la carpeta `public/`. Editar `public_html/index.php` para que las rutas a `vendor/autoload.php` y `bootstrap/app.php` apunten a la carpeta Laravel privada; conservar también el `.htaccess` de `public/`.
4. Crear `.env` en el servidor con `APP_ENV=production`, `APP_DEBUG=false`, `APP_URL` del dominio, `APP_KEY` segura y las credenciales de MySQL. No subir `.env` al repositorio ni dejarlo accesible desde la web.
5. Ejecutar `php artisan migrate --force` y `php artisan optimize` desde la terminal/SSH del hosting. Verificar que la versión de PHP usada por SSH/Composer sea 8.3 o superior; Hostinger advierte que puede diferir de la versión configurada para ejecutar el sitio. Dar permisos de escritura a `storage/` y `bootstrap/cache/`.
6. Crear una tarea Cron para ejecutar `php /ruta/a/laravel/artisan schedule:run` cada minuto. Esto elimina definitivamente las sesiones que superaron las 12 horas sin actividad.

El dominio debe servir HTTPS. No hace falta desplegar Firebase: el guardado remoto de esta versión usa la API de Laravel y MySQL.

Referencias de Hostinger: [versiones PHP disponibles](https://www.hostinger.com/support/1575755-how-to-change-the-php-version-of-your-hosting-plan/), [uso de Composer](https://www.hostinger.com/support/5792078-how-to-use-composer-at-hostinger/) y [raíz `public_html`](https://www.hostinger.com/support/1583494-what-is-the-path-to-your-website-s-root-home-directory-and-how-to-change-it/).
