<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Cache;

class Setting extends Model
{
    protected $fillable = ['key', 'value', 'group'];

    public static function defaults(): array
    {
        return [
            'company_name' => 'KonveksiPro Apparel',
            'company_tagline' => 'Solusi Konveksi, Printing & Garment Terpadu',
            'company_address' => '',
            'company_city' => '',
            'company_phone' => '',
            'company_email' => '',
            'company_website' => '',
            'company_npwp' => '',
            'company_logo' => '',
            'bank_name' => '',
            'bank_account_number' => '',
            'bank_account_holder' => '',
            'default_tax_percent' => '0',
            'default_lead_time_days' => '7',
            'currency' => 'IDR',
            'prefix_sales_order' => 'SO',
            'prefix_production_order' => 'SPK',
            'prefix_payment' => 'PAY',
            'prefix_packing_list' => 'PL',
            'prefix_delivery_order' => 'DO',
            'prefix_surat_jalan' => 'SJ',
            'prefix_mutation' => 'MUT',
            'prefix_usage' => 'USE',
            'prefix_transaction' => 'TRX',
            'prefix_cost' => 'HPP',
            'invoice_footer' => 'Terima kasih atas kepercayaan Anda. Harap simpan invoice ini sebagai bukti transaksi yang sah.',
            'surat_jalan_footer' => 'Barang telah diterima dalam kondisi baik dan lengkap.',
        ];
    }

    public static function getValue(string $key, mixed $default = null): mixed
    {
        $all = self::allMap();

        return $all[$key] ?? ($default ?? (self::defaults()[$key] ?? null));
    }

    public static function allMap(): array
    {
        try {
            return Cache::remember('app_settings_map', 300, function () {
                return array_merge(
                    self::defaults(),
                    self::query()->pluck('value', 'key')->toArray()
                );
            });
        } catch (\Throwable) {
            return self::defaults();
        }
    }

    public static function setValue(string $key, mixed $value, string $group = 'general'): void
    {
        self::query()->updateOrCreate(
            ['key' => $key],
            ['value' => $value === null ? '' : (string) $value, 'group' => $group]
        );
        Cache::forget('app_settings_map');
    }
}
