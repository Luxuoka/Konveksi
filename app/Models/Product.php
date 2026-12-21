<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Product extends Model
{
    protected $fillable = [
        'sku', 'name', 'category', 'unit', 'selling_price',
        'estimated_cost', 'description', 'image_path', 'is_active',
    ];

    protected function casts(): array
    {
        return [
            'selling_price' => 'decimal:2',
            'estimated_cost' => 'decimal:2',
            'is_active' => 'boolean',
        ];
    }
}
