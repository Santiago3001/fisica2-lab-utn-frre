<!doctype html>
<html lang="es">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <link rel="icon" type="image/jpeg" href="{{ asset('logo-utn.jpg') }}">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>Laboratorios de Física II · UTN FRRe</title>
    @vite('resources/js/app.tsx')
</head>
<body>
    <div id="root"></div>
</body>
</html>
