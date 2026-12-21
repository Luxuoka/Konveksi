<?php

namespace App\Http\Controllers;

use App\Models\CalendarEvent;
use App\Models\DeliveryOrder;
use App\Models\ProductionOrder;
use App\Models\SalesOrder;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CalendarController extends Controller
{
    public function index(Request $request): Response
    {
        $month = (int) ($request->input('month') ?: Carbon::now()->month);
        $year = (int) ($request->input('year') ?: Carbon::now()->year);
        $month = max(1, min(12, $month));
        $year = max(2020, min(2035, $year));

        $start = Carbon::create($year, $month, 1)->startOfMonth()->subDays(7)->toDateString();
        $end = Carbon::create($year, $month, 1)->endOfMonth()->addDays(7)->toDateString();

        $events = [];

        CalendarEvent::query()
            ->whereBetween('event_date', [$start, $end])
            ->get()
            ->each(function (CalendarEvent $ev) use (&$events) {
                $events[] = [
                    'id' => 'ev-'.$ev->id,
                    'raw_id' => $ev->id,
                    'source' => 'manual',
                    'title' => $ev->title,
                    'category' => $ev->category,
                    'date' => $ev->event_date?->format('Y-m-d'),
                    'time' => $ev->start_time ? substr($ev->start_time, 0, 5) : null,
                    'description' => $ev->description,
                    'color' => $ev->color ?: 'indigo',
                ];
            });

        SalesOrder::query()
            ->with('customer:id,name')
            ->whereNotIn('status', ['cancelled'])
            ->whereNotNull('due_date')
            ->whereBetween('due_date', [$start, $end])
            ->get()
            ->each(function (SalesOrder $so) use (&$events) {
                $events[] = [
                    'id' => 'so-'.$so->id,
                    'raw_id' => $so->id,
                    'source' => 'sales_order',
                    'title' => "Deadline {$so->order_number}",
                    'category' => 'deadline',
                    'date' => $so->due_date?->format('Y-m-d'),
                    'time' => null,
                    'description' => ($so->customer?->name ?? 'Pelanggan')." • Status: {$so->status}",
                    'color' => $so->priority === 'express' ? 'rose' : ($so->priority === 'urgent' ? 'amber' : 'blue'),
                    'href' => route('sales.orders.show', $so->id),
                ];
            });

        ProductionOrder::query()
            ->whereNotIn('status', ['cancelled'])
            ->whereNotNull('due_date')
            ->whereBetween('due_date', [$start, $end])
            ->get()
            ->each(function (ProductionOrder $po) use (&$events) {
                $events[] = [
                    'id' => 'po-'.$po->id,
                    'raw_id' => $po->id,
                    'source' => 'production',
                    'title' => "SPK {$po->spk_number}",
                    'category' => 'production',
                    'date' => $po->due_date?->format('Y-m-d'),
                    'time' => null,
                    'description' => "{$po->title} • Tahap: {$po->current_stage}",
                    'color' => 'violet',
                    'href' => route('production.index'),
                ];
            });

        DeliveryOrder::query()
            ->whereBetween('ship_date', [$start, $end])
            ->get()
            ->each(function (DeliveryOrder $do) use (&$events) {
                $events[] = [
                    'id' => 'do-'.$do->id,
                    'raw_id' => $do->id,
                    'source' => 'shipping',
                    'title' => "Kirim {$do->do_number}",
                    'category' => 'shipping',
                    'date' => $do->ship_date?->format('Y-m-d'),
                    'time' => null,
                    'description' => "Penerima: {$do->recipient_name} • Kurir: ".($do->courier ?: '-'),
                    'color' => 'emerald',
                    'href' => route('shipping.delivery-orders'),
                ];
            });

        return Inertia::render('Calendar/Index', [
            'month' => $month,
            'year' => $year,
            'events' => $events,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:150'],
            'category' => ['required', 'in:meeting,production,deadline,shipping,payment,maintenance,holiday,other'],
            'event_date' => ['required', 'date'],
            'start_time' => ['nullable', 'string', 'max:10'],
            'color' => ['nullable', 'string', 'max:30'],
            'description' => ['nullable', 'string'],
        ]);

        CalendarEvent::query()->create([
            ...$data,
            'created_by' => $request->user()?->id,
        ]);

        return back()->with('success', 'Agenda kalender berhasil ditambahkan.');
    }

    public function destroy(CalendarEvent $event): RedirectResponse
    {
        $event->delete();

        return back()->with('success', 'Agenda berhasil dihapus.');
    }
}
