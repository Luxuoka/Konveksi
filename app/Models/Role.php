<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Role extends Model
{
    public const MODULES = [
        'dashboard' => 'Dasbor',
        'master' => 'Master Data',
        'sales' => 'Sales',
        'production' => 'Produksi',
        'warehouse' => 'Gudang',
        'packing' => 'Packing',
        'shipping' => 'Pengiriman',
        'finance' => 'Keuangan',
        'reports' => 'Laporan',
        'calendar' => 'Kalender',
        'settings' => 'Pengaturan',
    ];

    protected $fillable = [
        'name',
        'slug',
        'description',
        'permissions',
        'is_system',
    ];

    protected function casts(): array
    {
        return [
            'permissions' => 'array',
            'is_system' => 'boolean',
        ];
    }

    public function users(): HasMany
    {
        return $this->hasMany(User::class);
    }

    public function allows(string $module, string $action = 'view'): bool
    {
        if ($this->slug === 'super-admin') {
            return true;
        }

        $perms = $this->permissions ?? [];

        if ($action === 'view') {
            return ! empty($perms[$module]['view']) || ! empty($perms[$module]['manage']);
        }

        return ! empty($perms[$module][$action]);
    }
}
