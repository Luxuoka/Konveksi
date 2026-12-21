<?php

namespace App\Http\Controllers;

use App\Models\FinanceTransaction;
use App\Models\ProductionCost;
use App\Models\ProductionOrder;
use App\Models\SalesOrder;
use App\Models\Setting;
use App\Models\Supplier;
use App\Support\DocumentNumber;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class FinanceController extends Controller
{
    public const CATEGORY_LABELS = [
        'sales' => 'Penjualan Konveksi',
        'printing_service' => 'Pendapatan Jasa Printing',
        'other_income' => 'Pendapatan Lain-lain',
        'material_purchase' => 'Pembelian Stok Material',
        'cogs_material' => 'HPP - Material',
        'cogs_printing' => 'HPP - Jasa Printing',
        'cogs_labor' => 'HPP - Tenaga Kerja / Jahit',
        'cogs_overhead' => 'HPP - Overhead Produksi',
        'salary' => 'Gaji Karyawan / Admin',
        'rent' => 'Sewa Tempat',
        'utilities' => 'Listrik, Air & Internet',
        'marketing' => 'Iklan & Marketing',
        'shipping' => 'Ongkos Kirim / Ekspedisi',
        'other_expense' => 'Biaya Operasional Lain',
    ];

    public function income(Request $request): Response
    {
        $from = $request->string('from')->toString();
        $to = $request->string('to')->toString();
        $category = $request->string('category')->toString();

        $transactions = FinanceTransaction::query()
            ->with(['salesOrder:id,order_number', 'creator:id,name'])
            ->where('type', 'income')
            ->when($from, fn ($q) => $q->whereDate('transaction_date', '>=', $from))
            ->when($to, fn ($q) => $q->whereDate('transaction_date', '<=', $to))
            ->when($category, fn ($q) => $q->where('category', $category))
            ->latest('transaction_date')
            ->latest('id')
            ->paginate(15)
            ->withQueryString();

        $totalIncome = (float) FinanceTransaction::query()
            ->where('type', 'income')
            ->where('status', 'posted')
            ->when($from, fn ($q) => $q->whereDate('transaction_date', '>=', $from))
            ->when($to, fn ($q) => $q->whereDate('transaction_date', '<=', $to))
            ->sum('amount');

        return Inertia::render('Finance/Income', [
            'transactions' => $transactions,
            'totalIncome' => $totalIncome,
            'categoryLabels' => self::CATEGORY_LABELS,
            'salesOrders' => SalesOrder::query()->with('customer:id,name')->latest()->limit(80)->get(['id', 'order_number', 'customer_id']),
            'filters' => compact('from', 'to', 'category'),
        ]);
    }

    public function receivables(Request $request): Response
    {
        $search = $request->string('search')->trim()->toString();

        $orders = SalesOrder::query()
            ->with('customer:id,name,phone')
            ->where('status', '!=', 'cancelled')
            ->whereColumn('paid_amount', '<', 'total_amount')
            ->when($search, fn ($q) => $q->where(function ($sub) use ($search) {
                $sub->where('order_number', 'like', "%{$search}%")
                    ->orWhereHas('customer', fn ($cq) => $cq->where('name', 'like', "%{$search}%"));
            }))
            ->orderBy('due_date')
            ->get()
            ->map(function (SalesOrder $order) {
                $balance = max(0, (float) $order->total_amount - (float) $order->paid_amount);
                $refDate = $order->due_date ?? $order->order_date;
                $daysPast = Carbon::parse($refDate)->startOfDay()->diffInDays(Carbon::now()->startOfDay(), false);

                $bucket = 'Belum Jatuh Tempo';
                if ($daysPast > 60) {
                    $bucket = '> 60 Hari';
                } elseif ($daysPast > 30) {
                    $bucket = '31 - 60 Hari';
                } elseif ($daysPast > 0) {
                    $bucket = '1 - 30 Hari';
                }

                return [
                    'id' => $order->id,
                    'order_number' => $order->order_number,
                    'customer' => $order->customer,
                    'order_date' => $order->order_date?->format('Y-m-d'),
                    'due_date' => $order->due_date?->format('Y-m-d'),
                    'total_amount' => (float) $order->total_amount,
                    'paid_amount' => (float) $order->paid_amount,
                    'balance' => $balance,
                    'payment_status' => $order->payment_status,
                    'days_past_due' => max(0, (int) $daysPast),
                    'aging_bucket' => $bucket,
                ];
            });

        $aging = [
            'current' => (float) $orders->where('aging_bucket', 'Belum Jatuh Tempo')->sum('balance'),
            'd30' => (float) $orders->where('aging_bucket', '1 - 30 Hari')->sum('balance'),
            'd60' => (float) $orders->where('aging_bucket', '31 - 60 Hari')->sum('balance'),
            'over60' => (float) $orders->where('aging_bucket', '> 60 Hari')->sum('balance'),
            'total' => (float) $orders->sum('balance'),
        ];

        return Inertia::render('Finance/Receivables', [
            'receivables' => $orders->values(),
            'aging' => $aging,
            'filters' => compact('search'),
        ]);
    }

    public function cogs(Request $request): Response
    {
        $from = $request->string('from')->toString();
        $to = $request->string('to')->toString();
        $costType = $request->string('cost_type')->toString();

        $costs = ProductionCost::query()
            ->with(['productionOrder:id,spk_number,title', 'salesOrder:id,order_number', 'creator:id,name'])
            ->when($from, fn ($q) => $q->whereDate('cost_date', '>=', $from))
            ->when($to, fn ($q) => $q->whereDate('cost_date', '<=', $to))
            ->when($costType, fn ($q) => $q->where('cost_type', $costType))
            ->latest('cost_date')
            ->latest('id')
            ->paginate(15)
            ->withQueryString();

        $breakdown = ProductionCost::query()
            ->when($from, fn ($q) => $q->whereDate('cost_date', '>=', $from))
            ->when($to, fn ($q) => $q->whereDate('cost_date', '<=', $to))
            ->select('cost_type', DB::raw('COALESCE(SUM(total_cost), 0) as total'))
            ->groupBy('cost_type')
            ->pluck('total', 'cost_type');

        $orderMargins = SalesOrder::query()
            ->with('customer:id,name')
            ->withSum('productionCosts as actual_cogs', 'total_cost')
            ->where('status', '!=', 'cancelled')
            ->latest('order_date')
            ->limit(25)
            ->get()
            ->map(fn (SalesOrder $so) => [
                'id' => $so->id,
                'order_number' => $so->order_number,
                'customer_name' => $so->customer?->name,
                'revenue' => (float) $so->total_amount,
                'cogs' => (float) ($so->actual_cogs ?? 0),
                'gross_profit' => (float) $so->total_amount - (float) ($so->actual_cogs ?? 0),
                'margin_pct' => (float) $so->total_amount > 0
                    ? round((((float) $so->total_amount - (float) ($so->actual_cogs ?? 0)) / (float) $so->total_amount) * 100, 1)
                    : 0,
            ]);

        return Inertia::render('Finance/Cogs', [
            'costs' => $costs,
            'breakdown' => $breakdown,
            'totalCogs' => (float) $breakdown->sum(),
            'orderMargins' => $orderMargins,
            'productionOrders' => ProductionOrder::query()->latest()->limit(100)->get(['id', 'spk_number', 'title', 'sales_order_id']),
            'salesOrders' => SalesOrder::query()->with('customer:id,name')->latest()->limit(100)->get(['id', 'order_number', 'customer_id']),
            'filters' => compact('from', 'to', 'costType'),
        ]);
    }

    public function storeCost(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'production_order_id' => ['nullable', 'exists:production_orders,id'],
            'sales_order_id' => ['nullable', 'exists:sales_orders,id'],
            'cost_type' => ['required', 'in:material,printing,labor,overhead,shipping,other'],
            'cost_date' => ['required', 'date'],
            'description' => ['required', 'string', 'max:200'],
            'qty' => ['required', 'numeric', 'min:0.01'],
            'unit_cost' => ['required', 'numeric', 'min:0'],
            'record_cash_out' => ['boolean'],
            'payment_method' => ['nullable', 'in:transfer,tunai,qris,giro,lainnya'],
        ]);

        DB::transaction(function () use ($data, $request) {
            $spk = ! empty($data['production_order_id']) ? ProductionOrder::query()->find($data['production_order_id']) : null;
            $salesOrderId = $data['sales_order_id'] ?? $spk?->sales_order_id;
            $totalCost = round((float) $data['qty'] * (float) $data['unit_cost'], 2);

            $trxId = null;
            if ($request->boolean('record_cash_out', true) && $totalCost > 0) {
                $catMap = [
                    'material' => 'cogs_material',
                    'printing' => 'cogs_printing',
                    'labor' => 'cogs_labor',
                    'overhead' => 'cogs_overhead',
                    'shipping' => 'shipping',
                    'other' => 'other_expense',
                ];
                $trx = FinanceTransaction::query()->create([
                    'transaction_number' => DocumentNumber::generate('prefix_transaction', 'TRX', 'finance_transactions', 'transaction_number'),
                    'type' => 'expense',
                    'category' => $catMap[$data['cost_type']] ?? 'cogs_overhead',
                    'transaction_date' => $data['cost_date'],
                    'amount' => $totalCost,
                    'method' => $data['payment_method'] ?? 'transfer',
                    'sales_order_id' => $salesOrderId,
                    'production_order_id' => $spk?->id,
                    'status' => 'posted',
                    'description' => $data['description'],
                    'created_by' => $request->user()?->id,
                ]);
                $trxId = $trx->id;
            }

            ProductionCost::query()->create([
                'cost_number' => DocumentNumber::generate('prefix_cost', 'HPP', 'production_costs', 'cost_number'),
                'production_order_id' => $spk?->id,
                'sales_order_id' => $salesOrderId,
                'finance_transaction_id' => $trxId,
                'cost_type' => $data['cost_type'],
                'cost_date' => $data['cost_date'],
                'description' => $data['description'],
                'qty' => $data['qty'],
                'unit_cost' => $data['unit_cost'],
                'total_cost' => $totalCost,
                'created_by' => $request->user()?->id,
            ]);
        });

        return back()->with('success', 'Biaya produksi / HPP berhasil dicatat.');
    }

    public function destroyCost(ProductionCost $cost): RedirectResponse
    {
        if ($cost->material_usage_id) {
            return back()->with('error', 'Biaya ini terhubung ke Pemakaian Material Gudang. Batalkan dari menu Pemakaian Material.');
        }

        DB::transaction(function () use ($cost) {
            if ($cost->finance_transaction_id) {
                FinanceTransaction::query()->where('id', $cost->finance_transaction_id)->delete();
            }
            $cost->delete();
        });

        return back()->with('success', 'Catatan biaya produksi berhasil dihapus.');
    }

    public function payments(Request $request): Response
    {
        $type = $request->string('type')->toString();
        $from = $request->string('from')->toString();
        $to = $request->string('to')->toString();
        $search = $request->string('search')->trim()->toString();

        $transactions = FinanceTransaction::query()
            ->with(['salesOrder:id,order_number', 'supplier:id,name', 'creator:id,name'])
            ->when($type, fn ($q) => $q->where('type', $type))
            ->when($from, fn ($q) => $q->whereDate('transaction_date', '>=', $from))
            ->when($to, fn ($q) => $q->whereDate('transaction_date', '<=', $to))
            ->when($search, fn ($q) => $q->where(function ($sub) use ($search) {
                $sub->where('transaction_number', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%")
                    ->orWhere('reference_no', 'like', "%{$search}%");
            }))
            ->latest('transaction_date')
            ->latest('id')
            ->paginate(20)
            ->withQueryString();

        $baseQ = FinanceTransaction::query()
            ->where('status', 'posted')
            ->when($from, fn ($q) => $q->whereDate('transaction_date', '>=', $from))
            ->when($to, fn ($q) => $q->whereDate('transaction_date', '<=', $to));

        $totalIn = (float) (clone $baseQ)->where('type', 'income')->sum('amount');
        $totalOut = (float) (clone $baseQ)->where('type', 'expense')->sum('amount');

        return Inertia::render('Finance/Payments', [
            'transactions' => $transactions,
            'summary' => [
                'totalIn' => $totalIn,
                'totalOut' => $totalOut,
                'netCashflow' => $totalIn - $totalOut,
            ],
            'categoryLabels' => self::CATEGORY_LABELS,
            'suppliers' => Supplier::query()->where('is_active', true)->orderBy('name')->get(['id', 'name']),
            'filters' => compact('type', 'from', 'to', 'search'),
        ]);
    }

    public function storeTransaction(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'type' => ['required', 'in:income,expense'],
            'category' => ['required', 'string', 'max:60'],
            'transaction_date' => ['required', 'date'],
            'amount' => ['required', 'numeric', 'min:1'],
            'method' => ['required', 'in:transfer,tunai,qris,giro,lainnya'],
            'sales_order_id' => ['nullable', 'exists:sales_orders,id'],
            'supplier_id' => ['nullable', 'exists:suppliers,id'],
            'reference_no' => ['nullable', 'string', 'max:100'],
            'description' => ['required', 'string', 'max:300'],
            'proof' => ['nullable', 'file', 'max:5120', 'mimes:jpg,jpeg,png,webp,pdf'],
        ]);

        $proofPath = $request->hasFile('proof') ? $request->file('proof')->store('finance_proofs', 'public') : null;

        FinanceTransaction::query()->create([
            'transaction_number' => DocumentNumber::generate('prefix_transaction', 'TRX', 'finance_transactions', 'transaction_number'),
            'type' => $data['type'],
            'category' => $data['category'],
            'transaction_date' => $data['transaction_date'],
            'amount' => $data['amount'],
            'method' => $data['method'],
            'sales_order_id' => $data['sales_order_id'] ?? null,
            'supplier_id' => $data['supplier_id'] ?? null,
            'reference_no' => $data['reference_no'] ?? null,
            'proof_path' => $proofPath,
            'status' => 'posted',
            'description' => $data['description'],
            'created_by' => $request->user()?->id,
        ]);

        return back()->with('success', 'Transaksi keuangan berhasil dicatat.');
    }

    public function destroyTransaction(FinanceTransaction $transaction): RedirectResponse
    {
        if ($transaction->sales_payment_id) {
            return back()->with('error', 'Transaksi ini tersinkron dari Payment Sales. Kelola dari menu Sales → Payment/DP.');
        }

        $transaction->delete();

        return back()->with('success', 'Transaksi berhasil dihapus.');
    }

    public function profitLoss(Request $request): Response
    {
        $from = $request->string('from')->toString() ?: Carbon::now()->startOfMonth()->toDateString();
        $to = $request->string('to')->toString() ?: Carbon::now()->endOfMonth()->toDateString();

        $incomeByCategory = FinanceTransaction::query()
            ->where('type', 'income')
            ->where('status', 'posted')
            ->whereBetween('transaction_date', [$from, $to])
            ->select('category', DB::raw('COALESCE(SUM(amount), 0) as total'))
            ->groupBy('category')
            ->pluck('total', 'category');

        $cogsByType = ProductionCost::query()
            ->whereBetween('cost_date', [$from, $to])
            ->select('cost_type', DB::raw('COALESCE(SUM(total_cost), 0) as total'))
            ->groupBy('cost_type')
            ->pluck('total', 'cost_type');

        $opexByCategory = FinanceTransaction::query()
            ->where('type', 'expense')
            ->where('status', 'posted')
            ->whereNotIn('category', ['material_purchase', 'cogs_material', 'cogs_printing', 'cogs_labor', 'cogs_overhead'])
            ->whereBetween('transaction_date', [$from, $to])
            ->select('category', DB::raw('COALESCE(SUM(amount), 0) as total'))
            ->groupBy('category')
            ->pluck('total', 'category');

        $materialPurchases = (float) FinanceTransaction::query()
            ->where('type', 'expense')
            ->where('status', 'posted')
            ->where('category', 'material_purchase')
            ->whereBetween('transaction_date', [$from, $to])
            ->sum('amount');

        $totalIncome = (float) $incomeByCategory->sum();
        $totalCogs = (float) $cogsByType->sum();
        $grossProfit = $totalIncome - $totalCogs;
        $totalOpex = (float) $opexByCategory->sum();
        $netProfit = $grossProfit - $totalOpex;

        $monthly = [];
        for ($i = 5; $i >= 0; $i--) {
            $m = Carbon::parse($to)->subMonths($i);
            $ms = $m->copy()->startOfMonth()->toDateString();
            $me = $m->copy()->endOfMonth()->toDateString();
            $inc = (float) FinanceTransaction::query()->where('type', 'income')->where('status', 'posted')->whereBetween('transaction_date', [$ms, $me])->sum('amount');
            $cg = (float) ProductionCost::query()->whereBetween('cost_date', [$ms, $me])->sum('total_cost');
            $ox = (float) FinanceTransaction::query()->where('type', 'expense')->where('status', 'posted')->whereNotIn('category', ['material_purchase', 'cogs_material', 'cogs_printing', 'cogs_labor', 'cogs_overhead'])->whereBetween('transaction_date', [$ms, $me])->sum('amount');
            $monthly[] = [
                'month' => $m->translatedFormat('M Y'),
                'pendapatan' => $inc,
                'hpp' => $cg,
                'beban' => $ox,
                'laba_bersih' => $inc - $cg - $ox,
            ];
        }

        return Inertia::render('Finance/ProfitLoss', [
            'filters' => compact('from', 'to'),
            'incomeByCategory' => $incomeByCategory,
            'cogsByType' => $cogsByType,
            'opexByCategory' => $opexByCategory,
            'materialPurchases' => $materialPurchases,
            'totals' => [
                'totalIncome' => $totalIncome,
                'totalCogs' => $totalCogs,
                'grossProfit' => $grossProfit,
                'grossMargin' => $totalIncome > 0 ? round(($grossProfit / $totalIncome) * 100, 1) : 0,
                'totalOpex' => $totalOpex,
                'netProfit' => $netProfit,
                'netMargin' => $totalIncome > 0 ? round(($netProfit / $totalIncome) * 100, 1) : 0,
            ],
            'monthly' => $monthly,
            'categoryLabels' => self::CATEGORY_LABELS,
            'company' => Setting::allMap(),
        ]);
    }
}
