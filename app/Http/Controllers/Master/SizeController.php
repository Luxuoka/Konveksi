<?php

namespace App\Http\Controllers\Master;

use App\Http\Controllers\Controller;
use App\Models\Size;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SizeController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('Master/Sizes', [
            'sizes' => Size::query()->orderBy('sort_order')->orderBy('id')->get(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:30', 'unique:sizes,code'],
            'name' => ['required', 'string', 'max:60'],
            'group_name' => ['required', 'string', 'max:50'],
            'surcharge' => ['nullable', 'numeric', 'min:0'],
            'sort_order' => ['nullable', 'integer'],
            'is_active' => ['boolean'],
        ]);

        $data['surcharge'] = (float) ($data['surcharge'] ?? 0);
        $data['sort_order'] = (int) ($data['sort_order'] ?? (Size::query()->max('sort_order') + 1));
        $data['is_active'] = $request->boolean('is_active', true);

        Size::query()->create($data);

        return back()->with('success', 'Size berhasil ditambahkan.');
    }

    public function update(Request $request, Size $size): RedirectResponse
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:30', 'unique:sizes,code,'.$size->id],
            'name' => ['required', 'string', 'max:60'],
            'group_name' => ['required', 'string', 'max:50'],
            'surcharge' => ['nullable', 'numeric', 'min:0'],
            'sort_order' => ['nullable', 'integer'],
            'is_active' => ['boolean'],
        ]);

        $data['surcharge'] = (float) ($data['surcharge'] ?? 0);
        $size->update($data);

        return back()->with('success', 'Size berhasil diperbarui.');
    }

    public function loadDefaults(): RedirectResponse
    {
        $defaults = [
            ['code' => 'XS', 'name' => 'Extra Small', 'group_name' => 'Dewasa', 'surcharge' => 0, 'sort_order' => 1],
            ['code' => 'S', 'name' => 'Small', 'group_name' => 'Dewasa', 'surcharge' => 0, 'sort_order' => 2],
            ['code' => 'M', 'name' => 'Medium', 'group_name' => 'Dewasa', 'surcharge' => 0, 'sort_order' => 3],
            ['code' => 'L', 'name' => 'Large', 'group_name' => 'Dewasa', 'surcharge' => 0, 'sort_order' => 4],
            ['code' => 'XL', 'name' => 'Extra Large', 'group_name' => 'Dewasa', 'surcharge' => 0, 'sort_order' => 5],
            ['code' => 'XXL', 'name' => '2XL', 'group_name' => 'Dewasa', 'surcharge' => 10000, 'sort_order' => 6],
            ['code' => '3XL', 'name' => '3XL', 'group_name' => 'Dewasa', 'surcharge' => 15000, 'sort_order' => 7],
            ['code' => '4XL', 'name' => '4XL', 'group_name' => 'Dewasa', 'surcharge' => 20000, 'sort_order' => 8],
        ];

        foreach ($defaults as $row) {
            Size::query()->firstOrCreate(['code' => $row['code']], $row);
        }

        return back()->with('success', 'Template size standar (XS – 4XL) berhasil dimuat.');
    }

    public function destroy(Size $size): RedirectResponse
    {
        $size->delete();

        return back()->with('success', 'Size berhasil dihapus.');
    }
}
