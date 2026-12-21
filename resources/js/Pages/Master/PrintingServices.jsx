import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Pencil, Plus, Printer, Trash2 } from 'lucide-react';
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

export default function PrintingServices({ services, filters }) {
    const { auth } = usePage().props;
    const canManage = can(auth?.user, 'master', 'manage');

    const [search, setSearch] = useState(filters?.search || '');
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [deleting, setDeleting] = useState(null);

    const form = useForm({
        code: '',
        name: '',
        unit: 'meter',
        price: '',
        cost: '',
        lead_time_hours: 24,
        description: '',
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
            code: s.code || '',
            name: s.name || '',
            unit: s.unit || 'meter',
            price: s.price || '',
            cost: s.cost || '',
            lead_time_hours: s.lead_time_hours || 24,
            description: s.description || '',
            is_active: Boolean(s.is_active),
        });
        setModalOpen(true);
    };

    const submit = (e) => {
        e.preventDefault();
        if (editing) {
            form.put(`/master/printing-services/${editing.id}`, { onSuccess: () => setModalOpen(false) });
        } else {
            form.post('/master/printing-services', { onSuccess: () => setModalOpen(false) });
        }
    };

    return (
        <AppLayout>
            <Head title="Jasa Printing" />
            <PageHeader
                title="Master Data — Jasa Printing"
                subtitle="Daftar layanan printing sublimasi, DTF, sablon plastisol, bordir, dan tarif per satuan."
                actions={canManage && <button type="button" onClick={openCreate} className={btnPrimary}><Plus className="h-4 w-4" /> Tambah Jasa</button>}
            />

            <div className={cardCls}>
                <div className="border-b border-slate-100 p-4">
                    <SearchInput
                        value={search}
                        onChange={(v) => {
                            setSearch(v);
                            router.get('/master/printing-services', { search: v || undefined }, { preserveState: true, replace: true });
                        }}
                        placeholder="Cari nama atau kode jasa printing..."
                        className="max-w-md"
                    />
                </div>

                {services.data.length === 0 ? (
                    <EmptyState
                        icon={Printer}
                        title="Belum ada jasa printing"
                        description="Tambahkan layanan seperti Sublimasi Fullprint, DTF A3, Sablon Plastisol, atau Bordir."
                        action={canManage && <button type="button" onClick={openCreate} className={btnPrimary}><Plus className="h-4 w-4" /> Tambah Jasa</button>}
                    />
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-slate-50/80">
                                    <tr>
                                        <th className={thCls}>Kode</th>
                                        <th className={thCls}>Nama Jasa</th>
                                        <th className={thCls}>Satuan</th>
                                        <th className={thCls}>Tarif Jual</th>
                                        <th className={thCls}>Est. Modal</th>
                                        <th className={thCls}>Lead Time</th>
                                        <th className={thCls}>Status</th>
                                        {canManage && <th className={`${thCls} text-right`}>Aksi</th>}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {services.data.map((s) => (
                                        <tr key={s.id} className="hover:bg-slate-50/60">
                                            <td className={`${tdCls} font-mono text-xs text-slate-500`}>{s.code}</td>
                                            <td className={tdCls}>
                                                <p className="font-semibold text-slate-900">{s.name}</p>
                                                {s.description && <p className="text-xs text-slate-400">{s.description}</p>}
                                            </td>
                                            <td className={tdCls}>{s.unit}</td>
                                            <td className={`${tdCls} font-semibold tabular-nums`}>{formatRupiah(s.price)}</td>
                                            <td className={`${tdCls} tabular-nums text-slate-500`}>{formatRupiah(s.cost)}</td>
                                            <td className={tdCls}>{s.lead_time_hours} jam</td>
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
                        <Pagination paginator={services} />
                    </>
                )}
            </div>

            <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Jasa Printing' : 'Tambah Jasa Printing'}>
                <form onSubmit={submit} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormField label="Kode" hint="Kosongkan untuk auto-generate" error={form.errors.code}>
                            <input className={inputCls} value={form.data.code} onChange={(e) => form.setData('code', e.target.value)} />
                        </FormField>
                        <FormField label="Nama Jasa" required error={form.errors.name}>
                            <input className={inputCls} value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} />
                        </FormField>
                        <FormField label="Satuan" required>
                            <input className={inputCls} value={form.data.unit} onChange={(e) => form.setData('unit', e.target.value)} placeholder="meter / m2 / pcs / titik" />
                        </FormField>
                        <FormField label="Lead Time (Jam)">
                            <input type="number" min="1" className={inputCls} value={form.data.lead_time_hours} onChange={(e) => form.setData('lead_time_hours', e.target.value)} />
                        </FormField>
                        <FormField label="Tarif Jual (Rp)" required error={form.errors.price}>
                            <input type="number" min="0" className={inputCls} value={form.data.price} onChange={(e) => form.setData('price', e.target.value)} />
                        </FormField>
                        <FormField label="Estimasi Modal (Rp)">
                            <input type="number" min="0" className={inputCls} value={form.data.cost} onChange={(e) => form.setData('cost', e.target.value)} />
                        </FormField>
                        <FormField label="Keterangan" className="sm:col-span-2">
                            <textarea rows={2} className={inputCls} value={form.data.description} onChange={(e) => form.setData('description', e.target.value)} />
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
                onConfirm={() => router.delete(`/master/printing-services/${deleting.id}`, { onFinish: () => setDeleting(null) })}
                message={`Hapus jasa "${deleting?.name}"?`}
            />
        </AppLayout>
    );
}
