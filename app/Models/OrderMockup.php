<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class OrderMockup extends Model
{
    protected $fillable = [
        'sales_order_id', 'uploaded_by', 'title', 'version', 'file_path',
        'original_name', 'mime_type', 'file_size', 'status', 'notes',
    ];

    protected function casts(): array
    {
        return ['file_size' => 'integer'];
    }

    public function salesOrder(): BelongsTo
    {
        return $this->belongsTo(SalesOrder::class);
    }

    public function uploader(): BelongsTo
    {
        return $this->belongsTo(User::class, 'uploaded_by');
    }
}
