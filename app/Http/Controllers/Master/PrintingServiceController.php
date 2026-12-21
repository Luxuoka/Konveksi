<?php

namespace App\Http\Controllers\Master;

use App\Http\Controllers\Controller;
use App\Models\PrintingService;
use App\Support\DocumentNumber;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PrintingServiceController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->string('search')->trim()->toString();

        $services = PrintingService::query()
            ->when($search, fn ($q) => $q->where('name', 'like', "%{$search}%")->orWhere('code', 'like', "%{$search}%"))
            ->latest()
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('Master/PrintingServices', [
            'services' => $services,
            'filters' => ['search' => $search],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'code' => ['nullable', 'string', 'max:40', 'unique:printing_services,code'],
            'name' => ['required', 'string', 'max:150'],
            'unit' => ['required', 'string', 'max:30'],
            'price' => ['required', 'numeric', 'min:0'],
            'cost' => ['nullable', 'numeric', 'min:0'],
            'lead_time_hours' => ['nullable', 'integer', 'min:1'],
            'description' => ['nullable', 'string'],
            'is_active' => ['boolean'],
        ]);

        $data['code'] = ! empty($data['code']) ? $data['code'] : DocumentNumber::generate('prefix_printing', 'PRT', 'printing_services', 'code', false, 3);
        $data['cost'] = (float) ($data['cost'] ?? 0);
        $data['lead_time_hours'] = (int) ($data['lead_time_hours'] ?? 24);
        $data['is_active'] = $request->boolean('is_active', true);

        PrintingService::query()->create($data);

        return back()->with('success', 'Jasa printing berhasil ditambahkan.');
    }

    public function update(Request $request, PrintingService $printingService): RedirectResponse
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:40', 'unique:printing_services,code,'.$printingService->id],
            'name' => ['required', 'string', 'max:150'],
            'unit' => ['required', 'string', 'max:30'],
            'price' => ['required', 'numeric', 'min:0'],
            'cost' => ['nullable', 'numeric', 'min:0'],
            'lead_time_hours' => ['nullable', 'integer', 'min:1'],
            'description' => ['nullable', 'string'],
            'is_active' => ['boolean'],
        ]);

        $data['cost'] = (float) ($data['cost'] ?? 0);
        $data['lead_time_hours'] = (int) ($data['lead_time_hours'] ?? 24);

        $printingService->update($data);

        return back()->with('success', 'Jasa printing berhasil diperbarui.');
    }

    public function destroy(PrintingService $printingService): RedirectResponse
    {
        $printingService->delete();

        return back()->with('success', 'Jasa printing berhasil dihapus.');
    }
}
