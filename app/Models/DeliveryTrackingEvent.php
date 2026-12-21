<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DeliveryTrackingEvent extends Model
{
    protected $fillable = [
        'delivery_order_id', 'user_id', 'status', 'location',
        'description', 'recipient_received_by', 'event_time',
    ];

    protected function casts(): array
    {
        return ['event_time' => 'datetime'];
    }

    public function deliveryOrder(): BelongsTo
    {
        return $this->belongsTo(DeliveryOrder::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
