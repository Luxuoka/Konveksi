<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class DeliveryOrder extends Model
{
    protected $fillable = [
        'do_number', 'surat_jalan_number', 'sales_order_id', 'packing_list_id',
        'customer_id', 'created_by', 'ship_date', 'estimated_arrival',
        'delivered_at', 'recipient_name', 'recipient_phone', 'shipping_address',
        'courier', 'driver_name', 'tracking_number', 'shipping_cost', 'status', 'notes',
    ];

    protected function casts(): array
    {
        return [
            'ship_date' => 'date:Y-m-d',
            'estimated_arrival' => 'date:Y-m-d',
            'delivered_at' => 'datetime',
            'shipping_cost' => 'decimal:2',
        ];
    }

    public function salesOrder(): BelongsTo
    {
        return $this->belongsTo(SalesOrder::class);
    }

    public function packingList(): BelongsTo
    {
        return $this->belongsTo(PackingList::class);
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function trackingEvents(): HasMany
    {
        return $this->hasMany(DeliveryTrackingEvent::class)->latest('event_time');
    }
}
