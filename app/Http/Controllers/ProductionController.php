<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use App\Models\FinishedGood;
use App\Models\ProductionOrder;
use App\Models\ProductionStageLog;
use App\Models\SalesOrder;
use App\Models\Setting;
use App\Models\StockMutation;
use App\Support\DocumentNumber;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class ProductionController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->string('search')->trim()->toString();
        $status = $request->string('status')->toString();
        $stage = $request->string('stage')->toString();

        $orders = ProductionOrder::query()
            ->with(['salesOrder:id,order_number', 'customer:id,name', 'assignee:id,name,division', 'stageLogs.operator:id,name'])
            ->when($search, fn ($q) => $q->where(function ($sub) use ($search) {
                $sub->where('spk_number', 'like', "%{$search}%")
                    ->orWhere('title', 'like', "%{$search}%")
                    ->orWhereHas('customer', fn ($cq) => $cq->where('name', 'like', "%{$search}%"));
            }))
            ->when($status, fn ($q) => $q->where('status', $status))
            ->when($stage, fn ($q) => $q->where('current_stage', $stage))
            ->latest()
            ->get();

        $stageCounts = collect(ProductionOrder::STAGES)->mapWithKeys(function ($label, $key) {
            return [$key => ProductionOrder::query()->where('current_stage', $key)->whereIn('status', ['queued', 'in_progress', 'hold'])->count()];
        });

        return Inertia::render('Production/Index', [
            'orders' => $orders,
            'stageCounts' => $stageCounts,
            'stages' => ProductionOrder::STAGES,
            'salesOrders' => SalesOrder::query()->with('customer:id,name')->whereNotIn('status', ['cancelled', 'completed'])->latest()->get(['id', 'order_number', 'customer_id', 'due_date', 'priority']),
            'employees' => Employee::query()->where('is_active', true)->orderBy('name')->get(['id', 'name', 'division']),
            'filters' => compact('search', 'status', 'stage'),
        ]);
    }

    public function stage(string $stage): Response
    {
        abort_unless(array_key_exists($stage, ProductionOrder::STAGES), 404);

        $orders = ProductionOrder::query()
            ->with(['salesOrder:id,order_number', 'customer:id,name', 'assignee:id,name,division', 'stageLogs' => fn ($q) => $q->where('stage', $stage)->with('operator:id,name')->latest()])
            ->where('current_stage', $stage)
            ->whereIn('status', ['queued', 'in_progress', 'hold'])
            ->latest()
            ->get();

        $recentLogs = ProductionStageLog::query()
            ->with(['productionOrder:id,spk_number,title', 'operator:id,name', 'user:id,name'])
            ->where('stage', $stage)
            ->latest()
            ->limit(25)
            ->get();

        return Inertia::render('Production/Stage', [
            'stage' => $stage,
            'stageLabel' => ProductionOrder::STAGES[$stage],
            'stages' => ProductionOrder::STAGES,
            'nextStage' => ProductionOrder::nextStageAfter($stage),
            'orders' => $orders,
            'recentLogs' => $recentLogs,
            'employees' => Employee::query()->where('is_active', true)->orderBy('name')->get(['id', 'name', 'division']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'sales_order_id' => ['nullable', 'exists:sales_orders,id'],
            'title' => ['required', 'string', 'max:180'],
            'current_stage' => ['required', 'in:printing,press,cutting,sewing,finishing,qc,rework'],
            'priority' => ['required', 'in:normal,urgent,express'],
            'target_qty' => ['required', 'integer', 'min:1'],
            'assigned_to' => ['nullable', 'exists:employees,id'],
            'start_date' => ['nullable', 'date'],
            'due_date' => ['nullable', 'date'],
            'notes' => ['nullable', 'string'],
        ]);

        DB::transaction(function () use ($data, $request) {
            $customerId = null;
            if (! empty($data['sales_order_id'])) {
                $so = SalesOrder::query()->find($data['sales_order_id']);
                $customerId = $so?->customer_id;
                $so?->update(['status' => 'in_production']);
            }

            $spk = ProductionOrder::query()->create([
                'spk_number' => DocumentNumber::generate('prefix_production_order', 'SPK', 'production_orders', 'spk_number'),
                'sales_order_id' => $data['sales_order_id'] ?? null,
                'customer_id' => $customerId,
                'assigned_to' => $data['assigned_to'] ?? null,
                'created_by' => $request->user()?->id,
                'title' => $data['title'],
                'current_stage' => $data['current_stage'],
                'status' => 'queued',
                'priority' => $data['priority'],
                'target_qty' => $data['target_qty'],
                'start_date' => $data['start_date'] ?? now()->toDateString(),
                'due_date' => $data['due_date'] ?? null,
                'notes' => $data['notes'] ?? null,
            ]);

            ProductionStageLog::query()->create([
                'production_order_id' => $spk->id,
                'stage' => $spk->current_stage,
                'operator_id' => $spk->assigned_to,
                'user_id' => $request->user()?->id,
                'status' => 'pending',
                'qty_in' => $spk->target_qty,
                'notes' => 'SPK dibuat manual.',
            ]);
        });

        return back()->with('success', 'Order produksi (SPK) berhasil dibuat.');
    }

    public function update(Request $request, ProductionOrder $productionOrder): RedirectResponse
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:180'],
            'priority' => ['required', 'in:normal,urgent,express'],
            'status' => ['required', 'in:queued,in_progress,hold,completed,cancelled'],
            'target_qty' => ['required', 'integer', 'min:1'],
            'assigned_to' => ['nullable', 'exists:employees,id'],
            'due_date' => ['nullable', 'date'],
            'notes' => ['nullable', 'string'],
        ]);

        $productionOrder->update($data);

        return back()->with('success', 'Data SPK berhasil diperbarui.');
    }

    public function startStage(Request $request, ProductionOrder $productionOrder): RedirectResponse
    {
        $data = $request->validate([
            'operator_id' => ['nullable', 'exists:employees,id'],
            'notes' => ['nullable', 'string'],
        ]);

        DB::transaction(function () use ($productionOrder, $data, $request) {
            $productionOrder->update([
                'status' => 'in_progress',
                'assigned_to' => $data['operator_id'] ?? $productionOrder->assigned_to,
                'start_date' => $productionOrder->start_date ?? now()->toDateString(),
            ]);

            ProductionStageLog::query()->create([
                'production_order_id' => $productionOrder->id,
                'stage' => $productionOrder->current_stage,
                'operator_id' => $data['operator_id'] ?? $productionOrder->assigned_to,
                'user_id' => $request->user()?->id,
                'status' => 'in_progress',
                'qty_in' => $productionOrder->target_qty,
                'started_at' => now(),
                'notes' => $data['notes'] ?? 'Proses dimulai.',
            ]);
        });

        return back()->with('success', "Proses {$productionOrder->spk_number} dimulai.");
    }

    public function completeStage(Request $request, ProductionOrder $productionOrder): RedirectResponse
    {
        $data = $request->validate([
            'qty_ok' => ['required', 'integer', 'min:0'],
            'qty_reject' => ['nullable', 'integer', 'min:0'],
            'defect_reason' => ['nullable', 'string'],
            'operator_id' => ['nullable', 'exists:employees,id'],
            'next_stage' => ['nullable', 'in:printing,press,cutting,sewing,finishing,qc,rework,completed'],
            'notes' => ['nullable', 'string'],
        ]);

        $qtyOk = (int) $data['qty_ok'];
        $qtyReject = (int) ($data['qty_reject'] ?? 0);
        $currentStage = $productionOrder->current_stage;
        $nextStage = $data['next_stage'] ?? ProductionOrder::nextStageAfter($currentStage);

        DB::transaction(function () use ($productionOrder, $data, $qtyOk, $qtyReject, $currentStage, $nextStage, $request) {
            ProductionStageLog::query()->create([
                'production_order_id' => $productionOrder->id,
                'stage' => $currentStage,
                'operator_id' => $data['operator_id'] ?? $productionOrder->assigned_to,
                'user_id' => $request->user()?->id,
                'status' => 'completed',
                'qty_in' => $productionOrder->target_qty,
                'qty_ok' => $qtyOk,
                'qty_reject' => $qtyReject,
                'defect_reason' => $data['defect_reason'] ?? null,
                'started_at' => now(),
                'finished_at' => now(),
                'notes' => $data['notes'] ?? "Tahap {$currentStage} selesai.",
            ]);

            $productionOrder->reject_qty += $qtyReject;

            if ($currentStage === 'qc' && ($nextStage === null || $nextStage === 'completed')) {
                $finalOk = max(0, $qtyOk);
                $productionOrder->completed_qty = min($productionOrder->target_qty, $productionOrder->completed_qty + $finalOk);
                $productionOrder->current_stage = 'completed';
                $productionOrder->status = 'completed';
                $productionOrder->completed_at = now();
                $productionOrder->save();

                $this->recordFinishedGoodsFromQc($productionOrder, $finalOk, $request->user()?->id);

                if ($productionOrder->salesOrder) {
                    $productionOrder->salesOrder->update(['status' => 'qc_passed']);
                }
            } else {
                $targetStage = ($nextStage && $nextStage !== 'completed') ? $nextStage : 'qc';
                $productionOrder->current_stage = $targetStage;
                $productionOrder->status = 'queued';
                if ($targetStage === 'rework') {
                    $productionOrder->rework_qty += $qtyReject;
                }
                $productionOrder->save();
            }
        });

        return back()->with('success', "Tahap {$currentStage} pada {$productionOrder->spk_number} berhasil diselesaikan.");
    }

    public function sendToRework(Request $request, ProductionOrder $productionOrder): RedirectResponse
    {
        $data = $request->validate([
            'qty_reject' => ['required', 'integer', 'min:1'],
            'defect_reason' => ['required', 'string', 'max:500'],
            'operator_id' => ['nullable', 'exists:employees,id'],
        ]);

        DB::transaction(function () use ($productionOrder, $data, $request) {
            $fromStage = $productionOrder->current_stage;

            ProductionStageLog::query()->create([
                'production_order_id' => $productionOrder->id,
                'stage' => $fromStage,
                'operator_id' => $data['operator_id'] ?? $productionOrder->assigned_to,
                'user_id' => $request->user()?->id,
                'status' => 'rework_sent',
                'qty_in' => $productionOrder->target_qty,
                'qty_reject' => $data['qty_reject'],
                'defect_reason' => $data['defect_reason'],
                'finished_at' => now(),
                'notes' => "Dikirim ke Rework dari {$fromStage}",
            ]);

            $productionOrder->update([
                'current_stage' => 'rework',
                'status' => 'queued',
                'rework_qty' => $productionOrder->rework_qty + (int) $data['qty_reject'],
                'reject_qty' => $productionOrder->reject_qty + (int) $data['qty_reject'],
            ]);
        });

        return back()->with('success', "{$productionOrder->spk_number} dikirim ke tahap Rework.");
    }

    public function completeRework(Request $request, ProductionOrder $productionOrder): RedirectResponse
    {
        $data = $request->validate([
            'qty_ok' => ['required', 'integer', 'min:0'],
            'outcome' => ['required', 'in:return_qc,scrap'],
            'notes' => ['nullable', 'string'],
            'operator_id' => ['nullable', 'exists:employees,id'],
        ]);

        DB::transaction(function () use ($productionOrder, $data, $request) {
            ProductionStageLog::query()->create([
                'production_order_id' => $productionOrder->id,
                'stage' => 'rework',
                'operator_id' => $data['operator_id'] ?? $productionOrder->assigned_to,
                'user_id' => $request->user()?->id,
                'status' => $data['outcome'] === 'scrap' ? 'scrap' : 'completed',
                'qty_in' => $productionOrder->rework_qty,
                'qty_ok' => (int) $data['qty_ok'],
                'finished_at' => now(),
                'notes' => $data['notes'] ?? ($data['outcome'] === 'scrap' ? 'Barang afker/scrap.' : 'Rework selesai, kembali ke QC.'),
            ]);

            if ($data['outcome'] === 'return_qc') {
                $productionOrder->update([
                    'current_stage' => 'qc',
                    'status' => 'queued',
                ]);
            } else {
                $productionOrder->update([
                    'status' => 'completed',
                    'current_stage' => 'completed',
                    'completed_at' => now(),
                ]);
            }
        });

        return back()->with('success', 'Proses rework berhasil diperbarui.');
    }

    public function printSpk(ProductionOrder $productionOrder): Response
    {
        $productionOrder->load(['salesOrder.items', 'customer', 'assignee', 'stageLogs.operator']);

        return Inertia::render('Production/SpkPrint', [
            'spk' => $productionOrder,
            'company' => Setting::allMap(),
        ]);
    }

    public function destroy(ProductionOrder $productionOrder): RedirectResponse
    {
        $productionOrder->delete();

        return back()->with('success', 'SPK berhasil dihapus.');
    }

    private function recordFinishedGoodsFromQc(ProductionOrder $spk, int $qtyOk, ?int $userId): void
    {
        if ($qtyOk <= 0) {
            return;
        }

        $fg = FinishedGood::query()->create([
            'sales_order_id' => $spk->sales_order_id,
            'production_order_id' => $spk->id,
            'sku' => $spk->spk_number,
            'item_name' => $spk->title,
            'size_label' => 'All / Sesuai SO',
            'qty_in' => $qtyOk,
            'qty_out' => 0,
            'qty_available' => $qtyOk,
            'location' => 'Rak Barang Jadi',
            'notes' => "Hasil QC Lulus dari {$spk->spk_number}",
            'last_updated_at' => now(),
        ]);

        StockMutation::query()->create([
            'mutation_number' => DocumentNumber::generate('prefix_mutation', 'MUT', 'stock_mutations', 'mutation_number'),
            'item_type' => 'finished_good',
            'finished_good_id' => $fg->id,
            'direction' => 'in',
            'reason' => 'production_output',
            'qty_before' => 0,
            'qty_change' => $qtyOk,
            'qty_after' => $qtyOk,
            'reference_type' => 'production_order',
            'reference_id' => $spk->id,
            'reference_number' => $spk->spk_number,
            'mutation_date' => now()->toDateString(),
            'user_id' => $userId,
            'notes' => 'Barang jadi masuk dari QC Lulus',
        ]);
    }
}
