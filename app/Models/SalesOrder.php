<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class SalesOrder extends Model
{
    protected $fillable = [
        'order_number', 'customer_id', 'created_by', 'order_date', 'due_date',
        'priority', 'service_type', 'status', 'subtotal', 'discount_amount',
        'tax_percent', 'tax_amount', 'shipping_cost', 'other_cost',
        'total_amount', 'paid_amount', 'payment_status', 'notes', 'production_notes',
    ];

    protected function casts(): array
    {
        return [
            'order_date' => 'date:Y-m-d',
            'due_date' => 'date:Y-m-d',
            'subtotal' => 'decimal:2',
            'discount_amount' => 'decimal:2',
            'tax_percent' => 'decimal:2',
            'tax_amount' => 'decimal:2',
            'shipping_cost' => 'decimal:2',
            'other_cost' => 'decimal:2',
            'total_amount' => 'decimal:2',
            'paid_amount' => 'decimal:2',
        ];
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function items(): HasMany
    {
        return $this->hasMany(SalesOrderItem::class);
    }

    public function mockups(): HasMany
    {
        return $this->hasMany(OrderMockup::class)->latest();
    }

    public function payments(): HasMany
    {
        return $this->hasMany(SalesPayment::class)->latest('payment_date');
    }

    public function productionOrders(): HasMany
    {
        return $this->hasMany(ProductionOrder::class);
    }

    public function packingLists(): HasMany
    {
        return $this->hasMany(PackingList::class);
    }

    public function deliveryOrders(): HasMany
    {
        return $this->hasMany(DeliveryOrder::class);
    }

    public function productionCosts(): HasMany
    {
        return $this->hasMany(ProductionCost::class);
    }

    public function syncPaymentTotals(): void
    {
        $paid = (float) $this->payments()
            ->where('status', 'verified')
            ->get()
            ->sum(fn (SalesPayment $p) => $p->payment_type === 'refund' ? -$p->amount : $p->amount);

        $paid = max(0, $paid);
        $total = (float) $this->total_amount;

        $status = 'unpaid';
        if ($paid >= $total && $total > 0) {
            $status = 'paid';
        } elseif ($paid > 0) {
            $status = 'partial';
        }

        $this->update([
            'paid_amount' => $paid,
            'payment_status' => $status,
        ]);
    }
}
