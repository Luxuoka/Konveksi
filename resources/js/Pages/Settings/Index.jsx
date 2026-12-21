import { Head, useForm, usePage } from '@inertiajs/react';
import { Building2, FileText, Lock } from 'lucide-react';
import { useState } from 'react';
import { btnPrimary, cardCls, FormField, inputCls, PageHeader } from '../../Components/UI';
import AppLayout from '../../Layouts/AppLayout';
import { can } from '../../lib/format';

export default function SettingsIndex({ settings }) {
    const { auth } = usePage().props;
    const canManage = can(auth?.user, 'settings', 'manage');
    const [tab, setTab] = useState('company');

    const companyForm = useForm({
        company_name: settings.company_name || '',
        company_tagline: settings.company_tagline || '',
        company_address: settings.company_address || '',
        company_city: settings.company_city || '',
        company_phone: settings.company_phone || '',
        company_email: settings.company_email || '',
        company_website: settings.company_website || '',
        company_npwp: settings.company_npwp || '',
        bank_name: settings.bank_name || '',
        bank_account_number: settings.bank_account_number || '',
        bank_account_holder: settings.bank_account_holder || '',
        logo: null,
    });

    const docForm = useForm({
        default_tax_percent: settings.default_tax_percent || '0',
        default_lead_time_days: settings.default_lead_time_days || '7',
        prefix_sales_order: settings.prefix_sales_order || 'SO',
        prefix_production_order: settings.prefix_production_order || 'SPK',
        prefix_payment: settings.prefix_payment || 'PAY',
        prefix_packing_list: settings.prefix_packing_list || 'PL',
        prefix_delivery_order: settings.prefix_delivery_order || 'DO',
        prefix_surat_jalan: settings.prefix_surat_jalan || 'SJ',
        prefix_mutation: settings.prefix_mutation || 'MUT',
        prefix_usage: settings.prefix_usage || 'USE',
        prefix_transaction: settings.prefix_transaction || 'TRX',
        prefix_cost: settings.prefix_cost || 'HPP',
        invoice_footer: settings.invoice_footer || '',
        surat_jalan_footer: settings.surat_jalan_footer || '',
    });

    const accountForm = useForm({
        name: auth?.user?.name || '',
        email: auth?.user?.email || '',
        phone: auth?.user?.phone || '',
        current_password: '',
        new_password: '',
        new_password_confirmation: '',
    });

    return (
        <AppLayout>
            <Head title="Pengaturan" />
            <PageHeader
                title="Pengaturan Sistem"
                subtitle="Atur profil usaha konveksi, rekening bank, penomoran dokumen, dan akun Anda."
            />

            <div className="mb-5 flex flex-wrap gap-2">
                <button type="button" onClick={() => setTab('company')} className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${tab === 'company' ? 'bg-indigo-600 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>
                    <Building2 className="h-4 w-4" /> Profil Usaha & Bank
                </button>
                <button type="button" onClick={() => setTab('documents')} className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${tab === 'documents' ? 'bg-indigo-600 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>
                    <FileText className="h-4 w-4" /> Dokumen & Penomoran
                </button>
                <button type="button" onClick={() => setTab('account')} className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${tab === 'account' ? 'bg-indigo-600 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>
                    <Lock className="h-4 w-4" /> Akun & Password
                </button>
            </div>

            {tab === 'company' && (
                <form onSubmit={(e) => { e.preventDefault(); companyForm.post('/settings/company', { forceFormData: true }); }} className={`${cardCls} p-6 max-w-4xl space-y-5`}>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormField label="Nama Usaha Konveksi" required error={companyForm.errors.company_name}>
                            <input className={inputCls} disabled={!canManage} value={companyForm.data.company_name} onChange={(e) => companyForm.setData('company_name', e.target.value)} />
                        </FormField>
                        <FormField label="Tagline">
                            <input className={inputCls} disabled={!canManage} value={companyForm.data.company_tagline} onChange={(e) => companyForm.setData('company_tagline', e.target.value)} />
                        </FormField>
                        <FormField label="Telepon / WhatsApp">
                            <input className={inputCls} disabled={!canManage} value={companyForm.data.company_phone} onChange={(e) => companyForm.setData('company_phone', e.target.value)} />
                        </FormField>
                        <FormField label="Email Usaha">
                            <input type="email" className={inputCls} disabled={!canManage} value={companyForm.data.company_email} onChange={(e) => companyForm.setData('company_email', e.target.value)} />
                        </FormField>
                        <FormField label="Kota">
                            <input className={inputCls} disabled={!canManage} value={companyForm.data.company_city} onChange={(e) => companyForm.setData('company_city', e.target.value)} />
                        </FormField>
                        <FormField label="NPWP (Opsional)">
                            <input className={inputCls} disabled={!canManage} value={companyForm.data.company_npwp} onChange={(e) => companyForm.setData('company_npwp', e.target.value)} />
                        </FormField>
                        <FormField label="Alamat Lengkap" className="sm:col-span-2">
                            <textarea rows={2} className={inputCls} disabled={!canManage} value={companyForm.data.company_address} onChange={(e) => companyForm.setData('company_address', e.target.value)} />
                        </FormField>
                        <FormField label="Logo Usaha (PNG/JPG)" className="sm:col-span-2">
                            <input type="file" accept="image/*" disabled={!canManage} className={inputCls} onChange={(e) => companyForm.setData('logo', e.target.files?.[0] || null)} />
                        </FormField>
                    </div>

                    <div className="border-t border-slate-100 pt-5">
                        <h3 className="text-sm font-bold text-slate-900 mb-3">Rekening Bank (Tampil di Invoice)</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <FormField label="Nama Bank">
                                <input className={inputCls} disabled={!canManage} value={companyForm.data.bank_name} onChange={(e) => companyForm.setData('bank_name', e.target.value)} placeholder="BCA / Mandiri / BRI" />
                            </FormField>
                            <FormField label="No. Rekening">
                                <input className={inputCls} disabled={!canManage} value={companyForm.data.bank_account_number} onChange={(e) => companyForm.setData('bank_account_number', e.target.value)} />
                            </FormField>
                            <FormField label="Atas Nama">
                                <input className={inputCls} disabled={!canManage} value={companyForm.data.bank_account_holder} onChange={(e) => companyForm.setData('bank_account_holder', e.target.value)} />
                            </FormField>
                        </div>
                    </div>

                    {canManage && (
                        <div className="flex justify-end pt-3 border-t border-slate-100">
                            <button type="submit" disabled={companyForm.processing} className={btnPrimary}>Simpan Profil Usaha</button>
                        </div>
                    )}
                </form>
            )}

            {tab === 'documents' && (
                <form onSubmit={(e) => { e.preventDefault(); docForm.post('/settings/documents'); }} className={`${cardCls} p-6 max-w-4xl space-y-5`}>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormField label="Tarif PPN Default (%)">
                            <input type="number" step="0.1" min="0" max="100" className={inputCls} disabled={!canManage} value={docForm.data.default_tax_percent} onChange={(e) => docForm.setData('default_tax_percent', e.target.value)} />
                        </FormField>
                        <FormField label="Default Lead Time Produksi (Hari)">
                            <input type="number" min="1" className={inputCls} disabled={!canManage} value={docForm.data.default_lead_time_days} onChange={(e) => docForm.setData('default_lead_time_days', e.target.value)} />
                        </FormField>
                    </div>

                    <div className="border-t border-slate-100 pt-5">
                        <h3 className="text-sm font-bold text-slate-900 mb-3">Prefix Penomoran Dokumen Otomatis</h3>
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                            {[
                                ['prefix_sales_order', 'Sales Order'],
                                ['prefix_production_order', 'SPK Produksi'],
                                ['prefix_payment', 'Pembayaran'],
                                ['prefix_packing_list', 'Packing List'],
                                ['prefix_delivery_order', 'Delivery Order'],
                                ['prefix_surat_jalan', 'Surat Jalan'],
                                ['prefix_mutation', 'Mutasi Stok'],
                                ['prefix_usage', 'Pemakaian Bahan'],
                                ['prefix_transaction', 'Transaksi Kas'],
                                ['prefix_cost', 'Biaya HPP'],
                            ].map(([k, lbl]) => (
                                <FormField key={k} label={lbl}>
                                    <input className={`${inputCls} font-mono uppercase`} disabled={!canManage} value={docForm.data[k]} onChange={(e) => docForm.setData(k, e.target.value.toUpperCase())} />
                                </FormField>
                            ))}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-5">
                        <FormField label="Catatan Kaki Invoice">
                            <textarea rows={2} className={inputCls} disabled={!canManage} value={docForm.data.invoice_footer} onChange={(e) => docForm.setData('invoice_footer', e.target.value)} />
                        </FormField>
                        <FormField label="Catatan Kaki Surat Jalan">
                            <textarea rows={2} className={inputCls} disabled={!canManage} value={docForm.data.surat_jalan_footer} onChange={(e) => docForm.setData('surat_jalan_footer', e.target.value)} />
                        </FormField>
                    </div>

                    {canManage && (
                        <div className="flex justify-end pt-3 border-t border-slate-100">
                            <button type="submit" disabled={docForm.processing} className={btnPrimary}>Simpan Pengaturan Dokumen</button>
                        </div>
                    )}
                </form>
            )}

            {tab === 'account' && (
                <form onSubmit={(e) => { e.preventDefault(); accountForm.post('/settings/account', { onSuccess: () => accountForm.reset('current_password', 'new_password', 'new_password_confirmation') }); }} className={`${cardCls} p-6 max-w-2xl space-y-4`}>
                    <FormField label="Nama Lengkap" required error={accountForm.errors.name}>
                        <input className={inputCls} value={accountForm.data.name} onChange={(e) => accountForm.setData('name', e.target.value)} />
                    </FormField>
                    <FormField label="Email" required error={accountForm.errors.email}>
                        <input type="email" className={inputCls} value={accountForm.data.email} onChange={(e) => accountForm.setData('email', e.target.value)} />
                    </FormField>
                    <FormField label="No. HP">
                        <input className={inputCls} value={accountForm.data.phone} onChange={(e) => accountForm.setData('phone', e.target.value)} />
                    </FormField>

                    <div className="border-t border-slate-100 pt-4 space-y-4">
                        <h3 className="text-sm font-bold text-slate-900">Ganti Password (Opsional)</h3>
                        <FormField label="Password Saat Ini" error={accountForm.errors.current_password}>
                            <input type="password" className={inputCls} value={accountForm.data.current_password} onChange={(e) => accountForm.setData('current_password', e.target.value)} />
                        </FormField>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <FormField label="Password Baru" error={accountForm.errors.new_password}>
                                <input type="password" className={inputCls} value={accountForm.data.new_password} onChange={(e) => accountForm.setData('new_password', e.target.value)} />
                            </FormField>
                            <FormField label="Ulangi Password Baru">
                                <input type="password" className={inputCls} value={accountForm.data.new_password_confirmation} onChange={(e) => accountForm.setData('new_password_confirmation', e.target.value)} />
                            </FormField>
                        </div>
                    </div>

                    <div className="flex justify-end pt-3 border-t border-slate-100">
                        <button type="submit" disabled={accountForm.processing} className={btnPrimary}>Perbarui Akun</button>
                    </div>
                </form>
            )}
        </AppLayout>
    );
}
