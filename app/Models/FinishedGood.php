<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class FinishedGood extends Model
{
    protected $fillable = [
        'product_id', 'sales_order_id', 'production_order_id', 'sku',
        'item_name', 'size_label', 'qty_in', 'qty_out', 'qty_available',
        'location', 'notes', 'last_updated_at',
    ];

    protected function casts(): array
    {
        return [
            'qty_in' => 'integer',
            'qty_out' => 'integer',
            'qty_available' => 'integer',
            'last_updated_at' => 'datetime',
        ];
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function salesOrder(): BelongsTo
    {
        return $this->belongsTo(SalesOrder::class);
    }

    public function productionOrder(): BelongsTo
    {
        return $this->belongsTo(ProductionOrder::class);
    }
}
