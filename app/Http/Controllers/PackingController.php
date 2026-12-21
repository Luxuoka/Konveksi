<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use App\Models\PackingList;
use App\Models\SalesOrder;
use App\Models\Setting;
use App\Support\DocumentNumber;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class PackingController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->string('search')->trim()->toString();
        $status = $request->string('status')->toString();

        $packingLists = PackingList::query()
            ->with(['salesOrder:id,order_number', 'customer:id,name,phone,address', 'packer:id,name', 'items'])
            ->when($search, fn ($q) => $q->where(function ($sub) use ($search) {
                $sub->where('packing_number', 'like', "%{$search}%")
                    ->orWhereHas('customer', fn ($cq) => $cq->where('name', 'like', "%{$search}%"));
            }))
            ->when($status, fn ($q) => $q->where('status', $status))
            ->latest('packing_date')
            ->latest('id')
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('Packing/Index', [
            'packingLists' => $packingLists,
            'salesOrders' => SalesOrder::query()
                ->with(['customer:id,name', 'items'])
                ->whereNotIn('status', ['cancelled', 'completed'])
                ->latest()
                ->limit(100)
                ->get(['id', 'order_number', 'customer_id']),
            'employees' => Employee::query()->where('is_active', true)->orderBy('name')->get(['id', 'name']),
            'filters' => compact('search', 'status'),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'sales_order_id' => ['nullable', 'exists:sales_orders,id'],
            'packed_by' => ['nullable', 'exists:employees,id'],
            'packing_date' => ['required', 'date'],
            'total_boxes' => ['required', 'integer', 'min:1'],
            'total_weight_kg' => ['nullable', 'numeric', 'min:0'],
            'dimensions' => ['nullable', 'string', 'max:100'],
            'status' => ['required', 'in:draft,packing,ready_to_ship,shipped'],
            'notes' => ['nullable', 'string'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.item_name' => ['required', 'string', 'max:180'],
            'items.*.size_label' => ['nullable', 'string', 'max:40'],
            'items.*.box_no' => ['required', 'integer', 'min:1'],
            'items.*.qty' => ['required', 'integer', 'min:1'],
            'items.*.notes' => ['nullable', 'string'],
        ]);

        DB::transaction(function () use ($data, $request) {
            $so = ! empty($data['sales_order_id']) ? SalesOrder::query()->find($data['sales_order_id']) : null;
            $totalQty = collect($data['items'])->sum('qty');

            $pl = PackingList::query()->create([
                'packing_number' => DocumentNumber::generate('prefix_packing_list', 'PL', 'packing_lists', 'packing_number'),
                'sales_order_id' => $so?->id,
                'customer_id' => $so?->customer_id,
                'packed_by' => $data['packed_by'] ?? null,
                'created_by' => $request->user()?->id,
                'packing_date' => $data['packing_date'],
                'total_boxes' => $data['total_boxes'],
                'total_qty' => $totalQty,
                'total_weight_kg' => (float) ($data['total_weight_kg'] ?? 0),
                'dimensions' => $data['dimensions'] ?? null,
                'status' => $data['status'],
                'notes' => $data['notes'] ?? null,
            ]);

            foreach ($data['items'] as $item) {
                $pl->items()->create($item);
            }

            if ($so && in_array($data['status'], ['packing', 'ready_to_ship'], true)) {
                $so->update(['status' => 'packing']);
            }
        });

        return back()->with('success', 'Packing list berhasil dibuat.');
    }

    public function updateStatus(Request $request, PackingList $packingList): RedirectResponse
    {
        $data = $request->validate([
            'status' => ['required', 'in:draft,packing,ready_to_ship,shipped'],
        ]);

        $packingList->update($data);

        if ($packingList->salesOrder && $data['status'] === 'ready_to_ship') {
            $packingList->salesOrder->update(['status' => 'packing']);
        }

        return back()->with('success', 'Status packing list diperbarui.');
    }

    public function print(PackingList $packingList): Response
    {
        $packingList->load(['salesOrder', 'customer', 'packer', 'items']);

        return Inertia::render('Packing/Print', [
            'packingList' => $packingList,
            'company' => Setting::allMap(),
        ]);
    }

    public function destroy(PackingList $packingList): RedirectResponse
    {
        $packingList->delete();

        return back()->with('success', 'Packing list berhasil dihapus.');
    }
}
