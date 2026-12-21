<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Size extends Model
{
    protected $fillable = ['code', 'name', 'group_name', 'surcharge', 'sort_order', 'is_active'];

    protected function casts(): array
    {
        return [
            'surcharge' => 'decimal:2',
            'sort_order' => 'integer',
            'is_active' => 'boolean',
        ];
    }
}
