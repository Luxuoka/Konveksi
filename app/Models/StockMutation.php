<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StockMutation extends Model
{
    protected $fillable = [
        'mutation_number', 'item_type', 'material_id', 'finished_good_id',
        'direction', 'reason', 'qty_before', 'qty_change', 'qty_after',
        'unit_cost', 'reference_type', 'reference_id', 'reference_number',
        'mutation_date', 'user_id', 'notes',
    ];

    protected function casts(): array
    {
        return [
            'qty_before' => 'decimal:2',
            'qty_change' => 'decimal:2',
            'qty_after' => 'decimal:2',
            'unit_cost' => 'decimal:2',
            'mutation_date' => 'date:Y-m-d',
        ];
    }

    public function material(): BelongsTo
    {
        return $this->belongsTo(Material::class);
    }

    public function finishedGood(): BelongsTo
    {
        return $this->belongsTo(FinishedGood::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
