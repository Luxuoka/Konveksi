<?php

namespace App\Http\Middleware;

use App\Models\Material;
use App\Models\ProductionOrder;
use App\Models\SalesOrder;
use App\Models\Setting;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    public function share(Request $request): array
    {
        $user = $request->user()?->loadMissing('role');
        $settings = Setting::allMap();

        $badges = [
            'lowStock' => 0,
            'activeProduction' => 0,
            'unpaidOrders' => 0,
        ];

        if ($user) {
            try {
                $badges['lowStock'] = Material::query()
                    ->where('is_active', true)
                    ->whereColumn('current_stock', '<=', 'min_stock')
                    ->where('min_stock', '>', 0)
                    ->count();

                $badges['activeProduction'] = ProductionOrder::query()
                    ->whereIn('status', ['queued', 'in_progress'])
                    ->count();

                $badges['unpaidOrders'] = SalesOrder::query()
                    ->where('status', '!=', 'cancelled')
                    ->whereColumn('paid_amount', '<', 'total_amount')
                    ->count();
            } catch (\Throwable) {
                // ignore if migrations haven't run yet
            }
        }

        return [
            ...parent::share($request),
            'auth' => [
                'user' => $user ? [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'phone' => $user->phone,
                    'is_active' => $user->is_active,
                    'role' => $user->role ? [
                        'id' => $user->role->id,
                        'name' => $user->role->name,
                        'slug' => $user->role->slug,
                        'permissions' => $user->role->permissions ?? [],
                    ] : null,
                ] : null,
            ],
            'appSettings' => [
                'company_name' => $settings['company_name'] ?? 'KonveksiPro Apparel',
                'company_tagline' => $settings['company_tagline'] ?? '',
                'company_logo' => $settings['company_logo'] ?? '',
                'currency' => $settings['currency'] ?? 'IDR',
                'default_tax_percent' => (float) ($settings['default_tax_percent'] ?? 0),
                'default_lead_time_days' => (int) ($settings['default_lead_time_days'] ?? 7),
            ],
            'badges' => $badges,
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
            ],
        ];
    }
}
