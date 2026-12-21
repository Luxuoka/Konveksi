<?php

namespace App\Http\Controllers;

use App\Models\DeliveryOrder;
use App\Models\FinanceTransaction;
use App\Models\Material;
use App\Models\ProductionCost;
use App\Models\ProductionOrder;
use App\Models\SalesOrder;
use App\Models\StockMutation;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportController extends Controller
{
    public function index(Request $request): Response
    {
        $tab = $request->string('tab')->toString() ?: 'sales';
        $from = $request->string('from')->toString() ?: Carbon::now()->startOfMonth()->toDateString();
        $to = $request->string('to')->toString() ?: Carbon::now()->endOfMonth()->toDateString();

        $data = match ($tab) {
            'production' => $this->productionReport($from, $to),
            'warehouse' => $this->warehouseReport($from, $to),
            'shipping' => $this->shippingReport($from, $to),
            'finance' => $this->financeReport($from, $to),
            default => $this->salesReport($from, $to),
        };

        return Inertia::render('Reports/Index', [
            'tab' => $tab,
            'filters' => compact('from', 'to'),
            'report' => $data,
        ]);
    }

    public function export(Request $request): StreamedResponse
    {
        $tab = $request->string('tab')->toString() ?: 'sales';
        $from = $request->string('from')->toString() ?: Carbon::now()->startOfMonth()->toDateString();
        $to = $request->string('to')->toString() ?: Carbon::now()->endOfMonth()->toDateString();

        $filename = "laporan-{$tab}-{$from}-sd-{$to}.csv";

        return response()->streamDownload(function () use ($tab, $from, $to) {
            $out = fopen('php://output', 'w');
            // UTF-8 BOM for Microsoft Excel
            fwrite($out, "\xEF\xBB\xBF");

            if ($tab === 'sales') {
                fputcsv($out, ['No Order', 'Tanggal', 'Pelanggan', 'Tipe', 'Status', 'Total', 'Terbayar', 'Sisa Piutang', 'Status Bayar']);
                SalesOrder::query()->with('customer:id,name')->whereBetween('order_date', [$from, $to])->each(function (SalesOrder $o) use ($out) {
                    fputcsv($out, [
                        $o->order_number,
                        $o->order_date?->format('Y-m-d'),
                        $o->customer?->name,
                        $o->service_type,
                        $o->status,
                        $o->total_amount,
                        $o->paid_amount,
                        max(0, $o->total_amount - $o->paid_amount),
                        $o->payment_status,
                    ]);
                });
            } elseif ($tab === 'production') {
                fputcsv($out, ['No SPK', 'Judul', 'Pelanggan', 'Tahap', 'Status', 'Target Qty', 'Selesai', 'Reject', 'Rework', 'Deadline']);
                ProductionOrder::query()->with('customer:id,name')->whereBetween('created_at', [$from.' 00:00:00', $to.' 23:59:59'])->each(function (ProductionOrder $p) use ($out) {
                    fputcsv($out, [
                        $p->spk_number,
                        $p->title,
                        $p->customer?->name,
                        $p->current_stage,
                        $p->status,
                        $p->target_qty,
                        $p->completed_qty,
                        $p->reject_qty,
                        $p->rework_qty,
                        $p->due_date?->format('Y-m-d'),
                    ]);
                });
            } elseif ($tab === 'warehouse') {
                fputcsv($out, ['No Mutasi', 'Tanggal', 'Tipe', 'Arah', 'Alasan', 'Qty Sebelum', 'Perubahan', 'Qty Sesudah', 'Referensi', 'Catatan']);
                StockMutation::query()->whereBetween('mutation_date', [$from, $to])->each(function (StockMutation $m) use ($out) {
                    fputcsv($out, [
                        $m->mutation_number,
                        $m->mutation_date?->format('Y-m-d'),
                        $m->item_type,
                        $m->direction,
                        $m->reason,
                        $m->qty_before,
                        $m->qty_change,
                        $m->qty_after,
                        $m->reference_number,
                        $m->notes,
                    ]);
                });
            } elseif ($tab === 'shipping') {
                fputcsv($out, ['No DO', 'Surat Jalan', 'Tanggal Kirim', 'Penerima', 'Kurir', 'No Resi', 'Ongkir', 'Status']);
                DeliveryOrder::query()->whereBetween('ship_date', [$from, $to])->each(function (DeliveryOrder $d) use ($out) {
                    fputcsv($out, [
                        $d->do_number,
                        $d->surat_jalan_number,
                        $d->ship_date?->format('Y-m-d'),
                        $d->recipient_name,
                        $d->courier,
                        $d->tracking_number,
                        $d->shipping_cost,
                        $d->status,
                    ]);
                });
            } else {
                fputcsv($out, ['No Transaksi', 'Tanggal', 'Tipe', 'Kategori', 'Jumlah', 'Metode', 'Referensi', 'Keterangan']);
                FinanceTransaction::query()->whereBetween('transaction_date', [$from, $to])->each(function (FinanceTransaction $t) use ($out) {
                    fputcsv($out, [
                        $t->transaction_number,
                        $t->transaction_date?->format('Y-m-d'),
                        $t->type,
                        $t->category,
                        $t->amount,
                        $t->method,
                        $t->reference_no,
                        $t->description,
                    ]);
                });
            }

            fclose($out);
        }, $filename, ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    private function salesReport(string $from, string $to): array
    {
        $rows = SalesOrder::query()
            ->with('customer:id,name')
            ->whereBetween('order_date', [$from, $to])
            ->latest('order_date')
            ->get();

        return [
            'summary' => [
                ['label' => 'Jumlah Pesanan', 'value' => $rows->count(), 'type' => 'number'],
                ['label' => 'Total Omzet Order', 'value' => (float) $rows->where('status', '!=', 'cancelled')->sum('total_amount'), 'type' => 'currency'],
                ['label' => 'Total Terbayar', 'value' => (float) $rows->where('status', '!=', 'cancelled')->sum('paid_amount'), 'type' => 'currency'],
                ['label' => 'Sisa Piutang', 'value' => (float) $rows->where('status', '!=', 'cancelled')->sum(fn ($o) => max(0, $o->total_amount - $o->paid_amount)), 'type' => 'currency'],
            ],
            'rows' => $rows,
        ];
    }

    private function productionReport(string $from, string $to): array
    {
        $rows = ProductionOrder::query()
            ->with('customer:id,name')
            ->whereBetween('created_at', [$from.' 00:00:00', $to.' 23:59:59'])
            ->latest()
            ->get();

        return [
            'summary' => [
                ['label' => 'Total SPK', 'value' => $rows->count(), 'type' => 'number'],
                ['label' => 'Target Qty', 'value' => (int) $rows->sum('target_qty'), 'type' => 'number'],
                ['label' => 'Qty Selesai (OK)', 'value' => (int) $rows->sum('completed_qty'), 'type' => 'number'],
                ['label' => 'Qty Reject / Rework', 'value' => (int) $rows->sum('reject_qty'), 'type' => 'number'],
            ],
            'rows' => $rows,
        ];
    }

    private function warehouseReport(string $from, string $to): array
    {
        $rows = StockMutation::query()
            ->with(['material:id,name,code,unit', 'finishedGood:id,item_name,sku'])
            ->whereBetween('mutation_date', [$from, $to])
            ->latest('mutation_date')
            ->get();

        return [
            'summary' => [
                ['label' => 'Total Material Aktif', 'value' => Material::query()->where('is_active', true)->count(), 'type' => 'number'],
                ['label' => 'Nilai Stok Material', 'value' => (float) Material::query()->where('is_active', true)->selectRaw('COALESCE(SUM(current_stock * unit_cost), 0) as v')->value('v'), 'type' => 'currency'],
                ['label' => 'Mutasi Masuk', 'value' => $rows->where('direction', 'in')->count(), 'type' => 'number'],
                ['label' => 'Mutasi Keluar', 'value' => $rows->where('direction', 'out')->count(), 'type' => 'number'],
            ],
            'rows' => $rows,
        ];
    }

    private function shippingReport(string $from, string $to): array
    {
        $rows = DeliveryOrder::query()
            ->with('customer:id,name')
            ->whereBetween('ship_date', [$from, $to])
            ->latest('ship_date')
            ->get();

        return [
            'summary' => [
                ['label' => 'Total Pengiriman', 'value' => $rows->count(), 'type' => 'number'],
                ['label' => 'Terkirim (Delivered)', 'value' => $rows->where('status', 'delivered')->count(), 'type' => 'number'],
                ['label' => 'Dalam Perjalanan', 'value' => $rows->where('status', 'in_transit')->count(), 'type' => 'number'],
                ['label' => 'Total Ongkos Kirim', 'value' => (float) $rows->sum('shipping_cost'), 'type' => 'currency'],
            ],
            'rows' => $rows,
        ];
    }

    private function financeReport(string $from, string $to): array
    {
        $rows = FinanceTransaction::query()
            ->whereBetween('transaction_date', [$from, $to])
            ->latest('transaction_date')
            ->get();

        $income = (float) $rows->where('type', 'income')->where('status', 'posted')->sum('amount');
        $expense = (float) $rows->where('type', 'expense')->where('status', 'posted')->sum('amount');
        $cogs = (float) ProductionCost::query()->whereBetween('cost_date', [$from, $to])->sum('total_cost');

        return [
            'summary' => [
                ['label' => 'Total Pemasukan', 'value' => $income, 'type' => 'currency'],
                ['label' => 'Total HPP Produksi', 'value' => $cogs, 'type' => 'currency'],
                ['label' => 'Total Kas Keluar', 'value' => $expense, 'type' => 'currency'],
                ['label' => 'Arus Kas Bersih', 'value' => $income - $expense, 'type' => 'currency'],
            ],
            'rows' => $rows,
        ];
    }
}
