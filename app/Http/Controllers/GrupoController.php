<?php

namespace App\Http\Controllers;

use App\Models\Grupo;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class GrupoController
{
    private const HORAS_INACTIVIDAD = 12;

    public function create(Request $request): JsonResponse
    {
        $request->validate([
            'datos.grupo' => ['required', 'array'],
            'datos.grupo.carrera' => ['required', 'string', 'max:160'],
            'datos.grupo.comision' => ['required', 'string', 'max:80'],
            'datos.grupo.grupo' => ['required', 'string', 'max:80'],
            'datos.grupo.docente' => ['required', 'string', 'max:160'],
            'datos.grupo.fecha' => ['nullable', 'date_format:Y-m-d'],
            'datos.grupo.integrantes' => ['nullable', 'string', 'max:4000'],
        ]);

        // Limpiar sesiones inactivas oportunistamente; el vencimiento también se valida al leer.
        Grupo::where('expires_at', '<=', now())->delete();

        do {
            $base = Str::upper(Str::random(12));
            $codigo = implode('-', str_split($base, 4));
        } while (Grupo::whereKey($codigo)->exists());

        $grupo = Grupo::create([
            'codigo' => $codigo,
            'datos' => ['grupo' => $request->input('datos.grupo')],
            'expires_at' => now()->addHours(self::HORAS_INACTIVIDAD),
        ]);

        return response()->json($this->respuesta($grupo), 201);
    }

    public function show(string $codigo): JsonResponse
    {
        $grupo = Grupo::find($this->normalizarCodigo($codigo));
        if (! $grupo || $this->estaVencido($grupo)) {
            if ($grupo) {
                $grupo->delete();
            }

            return response()->json(['message' => 'El código no existe o la sesión venció.'], 404);
        }

        if (! $grupo->expires_at || $grupo->expires_at->lessThanOrEqualTo(now()->addHours(self::HORAS_INACTIVIDAD / 2))) {
            $grupo->expires_at = now()->addHours(self::HORAS_INACTIVIDAD);
            $grupo->save();
        }

        return response()->json($this->respuesta($grupo));
    }

    public function patch(Request $request, string $codigo): JsonResponse
    {
        $validado = $request->validate([
            'ops' => ['required', 'array', 'min:1', 'max:250'],
            'ops.*.op' => ['required', 'in:set,remove'],
            'ops.*.path' => ['required', 'array', 'min:2', 'max:24'],
            'ops.*.path.*' => ['required', 'string', 'max:100'],
            'ops.*.value' => ['sometimes'],
        ]);

        $codigo = $this->normalizarCodigo($codigo);
        $actualizado = DB::transaction(function () use ($validado, $codigo) {
            $grupo = Grupo::whereKey($codigo)->lockForUpdate()->first();
            if (! $grupo || $this->estaVencido($grupo)) {
                if ($grupo) {
                    $grupo->delete();
                }

                return null;
            }

            $datos = $grupo->datos ?? [];
            foreach ($validado['ops'] as $operacion) {
                $path = $operacion['path'];
                if (! in_array($path[0], ['grupo', 'lab1', 'lab3', 'lab4'], true)) {
                    abort(422, 'La ruta de datos no es válida.');
                }
                $this->aplicarOperacion(
                    $datos,
                    $path,
                    $operacion['op'],
                    $operacion['value'] ?? null,
                );
            }

            $grupo->datos = $datos;
            $grupo->expires_at = now()->addHours(self::HORAS_INACTIVIDAD);
            $grupo->save();

            return $grupo;
        });

        if (! $actualizado) {
            return response()->json(['message' => 'La sesión venció o el código no existe.'], 404);
        }

        return response()->json(['ok' => true, 'actualizado' => $actualizado->updated_at]);
    }

    private function aplicarOperacion(array &$datos, array $path, string $operacion, mixed $valor): void
    {
        $actual = &$datos;
        foreach (array_slice($path, 0, -1) as $segmento) {
            $clave = ctype_digit($segmento) ? (int) $segmento : $segmento;
            if (! isset($actual[$clave]) || ! is_array($actual[$clave])) {
                $actual[$clave] = [];
            }
            $actual = &$actual[$clave];
        }

        $ultimo = end($path);
        $clave = ctype_digit($ultimo) ? (int) $ultimo : $ultimo;
        if ($operacion === 'set') {
            $actual[$clave] = $valor;
        } elseif (is_int($clave) && array_is_list($actual) && array_key_exists($clave, $actual)) {
            array_splice($actual, $clave, 1);
        } else {
            unset($actual[$clave]);
        }
    }

    private function respuesta(Grupo $grupo): array
    {
        return [
            'codigo' => $grupo->codigo,
            'datos' => $grupo->datos ?? [],
            'vence_en' => $grupo->expires_at?->toIso8601String(),
        ];
    }

    private function estaVencido(Grupo $grupo): bool
    {
        return $grupo->expires_at !== null && $grupo->expires_at->isPast();
    }

    private function normalizarCodigo(string $codigo): string
    {
        $base = Str::upper(preg_replace('/[^A-Z0-9]/i', '', $codigo) ?? '');

        return strlen($base) === 12 ? implode('-', str_split($base, 4)) : $base;
    }
}
