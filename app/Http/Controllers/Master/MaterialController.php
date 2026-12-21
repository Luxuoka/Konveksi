<?php

namespace App\Http\Controllers\Master;

use App\Http\Controllers\Controller;
use App\Models\Material;
use App\Models\StockMutation;
use App\Models\Supplier;
use App\Support\DocumentNumber;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class MaterialController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->string('search')->trim()->toString();
        $category = $request->string('category')->toString();

        $materials = Material::query()
            ->with('supplier:id,name')
            ->when($search, fn ($q) => $q->where(function ($sub) use ($search) {
                $sub->where('name', 'like', "%{$search}%")
                    ->orWhere('code', 'like', "%{$search}%")
                    ->orWhere('rack_location', 'like', "%{$search}%");
            }))
            ->when($category, fn ($q) => $q->where('category', $category))
            ->latest()
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('Master/Materials', [
            'materials' => $materials,
            'suppliers' => Supplier::query()->where('is_active', true)->orderBy('name')->get(['id', 'name']),
            'filters' => ['search' => $search, 'category' => $category],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'code' => ['nullable', 'string', 'max:60', 'unique:materials,code'],
            'name' => ['required', 'string', 'max:150'],
            'category' => ['required', 'string', 'max:80'],
            'unit' => ['required', 'string', 'max:30'],
            'current_stock' => ['nullable', 'numeric', 'min:0'],
            'min_stock' => ['nullable', 'numeric', 'min:0'],
            'unit_cost' => ['nullable', 'numeric', 'min:0'],
            'supplier_id' => ['nullable', 'exists:suppliers,id'],
            'rack_location' => ['nullable', 'string', 'max:80'],
            'notes' => ['nullable', 'string'],
            'is_active' => ['boolean'],
        ]);

        DB::transaction(function () use ($data, $request) {
            $data['code'] = ! empty($data['code'])
                ? $data['code']
                : DocumentNumber::generate('prefix_material', 'MAT', 'materials', 'code', false, 4);
            $data['current_stock'] = (float) ($data['current_stock'] ?? 0);
            $data['min_stock'] = (float) ($data['min_stock'] ?? 0);
            $data['unit_cost'] = (float) ($data['unit_cost'] ?? 0);
            $data['is_active'] = $request->boolean('is_active', true);

            $material = Material::query()->create($data);

            if ($material->current_stock > 0) {
                StockMutation::query()->create([
                    'mutation_number' => DocumentNumber::generate('prefix_mutation', 'MUT', 'stock_mutations', 'mutation_number'),
                    'item_type' => 'material',
                    'material_id' => $material->id,
                    'direction' => 'in',
                    'reason' => 'other',
                    'qty_before' => 0,
                    'qty_change' => $material->current_stock,
                    'qty_after' => $material->current_stock,
                    'unit_cost' => $material->unit_cost,
                    'reference_type' => 'initial_stock',
                    'reference_id' => $material->id,
                    'reference_number' => $material->code,
                    'mutation_date' => now()->toDateString(),
                    'user_id' => $request->user()?->id,
                    'notes' => 'Stok awal material',
                ]);
            }
        });

        return back()->with('success', 'Material berhasil ditambahkan.');
    }

    public function update(Request $request, Material $material): RedirectResponse
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:60', 'unique:materials,code,'.$material->id],
            'name' => ['required', 'string', 'max:150'],
            'category' => ['required', 'string', 'max:80'],
            'unit' => ['required', 'string', 'max:30'],
            'min_stock' => ['nullable', 'numeric', 'min:0'],
            'unit_cost' => ['nullable', 'numeric', 'min:0'],
            'supplier_id' => ['nullable', 'exists:suppliers,id'],
            'rack_location' => ['nullable', 'string', 'max:80'],
            'notes' => ['nullable', 'string'],
            'is_active' => ['boolean'],
        ]);

        $data['min_stock'] = (float) ($data['min_stock'] ?? 0);
        $data['unit_cost'] = (float) ($data['unit_cost'] ?? 0);

        $material->update($data);

        return back()->with('success', 'Data material berhasil diperbarui.');
    }

    public function destroy(Material $material): RedirectResponse
    {
        if ($material->usages()->exists()) {
            return back()->with('error', 'Material tidak dapat dihapus karena sudah tercatat dalam pemakaian.');
        }

        $material->delete();

        return back()->with('success', 'Material berhasil dihapus.');
    }
}
