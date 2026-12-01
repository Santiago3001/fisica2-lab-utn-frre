<?php

namespace Tests\Feature\Http\Controllers;

use App\Models\Grupo;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class GrupoControllerTest extends TestCase
{
    use RefreshDatabase;

    public function test_valid_group_data_creates_a_reusable_group_code(): void
    {
        $datos = ['grupo' => [
            'carrera' => 'Ingeniería en Sistemas',
            'comision' => '2.4',
            'grupo' => '8',
            'docente' => 'Cleva Mario',
        ]];

        $respuesta = $this->postJson('/api/grupos', ['datos' => $datos]);

        $respuesta->assertCreated()->assertJsonPath('datos.grupo', $datos['grupo']);
        $codigo = $respuesta->json('codigo');
        $this->assertMatchesRegularExpression('/^[A-Z0-9]{4}(-[A-Z0-9]{4}){2}$/', $codigo);
        $this->assertDatabaseHas('grupos', ['codigo' => $codigo]);

        $this->getJson('/api/grupos/'.str_replace('-', '', strtolower($codigo)))
            ->assertOk()
            ->assertJsonPath('codigo', $codigo)
            ->assertJsonPath('datos.grupo.docente', 'Cleva Mario');
    }

    public function test_group_patch_persists_lab_data_and_rejects_paths_outside_allowed_labs(): void
    {
        $grupo = Grupo::create([
            'codigo' => 'ABCD-EFGH-JKLM',
            'datos' => ['grupo' => ['carrera' => 'Sistemas'], 'lab1' => ['mediciones' => []]],
            'expires_at' => now()->addHours(12),
        ]);

        $this->patchJson('/api/grupos/'.$grupo->codigo, [
            'ops' => [['op' => 'set', 'path' => ['lab1', 'mediciones', '0'], 'value' => ['x' => 2, 'y' => 3]]],
        ])->assertOk()->assertJsonPath('ok', true);

        $this->assertSame(['x' => 2, 'y' => 3], $grupo->fresh()->datos['lab1']['mediciones'][0]);

        $this->patchJson('/api/grupos/'.$grupo->codigo, [
            'ops' => [['op' => 'set', 'path' => ['admin', 'rol'], 'value' => 'root']],
        ])->assertUnprocessable();

        $this->assertArrayNotHasKey('admin', $grupo->fresh()->datos);
    }

    public function test_expired_group_code_returns_404_and_cannot_resume(): void
    {
        $grupo = Grupo::create([
            'codigo' => 'ABCD-EFGH-JKLM',
            'datos' => ['grupo' => ['carrera' => 'Sistemas']],
            'expires_at' => now()->subSecond(),
        ]);

        $this->getJson('/api/grupos/'.$grupo->codigo)->assertNotFound();

        $this->assertDatabaseMissing('grupos', ['codigo' => $grupo->codigo]);
    }
}
