<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class PackingList extends Model
{
    protected $fillable = [
        'packing_number', 'sales_order_id', 'customer_id', 'packed_by',
        'created_by', 'packing_date', 'total_boxes', 'total_qty',
        'total_weight_kg', 'dimensions', 'status', 'notes',
    ];

    protected function casts(): array
    {
        return [
            'packing_date' => 'date:Y-m-d',
            'total_boxes' => 'integer',
            'total_qty' => 'integer',
            'total_weight_kg' => 'decimal:2',
        ];
    }

    public function salesOrder(): BelongsTo
    {
        return $this->belongsTo(SalesOrder::class);
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function packer(): BelongsTo
    {
        return $this->belongsTo(Employee::class, 'packed_by');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function items(): HasMany
    {
        return $this->hasMany(PackingListItem::class);
    }

    public function deliveryOrders(): HasMany
    {
        return $this->hasMany(DeliveryOrder::class);
    }
}
