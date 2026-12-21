<?php

namespace App\Http\Controllers;

use App\Models\DeliveryOrder;
use App\Models\DeliveryTrackingEvent;
use App\Models\PackingList;
use App\Models\SalesOrder;
use App\Models\Setting;
use App\Support\DocumentNumber;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class ShippingController extends Controller
{
    public function deliveryOrders(Request $request): Response
    {
        $search = $request->string('search')->trim()->toString();
        $status = $request->string('status')->toString();

        $orders = DeliveryOrder::query()
            ->with(['salesOrder:id,order_number', 'packingList:id,packing_number,total_boxes,total_qty', 'customer:id,name,phone,address'])
            ->withCount('trackingEvents')
            ->when($search, fn ($q) => $q->where(function ($sub) use ($search) {
                $sub->where('do_number', 'like', "%{$search}%")
                    ->orWhere('surat_jalan_number', 'like', "%{$search}%")
                    ->orWhere('tracking_number', 'like', "%{$search}%")
                    ->orWhere('recipient_name', 'like', "%{$search}%");
            }))
            ->when($status, fn ($q) => $q->where('status', $status))
            ->latest('ship_date')
            ->latest('id')
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('Shipping/DeliveryOrders', [
            'orders' => $orders,
            'packingLists' => PackingList::query()->with(['customer:id,name,phone,address', 'salesOrder:id,order_number'])->latest()->limit(100)->get(),
            'salesOrders' => SalesOrder::query()->with('customer:id,name,phone,address')->whereNotIn('status', ['cancelled'])->latest()->limit(100)->get(['id', 'order_number', 'customer_id']),
            'filters' => compact('search', 'status'),
        ]);
    }

    public function storeDeliveryOrder(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'sales_order_id' => ['nullable', 'exists:sales_orders,id'],
            'packing_list_id' => ['nullable', 'exists:packing_lists,id'],
            'ship_date' => ['required', 'date'],
            'estimated_arrival' => ['nullable', 'date'],
            'recipient_name' => ['required', 'string', 'max:150'],
            'recipient_phone' => ['nullable', 'string', 'max:40'],
            'shipping_address' => ['required', 'string'],
            'courier' => ['nullable', 'string', 'max:100'],
            'driver_name' => ['nullable', 'string', 'max:100'],
            'tracking_number' => ['nullable', 'string', 'max:100'],
            'shipping_cost' => ['nullable', 'numeric', 'min:0'],
            'status' => ['required', 'in:draft,scheduled,in_transit,delivered,returned'],
            'notes' => ['nullable', 'string'],
        ]);

        DB::transaction(function () use ($data, $request) {
            $pl = ! empty($data['packing_list_id']) ? PackingList::query()->find($data['packing_list_id']) : null;
            $so = ! empty($data['sales_order_id'])
                ? SalesOrder::query()->find($data['sales_order_id'])
                : $pl?->salesOrder;

            $do = DeliveryOrder::query()->create([
                'do_number' => DocumentNumber::generate('prefix_delivery_order', 'DO', 'delivery_orders', 'do_number'),
                'surat_jalan_number' => DocumentNumber::generate('prefix_surat_jalan', 'SJ', 'delivery_orders', 'surat_jalan_number'),
                'sales_order_id' => $so?->id,
                'packing_list_id' => $pl?->id,
                'customer_id' => $so?->customer_id ?? $pl?->customer_id,
                'created_by' => $request->user()?->id,
                'ship_date' => $data['ship_date'],
                'estimated_arrival' => $data['estimated_arrival'] ?? null,
                'recipient_name' => $data['recipient_name'],
                'recipient_phone' => $data['recipient_phone'] ?? null,
                'shipping_address' => $data['shipping_address'],
                'courier' => $data['courier'] ?? null,
                'driver_name' => $data['driver_name'] ?? null,
                'tracking_number' => $data['tracking_number'] ?? null,
                'shipping_cost' => (float) ($data['shipping_cost'] ?? 0),
                'status' => $data['status'],
                'notes' => $data['notes'] ?? null,
                'delivered_at' => $data['status'] === 'delivered' ? now() : null,
            ]);

            $do->trackingEvents()->create([
                'user_id' => $request->user()?->id,
                'status' => $data['status'],
                'location' => Setting::getValue('company_city', 'Gudang Pengiriman'),
                'description' => "Delivery Order {$do->do_number} dibuat.",
                'event_time' => now(),
            ]);

            if ($pl && in_array($data['status'], ['in_transit', 'delivered'], true)) {
                $pl->update(['status' => 'shipped']);
            }
            if ($so) {
                if ($data['status'] === 'delivered') {
                    $so->update(['status' => 'completed']);
                } elseif ($data['status'] === 'in_transit') {
                    $so->update(['status' => 'shipped']);
                }
            }
        });

        return back()->with('success', 'Delivery Order & Surat Jalan berhasil dibuat.');
    }

    public function updateDeliveryStatus(Request $request, DeliveryOrder $deliveryOrder): RedirectResponse
    {
        $data = $request->validate([
            'status' => ['required', 'in:draft,scheduled,in_transit,delivered,returned'],
            'tracking_number' => ['nullable', 'string', 'max:100'],
            'location' => ['nullable', 'string', 'max:120'],
            'description' => ['nullable', 'string'],
        ]);

        DB::transaction(function () use ($deliveryOrder, $data, $request) {
            $deliveryOrder->update([
                'status' => $data['status'],
                'tracking_number' => $data['tracking_number'] ?? $deliveryOrder->tracking_number,
                'delivered_at' => $data['status'] === 'delivered' ? now() : $deliveryOrder->delivered_at,
            ]);

            $deliveryOrder->trackingEvents()->create([
                'user_id' => $request->user()?->id,
                'status' => $data['status'],
                'location' => $data['location'] ?? null,
                'description' => $data['description'] ?? "Status pengiriman diubah menjadi {$data['status']}.",
                'event_time' => now(),
            ]);

            if ($deliveryOrder->salesOrder) {
                if ($data['status'] === 'delivered') {
                    $deliveryOrder->salesOrder->update(['status' => 'completed']);
                } elseif ($data['status'] === 'in_transit') {
                    $deliveryOrder->salesOrder->update(['status' => 'shipped']);
                }
            }
        });

        return back()->with('success', 'Status pengiriman diperbarui.');
    }

    public function destroyDeliveryOrder(DeliveryOrder $deliveryOrder): RedirectResponse
    {
        $deliveryOrder->delete();

        return back()->with('success', 'Delivery Order berhasil dihapus.');
    }

    public function suratJalan(): Response
    {
        $orders = DeliveryOrder::query()
            ->with(['salesOrder:id,order_number', 'packingList:id,packing_number,total_boxes,total_qty', 'customer:id,name,phone'])
            ->latest('ship_date')
            ->paginate(15);

        return Inertia::render('Shipping/SuratJalan', [
            'orders' => $orders,
        ]);
    }

    public function printSuratJalan(DeliveryOrder $deliveryOrder): Response
    {
        $deliveryOrder->load(['salesOrder.items', 'packingList.items', 'customer']);

        return Inertia::render('Shipping/SuratJalanPrint', [
            'deliveryOrder' => $deliveryOrder,
            'company' => Setting::allMap(),
        ]);
    }

    public function tracking(Request $request): Response
    {
        $search = $request->string('search')->trim()->toString();

        $orders = DeliveryOrder::query()
            ->with(['customer:id,name', 'salesOrder:id,order_number', 'trackingEvents.user:id,name'])
            ->when($search, fn ($q) => $q->where(function ($sub) use ($search) {
                $sub->where('do_number', 'like', "%{$search}%")
                    ->orWhere('tracking_number', 'like', "%{$search}%")
                    ->orWhere('recipient_name', 'like', "%{$search}%")
                    ->orWhereHas('customer', fn ($cq) => $cq->where('name', 'like', "%{$search}%"));
            }))
            ->latest('ship_date')
            ->get();

        return Inertia::render('Shipping/Tracking', [
            'orders' => $orders,
            'filters' => compact('search'),
        ]);
    }

    public function storeTrackingEvent(Request $request, DeliveryOrder $deliveryOrder): RedirectResponse
    {
        $data = $request->validate([
            'status' => ['required', 'in:draft,scheduled,in_transit,delivered,returned'],
            'location' => ['nullable', 'string', 'max:120'],
            'description' => ['required', 'string', 'max:500'],
            'recipient_received_by' => ['nullable', 'string', 'max:150'],
            'event_time' => ['required', 'date'],
        ]);

        DB::transaction(function () use ($deliveryOrder, $data, $request) {
            DeliveryTrackingEvent::query()->create([
                'delivery_order_id' => $deliveryOrder->id,
                'user_id' => $request->user()?->id,
                'status' => $data['status'],
                'location' => $data['location'] ?? null,
                'description' => $data['description'],
                'recipient_received_by' => $data['recipient_received_by'] ?? null,
                'event_time' => $data['event_time'],
            ]);

            $deliveryOrder->update([
                'status' => $data['status'],
                'delivered_at' => $data['status'] === 'delivered' ? $data['event_time'] : $deliveryOrder->delivered_at,
            ]);

            if ($deliveryOrder->salesOrder && $data['status'] === 'delivered') {
                $deliveryOrder->salesOrder->update(['status' => 'completed']);
            }
        });

        return back()->with('success', 'Checkpoint pelacakan berhasil ditambahkan.');
    }
}
