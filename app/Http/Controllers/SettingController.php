<?php

namespace App\Http\Controllers;

use App\Models\Setting;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;

class SettingController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('Settings/Index', [
            'settings' => Setting::allMap(),
        ]);
    }

    public function updateCompany(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'company_name' => ['required', 'string', 'max:150'],
            'company_tagline' => ['nullable', 'string', 'max:200'],
            'company_address' => ['nullable', 'string'],
            'company_city' => ['nullable', 'string', 'max:100'],
            'company_phone' => ['nullable', 'string', 'max:50'],
            'company_email' => ['nullable', 'email', 'max:150'],
            'company_website' => ['nullable', 'string', 'max:150'],
            'company_npwp' => ['nullable', 'string', 'max:60'],
            'bank_name' => ['nullable', 'string', 'max:80'],
            'bank_account_number' => ['nullable', 'string', 'max:60'],
            'bank_account_holder' => ['nullable', 'string', 'max:150'],
            'logo' => ['nullable', 'image', 'max:2048'],
        ]);

        if ($request->hasFile('logo')) {
            $old = Setting::getValue('company_logo');
            if ($old) {
                Storage::disk('public')->delete($old);
            }
            $path = $request->file('logo')->store('branding', 'public');
            Setting::setValue('company_logo', $path, 'company');
        }

        unset($data['logo']);
        foreach ($data as $key => $value) {
            Setting::setValue($key, $value, str_starts_with($key, 'bank_') ? 'bank' : 'company');
        }

        return back()->with('success', 'Profil usaha & rekening berhasil disimpan.');
    }

    public function updateDocuments(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'default_tax_percent' => ['required', 'numeric', 'min:0', 'max:100'],
            'default_lead_time_days' => ['required', 'integer', 'min:1', 'max:365'],
            'prefix_sales_order' => ['required', 'string', 'max:10'],
            'prefix_production_order' => ['required', 'string', 'max:10'],
            'prefix_payment' => ['required', 'string', 'max:10'],
            'prefix_packing_list' => ['required', 'string', 'max:10'],
            'prefix_delivery_order' => ['required', 'string', 'max:10'],
            'prefix_surat_jalan' => ['required', 'string', 'max:10'],
            'prefix_mutation' => ['required', 'string', 'max:10'],
            'prefix_usage' => ['required', 'string', 'max:10'],
            'prefix_transaction' => ['required', 'string', 'max:10'],
            'prefix_cost' => ['required', 'string', 'max:10'],
            'invoice_footer' => ['nullable', 'string'],
            'surat_jalan_footer' => ['nullable', 'string'],
        ]);

        foreach ($data as $key => $value) {
            Setting::setValue($key, $value, str_starts_with($key, 'prefix_') ? 'prefix' : 'document');
        }

        return back()->with('success', 'Pengaturan dokumen & penomoran berhasil disimpan.');
    }

    public function updateAccount(Request $request): RedirectResponse
    {
        $user = $request->user();

        $data = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'email' => ['required', 'email', 'max:150', 'unique:users,email,'.$user->id],
            'phone' => ['nullable', 'string', 'max:40'],
            'current_password' => ['nullable', 'required_with:new_password', 'current_password'],
            'new_password' => ['nullable', 'confirmed', Password::min(6)],
        ]);

        $update = [
            'name' => $data['name'],
            'email' => $data['email'],
            'phone' => $data['phone'] ?? null,
        ];

        if (! empty($data['new_password'])) {
            $update['password'] = Hash::make($data['new_password']);
        }

        $user->update($update);

        return back()->with('success', 'Profil akun Anda berhasil diperbarui.');
    }
}
