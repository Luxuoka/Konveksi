import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { FileText, Image as ImageIcon, Plus, Trash2 } from 'lucide-react';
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
} from '../../Components/UI';
import AppLayout from '../../Layouts/AppLayout';
import { can, formatDateTime } from '../../lib/format';

export default function Mockups({ mockups, orders, filters }) {
    const { auth } = usePage().props;
    const canManage = can(auth?.user, 'sales', 'manage');

    const [search, setSearch] = useState(filters?.search || '');
    const [status, setStatus] = useState(filters?.status || '');
    const [modalOpen, setModalOpen] = useState(false);
    const [deleting, setDeleting] = useState(null);

    const form = useForm({
        sales_order_id: orders[0]?.id || '',
        title: '',
        version: 'v1',
        status: 'pending',
        notes: '',
        file: null,
    });

    const applyFilter = (s, st) => {
        router.get('/sales/mockups', { search: s || undefined, status: st || undefined }, { preserveState: true, replace: true });
    };

    return (
        <AppLayout>
            <Head title="Mockup / Lampiran" />
            <PageHeader
                title="Sales — Mockup / Lampiran"
                subtitle="Kelola file desain, revisi versi, dan persetujuan mockup dari pelanggan."
                actions={canManage && <button type="button" onClick={() => setModalOpen(true)} className={btnPrimary}><Plus className="h-4 w-4" /> Upload Mockup</button>}
            />

            <div className={`${cardCls} mb-5 p-4 flex flex-col sm:flex-row gap-3`}>
                <SearchInput
                    value={search}
                    onChange={(v) => { setSearch(v); applyFilter(v, status); }}
                    placeholder="Cari judul mockup atau no. order..."
                    className="flex-1"
                />
                <select value={status} onChange={(e) => { setStatus(e.target.value); applyFilter(search, e.target.value); }} className={`${inputCls} sm:w-44`}>
                    <option value="">Semua Status</option>
                    <option value="pending">Menunggu ACC</option>
                    <option value="revision">Revisi</option>
                    <option value="approved">Disetujui</option>
                </select>
            </div>

            {mockups.data.length === 0 ? (
                <div className={cardCls}>
                    <EmptyState
                        icon={ImageIcon}
                        title="Belum ada mockup / lampiran"
                        description="Unggah gambar desain atau PDF mockup yang terhubung dengan pesanan pelanggan."
                        action={canManage && orders.length > 0 && <button type="button" onClick={() => setModalOpen(true)} className={btnPrimary}><Plus className="h-4 w-4" /> Upload Mockup</button>}
                    />
                </div>
            ) : (
                <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        {mockups.data.map((m) => (
                            <div key={m.id} className={`${cardCls} overflow-hidden flex flex-col`}>
                                <a href={`/storage/${m.file_path}`} target="_blank" rel="noreferrer" className="block bg-slate-100 h-44 overflow-hidden">
                                    {m.mime_type?.startsWith('image/') ? (
                                        <img src={`/storage/${m.file_path}`} alt={m.title} className="h-full w-full object-cover hover:scale-105 transition" />
                                    ) : (
                                        <div className="flex h-full flex-col items-center justify-center text-slate-500 p-4 text-center">
                                            <FileText className="h-8 w-8 mb-2" />
                                            <span className="text-xs font-medium truncate max-w-full">{m.original_name}</span>
                                        </div>
                                    )}
                                </a>
                                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                                    <div>
                                        <div className="flex items-start justify-between gap-2">
                                            <p className="font-bold text-sm text-slate-900 truncate">{m.title}</p>
                                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">{m.version}</span>
                                        </div>
                                        <Link href={`/sales/orders/${m.sales_order_id}`} className="text-xs font-semibold text-indigo-600 hover:underline">
                                            {m.sales_order?.order_number}
                                        </Link>
                                        <p className="text-xs text-slate-400 mt-0.5">{m.sales_order?.customer?.name} • {formatDateTime(m.created_at)}</p>
                                    </div>
                                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                                        {canManage ? (
                                            <select
                                                value={m.status}
                                                onChange={(e) => router.patch(`/sales/mockups/${m.id}/status`, { status: e.target.value })}
                                                className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium"
                                            >
                                                <option value="pending">Menunggu</option>
                                                <option value="revision">Revisi</option>
                                                <option value="approved">Disetujui</option>
                                            </select>
                                        ) : (
                                            <StatusBadge status={m.status} />
                                        )}
                                        {canManage && (
                                            <button type="button" onClick={() => setDeleting(m)} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600">
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                    <div className="mt-4"><Pagination paginator={mockups} /></div>
                </>
            )}

            <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Upload Mockup / Lampiran Desain" size="md">
                <form onSubmit={(e) => { e.preventDefault(); form.post('/sales/mockups', { forceFormData: true, onSuccess: () => { setModalOpen(false); form.reset(); } }); }} className="space-y-4">
                    <FormField label="Pesanan Terkait" required error={form.errors.sales_order_id}>
                        <select className={inputCls} value={form.data.sales_order_id} onChange={(e) => form.setData('sales_order_id', e.target.value)}>
                            <option value="">— Pilih Pesanan —</option>
                            {orders.map((o) => <option key={o.id} value={o.id}>{o.order_number} — {o.customer?.name}</option>)}
                        </select>
                    </FormField>
                    <div className="grid grid-cols-3 gap-3">
                        <FormField label="Judul Mockup" required className="col-span-2" error={form.errors.title}>
                            <input className={inputCls} value={form.data.title} onChange={(e) => form.setData('title', e.target.value)} />
                        </FormField>
                        <FormField label="Versi">
                            <input className={inputCls} value={form.data.version} onChange={(e) => form.setData('version', e.target.value)} />
                        </FormField>
                    </div>
                    <FormField label="File (JPG, PNG, WebP, SVG, PDF — maks 15MB)" required error={form.errors.file}>
                        <input type="file" accept="image/*,.pdf,.svg" className={inputCls} onChange={(e) => form.setData('file', e.target.files?.[0] || null)} />
                    </FormField>
                    <FormField label="Catatan">
                        <textarea rows={2} className={inputCls} value={form.data.notes} onChange={(e) => form.setData('notes', e.target.value)} />
                    </FormField>
                    <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setModalOpen(false)} className={btnSecondary}>Batal</button>
                        <button type="submit" disabled={form.processing} className={btnPrimary}>Upload</button>
                    </div>
                </form>
            </Modal>

            <ConfirmModal
                open={Boolean(deleting)}
                onClose={() => setDeleting(null)}
                onConfirm={() => router.delete(`/sales/mockups/${deleting.id}`, { onFinish: () => setDeleting(null) })}
                message={`Hapus mockup "${deleting?.title}"?`}
            />
        </AppLayout>
    );
}
