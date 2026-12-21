<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ProductionOrder extends Model
{
    public const STAGES = [
        'printing' => 'Printing',
        'press' => 'Press',
        'cutting' => 'Cutting',
        'sewing' => 'Sewing',
        'finishing' => 'Finishing',
        'qc' => 'QC',
        'rework' => 'Rework',
    ];

    public const MAIN_FLOW = ['printing', 'press', 'cutting', 'sewing', 'finishing', 'qc'];

    protected $fillable = [
        'spk_number', 'sales_order_id', 'customer_id', 'assigned_to',
        'created_by', 'title', 'current_stage', 'status', 'priority',
        'target_qty', 'completed_qty', 'reject_qty', 'rework_qty',
        'start_date', 'due_date', 'completed_at', 'notes',
    ];

    protected function casts(): array
    {
        return [
            'start_date' => 'date:Y-m-d',
            'due_date' => 'date:Y-m-d',
            'completed_at' => 'datetime',
            'target_qty' => 'integer',
            'completed_qty' => 'integer',
            'reject_qty' => 'integer',
            'rework_qty' => 'integer',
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

    public function assignee(): BelongsTo
    {
        return $this->belongsTo(Employee::class, 'assigned_to');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function stageLogs(): HasMany
    {
        return $this->hasMany(ProductionStageLog::class)->latest();
    }

    public function materialUsages(): HasMany
    {
        return $this->hasMany(MaterialUsage::class);
    }

    public function productionCosts(): HasMany
    {
        return $this->hasMany(ProductionCost::class);
    }

    public static function nextStageAfter(string $stage): ?string
    {
        $idx = array_search($stage, self::MAIN_FLOW, true);
        if ($idx === false) {
            return $stage === 'rework' ? 'qc' : null;
        }

        return self::MAIN_FLOW[$idx + 1] ?? null;
    }
}
