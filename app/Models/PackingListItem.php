<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PackingListItem extends Model
{
    protected $fillable = [
        'packing_list_id', 'sales_order_item_id', 'item_name',
        'size_label', 'box_no', 'qty', 'notes',
    ];

    protected function casts(): array
    {
        return [
            'box_no' => 'integer',
            'qty' => 'integer',
        ];
    }

    public function packingList(): BelongsTo
    {
        return $this->belongsTo(PackingList::class);
    }
}
