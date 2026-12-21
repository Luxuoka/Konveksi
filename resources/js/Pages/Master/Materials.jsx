import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Layers, Pencil, Plus, Trash2 } from 'lucide-react';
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
    tdCls,
    thCls,
} from '../../Components/UI';
import AppLayout from '../../Layouts/AppLayout';
import { can, formatNumber, formatRupiah } from '../../lib/format';

const MATERIAL_CATS = ['Kain', 'Tinta Sublim / DTF', 'Kertas Sublim', 'Benang', 'Aksesoris (Kancing/Zipper/Label)', 'Packaging', 'Lainnya'];

export default function Materials({ materials, suppliers, filters }) {
    const { auth } = usePage().props;
    const canManage = can(auth?.user, 'master', 'manage');

    const [search, setSearch] = useState(filters?.search || '');
    const [category, setCategory] = useState(filters?.category || '');
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [deleting, setDeleting] = useState(null);

    const form = useForm({
        code: '',
        name: '',
        category: 'Kain',
        unit: 'meter',
        current_stock: '0',
        min_stock: '0',
        unit_cost: '0',
        supplier_id: '',
        rack_location: '',
        notes: '',
        is_active: true,
    });

    const openCreate = () => {
        setEditing(null);
        form.reset();
        form.clearErrors();
        setModalOpen(true);
    };

    const openEdit = (m) => {
        setEditing(m);
        form.clearErrors();
        form.setData({
            code: m.code || '',
            name: m.name || '',
            category: m.category || 'Kain',
            unit: m.unit || 'meter',
            current_stock: m.current_stock ?? 0,
            min_stock: m.min_stock ?? 0,
            unit_cost: m.unit_cost ?? 0,
            supplier_id: m.supplier_id || '',
            rack_location: m.rack_location || '',
            notes: m.notes || '',
            is_active: Boolean(m.is_active),
        });
        setModalOpen(true);
    };

    const submit = (e) => {
        e.preventDefault();
        if (editing) {
            form.put(`/master/materials/${editing.id}`, { onSuccess: () => setModalOpen(false) });
        } else {
            form.post('/master/materials', { onSuccess: () => setModalOpen(false) });
        }
    };

    return (
        <AppLayout>
            <Head title="Material" />
            <PageHeader
                title="Master Data — Material"
                subtitle="Daftar bahan baku konveksi (kain, tinta, kertas sublim, benang, aksesoris, packaging)."
                actions={
                    canManage && (
                        <button type="button" onClick={openCreate} className={btnPrimary}>
                            <Plus className="h-4 w-4" /> Tambah Material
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
                            router.get('/master/materials', { search: v || undefined, category: category || undefined }, { preserveState: true, replace: true });
                        }}
                        placeholder="Cari kode, nama material, atau lokasi rak..."
                        className="flex-1"
                    />
                    <select
                        value={category}
                        onChange={(e) => {
                            setCategory(e.target.value);
                            router.get('/master/materials', { search: search || undefined, category: e.target.value || undefined }, { preserveState: true, replace: true });
                        }}
                        className={`${inputCls} sm:w-56`}
                    >
                        <option value="">Semua Kategori</option>
                        {MATERIAL_CATS.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                </div>

                {materials.data.length === 0 ? (
                    <EmptyState
                        icon={Layers}
                        title="Belum ada data material"
                        description="Tambahkan kain, tinta, kertas sublim, benang, dan bahan lainnya untuk pelacakan stok gudang."
                        action={canManage && <button type="button" onClick={openCreate} className={btnPrimary}><Plus className="h-4 w-4" /> Tambah Material</button>}
                    />
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-slate-50/80">
                                    <tr>
                                        <th className={thCls}>Kode</th>
                                        <th className={thCls}>Nama Material</th>
                                        <th className={thCls}>Kategori</th>
                                        <th className={thCls}>Stok</th>
                                        <th className={thCls}>Min. Stok</th>
                                        <th className={thCls}>Harga Satuan</th>
                                        <th className={thCls}>Supplier</th>
                                        <th className={thCls}>Rak</th>
                                        {canManage && <th className={`${thCls} text-right`}>Aksi</th>}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {materials.data.map((m) => {
                                        const low = Number(m.min_stock) > 0 && Number(m.current_stock) <= Number(m.min_stock);
                                        return (
                                            <tr key={m.id} className="hover:bg-slate-50/60">
                                                <td className={`${tdCls} font-mono text-xs text-slate-500`}>{m.code}</td>
                                                <td className={`${tdCls} font-semibold text-slate-900`}>{m.name}</td>
                                                <td className={tdCls}>{m.category}</td>
                                                <td className={`${tdCls} tabular-nums font-bold ${low ? 'text-rose-600' : 'text-slate-900'}`}>
                                                    {formatNumber(m.current_stock)} {m.unit}
                                                </td>
                                                <td className={`${tdCls} tabular-nums text-slate-500`}>{formatNumber(m.min_stock)} {m.unit}</td>
                                                <td className={`${tdCls} tabular-nums`}>{formatRupiah(m.unit_cost)}</td>
                                                <td className={tdCls}>{m.supplier?.name || '-'}</td>
                                                <td className={tdCls}>{m.rack_location || '-'}</td>
                                                {canManage && (
                                                    <td className={`${tdCls} text-right whitespace-nowrap`}>
                                                        <button type="button" onClick={() => openEdit(m)} className="rounded-lg p-1.5 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600"><Pencil className="h-4 w-4" /></button>
                                                        <button type="button" onClick={() => setDeleting(m)} className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"><Trash2 className="h-4 w-4" /></button>
                                                    </td>
                                                )}
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                        <Pagination paginator={materials} />
                    </>
                )}
            </div>

            <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Material' : 'Tambah Material'}>
                <form onSubmit={submit} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormField label="Kode" hint="Kosongkan untuk auto-generate" error={form.errors.code}>
                            <input className={inputCls} value={form.data.code} onChange={(e) => form.setData('code', e.target.value)} />
                        </FormField>
                        <FormField label="Nama Material" required error={form.errors.name}>
                            <input className={inputCls} value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} />
                        </FormField>
                        <FormField label="Kategori" required>
                            <select className={inputCls} value={form.data.category} onChange={(e) => form.setData('category', e.target.value)}>
                                {MATERIAL_CATS.map((c) => <option key={c} value={c}>{c}</option>)}
                            </select>
                        </FormField>
                        <FormField label="Satuan" required>
                            <input className={inputCls} value={form.data.unit} onChange={(e) => form.setData('unit', e.target.value)} placeholder="meter / kg / roll / liter / pcs" />
                        </FormField>
                        {!editing && (
                            <FormField label="Stok Awal">
                                <input type="number" step="0.01" min="0" className={inputCls} value={form.data.current_stock} onChange={(e) => form.setData('current_stock', e.target.value)} />
                            </FormField>
                        )}
                        <FormField label="Stok Minimum (Alert)">
                            <input type="number" step="0.01" min="0" className={inputCls} value={form.data.min_stock} onChange={(e) => form.setData('min_stock', e.target.value)} />
                        </FormField>
                        <FormField label="Harga Satuan / Modal (Rp)">
                            <input type="number" min="0" className={inputCls} value={form.data.unit_cost} onChange={(e) => form.setData('unit_cost', e.target.value)} />
                        </FormField>
                        <FormField label="Supplier Utama">
                            <select className={inputCls} value={form.data.supplier_id} onChange={(e) => form.setData('supplier_id', e.target.value)}>
                                <option value="">— Pilih Supplier —</option>
                                {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                            </select>
                        </FormField>
                        <FormField label="Lokasi Rak" className={editing ? '' : 'sm:col-span-2'}>
                            <input className={inputCls} value={form.data.rack_location} onChange={(e) => form.setData('rack_location', e.target.value)} placeholder="Mis. Rak A1" />
                        </FormField>
                        <FormField label="Catatan" className="sm:col-span-2">
                            <textarea rows={2} className={inputCls} value={form.data.notes} onChange={(e) => form.setData('notes', e.target.value)} />
                        </FormField>
                    </div>
                    <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                        <button type="button" onClick={() => setModalOpen(false)} className={btnSecondary}>Batal</button>
                        <button type="submit" disabled={form.processing} className={btnPrimary}>Simpan</button>
                    </div>
                </form>
            </Modal>

            <ConfirmModal
                open={Boolean(deleting)}
                onClose={() => setDeleting(null)}
                onConfirm={() => router.delete(`/master/materials/${deleting.id}`, { onFinish: () => setDeleting(null) })}
                message={`Hapus material "${deleting?.name}"?`}
            />
        </AppLayout>
    );
}
