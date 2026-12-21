<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use App\Models\FinanceTransaction;
use App\Models\FinishedGood;
use App\Models\Material;
use App\Models\MaterialUsage;
use App\Models\ProductionCost;
use App\Models\ProductionOrder;
use App\Models\StockMutation;
use App\Models\Supplier;
use App\Support\DocumentNumber;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class WarehouseController extends Controller
{
    public function materials(Request $request): Response
    {
        $search = $request->string('search')->trim()->toString();
        $stockFilter = $request->string('stock_filter')->toString();

        $materials = Material::query()
            ->with('supplier:id,name')
            ->when($search, fn ($q) => $q->where(function ($sub) use ($search) {
                $sub->where('name', 'like', "%{$search}%")
                    ->orWhere('code', 'like', "%{$search}%")
                    ->orWhere('category', 'like', "%{$search}%");
            }))
            ->when($stockFilter === 'low', fn ($q) => $q->whereColumn('current_stock', '<=', 'min_stock')->where('min_stock', '>', 0))
            ->when($stockFilter === 'empty', fn ($q) => $q->where('current_stock', '<=', 0))
            ->latest()
            ->paginate(15)
            ->withQueryString();

        $summary = [
            'totalSku' => Material::query()->where('is_active', true)->count(),
            'totalValue' => (float) Material::query()->where('is_active', true)->selectRaw('COALESCE(SUM(current_stock * unit_cost), 0) as v')->value('v'),
            'lowStock' => Material::query()->where('is_active', true)->whereColumn('current_stock', '<=', 'min_stock')->where('min_stock', '>', 0)->count(),
            'emptyStock' => Material::query()->where('is_active', true)->where('current_stock', '<=', 0)->count(),
        ];

        return Inertia::render('Warehouse/Materials', [
            'materials' => $materials,
            'suppliers' => Supplier::query()->where('is_active', true)->orderBy('name')->get(['id', 'name']),
            'summary' => $summary,
            'filters' => compact('search', 'stockFilter'),
        ]);
    }

    public function stockIn(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'material_id' => ['required', 'exists:materials,id'],
            'qty' => ['required', 'numeric', 'min:0.01'],
            'unit_cost' => ['required', 'numeric', 'min:0'],
            'supplier_id' => ['nullable', 'exists:suppliers,id'],
            'mutation_date' => ['required', 'date'],
            'reference_number' => ['nullable', 'string', 'max:80'],
            'record_expense' => ['boolean'],
            'payment_method' => ['nullable', 'in:transfer,tunai,qris,giro,lainnya'],
            'notes' => ['nullable', 'string'],
        ]);

        DB::transaction(function () use ($data, $request) {
            $material = Material::query()->lockForUpdate()->findOrFail($data['material_id']);
            $before = (float) $material->current_stock;
            $qty = (float) $data['qty'];
            $cost = (float) $data['unit_cost'];
            $after = $before + $qty;

            $newAvgCost = $after > 0
                ? (($before * (float) $material->unit_cost) + ($qty * $cost)) / $after
                : $cost;

            $material->update([
                'current_stock' => $after,
                'unit_cost' => round($newAvgCost, 2),
                'supplier_id' => $data['supplier_id'] ?? $material->supplier_id,
            ]);

            $mutation = StockMutation::query()->create([
                'mutation_number' => DocumentNumber::generate('prefix_mutation', 'MUT', 'stock_mutations', 'mutation_number'),
                'item_type' => 'material',
                'material_id' => $material->id,
                'direction' => 'in',
                'reason' => 'purchase',
                'qty_before' => $before,
                'qty_change' => $qty,
                'qty_after' => $after,
                'unit_cost' => $cost,
                'reference_type' => 'purchase',
                'reference_number' => $data['reference_number'] ?? null,
                'mutation_date' => $data['mutation_date'],
                'user_id' => $request->user()?->id,
                'notes' => $data['notes'] ?? 'Stok masuk / pembelian material',
            ]);

            if ($request->boolean('record_expense', true) && ($qty * $cost) > 0) {
                FinanceTransaction::query()->create([
                    'transaction_number' => DocumentNumber::generate('prefix_transaction', 'TRX', 'finance_transactions', 'transaction_number'),
                    'type' => 'expense',
                    'category' => 'material_purchase',
                    'transaction_date' => $data['mutation_date'],
                    'amount' => round($qty * $cost, 2),
                    'method' => $data['payment_method'] ?? 'transfer',
                    'supplier_id' => $data['supplier_id'] ?? $material->supplier_id,
                    'reference_no' => $data['reference_number'] ?? $mutation->mutation_number,
                    'status' => 'posted',
                    'description' => "Pembelian material {$material->name} ({$qty} {$material->unit})",
                    'created_by' => $request->user()?->id,
                ]);
            }
        });

        return back()->with('success', 'Stok masuk berhasil dicatat.');
    }

    public function adjustStock(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'material_id' => ['required', 'exists:materials,id'],
            'actual_stock' => ['required', 'numeric', 'min:0'],
            'mutation_date' => ['required', 'date'],
            'notes' => ['required', 'string', 'max:300'],
        ]);

        DB::transaction(function () use ($data, $request) {
            $material = Material::query()->lockForUpdate()->findOrFail($data['material_id']);
            $before = (float) $material->current_stock;
            $after = (float) $data['actual_stock'];
            $diff = $after - $before;

            $material->update(['current_stock' => $after]);

            StockMutation::query()->create([
                'mutation_number' => DocumentNumber::generate('prefix_mutation', 'MUT', 'stock_mutations', 'mutation_number'),
                'item_type' => 'material',
                'material_id' => $material->id,
                'direction' => 'adjustment',
                'reason' => 'opname',
                'qty_before' => $before,
                'qty_change' => $diff,
                'qty_after' => $after,
                'unit_cost' => $material->unit_cost,
                'reference_type' => 'opname',
                'mutation_date' => $data['mutation_date'],
                'user_id' => $request->user()?->id,
                'notes' => $data['notes'],
            ]);
        });

        return back()->with('success', 'Penyesuaian stok (opname) berhasil disimpan.');
    }

    public function usages(Request $request): Response
    {
        $search = $request->string('search')->trim()->toString();

        $usages = MaterialUsage::query()
            ->with(['material:id,code,name,unit', 'productionOrder:id,spk_number,title', 'receiver:id,name', 'recorder:id,name'])
            ->when($search, fn ($q) => $q->where(function ($sub) use ($search) {
                $sub->where('usage_number', 'like', "%{$search}%")
                    ->orWhereHas('material', fn ($mq) => $mq->where('name', 'like', "%{$search}%"));
            }))
            ->latest('usage_date')
            ->latest('id')
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('Warehouse/Usages', [
            'usages' => $usages,
            'materials' => Material::query()->where('is_active', true)->orderBy('name')->get(['id', 'code', 'name', 'unit', 'current_stock', 'unit_cost']),
            'productionOrders' => ProductionOrder::query()->whereNotIn('status', ['cancelled'])->latest()->limit(100)->get(['id', 'spk_number', 'title', 'sales_order_id']),
            'employees' => Employee::query()->where('is_active', true)->orderBy('name')->get(['id', 'name']),
            'filters' => compact('search'),
        ]);
    }

    public function storeUsage(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'material_id' => ['required', 'exists:materials,id'],
            'production_order_id' => ['nullable', 'exists:production_orders,id'],
            'received_by' => ['nullable', 'exists:employees,id'],
            'usage_date' => ['required', 'date'],
            'qty' => ['required', 'numeric', 'min:0.01'],
            'notes' => ['nullable', 'string'],
        ]);

        try {
            DB::transaction(function () use ($data, $request) {
                $material = Material::query()->lockForUpdate()->findOrFail($data['material_id']);
                $before = (float) $material->current_stock;
                $qty = (float) $data['qty'];

                if ($qty > $before) {
                    throw new \RuntimeException("Stok {$material->name} tidak mencukupi (tersedia: {$before} {$material->unit}).");
                }

                $after = $before - $qty;
                $unitCost = (float) $material->unit_cost;
                $totalCost = round($qty * $unitCost, 2);

                $spk = ! empty($data['production_order_id'])
                    ? ProductionOrder::query()->find($data['production_order_id'])
                    : null;

                $usage = MaterialUsage::query()->create([
                    'usage_number' => DocumentNumber::generate('prefix_usage', 'USE', 'material_usages', 'usage_number'),
                    'material_id' => $material->id,
                    'production_order_id' => $spk?->id,
                    'sales_order_id' => $spk?->sales_order_id,
                    'recorded_by' => $request->user()?->id,
                    'received_by' => $data['received_by'] ?? null,
                    'usage_date' => $data['usage_date'],
                    'qty' => $qty,
                    'unit_cost' => $unitCost,
                    'total_cost' => $totalCost,
                    'notes' => $data['notes'] ?? null,
                ]);

                $material->update(['current_stock' => $after]);

                StockMutation::query()->create([
                    'mutation_number' => DocumentNumber::generate('prefix_mutation', 'MUT', 'stock_mutations', 'mutation_number'),
                    'item_type' => 'material',
                    'material_id' => $material->id,
                    'direction' => 'out',
                    'reason' => 'usage',
                    'qty_before' => $before,
                    'qty_change' => -$qty,
                    'qty_after' => $after,
                    'unit_cost' => $unitCost,
                    'reference_type' => 'material_usage',
                    'reference_id' => $usage->id,
                    'reference_number' => $usage->usage_number,
                    'mutation_date' => $data['usage_date'],
                    'user_id' => $request->user()?->id,
                    'notes' => $spk ? "Pemakaian untuk {$spk->spk_number}" : ($data['notes'] ?? 'Pemakaian material'),
                ]);

                ProductionCost::query()->create([
                    'cost_number' => DocumentNumber::generate('prefix_cost', 'HPP', 'production_costs', 'cost_number'),
                    'production_order_id' => $spk?->id,
                    'sales_order_id' => $spk?->sales_order_id,
                    'material_usage_id' => $usage->id,
                    'cost_type' => 'material',
                    'cost_date' => $data['usage_date'],
                    'description' => "Pemakaian {$material->name} ({$usage->usage_number})",
                    'qty' => $qty,
                    'unit_cost' => $unitCost,
                    'total_cost' => $totalCost,
                    'created_by' => $request->user()?->id,
                ]);
            });
        } catch (\RuntimeException $e) {
            return back()->with('error', $e->getMessage());
        }

        return back()->with('success', 'Pemakaian material tercatat, stok berkurang & HPP diperbarui.');
    }

    public function destroyUsage(Request $request, MaterialUsage $usage): RedirectResponse
    {
        DB::transaction(function () use ($usage, $request) {
            $material = Material::query()->lockForUpdate()->findOrFail($usage->material_id);
            $before = (float) $material->current_stock;
            $after = $before + (float) $usage->qty;

            $material->update(['current_stock' => $after]);

            StockMutation::query()->create([
                'mutation_number' => DocumentNumber::generate('prefix_mutation', 'MUT', 'stock_mutations', 'mutation_number'),
                'item_type' => 'material',
                'material_id' => $material->id,
                'direction' => 'in',
                'reason' => 'return',
                'qty_before' => $before,
                'qty_change' => (float) $usage->qty,
                'qty_after' => $after,
                'unit_cost' => $usage->unit_cost,
                'reference_type' => 'usage_reversal',
                'reference_number' => $usage->usage_number,
                'mutation_date' => now()->toDateString(),
                'user_id' => $request->user()?->id,
                'notes' => "Pembatalan pemakaian {$usage->usage_number}",
            ]);

            ProductionCost::query()->where('material_usage_id', $usage->id)->delete();
            $usage->delete();
        });

        return back()->with('success', 'Pemakaian dibatalkan dan stok material telah dikembalikan.');
    }

    public function finishedGoods(Request $request): Response
    {
        $search = $request->string('search')->trim()->toString();

        $goods = FinishedGood::query()
            ->with(['salesOrder:id,order_number,customer_id', 'salesOrder.customer:id,name', 'productionOrder:id,spk_number'])
            ->when($search, fn ($q) => $q->where(function ($sub) use ($search) {
                $sub->where('item_name', 'like', "%{$search}%")
                    ->orWhere('sku', 'like', "%{$search}%")
                    ->orWhere('location', 'like', "%{$search}%");
            }))
            ->latest()
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('Warehouse/FinishedGoods', [
            'goods' => $goods,
            'totalAvailable' => (int) FinishedGood::query()->sum('qty_available'),
            'filters' => compact('search'),
        ]);
    }

    public function storeFinishedGood(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'item_name' => ['required', 'string', 'max:150'],
            'sku' => ['nullable', 'string', 'max:60'],
            'size_label' => ['nullable', 'string', 'max:40'],
            'qty_in' => ['required', 'integer', 'min:1'],
            'location' => ['nullable', 'string', 'max:100'],
            'notes' => ['nullable', 'string'],
        ]);

        DB::transaction(function () use ($data, $request) {
            $fg = FinishedGood::query()->create([
                'item_name' => $data['item_name'],
                'sku' => $data['sku'] ?? 'FG-'.now()->format('ymdHis'),
                'size_label' => $data['size_label'] ?? null,
                'qty_in' => $data['qty_in'],
                'qty_out' => 0,
                'qty_available' => $data['qty_in'],
                'location' => $data['location'] ?? 'Rak Barang Jadi',
                'notes' => $data['notes'] ?? null,
                'last_updated_at' => now(),
            ]);

            StockMutation::query()->create([
                'mutation_number' => DocumentNumber::generate('prefix_mutation', 'MUT', 'stock_mutations', 'mutation_number'),
                'item_type' => 'finished_good',
                'finished_good_id' => $fg->id,
                'direction' => 'in',
                'reason' => 'other',
                'qty_before' => 0,
                'qty_change' => $data['qty_in'],
                'qty_after' => $data['qty_in'],
                'reference_type' => 'manual_fg',
                'reference_id' => $fg->id,
                'reference_number' => $fg->sku,
                'mutation_date' => now()->toDateString(),
                'user_id' => $request->user()?->id,
                'notes' => $data['notes'] ?? 'Input barang jadi manual',
            ]);
        });

        return back()->with('success', 'Barang jadi berhasil ditambahkan ke gudang.');
    }

    public function adjustFinishedGood(Request $request, FinishedGood $finishedGood): RedirectResponse
    {
        $data = $request->validate([
            'qty_out' => ['required', 'integer', 'min:1'],
            'notes' => ['nullable', 'string'],
        ]);

        if ($data['qty_out'] > $finishedGood->qty_available) {
            return back()->with('error', 'Jumlah keluar melebihi stok barang jadi tersedia.');
        }

        DB::transaction(function () use ($finishedGood, $data, $request) {
            $before = $finishedGood->qty_available;
            $after = $before - (int) $data['qty_out'];

            $finishedGood->update([
                'qty_out' => $finishedGood->qty_out + (int) $data['qty_out'],
                'qty_available' => $after,
                'last_updated_at' => now(),
            ]);

            StockMutation::query()->create([
                'mutation_number' => DocumentNumber::generate('prefix_mutation', 'MUT', 'stock_mutations', 'mutation_number'),
                'item_type' => 'finished_good',
                'finished_good_id' => $finishedGood->id,
                'direction' => 'out',
                'reason' => 'shipment',
                'qty_before' => $before,
                'qty_change' => -$data['qty_out'],
                'qty_after' => $after,
                'reference_type' => 'fg_dispatch',
                'reference_id' => $finishedGood->id,
                'reference_number' => $finishedGood->sku,
                'mutation_date' => now()->toDateString(),
                'user_id' => $request->user()?->id,
                'notes' => $data['notes'] ?? 'Pengeluaran barang jadi',
            ]);
        });

        return back()->with('success', 'Pengeluaran barang jadi berhasil dicatat.');
    }

    public function mutations(Request $request): Response
    {
        $itemType = $request->string('item_type')->toString();
        $direction = $request->string('direction')->toString();
        $from = $request->string('from')->toString();
        $to = $request->string('to')->toString();

        $mutations = StockMutation::query()
            ->with(['material:id,code,name,unit', 'finishedGood:id,sku,item_name', 'user:id,name'])
            ->when($itemType, fn ($q) => $q->where('item_type', $itemType))
            ->when($direction, fn ($q) => $q->where('direction', $direction))
            ->when($from, fn ($q) => $q->whereDate('mutation_date', '>=', $from))
            ->when($to, fn ($q) => $q->whereDate('mutation_date', '<=', $to))
            ->latest('mutation_date')
            ->latest('id')
            ->paginate(20)
            ->withQueryString();

        return Inertia::render('Warehouse/Mutations', [
            'mutations' => $mutations,
            'filters' => compact('itemType', 'direction', 'from', 'to'),
        ]);
    }
}
