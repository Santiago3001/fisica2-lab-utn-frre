<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class VisitaController extends Controller
{
    public function show(): JsonResponse
    {
        $total = DB::table('estadisticas')->where('id', 'visitas')->value('total');

        return response()->json(['visitas' => (int) ($total ?? 0)]);
    }

    public function store(Request $request): JsonResponse
    {
        if ($request->session()->get('visitas_contadas', false)) {
            return $this->currentTotal();
        }

        $total = DB::transaction(function (): int {
            DB::table('estadisticas')->insertOrIgnore([
                'id' => 'visitas',
                'total' => 0,
            ]);

            DB::table('estadisticas')->where('id', 'visitas')->increment('total');

            return (int) DB::table('estadisticas')->where('id', 'visitas')->value('total');
        });

        $request->session()->put('visitas_contadas', true);

        return response()->json(['visitas' => $total]);
    }

    private function currentTotal(): JsonResponse
    {
        $total = DB::table('estadisticas')->where('id', 'visitas')->value('total');

        return response()->json(['visitas' => (int) ($total ?? 0)]);
    }
}
