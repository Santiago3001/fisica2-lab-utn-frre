<?php

namespace Tests\Feature\Http\Controllers;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class VisitaControllerTest extends TestCase
{
    use RefreshDatabase;

    public function test_visit_counter_returns_the_initial_value_and_increments_it(): void
    {
        $this->getJson('/api/estadisticas/visitas')
            ->assertOk()
            ->assertJsonPath('visitas', 0);

        $this->postJson('/api/estadisticas/visitas')
            ->assertOk()
            ->assertJsonPath('visitas', 1);

        $this->postJson('/api/estadisticas/visitas')
            ->assertOk()
            ->assertJsonPath('visitas', 1);

        $this->getJson('/api/estadisticas/visitas')
            ->assertOk()
            ->assertJsonPath('visitas', 1);

        $this->assertDatabaseHas('estadisticas', ['id' => 'visitas', 'total' => 1]);
    }
}
