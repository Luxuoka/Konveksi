<?php

namespace App\Http\Controllers;

use App\Models\Customer;
use App\Models\FinanceTransaction;
use App\Models\OrderMockup;
use App\Models\PrintingService;
use App\Models\Product;
use App\Models\ProductionOrder;
use App\Models\ProductionStageLog;
use App\Models\SalesOrder;
use App\Models\SalesPayment;
use App\Models\Setting;
use App\Models\Size;
use App\Support\DocumentNumber;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class SalesController extends Controller
{
    public function ordersIndex(Request $request): Response
    {
        $search = $request->string('search')->trim()->toString();
        $status = $request->string('status')->toString();
        $paymentStatus = $request->string('payment_status')->toString();

        $orders = SalesOrder::query()
            ->with(['customer:id,code,name,phone', 'items'])
            ->withCount(['mockups', 'productionOrders'])
            ->when($search, fn ($q) => $q->where(function ($sub) use ($search) {
                $sub->where('order_number', 'like', "%{$search}%")
                    ->orWhereHas('customer', fn ($cq) => $cq->where('name', 'like', "%{$search}%"));
            }))
            ->when($status, fn ($q) => $q->where('status', $status))
            ->when($paymentStatus, fn ($q) => $q->where('payment_status', $paymentStatus))
            ->latest('order_date')
            ->latest('id')
            ->paginate(15)
            ->withQueryString();

        $summary = [
            'totalOrders' => SalesOrder::query()->where('status', '!=', 'cancelled')->count(),
            'totalValue' => (float) SalesOrder::query()->where('status', '!=', 'cancelled')->sum('total_amount'),
            'totalPaid' => (float) SalesOrder::query()->where('status', '!=', 'cancelled')->sum('paid_amount'),
            'inProduction' => SalesOrder::query()->where('status', 'in_production')->count(),
        ];

        return Inertia::render('Sales/Orders', [
            'orders' => $orders,
            'summary' => $summary,
            'filters' => compact('search', 'status', 'paymentStatus'),
        ]);
    }

    public function ordersCreate(): Response
    {
        return Inertia::render('Sales/OrderForm', [
            'order' => null,
            'customers' => Customer::query()->where('is_active', true)->orderBy('name')->get(['id', 'code', 'name', 'phone', 'address']),
            'products' => Product::query()->where('is_active', true)->orderBy('name')->get(['id', 'sku', 'name', 'unit', 'selling_price']),
            'printingServices' => PrintingService::query()->where('is_active', true)->orderBy('name')->get(['id', 'code', 'name', 'unit', 'price']),
            'sizes' => Size::query()->where('is_active', true)->orderBy('sort_order')->get(['id', 'code', 'name', 'surcharge']),
            'defaultTaxPercent' => (float) Setting::getValue('default_tax_percent', 0),
            'defaultLeadDays' => (int) Setting::getValue('default_lead_time_days', 7),
        ]);
    }

    public function ordersStore(Request $request): RedirectResponse
    {
        $data = $this->validateOrder($request);

        $order = DB::transaction(function () use ($data, $request) {
            $totals = $this->computeOrderTotals($data);

            $order = SalesOrder::query()->create([
                'order_number' => DocumentNumber::generate('prefix_sales_order', 'SO', 'sales_orders', 'order_number'),
                'customer_id' => $data['customer_id'],
                'created_by' => $request->user()?->id,
                'order_date' => $data['order_date'],
                'due_date' => $data['due_date'] ?? null,
                'priority' => $data['priority'],
                'service_type' => $data['service_type'],
                'status' => $data['status'] ?? 'confirmed',
                'subtotal' => $totals['subtotal'],
                'discount_amount' => $totals['discount_amount'],
                'tax_percent' => $totals['tax_percent'],
                'tax_amount' => $totals['tax_amount'],
                'shipping_cost' => $totals['shipping_cost'],
                'other_cost' => $totals['other_cost'],
                'total_amount' => $totals['total_amount'],
                'paid_amount' => 0,
                'payment_status' => 'unpaid',
                'notes' => $data['notes'] ?? null,
                'production_notes' => $data['production_notes'] ?? null,
            ]);

            foreach ($totals['items'] as $item) {
                $order->items()->create($item);
            }

            return $order;
        });

        return redirect()->route('sales.orders.show', $order)->with('success', "Pesanan {$order->order_number} berhasil dibuat.");
    }

    public function ordersShow(SalesOrder $order): Response
    {
        $order->load([
            'customer',
            'creator:id,name',
            'items.product:id,name,sku',
            'items.printingService:id,name,code',
            'mockups.uploader:id,name',
            'payments.recorder:id,name',
            'productionOrders.assignee:id,name',
            'packingLists',
            'deliveryOrders',
            'productionCosts',
        ]);

        return Inertia::render('Sales/OrderDetail', [
            'order' => $order,
            'company' => Setting::allMap(),
        ]);
    }

    public function ordersEdit(SalesOrder $order): Response
    {
        $order->load('items');

        return Inertia::render('Sales/OrderForm', [
            'order' => $order,
            'customers' => Customer::query()->where('is_active', true)->orderBy('name')->get(['id', 'code', 'name', 'phone', 'address']),
            'products' => Product::query()->where('is_active', true)->orderBy('name')->get(['id', 'sku', 'name', 'unit', 'selling_price']),
            'printingServices' => PrintingService::query()->where('is_active', true)->orderBy('name')->get(['id', 'code', 'name', 'unit', 'price']),
            'sizes' => Size::query()->where('is_active', true)->orderBy('sort_order')->get(['id', 'code', 'name', 'surcharge']),
            'defaultTaxPercent' => (float) Setting::getValue('default_tax_percent', 0),
            'defaultLeadDays' => (int) Setting::getValue('default_lead_time_days', 7),
        ]);
    }

    public function ordersUpdate(Request $request, SalesOrder $order): RedirectResponse
    {
        $data = $this->validateOrder($request);

        DB::transaction(function () use ($data, $order) {
            $totals = $this->computeOrderTotals($data);

            $order->update([
                'customer_id' => $data['customer_id'],
                'order_date' => $data['order_date'],
                'due_date' => $data['due_date'] ?? null,
                'priority' => $data['priority'],
                'service_type' => $data['service_type'],
                'status' => $data['status'] ?? $order->status,
                'subtotal' => $totals['subtotal'],
                'discount_amount' => $totals['discount_amount'],
                'tax_percent' => $totals['tax_percent'],
                'tax_amount' => $totals['tax_amount'],
                'shipping_cost' => $totals['shipping_cost'],
                'other_cost' => $totals['other_cost'],
                'total_amount' => $totals['total_amount'],
                'notes' => $data['notes'] ?? null,
                'production_notes' => $data['production_notes'] ?? null,
            ]);

            $order->items()->delete();
            foreach ($totals['items'] as $item) {
                $order->items()->create($item);
            }

            $order->syncPaymentTotals();
        });

        return redirect()->route('sales.orders.show', $order)->with('success', 'Pesanan berhasil diperbarui.');
    }

    public function ordersStatus(Request $request, SalesOrder $order): RedirectResponse
    {
        $data = $request->validate([
            'status' => ['required', 'in:draft,confirmed,in_production,qc_passed,packing,shipped,completed,cancelled'],
        ]);

        $order->update(['status' => $data['status']]);

        return back()->with('success', 'Status pesanan berhasil diperbarui.');
    }

    public function ordersSendToProduction(Request $request, SalesOrder $order): RedirectResponse
    {
        $data = $request->validate([
            'initial_stage' => ['nullable', 'in:printing,press,cutting,sewing,finishing,qc'],
            'notes' => ['nullable', 'string'],
        ]);

        $stage = $data['initial_stage'] ?? ($order->service_type === 'cmt' ? 'cutting' : 'printing');

        $spk = DB::transaction(function () use ($order, $stage, $data, $request) {
            $order->load('items');
            $targetQty = (int) $order->items->sum('qty');

            $spk = ProductionOrder::query()->create([
                'spk_number' => DocumentNumber::generate('prefix_production_order', 'SPK', 'production_orders', 'spk_number'),
                'sales_order_id' => $order->id,
                'customer_id' => $order->customer_id,
                'created_by' => $request->user()?->id,
                'title' => $order->order_number.' - '.($order->items->first()?->item_name ?? 'Order Produksi'),
                'current_stage' => $stage,
                'status' => 'queued',
                'priority' => $order->priority,
                'target_qty' => max(1, $targetQty),
                'start_date' => now()->toDateString(),
                'due_date' => $order->due_date,
                'notes' => $data['notes'] ?? $order->production_notes,
            ]);

            ProductionStageLog::query()->create([
                'production_order_id' => $spk->id,
                'stage' => $stage,
                'user_id' => $request->user()?->id,
                'status' => 'pending',
                'qty_in' => $spk->target_qty,
                'notes' => 'SPK dibuat otomatis dari Sales Order '.$order->order_number,
            ]);

            $order->update(['status' => 'in_production']);

            return $spk;
        });

        return back()->with('success', "Order berhasil dikirim ke produksi dengan nomor {$spk->spk_number}.");
    }

    public function ordersPrint(SalesOrder $order): Response
    {
        $order->load(['customer', 'items', 'payments' => fn ($q) => $q->where('status', 'verified')]);

        return Inertia::render('Sales/OrderPrint', [
            'order' => $order,
            'company' => Setting::allMap(),
        ]);
    }

    public function ordersDestroy(SalesOrder $order): RedirectResponse
    {
        DB::transaction(function () use ($order) {
            FinanceTransaction::query()
                ->whereIn('sales_payment_id', $order->payments()->pluck('id'))
                ->delete();

            foreach ($order->mockups as $m) {
                Storage::disk('public')->delete($m->file_path);
            }
            foreach ($order->payments as $p) {
                if ($p->proof_path) {
                    Storage::disk('public')->delete($p->proof_path);
                }
            }

            $order->delete();
        });

        return redirect()->route('sales.orders.index')->with('success', 'Pesanan berhasil dihapus.');
    }

    // ---- MOCKUPS ----
    public function mockupsIndex(Request $request): Response
    {
        $status = $request->string('status')->toString();
        $search = $request->string('search')->trim()->toString();

        $mockups = OrderMockup::query()
            ->with(['salesOrder:id,order_number,customer_id', 'salesOrder.customer:id,name', 'uploader:id,name'])
            ->when($status, fn ($q) => $q->where('status', $status))
            ->when($search, fn ($q) => $q->where(function ($sub) use ($search) {
                $sub->where('title', 'like', "%{$search}%")
                    ->orWhereHas('salesOrder', fn ($sq) => $sq->where('order_number', 'like', "%{$search}%"));
            }))
            ->latest()
            ->paginate(16)
            ->withQueryString();

        return Inertia::render('Sales/Mockups', [
            'mockups' => $mockups,
            'orders' => SalesOrder::query()->with('customer:id,name')->latest()->limit(100)->get(['id', 'order_number', 'customer_id']),
            'filters' => compact('status', 'search'),
        ]);
    }

    public function mockupsStore(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'sales_order_id' => ['required', 'exists:sales_orders,id'],
            'title' => ['required', 'string', 'max:150'],
            'version' => ['nullable', 'string', 'max:20'],
            'status' => ['nullable', 'in:pending,revision,approved'],
            'notes' => ['nullable', 'string'],
            'file' => ['required', 'file', 'max:15360', 'mimes:jpg,jpeg,png,webp,pdf,svg'],
        ]);

        $file = $request->file('file');
        $path = $file->store('mockups', 'public');

        OrderMockup::query()->create([
            'sales_order_id' => $data['sales_order_id'],
            'uploaded_by' => $request->user()?->id,
            'title' => $data['title'],
            'version' => $data['version'] ?: 'v1',
            'file_path' => $path,
            'original_name' => $file->getClientOriginalName(),
            'mime_type' => $file->getClientMimeType(),
            'file_size' => $file->getSize(),
            'status' => $data['status'] ?? 'pending',
            'notes' => $data['notes'] ?? null,
        ]);

        return back()->with('success', 'Mockup / lampiran berhasil diunggah.');
    }

    public function mockupsUpdateStatus(Request $request, OrderMockup $mockup): RedirectResponse
    {
        $data = $request->validate([
            'status' => ['required', 'in:pending,revision,approved'],
            'notes' => ['nullable', 'string'],
        ]);

        $mockup->update($data);

        return back()->with('success', 'Status mockup diperbarui.');
    }

    public function mockupsDestroy(OrderMockup $mockup): RedirectResponse
    {
        Storage::disk('public')->delete($mockup->file_path);
        $mockup->delete();

        return back()->with('success', 'Mockup berhasil dihapus.');
    }

    // ---- PAYMENTS / DP ----
    public function paymentsIndex(Request $request): Response
    {
        $search = $request->string('search')->trim()->toString();
        $type = $request->string('payment_type')->toString();
        $status = $request->string('status')->toString();

        $payments = SalesPayment::query()
            ->with(['salesOrder:id,order_number,total_amount,paid_amount', 'customer:id,name', 'recorder:id,name'])
            ->when($search, fn ($q) => $q->where(function ($sub) use ($search) {
                $sub->where('payment_number', 'like', "%{$search}%")
                    ->orWhereHas('customer', fn ($cq) => $cq->where('name', 'like', "%{$search}%"))
                    ->orWhereHas('salesOrder', fn ($sq) => $sq->where('order_number', 'like', "%{$search}%"));
            }))
            ->when($type, fn ($q) => $q->where('payment_type', $type))
            ->when($status, fn ($q) => $q->where('status', $status))
            ->latest('payment_date')
            ->latest('id')
            ->paginate(15)
            ->withQueryString();

        $openOrders = SalesOrder::query()
            ->with('customer:id,name')
            ->where('status', '!=', 'cancelled')
            ->latest('order_date')
            ->limit(100)
            ->get(['id', 'order_number', 'customer_id', 'total_amount', 'paid_amount', 'payment_status']);

        $summary = [
            'verifiedTotal' => (float) SalesPayment::query()->where('status', 'verified')->where('payment_type', '!=', 'refund')->sum('amount'),
            'dpTotal' => (float) SalesPayment::query()->where('status', 'verified')->where('payment_type', 'dp')->sum('amount'),
            'pendingCount' => SalesPayment::query()->where('status', 'pending')->count(),
        ];

        return Inertia::render('Sales/Payments', [
            'payments' => $payments,
            'openOrders' => $openOrders,
            'summary' => $summary,
            'filters' => compact('search', 'type', 'status'),
        ]);
    }

    public function paymentsStore(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'sales_order_id' => ['required', 'exists:sales_orders,id'],
            'payment_date' => ['required', 'date'],
            'payment_type' => ['required', 'in:dp,termin,pelunasan,refund'],
            'amount' => ['required', 'numeric', 'min:1'],
            'method' => ['required', 'in:transfer,tunai,qris,giro,lainnya'],
            'reference_no' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', 'in:verified,pending'],
            'notes' => ['nullable', 'string'],
            'proof' => ['nullable', 'file', 'max:5120', 'mimes:jpg,jpeg,png,webp,pdf'],
        ]);

        DB::transaction(function () use ($data, $request) {
            $order = SalesOrder::query()->findOrFail($data['sales_order_id']);
            $proofPath = $request->hasFile('proof') ? $request->file('proof')->store('payment_proofs', 'public') : null;
            $status = $data['status'] ?? 'verified';

            $payment = SalesPayment::query()->create([
                'payment_number' => DocumentNumber::generate('prefix_payment', 'PAY', 'sales_payments', 'payment_number'),
                'sales_order_id' => $order->id,
                'customer_id' => $order->customer_id,
                'recorded_by' => $request->user()?->id,
                'payment_date' => $data['payment_date'],
                'payment_type' => $data['payment_type'],
                'amount' => $data['amount'],
                'method' => $data['method'],
                'reference_no' => $data['reference_no'] ?? null,
                'proof_path' => $proofPath,
                'status' => $status,
                'notes' => $data['notes'] ?? null,
            ]);

            if ($status === 'verified') {
                $this->syncFinanceForPayment($payment, $order, $request->user()?->id);
            }

            $order->syncPaymentTotals();
        });

        return back()->with('success', 'Pembayaran berhasil dicatat dan disinkronkan ke Keuangan.');
    }

    public function paymentsUpdateStatus(Request $request, SalesPayment $payment): RedirectResponse
    {
        $data = $request->validate([
            'status' => ['required', 'in:verified,pending,void'],
        ]);

        DB::transaction(function () use ($payment, $data, $request) {
            $payment->update(['status' => $data['status']]);
            $order = $payment->salesOrder;

            if ($data['status'] === 'verified') {
                $this->syncFinanceForPayment($payment, $order, $request->user()?->id);
            } else {
                FinanceTransaction::query()->where('sales_payment_id', $payment->id)->delete();
            }

            $order->syncPaymentTotals();
        });

        return back()->with('success', 'Status pembayaran diperbarui.');
    }

    public function paymentsDestroy(SalesPayment $payment): RedirectResponse
    {
        DB::transaction(function () use ($payment) {
            $order = $payment->salesOrder;
            FinanceTransaction::query()->where('sales_payment_id', $payment->id)->delete();
            if ($payment->proof_path) {
                Storage::disk('public')->delete($payment->proof_path);
            }
            $payment->delete();
            $order->syncPaymentTotals();
        });

        return back()->with('success', 'Pembayaran berhasil dihapus.');
    }

    private function syncFinanceForPayment(SalesPayment $payment, SalesOrder $order, ?int $userId): void
    {
        $isRefund = $payment->payment_type === 'refund';
        $category = $order->service_type === 'jasa_printing' ? 'printing_service' : 'sales';
        if ($isRefund) {
            $category = 'other_expense';
        }

        $typeLabel = strtoupper($payment->payment_type);

        FinanceTransaction::query()->updateOrCreate(
            ['sales_payment_id' => $payment->id],
            [
                'transaction_number' => FinanceTransaction::query()->where('sales_payment_id', $payment->id)->value('transaction_number')
                    ?? DocumentNumber::generate('prefix_transaction', 'TRX', 'finance_transactions', 'transaction_number'),
                'type' => $isRefund ? 'expense' : 'income',
                'category' => $category,
                'transaction_date' => $payment->payment_date,
                'amount' => $payment->amount,
                'method' => $payment->method,
                'sales_order_id' => $order->id,
                'reference_no' => $payment->payment_number,
                'proof_path' => $payment->proof_path,
                'status' => 'posted',
                'description' => "Pembayaran {$typeLabel} untuk {$order->order_number}",
                'created_by' => $userId,
            ]
        );
    }

    private function validateOrder(Request $request): array
    {
        return $request->validate([
            'customer_id' => ['required', 'exists:customers,id'],
            'order_date' => ['required', 'date'],
            'due_date' => ['nullable', 'date'],
            'priority' => ['required', 'in:normal,urgent,express'],
            'service_type' => ['required', 'in:full_order,jasa_printing,cmt'],
            'status' => ['nullable', 'in:draft,confirmed,in_production,qc_passed,packing,shipped,completed,cancelled'],
            'discount_amount' => ['nullable', 'numeric', 'min:0'],
            'tax_percent' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'shipping_cost' => ['nullable', 'numeric', 'min:0'],
            'other_cost' => ['nullable', 'numeric', 'min:0'],
            'notes' => ['nullable', 'string'],
            'production_notes' => ['nullable', 'string'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['nullable', 'exists:products,id'],
            'items.*.printing_service_id' => ['nullable', 'exists:printing_services,id'],
            'items.*.item_name' => ['required', 'string', 'max:180'],
            'items.*.description' => ['nullable', 'string'],
            'items.*.size_breakdown' => ['nullable', 'array'],
            'items.*.qty' => ['required', 'integer', 'min:1'],
            'items.*.unit' => ['required', 'string', 'max:30'],
            'items.*.unit_price' => ['required', 'numeric', 'min:0'],
            'items.*.discount_amount' => ['nullable', 'numeric', 'min:0'],
        ], [
            'customer_id.required' => 'Pelanggan wajib dipilih.',
            'items.required' => 'Minimal tambahkan 1 item pesanan.',
        ]);
    }

    private function computeOrderTotals(array $data): array
    {
        $subtotal = 0;
        $computedItems = [];

        foreach ($data['items'] as $item) {
            $qty = (int) $item['qty'];
            $price = (float) $item['unit_price'];
            $disc = (float) ($item['discount_amount'] ?? 0);
            $lineSubtotal = max(0, ($qty * $price) - $disc);
            $subtotal += $lineSubtotal;

            $breakdown = collect($item['size_breakdown'] ?? [])
                ->filter(fn ($v) => (int) $v > 0)
                ->map(fn ($v) => (int) $v)
                ->toArray();

            $computedItems[] = [
                'product_id' => $item['product_id'] ?? null,
                'printing_service_id' => $item['printing_service_id'] ?? null,
                'item_name' => $item['item_name'],
                'description' => $item['description'] ?? null,
                'size_breakdown' => ! empty($breakdown) ? $breakdown : null,
                'qty' => $qty,
                'unit' => $item['unit'],
                'unit_price' => $price,
                'discount_amount' => $disc,
                'subtotal' => $lineSubtotal,
            ];
        }

        $discountAmount = (float) ($data['discount_amount'] ?? 0);
        $taxable = max(0, $subtotal - $discountAmount);
        $taxPercent = (float) ($data['tax_percent'] ?? 0);
        $taxAmount = round($taxable * ($taxPercent / 100), 2);
        $shipping = (float) ($data['shipping_cost'] ?? 0);
        $other = (float) ($data['other_cost'] ?? 0);
        $total = $taxable + $taxAmount + $shipping + $other;

        return [
            'items' => $computedItems,
            'subtotal' => $subtotal,
            'discount_amount' => $discountAmount,
            'tax_percent' => $taxPercent,
            'tax_amount' => $taxAmount,
            'shipping_cost' => $shipping,
            'other_cost' => $other,
            'total_amount' => $total,
        ];
    }
}
