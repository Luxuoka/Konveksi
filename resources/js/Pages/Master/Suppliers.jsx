import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Building2, Pencil, Plus, Trash2 } from 'lucide-react';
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
import { can } from '../../lib/format';

export default function Suppliers({ suppliers, filters }) {
    const { auth } = usePage().props;
    const canManage = can(auth?.user, 'master', 'manage');

    const [search, setSearch] = useState(filters?.search || '');
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [deleting, setDeleting] = useState(null);

    const form = useForm({
        name: '',
        contact_person: '',
        phone: '',
        email: '',
        city: '',
        address: '',
        category: '',
        payment_terms: 'Cash / Transfer',
        notes: '',
        is_active: true,
    });

    const openCreate = () => {
        setEditing(null);
        form.reset();
        form.clearErrors();
        setModalOpen(true);
    };

    const openEdit = (s) => {
        setEditing(s);
        form.clearErrors();
        form.setData({
            name: s.name || '',
            contact_person: s.contact_person || '',
            phone: s.phone || '',
            email: s.email || '',
            city: s.city || '',
            address: s.address || '',
            category: s.category || '',
            payment_terms: s.payment_terms || '',
            notes: s.notes || '',
            is_active: Boolean(s.is_active),
        });
        setModalOpen(true);
    };

    const submit = (e) => {
        e.preventDefault();
        if (editing) {
            form.put(`/master/suppliers/${editing.id}`, { onSuccess: () => setModalOpen(false) });
        } else {
            form.post('/master/suppliers', { onSuccess: () => setModalOpen(false) });
        }
    };

    return (
        <AppLayout>
            <Head title="Supplier" />
            <PageHeader
                title="Master Data — Supplier"
                subtitle="Daftar pemasok kain, tinta, kertas sublim, benang, dan aksesoris."
                actions={canManage && <button type="button" onClick={openCreate} className={btnPrimary}><Plus className="h-4 w-4" /> Tambah Supplier</button>}
            />

            <div className={cardCls}>
                <div className="border-b border-slate-100 p-4">
                    <SearchInput
                        value={search}
                        onChange={(v) => {
                            setSearch(v);
                            router.get('/master/suppliers', { search: v || undefined }, { preserveState: true, replace: true });
                        }}
                        placeholder="Cari nama, kode, atau kategori supplier..."
                        className="max-w-md"
                    />
                </div>

                {suppliers.data.length === 0 ? (
                    <EmptyState
                        icon={Building2}
                        title="Belum ada supplier"
                        description="Tambahkan supplier bahan baku untuk memudahkan pencatatan pembelian stok gudang."
                        action={canManage && <button type="button" onClick={openCreate} className={btnPrimary}><Plus className="h-4 w-4" /> Tambah Supplier</button>}
                    />
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-slate-50/80">
                                    <tr>
                                        <th className={thCls}>Kode</th>
                                        <th className={thCls}>Supplier</th>
                                        <th className={thCls}>Kontak / PIC</th>
                                        <th className={thCls}>Kategori</th>
                                        <th className={thCls}>Termin</th>
                                        <th className={thCls}>Material</th>
                                        <th className={thCls}>Status</th>
                                        {canManage && <th className={`${thCls} text-right`}>Aksi</th>}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {suppliers.data.map((s) => (
                                        <tr key={s.id} className="hover:bg-slate-50/60">
                                            <td className={`${tdCls} font-mono text-xs text-slate-500`}>{s.code}</td>
                                            <td className={tdCls}>
                                                <p className="font-semibold text-slate-900">{s.name}</p>
                                                <p className="text-xs text-slate-400">{s.city || ''}</p>
                                            </td>
                                            <td className={tdCls}>
                                                <p className="text-xs text-slate-700">{s.contact_person || '-'}</p>
                                                <p className="text-xs text-slate-400">{s.phone || ''}</p>
                                            </td>
                                            <td className={tdCls}>{s.category || '-'}</td>
                                            <td className={tdCls}>{s.payment_terms || '-'}</td>
                                            <td className={`${tdCls} tabular-nums`}>{s.materials_count || 0} item</td>
                                            <td className={tdCls}><StatusBadge status={s.is_active ? 'active' : 'inactive'} /></td>
                                            {canManage && (
                                                <td className={`${tdCls} text-right whitespace-nowrap`}>
                                                    <button type="button" onClick={() => openEdit(s)} className="rounded-lg p-1.5 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600"><Pencil className="h-4 w-4" /></button>
                                                    <button type="button" onClick={() => setDeleting(s)} className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"><Trash2 className="h-4 w-4" /></button>
                                                </td>
                                            )}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <Pagination paginator={suppliers} />
                    </>
                )}
            </div>

            <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Supplier' : 'Tambah Supplier'}>
                <form onSubmit={submit} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormField label="Nama Supplier" required error={form.errors.name}>
                            <input className={inputCls} value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} />
                        </FormField>
                        <FormField label="Kategori Suplai">
                            <input className={inputCls} value={form.data.category} onChange={(e) => form.setData('category', e.target.value)} placeholder="Kain / Tinta / Packaging" />
                        </FormField>
                        <FormField label="Nama PIC">
                            <input className={inputCls} value={form.data.contact_person} onChange={(e) => form.setData('contact_person', e.target.value)} />
                        </FormField>
                        <FormField label="No. HP / Telp">
                            <input className={inputCls} value={form.data.phone} onChange={(e) => form.setData('phone', e.target.value)} />
                        </FormField>
                        <FormField label="Email">
                            <input type="email" className={inputCls} value={form.data.email} onChange={(e) => form.setData('email', e.target.value)} />
                        </FormField>
                        <FormField label="Termin Pembayaran">
                            <input className={inputCls} value={form.data.payment_terms} onChange={(e) => form.setData('payment_terms', e.target.value)} placeholder="NET 30 / Cash" />
                        </FormField>
                        <FormField label="Kota" className="sm:col-span-2">
                            <input className={inputCls} value={form.data.city} onChange={(e) => form.setData('city', e.target.value)} />
                        </FormField>
                        <FormField label="Alamat" className="sm:col-span-2">
                            <textarea rows={2} className={inputCls} value={form.data.address} onChange={(e) => form.setData('address', e.target.value)} />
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
                onConfirm={() => router.delete(`/master/suppliers/${deleting.id}`, { onFinish: () => setDeleting(null) })}
                message={`Hapus supplier "${deleting?.name}"?`}
            />
        </AppLayout>
    );
}
