<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PrintingService extends Model
{
    protected $fillable = [
        'code', 'name', 'unit', 'price', 'cost',
        'lead_time_hours', 'description', 'is_active',
    ];

    protected function casts(): array
    {
        return [
            'price' => 'decimal:2',
            'cost' => 'decimal:2',
            'lead_time_hours' => 'integer',
            'is_active' => 'boolean',
        ];
    }
}
