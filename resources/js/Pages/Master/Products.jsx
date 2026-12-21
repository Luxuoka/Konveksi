import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Pencil, Plus, Shirt, Trash2 } from 'lucide-react';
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

export default function Products({ products, categories, filters }) {
    const { auth } = usePage().props;
    const canManage = can(auth?.user, 'master', 'manage');

    const [search, setSearch] = useState(filters?.search || '');
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [deleting, setDeleting] = useState(null);

    const form = useForm({
        sku: '',
        name: '',
        category: 'Jersey Printing',
        unit: 'pcs',
        selling_price: '',
        estimated_cost: '',
        description: '',
        image: null,
        is_active: true,
    });

    const openCreate = () => {
        setEditing(null);
        form.reset();
        form.clearErrors();
        setModalOpen(true);
    };

    const openEdit = (p) => {
        setEditing(p);
        form.clearErrors();
        form.setData({
            sku: p.sku || '',
            name: p.name || '',
            category: p.category || '',
            unit: p.unit || 'pcs',
            selling_price: p.selling_price || '',
            estimated_cost: p.estimated_cost || '',
            description: p.description || '',
            image: null,
            is_active: Boolean(p.is_active),
        });
        setModalOpen(true);
    };

    const submit = (e) => {
        e.preventDefault();
        const url = editing ? `/master/products/${editing.id}` : '/master/products';
        form.post(url, { forceFormData: true, onSuccess: () => setModalOpen(false) });
    };

    return (
        <AppLayout>
            <Head title="Produk" />
            <PageHeader
                title="Master Data — Produk"
                subtitle="Katalog produk konveksi, harga jual dasar, estimasi HPP, dan foto produk."
                actions={
                    canManage && (
                        <button type="button" onClick={openCreate} className={btnPrimary}>
                            <Plus className="h-4 w-4" /> Tambah Produk
                        </button>
                    )
                }
            />

            <div className={cardCls}>
                <div className="border-b border-slate-100 p-4">
                    <SearchInput
                        value={search}
                        onChange={(v) => {
                            setSearch(v);
                            router.get('/master/products', { search: v || undefined }, { preserveState: true, replace: true });
                        }}
                        placeholder="Cari SKU, nama produk, atau kategori..."
                        className="max-w-md"
                    />
                </div>

                {products.data.length === 0 ? (
                    <EmptyState
                        icon={Shirt}
                        title="Belum ada produk"
                        description="Tambahkan produk seperti kaos, jersey printing, hoodie, kemeja, atau jaket."
                        action={canManage && <button type="button" onClick={openCreate} className={btnPrimary}><Plus className="h-4 w-4" /> Tambah Produk</button>}
                    />
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-slate-50/80">
                                    <tr>
                                        <th className={thCls}>Produk</th>
                                        <th className={thCls}>SKU</th>
                                        <th className={thCls}>Kategori</th>
                                        <th className={thCls}>Harga Jual</th>
                                        <th className={thCls}>Est. HPP</th>
                                        <th className={thCls}>Margin Est.</th>
                                        <th className={thCls}>Status</th>
                                        {canManage && <th className={`${thCls} text-right`}>Aksi</th>}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {products.data.map((p) => {
                                        const margin = Number(p.selling_price || 0) - Number(p.estimated_cost || 0);
                                        return (
                                            <tr key={p.id} className="hover:bg-slate-50/60">
                                                <td className={tdCls}>
                                                    <div className="flex items-center gap-3">
                                                        {p.image_path ? (
                                                            <img src={`/storage/${p.image_path}`} alt={p.name} className="h-10 w-10 rounded-xl object-cover border border-slate-200" />
                                                        ) : (
                                                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
                                                                <Shirt className="h-5 w-5" />
                                                            </div>
                                                        )}
                                                        <div>
                                                            <p className="font-semibold text-slate-900">{p.name}</p>
                                                            <p className="text-xs text-slate-400">Satuan: {p.unit}</p>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className={`${tdCls} font-mono text-xs text-slate-500`}>{p.sku}</td>
                                                <td className={tdCls}>{p.category}</td>
                                                <td className={`${tdCls} font-semibold tabular-nums`}>{formatRupiah(p.selling_price)}</td>
                                                <td className={`${tdCls} tabular-nums text-slate-500`}>{formatRupiah(p.estimated_cost)}</td>
                                                <td className={`${tdCls} tabular-nums font-semibold ${margin >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>{formatRupiah(margin)}</td>
                                                <td className={tdCls}><StatusBadge status={p.is_active ? 'active' : 'inactive'} /></td>
                                                {canManage && (
                                                    <td className={`${tdCls} text-right whitespace-nowrap`}>
                                                        <button type="button" onClick={() => openEdit(p)} className="rounded-lg p-1.5 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600"><Pencil className="h-4 w-4" /></button>
                                                        <button type="button" onClick={() => setDeleting(p)} className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"><Trash2 className="h-4 w-4" /></button>
                                                    </td>
                                                )}
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                        <Pagination paginator={products} />
                    </>
                )}
            </div>

            <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Produk' : 'Tambah Produk'}>
                <form onSubmit={submit} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormField label="SKU" hint="Kosongkan untuk auto-generate" error={form.errors.sku}>
                            <input className={inputCls} value={form.data.sku} onChange={(e) => form.setData('sku', e.target.value)} />
                        </FormField>
                        <FormField label="Nama Produk" required error={form.errors.name}>
                            <input className={inputCls} value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} />
                        </FormField>
                        <FormField label="Kategori" required error={form.errors.category}>
                            <input list="product-cats" className={inputCls} value={form.data.category} onChange={(e) => form.setData('category', e.target.value)} />
                            <datalist id="product-cats">
                                {['Kaos', 'Jersey Printing', 'Kemeja / PDH', 'Polo Shirt', 'Jaket / Hoodie', 'Celana', 'Seragam'].map((c) => <option key={c} value={c} />)}
                                {categories.map((c) => <option key={c} value={c} />)}
                            </datalist>
                        </FormField>
                        <FormField label="Satuan" required>
                            <input className={inputCls} value={form.data.unit} onChange={(e) => form.setData('unit', e.target.value)} placeholder="pcs / set / lusin" />
                        </FormField>
                        <FormField label="Harga Jual Dasar (Rp)" required error={form.errors.selling_price}>
                            <input type="number" min="0" className={inputCls} value={form.data.selling_price} onChange={(e) => form.setData('selling_price', e.target.value)} />
                        </FormField>
                        <FormField label="Estimasi HPP (Rp)" error={form.errors.estimated_cost}>
                            <input type="number" min="0" className={inputCls} value={form.data.estimated_cost} onChange={(e) => form.setData('estimated_cost', e.target.value)} />
                        </FormField>
                        <FormField label="Foto Produk" className="sm:col-span-2" error={form.errors.image}>
                            <input type="file" accept="image/*" className={inputCls} onChange={(e) => form.setData('image', e.target.files?.[0] || null)} />
                        </FormField>
                        <FormField label="Deskripsi" className="sm:col-span-2">
                            <textarea rows={2} className={inputCls} value={form.data.description} onChange={(e) => form.setData('description', e.target.value)} />
                        </FormField>
                    </div>
                    <label className="flex items-center gap-2 text-sm text-slate-700">
                        <input type="checkbox" checked={form.data.is_active} onChange={(e) => form.setData('is_active', e.target.checked)} className="rounded border-slate-300 text-indigo-600" />
                        Produk aktif
                    </label>
                    <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                        <button type="button" onClick={() => setModalOpen(false)} className={btnSecondary}>Batal</button>
                        <button type="submit" disabled={form.processing} className={btnPrimary}>Simpan</button>
                    </div>
                </form>
            </Modal>

            <ConfirmModal
                open={Boolean(deleting)}
                onClose={() => setDeleting(null)}
                onConfirm={() => router.delete(`/master/products/${deleting.id}`, { onFinish: () => setDeleting(null) })}
                message={`Hapus produk "${deleting?.name}"?`}
            />
        </AppLayout>
    );
}
