<?php

namespace Database\Seeders;

use App\Models\Role;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed only system essentials: default roles, basic settings,
     * and one default Super Admin account (business data left empty).
     */
    public function run(): void
    {
        $allManage = [];
        foreach (array_keys(Role::MODULES) as $module) {
            $allManage[$module] = ['view' => true, 'manage' => true];
        }

        $roles = [
            [
                'name' => 'Super Admin',
                'slug' => 'super-admin',
                'description' => 'Akses penuh ke seluruh modul dan pengaturan sistem.',
                'permissions' => $allManage,
                'is_system' => true,
            ],
            [
                'name' => 'Admin Sales',
                'slug' => 'sales',
                'description' => 'Mengelola pelanggan, pesanan, mockup, DP/pembayaran, dan kalender.',
                'permissions' => [
                    'dashboard' => ['view' => true, 'manage' => false],
                    'master' => ['view' => true, 'manage' => false],
                    'sales' => ['view' => true, 'manage' => true],
                    'production' => ['view' => true, 'manage' => false],
                    'warehouse' => ['view' => true, 'manage' => false],
                    'packing' => ['view' => true, 'manage' => false],
                    'shipping' => ['view' => true, 'manage' => false],
                    'finance' => ['view' => false, 'manage' => false],
                    'reports' => ['view' => true, 'manage' => false],
                    'calendar' => ['view' => true, 'manage' => true],
                    'settings' => ['view' => false, 'manage' => false],
                ],
                'is_system' => false,
            ],
            [
                'name' => 'Operator Produksi',
                'slug' => 'produksi',
                'description' => 'Mengelola order produksi, printing, press, cutting, sewing, finishing, QC, dan rework.',
                'permissions' => [
                    'dashboard' => ['view' => true, 'manage' => false],
                    'master' => ['view' => false, 'manage' => false],
                    'sales' => ['view' => false, 'manage' => false],
                    'production' => ['view' => true, 'manage' => true],
                    'warehouse' => ['view' => true, 'manage' => false],
                    'packing' => ['view' => true, 'manage' => false],
                    'shipping' => ['view' => false, 'manage' => false],
                    'finance' => ['view' => false, 'manage' => false],
                    'reports' => ['view' => true, 'manage' => false],
                    'calendar' => ['view' => true, 'manage' => false],
                    'settings' => ['view' => false, 'manage' => false],
                ],
                'is_system' => false,
            ],
            [
                'name' => 'Staff Gudang & Pengiriman',
                'slug' => 'gudang',
                'description' => 'Mengelola stok material, pemakaian, finished goods, mutasi, packing, dan pengiriman.',
                'permissions' => [
                    'dashboard' => ['view' => true, 'manage' => false],
                    'master' => ['view' => true, 'manage' => false],
                    'sales' => ['view' => false, 'manage' => false],
                    'production' => ['view' => true, 'manage' => false],
                    'warehouse' => ['view' => true, 'manage' => true],
                    'packing' => ['view' => true, 'manage' => true],
                    'shipping' => ['view' => true, 'manage' => true],
                    'finance' => ['view' => false, 'manage' => false],
                    'reports' => ['view' => true, 'manage' => false],
                    'calendar' => ['view' => true, 'manage' => false],
                    'settings' => ['view' => false, 'manage' => false],
                ],
                'is_system' => false,
            ],
            [
                'name' => 'Keuangan',
                'slug' => 'keuangan',
                'description' => 'Mengelola income, piutang/AR, biaya produksi/HPP, pembayaran, dan laporan laba rugi.',
                'permissions' => [
                    'dashboard' => ['view' => true, 'manage' => false],
                    'master' => ['view' => true, 'manage' => false],
                    'sales' => ['view' => true, 'manage' => false],
                    'production' => ['view' => true, 'manage' => false],
                    'warehouse' => ['view' => true, 'manage' => false],
                    'packing' => ['view' => false, 'manage' => false],
                    'shipping' => ['view' => true, 'manage' => false],
                    'finance' => ['view' => true, 'manage' => true],
                    'reports' => ['view' => true, 'manage' => true],
                    'calendar' => ['view' => true, 'manage' => false],
                    'settings' => ['view' => false, 'manage' => false],
                ],
                'is_system' => false,
            ],
        ];

        foreach ($roles as $roleData) {
            Role::query()->firstOrCreate(
                ['slug' => $roleData['slug']],
                $roleData
            );
        }

        $superAdminRole = Role::query()->where('slug', 'super-admin')->first();

        User::query()->firstOrCreate(
            ['email' => 'admin@konveksi.local'],
            [
                'role_id' => $superAdminRole?->id,
                'name' => 'Administrator',
                'phone' => null,
                'password' => Hash::make('password'),
                'is_active' => true,
                'email_verified_at' => now(),
            ]
        );

        foreach (Setting::defaults() as $key => $value) {
            Setting::query()->firstOrCreate(
                ['key' => $key],
                ['value' => $value, 'group' => str_starts_with($key, 'prefix_') ? 'prefix' : (str_starts_with($key, 'bank_') ? 'bank' : 'company')]
            );
        }
    }
}
