<?php

namespace App\Http\Controllers;

use App\Models\Customer;
use App\Models\DeliveryOrder;
use App\Models\FinanceTransaction;
use App\Models\Material;
use App\Models\ProductionCost;
use App\Models\ProductionOrder;
use App\Models\SalesOrder;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(): Response
    {
        $now = Carbon::now();
        $startOfMonth = $now->copy()->startOfMonth()->toDateString();
        $endOfMonth = $now->copy()->endOfMonth()->toDateString();

        $activeOrdersCount = SalesOrder::query()
            ->whereNotIn('status', ['completed', 'cancelled'])
            ->count();

        $monthlyRevenue = (float) FinanceTransaction::query()
            ->where('type', 'income')
            ->where('status', 'posted')
            ->whereBetween('transaction_date', [$startOfMonth, $endOfMonth])
            ->sum('amount');

        $monthlyCogs = (float) ProductionCost::query()
            ->whereBetween('cost_date', [$startOfMonth, $endOfMonth])
            ->sum('total_cost');

        $monthlyOpex = (float) FinanceTransaction::query()
            ->where('type', 'expense')
            ->where('status', 'posted')
            ->whereNotIn('category', ['material_purchase', 'cogs_material', 'cogs_printing', 'cogs_labor', 'cogs_overhead'])
            ->whereBetween('transaction_date', [$startOfMonth, $endOfMonth])
            ->sum('amount');

        $receivables = (float) SalesOrder::query()
            ->where('status', '!=', 'cancelled')
            ->selectRaw('COALESCE(SUM(CASE WHEN total_amount > paid_amount THEN total_amount - paid_amount ELSE 0 END), 0) as total_ar')
            ->value('total_ar');

        $materialValue = (float) Material::query()
            ->where('is_active', true)
            ->selectRaw('COALESCE(SUM(current_stock * unit_cost), 0) as total_val')
            ->value('total_val');

        $wipQty = (int) ProductionOrder::query()
            ->whereIn('status', ['queued', 'in_progress'])
            ->sum('target_qty');

        $totalCustomers = Customer::query()->count();
        $pendingDeliveries = DeliveryOrder::query()
            ->whereIn('status', ['draft', 'scheduled', 'in_transit'])
            ->count();

        // 6-month trend
        $trend = [];
        for ($i = 5; $i >= 0; $i--) {
            $m = $now->copy()->subMonths($i);
            $mStart = $m->copy()->startOfMonth()->toDateString();
            $mEnd = $m->copy()->endOfMonth()->toDateString();

            $rev = (float) FinanceTransaction::query()
                ->where('type', 'income')
                ->where('status', 'posted')
                ->whereBetween('transaction_date', [$mStart, $mEnd])
                ->sum('amount');

            $cogs = (float) ProductionCost::query()
                ->whereBetween('cost_date', [$mStart, $mEnd])
                ->sum('total_cost');

            $opex = (float) FinanceTransaction::query()
                ->where('type', 'expense')
                ->where('status', 'posted')
                ->whereNotIn('category', ['material_purchase', 'cogs_material', 'cogs_printing', 'cogs_labor', 'cogs_overhead'])
                ->whereBetween('transaction_date', [$mStart, $mEnd])
                ->sum('amount');

            $trend[] = [
                'month' => $m->translatedFormat('M Y'),
                'pendapatan' => $rev,
                'hpp' => $cogs,
                'laba' => $rev - $cogs - $opex,
            ];
        }

        // Production pipeline counts
        $stageCounts = ProductionOrder::query()
            ->whereIn('status', ['queued', 'in_progress', 'hold'])
            ->select('current_stage', DB::raw('COUNT(*) as total'), DB::raw('COALESCE(SUM(target_qty), 0) as qty'))
            ->groupBy('current_stage')
            ->get()
            ->keyBy('current_stage');

        $pipeline = collect(ProductionOrder::STAGES)->map(function ($label, $key) use ($stageCounts) {
            $row = $stageCounts->get($key);

            return [
                'stage' => $key,
                'label' => $label,
                'orders' => (int) ($row->total ?? 0),
                'qty' => (int) ($row->qty ?? 0),
            ];
        })->values();

        // Recent orders
        $recentOrders = SalesOrder::query()
            ->with('customer:id,name')
            ->latest('order_date')
            ->latest('id')
            ->limit(6)
            ->get(['id', 'order_number', 'customer_id', 'order_date', 'due_date', 'total_amount', 'paid_amount', 'status', 'payment_status', 'priority']);

        // Upcoming deadlines (next 14 days)
        $upcomingDeadlines = SalesOrder::query()
            ->with('customer:id,name')
            ->whereNotIn('status', ['completed', 'cancelled'])
            ->whereNotNull('due_date')
            ->orderBy('due_date')
            ->limit(6)
            ->get(['id', 'order_number', 'customer_id', 'due_date', 'status', 'priority']);

        // Low stock materials
        $lowStockMaterials = Material::query()
            ->where('is_active', true)
            ->whereColumn('current_stock', '<=', 'min_stock')
            ->where('min_stock', '>', 0)
            ->orderByRaw('current_stock - min_stock asc')
            ->limit(6)
            ->get(['id', 'code', 'name', 'category', 'unit', 'current_stock', 'min_stock']);

        return Inertia::render('Dashboard', [
            'stats' => [
                'activeOrders' => $activeOrdersCount,
                'monthlyRevenue' => $monthlyRevenue,
                'monthlyProfit' => $monthlyRevenue - $monthlyCogs - $monthlyOpex,
                'monthlyCogs' => $monthlyCogs,
                'receivables' => $receivables,
                'materialValue' => $materialValue,
                'wipQty' => $wipQty,
                'totalCustomers' => $totalCustomers,
                'pendingDeliveries' => $pendingDeliveries,
            ],
            'trend' => $trend,
            'pipeline' => $pipeline,
            'recentOrders' => $recentOrders,
            'upcomingDeadlines' => $upcomingDeadlines,
            'lowStockMaterials' => $lowStockMaterials,
        ]);
    }
}
