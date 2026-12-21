<?php

namespace App\Http\Controllers\Master;

use App\Http\Controllers\Controller;
use App\Models\Employee;
use App\Support\DocumentNumber;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class EmployeeController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->string('search')->trim()->toString();
        $division = $request->string('division')->toString();

        $employees = Employee::query()
            ->when($search, fn ($q) => $q->where(function ($sub) use ($search) {
                $sub->where('name', 'like', "%{$search}%")
                    ->orWhere('code', 'like', "%{$search}%")
                    ->orWhere('position', 'like', "%{$search}%");
            }))
            ->when($division, fn ($q) => $q->where('division', $division))
            ->latest()
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('Master/Employees', [
            'employees' => $employees,
            'filters' => ['search' => $search, 'division' => $division],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'division' => ['required', 'string', 'max:60'],
            'position' => ['nullable', 'string', 'max:100'],
            'phone' => ['nullable', 'string', 'max:40'],
            'email' => ['nullable', 'email', 'max:150'],
            'address' => ['nullable', 'string'],
            'join_date' => ['nullable', 'date'],
            'salary_type' => ['required', 'in:bulanan,harian,borongan'],
            'base_salary' => ['nullable', 'numeric', 'min:0'],
            'is_active' => ['boolean'],
        ]);

        $data['code'] = DocumentNumber::generate('prefix_employee', 'EMP', 'employees', 'code', false, 4);
        $data['base_salary'] = (float) ($data['base_salary'] ?? 0);
        $data['is_active'] = $request->boolean('is_active', true);

        Employee::query()->create($data);

        return back()->with('success', 'Data karyawan berhasil ditambahkan.');
    }

    public function update(Request $request, Employee $employee): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'division' => ['required', 'string', 'max:60'],
            'position' => ['nullable', 'string', 'max:100'],
            'phone' => ['nullable', 'string', 'max:40'],
            'email' => ['nullable', 'email', 'max:150'],
            'address' => ['nullable', 'string'],
            'join_date' => ['nullable', 'date'],
            'salary_type' => ['required', 'in:bulanan,harian,borongan'],
            'base_salary' => ['nullable', 'numeric', 'min:0'],
            'is_active' => ['boolean'],
        ]);

        $data['base_salary'] = (float) ($data['base_salary'] ?? 0);
        $employee->update($data);

        return back()->with('success', 'Data karyawan berhasil diperbarui.');
    }

    public function destroy(Employee $employee): RedirectResponse
    {
        $employee->delete();

        return back()->with('success', 'Data karyawan berhasil dihapus.');
    }
}
