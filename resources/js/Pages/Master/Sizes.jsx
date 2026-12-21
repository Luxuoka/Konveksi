import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Pencil, Plus, Ruler, Sparkles, Trash2 } from 'lucide-react';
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
    StatusBadge,
    tdCls,
    thCls,
} from '../../Components/UI';
import AppLayout from '../../Layouts/AppLayout';
import { can, formatRupiah } from '../../lib/format';

export default function Sizes({ sizes }) {
    const { auth } = usePage().props;
    const canManage = can(auth?.user, 'master', 'manage');

    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [deleting, setDeleting] = useState(null);

    const form = useForm({
        code: '',
        name: '',
        group_name: 'Dewasa',
        surcharge: '0',
        sort_order: 1,
        is_active: true,
    });

    const openCreate = () => {
        setEditing(null);
        form.reset();
        form.setData('sort_order', (sizes?.length || 0) + 1);
        form.clearErrors();
        setModalOpen(true);
    };

    const openEdit = (s) => {
        setEditing(s);
        form.clearErrors();
        form.setData({
            code: s.code,
            name: s.name,
            group_name: s.group_name,
            surcharge: s.surcharge ?? 0,
            sort_order: s.sort_order ?? 1,
            is_active: Boolean(s.is_active),
        });
        setModalOpen(true);
    };

    const submit = (e) => {
        e.preventDefault();
        if (editing) {
            form.put(`/master/sizes/${editing.id}`, { onSuccess: () => setModalOpen(false) });
        } else {
            form.post('/master/sizes', { onSuccess: () => setModalOpen(false) });
        }
    };

    return (
        <AppLayout>
            <Head title="Size" />
            <PageHeader
                title="Master Data — Size"
                subtitle="Atur daftar ukuran pakaian (XS – 4XL, Anak, Custom) dan tambahan biaya ukuran besar."
                actions={
                    canManage && (
                        <>
                            <button type="button" onClick={() => router.post('/master/sizes/load-defaults')} className={btnSecondary}>
                                <Sparkles className="h-4 w-4 text-indigo-600" /> Muat Template XS–4XL
                            </button>
                            <button type="button" onClick={openCreate} className={btnPrimary}>
                                <Plus className="h-4 w-4" /> Tambah Size
                            </button>
                        </>
                    )
                }
            />

            <div className={cardCls}>
                {sizes.length === 0 ? (
                    <EmptyState
                        icon={Ruler}
                        title="Belum ada master size"
                        description="Tambahkan size secara manual atau klik tombol Muat Template XS–4XL untuk mengisi ukuran standar."
                        action={
                            canManage && (
                                <button type="button" onClick={() => router.post('/master/sizes/load-defaults')} className={btnPrimary}>
                                    <Sparkles className="h-4 w-4" /> Muat Template XS–4XL
                                </button>
                            )
                        }
                    />
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-slate-50/80">
                                <tr>
                                    <th className={thCls}>Urutan</th>
                                    <th className={thCls}>Kode</th>
                                    <th className={thCls}>Nama Ukuran</th>
                                    <th className={thCls}>Grup</th>
                                    <th className={thCls}>Tambahan Harga (Surcharge)</th>
                                    <th className={thCls}>Status</th>
                                    {canManage && <th className={`${thCls} text-right`}>Aksi</th>}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {sizes.map((s) => (
                                    <tr key={s.id} className="hover:bg-slate-50/60">
                                        <td className={`${tdCls} tabular-nums text-slate-500`}>{s.sort_order}</td>
                                        <td className={`${tdCls} font-bold text-slate-900`}>{s.code}</td>
                                        <td className={tdCls}>{s.name}</td>
                                        <td className={tdCls}>{s.group_name}</td>
                                        <td className={`${tdCls} tabular-nums`}>{formatRupiah(s.surcharge)}</td>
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
                )}
            </div>

            <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Size' : 'Tambah Size'} size="md">
                <form onSubmit={submit} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <FormField label="Kode Size" required error={form.errors.code}>
                            <input className={inputCls} value={form.data.code} onChange={(e) => form.setData('code', e.target.value)} placeholder="M / XL / XXL" />
                        </FormField>
                        <FormField label="Nama" required error={form.errors.name}>
                            <input className={inputCls} value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} placeholder="Medium" />
                        </FormField>
                        <FormField label="Grup" required>
                            <select className={inputCls} value={form.data.group_name} onChange={(e) => form.setData('group_name', e.target.value)}>
                                <option value="Dewasa">Dewasa</option>
                                <option value="Anak">Anak</option>
                                <option value="All Size">All Size</option>
                                <option value="Custom">Custom</option>
                            </select>
                        </FormField>
                        <FormField label="Urutan Tampil">
                            <input type="number" className={inputCls} value={form.data.sort_order} onChange={(e) => form.setData('sort_order', e.target.value)} />
                        </FormField>
                        <FormField label="Tambahan Harga / Surcharge (Rp)" className="col-span-2">
                            <input type="number" min="0" className={inputCls} value={form.data.surcharge} onChange={(e) => form.setData('surcharge', e.target.value)} />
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
                onConfirm={() => router.delete(`/master/sizes/${deleting.id}`, { onFinish: () => setDeleting(null) })}
                message={`Hapus size "${deleting?.code}"?`}
            />
        </AppLayout>
    );
}
