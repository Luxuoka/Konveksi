import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Pencil, Plus, Trash2, Users } from 'lucide-react';
import { useState } from 'react';
import {
    btnPrimary,
    btnSecondary,
    cardCls,
    ConfirmModal,
    EmptyState,
    FormField,
    inputCls,
    Modal,
    PageHeader,
    Pagination,
    SearchInput,
    StatusBadge,
    tdCls,
    thCls,
} from '../../Components/UI';
import AppLayout from '../../Layouts/AppLayout';
import { can, formatRupiah } from '../../lib/format';

const TYPE_LABELS = {
    retail: 'Retail / Satuan',
    reseller: 'Reseller',
    grosir: 'Grosir / Agen',
    corporate: 'Corporate / Instansi',
};

export default function Customers({ customers, filters, context }) {
    const { auth } = usePage().props;
    const baseUrl = context === 'sales' ? '/sales/customers' : '/master/customers';
    const canManage = can(auth?.user, context === 'sales' ? 'sales' : 'master', 'manage');

    const [search, setSearch] = useState(filters?.search || '');
    const [typeFilter, setTypeFilter] = useState(filters?.type || '');
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [deleting, setDeleting] = useState(null);

    const form = useForm({
        name: '',
        company_name: '',
        contact_person: '',
        phone: '',
        email: '',
        city: '',
        address: '',
        type: 'retail',
        notes: '',
        is_active: true,
    });

    const applyFilter = (nextSearch, nextType) => {
        router.get(baseUrl, { search: nextSearch || undefined, type: nextType || undefined }, { preserveState: true, replace: true });
    };

    const openCreate = () => {
        setEditing(null);
        form.reset();
        form.clearErrors();
        setModalOpen(true);
    };

    const openEdit = (row) => {
        setEditing(row);
        form.clearErrors();
        form.setData({
            name: row.name || '',
            company_name: row.company_name || '',
            contact_person: row.contact_person || '',
            phone: row.phone || '',
            email: row.email || '',
            city: row.city || '',
            address: row.address || '',
            type: row.type || 'retail',
            notes: row.notes || '',
            is_active: Boolean(row.is_active),
        });
        setModalOpen(true);
    };

    const submit = (e) => {
        e.preventDefault();
        if (editing) {
            form.put(`${baseUrl}/${editing.id}`, { onSuccess: () => setModalOpen(false) });
        } else {
            form.post(baseUrl, { onSuccess: () => setModalOpen(false) });
        }
    };

    const confirmDelete = () => {
        router.delete(`${baseUrl}/${deleting.id}`, { onFinish: () => setDeleting(null) });
    };

    return (
        <AppLayout>
            <Head title="Pelanggan" />
            <PageHeader
                title={context === 'sales' ? 'Pelanggan (Sales)' : 'Master Data — Pelanggan'}
                subtitle="Kelola database pelanggan, tipe harga, riwayat pesanan, dan saldo piutang."
                actions={
                    canManage && (
                        <button type="button" onClick={openCreate} className={btnPrimary}>
                            <Plus className="h-4 w-4" /> Tambah Pelanggan
                        </button>
                    )
                }
            />

            <div className={cardCls}>
                <div className="flex flex-col sm:flex-row gap-3 border-b border-slate-100 p-4">
                    <SearchInput
                        value={search}
                        onChange={(v) => {
                            setSearch(v);
                            applyFilter(v, typeFilter);
                        }}
                        placeholder="Cari nama, kode, perusahaan, atau no. HP..."
                        className="flex-1"
                    />
                    <select
                        value={typeFilter}
                        onChange={(e) => {
                            setTypeFilter(e.target.value);
                            applyFilter(search, e.target.value);
                        }}
                        className={`${inputCls} sm:w-48`}
                    >
                        <option value="">Semua Tipe</option>
                        {Object.entries(TYPE_LABELS).map(([k, v]) => (
                            <option key={k} value={k}>{v}</option>
                        ))}
                    </select>
                </div>

                {customers.data.length === 0 ? (
                    <EmptyState
                        icon={Users}
                        title="Belum ada data pelanggan"
                        description="Tambahkan pelanggan pertama Anda agar bisa mulai membuat pesanan penjualan."
                        action={
                            canManage && (
                                <button type="button" onClick={openCreate} className={btnPrimary}>
                                    <Plus className="h-4 w-4" /> Tambah Pelanggan
                                </button>
                            )
                        }
                    />
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-slate-50/80">
                                    <tr>
                                        <th className={thCls}>Kode</th>
                                        <th className={thCls}>Pelanggan</th>
                                        <th className={thCls}>Kontak</th>
                                        <th className={thCls}>Tipe</th>
                                        <th className={thCls}>Order</th>
                                        <th className={thCls}>Total Transaksi</th>
                                        <th className={thCls}>Sisa Piutang</th>
                                        <th className={thCls}>Status</th>
                                        {canManage && <th className={`${thCls} text-right`}>Aksi</th>}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {customers.data.map((c) => {
                                        const ar = Math.max(0, Number(c.total_spent || 0) - Number(c.total_paid || 0));
                                        return (
                                            <tr key={c.id} className="hover:bg-slate-50/60 transition">
                                                <td className={`${tdCls} font-mono text-xs text-slate-500`}>{c.code}</td>
                                                <td className={tdCls}>
                                                    <p className="font-semibold text-slate-900">{c.name}</p>
                                                    {c.company_name && <p className="text-xs text-slate-500">{c.company_name}</p>}
                                                </td>
                                                <td className={tdCls}>
                                                    <p className="text-xs text-slate-700">{c.phone || '-'}</p>
                                                    <p className="text-xs text-slate-400">{c.city || c.email || ''}</p>
                                                </td>
                                                <td className={tdCls}>
                                                    <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                                                        {TYPE_LABELS[c.type] || c.type}
                                                    </span>
                                                </td>
                                                <td className={`${tdCls} tabular-nums`}>{c.sales_orders_count || 0}</td>
                                                <td className={`${tdCls} font-semibold tabular-nums whitespace-nowrap`}>
                                                    {formatRupiah(c.total_spent || 0)}
                                                </td>
                                                <td className={`${tdCls} font-semibold tabular-nums whitespace-nowrap ${ar > 0 ? 'text-rose-600' : 'text-slate-400'}`}>
                                                    {formatRupiah(ar)}
                                                </td>
                                                <td className={tdCls}><StatusBadge status={c.is_active ? 'active' : 'inactive'} /></td>
                                                {canManage && (
                                                    <td className={`${tdCls} text-right whitespace-nowrap`}>
                                                        <button type="button" onClick={() => openEdit(c)} className="rounded-lg p-1.5 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600">
                                                            <Pencil className="h-4 w-4" />
                                                        </button>
                                                        <button type="button" onClick={() => setDeleting(c)} className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600">
                                                            <Trash2 className="h-4 w-4" />
                                                        </button>
                                                    </td>
                                                )}
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                        <Pagination paginator={customers} />
                    </>
                )}
            </div>

            <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Pelanggan' : 'Tambah Pelanggan'} size="lg">
                <form onSubmit={submit} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormField label="Nama Pelanggan" required error={form.errors.name}>
                            <input className={inputCls} value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} />
                        </FormField>
                        <FormField label="Nama Brand / Perusahaan" error={form.errors.company_name}>
                            <input className={inputCls} value={form.data.company_name} onChange={(e) => form.setData('company_name', e.target.value)} />
                        </FormField>
                        <FormField label="Tipe Pelanggan" required>
                            <select className={inputCls} value={form.data.type} onChange={(e) => form.setData('type', e.target.value)}>
                                {Object.entries(TYPE_LABELS).map(([k, v]) => (
                                    <option key={k} value={k}>{v}</option>
                                ))}
                            </select>
                        </FormField>
                        <FormField label="PIC / Kontak">
                            <input className={inputCls} value={form.data.contact_person} onChange={(e) => form.setData('contact_person', e.target.value)} />
                        </FormField>
                        <FormField label="No. HP / WhatsApp">
                            <input className={inputCls} value={form.data.phone} onChange={(e) => form.setData('phone', e.target.value)} />
                        </FormField>
                        <FormField label="Email" error={form.errors.email}>
                            <input type="email" className={inputCls} value={form.data.email} onChange={(e) => form.setData('email', e.target.value)} />
                        </FormField>
                        <FormField label="Kota" className="sm:col-span-2">
                            <input className={inputCls} value={form.data.city} onChange={(e) => form.setData('city', e.target.value)} />
                        </FormField>
                        <FormField label="Alamat Lengkap" className="sm:col-span-2">
                            <textarea rows={2} className={inputCls} value={form.data.address} onChange={(e) => form.setData('address', e.target.value)} />
                        </FormField>
                        <FormField label="Catatan" className="sm:col-span-2">
                            <textarea rows={2} className={inputCls} value={form.data.notes} onChange={(e) => form.setData('notes', e.target.value)} />
                        </FormField>
                    </div>
                    <label className="flex items-center gap-2 text-sm text-slate-700">
                        <input type="checkbox" checked={form.data.is_active} onChange={(e) => form.setData('is_active', e.target.checked)} className="rounded border-slate-300 text-indigo-600" />
                        Status aktif
                    </label>
                    <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                        <button type="button" onClick={() => setModalOpen(false)} className={btnSecondary}>Batal</button>
                        <button type="submit" disabled={form.processing} className={btnPrimary}>
                            {form.processing ? 'Menyimpan...' : 'Simpan'}
                        </button>
                    </div>
                </form>
            </Modal>

            <ConfirmModal
                open={Boolean(deleting)}
                onClose={() => setDeleting(null)}
                onConfirm={confirmDelete}
                message={`Hapus pelanggan "${deleting?.name}"? Tindakan ini tidak dapat dibatalkan.`}
            />
        </AppLayout>
    );
}
