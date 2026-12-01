<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Grupo extends Model
{
    protected $primaryKey = 'codigo';

    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = ['codigo', 'datos', 'expires_at'];

    protected function casts(): array
    {
        return ['datos' => 'array', 'expires_at' => 'datetime'];
    }
}
