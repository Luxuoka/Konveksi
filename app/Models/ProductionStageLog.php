<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProductionStageLog extends Model
{
    protected $fillable = [
        'production_order_id', 'stage', 'operator_id', 'user_id', 'status',
        'qty_in', 'qty_ok', 'qty_reject', 'defect_reason', 'started_at',
        'finished_at', 'notes',
    ];

    protected function casts(): array
    {
        return [
            'started_at' => 'datetime',
            'finished_at' => 'datetime',
            'qty_in' => 'integer',
            'qty_ok' => 'integer',
            'qty_reject' => 'integer',
        ];
    }

    public function productionOrder(): BelongsTo
    {
        return $this->belongsTo(ProductionOrder::class);
    }

    public function operator(): BelongsTo
    {
        return $this->belongsTo(Employee::class, 'operator_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
