<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SalesOrderItem extends Model
{
    protected $fillable = [
        'sales_order_id', 'product_id', 'printing_service_id', 'item_name',
        'description', 'size_breakdown', 'qty', 'unit', 'unit_price',
        'discount_amount', 'subtotal',
    ];

    protected function casts(): array
    {
        return [
            'size_breakdown' => 'array',
            'qty' => 'integer',
            'unit_price' => 'decimal:2',
            'discount_amount' => 'decimal:2',
            'subtotal' => 'decimal:2',
        ];
    }

    public function salesOrder(): BelongsTo
    {
        return $this->belongsTo(SalesOrder::class);
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function printingService(): BelongsTo
    {
        return $this->belongsTo(PrintingService::class);
    }
}
