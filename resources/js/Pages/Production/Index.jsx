import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { Factory, Plus, Printer, Trash2 } from 'lucide-react';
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
    SearchInput,
    StatusBadge,
    tdCls,
    thCls,
} from '../../Components/UI';
import AppLayout from '../../Layouts/AppLayout';
import { can, formatDate, formatNumber, STAGE_LABELS, todayISO } from '../../lib/format';

export default function ProductionIndex({ orders, stageCounts, stages, salesOrders, employees, filters }) {
    const { auth } = usePage().props;
    const canManage = can(auth?.user, 'production', 'manage');

    const [viewMode, setViewMode] = useState('kanban');
    const [search, setSearch] = useState(filters?.search || '');
    const [modalOpen, setModalOpen] = useState(false);
    const [deleting, setDeleting] = useState(null);

    const form = useForm({
        sales_order_id: '',
        title: '',
        current_stage: 'printing',
        priority: 'normal',
        target_qty: 1,
        assigned_to: '',
        start_date: todayISO(),
        due_date: '',
        notes: '',
    });

    const filtered = orders.filter((o) => {
        if (!search) return true;
        const q = search.toLowerCase();
        return (
            o.spk_number?.toLowerCase().includes(q) ||
            o.title?.toLowerCase().includes(q) ||
            o.customer?.name?.toLowerCase().includes(q)
        );
    });

    const stageKeys = Object.keys(stages);

    return (
        <AppLayout>
            <Head title="Produksi — Order Aktif" />
            <PageHeader
                title="Produksi — Order Aktif"
                subtitle="Pantau pipeline SPK dari Printing, Press, Cutting, Sewing, Finishing, QC, hingga Rework."
                actions={
                    <>
                        <div className="inline-flex rounded-xl bg-slate-200/70 p-1">
                            <button
                                type="button"
                                onClick={() => setViewMode('kanban')}
                                className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${viewMode === 'kanban' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'}`}
                            >
                                Kanban
                            </button>
                            <button
                                type="button"
                                onClick={() => setViewMode('table')}
                                className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${viewMode === 'table' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'}`}
                            >
                                Tabel
                            </button>
                        </div>
                        {canManage && (
                            <button type="button" onClick={() => setModalOpen(true)} className={btnPrimary}>
                                <Plus className="h-4 w-4" /> Buat SPK Baru
                            </button>
                        )}
                    </>
                }
            />

            {/* Stage Quick Nav Pills */}
            <div className="mb-5 flex flex-wrap gap-2">
                {stageKeys.map((key) => (
                    <Link
                        key={key}
                        href={`/production/stage/${key}`}
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:text-indigo-600 transition"
                    >
                        <span>{stages[key]}</span>
                        <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${key === 'rework' && stageCounts[key] > 0 ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-600'}`}>
                            {stageCounts[key] || 0}
                        </span>
                    </Link>
                ))}
            </div>

            <div className="mb-4 max-w-md">
                <SearchInput value={search} onChange={setSearch} placeholder="Cari no. SPK, judul, atau pelanggan..." />
            </div>

            {filtered.length === 0 ? (
                <div className={cardCls}>
                    <EmptyState
                        icon={Factory}
                        title="Belum ada order produksi aktif"
                        description="Buat SPK baru di sini atau kirim langsung dari detail Pesanan Sales."
                        action={canManage && <button type="button" onClick={() => setModalOpen(true)} className={btnPrimary}><Plus className="h-4 w-4" /> Buat SPK Baru</button>}
                    />
                </div>
            ) : viewMode === 'kanban' ? (
                <div className="flex gap-4 overflow-x-auto pb-4">
                    {stageKeys.map((key) => {
                        const colOrders = filtered.filter((o) => o.current_stage === key && o.status !== 'completed' && o.status !== 'cancelled');
                        return (
                            <div key={key} className="w-72 shrink-0 rounded-2xl border border-slate-200 bg-slate-100/70 p-3 flex flex-col">
                                <div className="mb-3 flex items-center justify-between px-1">
                                    <Link href={`/production/stage/${key}`} className="text-xs font-bold uppercase tracking-wider text-slate-700 hover:text-indigo-600">
                                        {stages[key]}
                                    </Link>
                                    <span className="rounded-full bg-white px-2 py-0.5 text-xs font-bold text-slate-600 shadow-xs tabular-nums">
                                        {colOrders.length}
                                    </span>
                                </div>
                                <div className="space-y-2.5 flex-1">
                                    {colOrders.length === 0 ? (
                                        <p className="rounded-xl border border-dashed border-slate-300 py-8 text-center text-[11px] text-slate-400">
                                            Kosong
                                        </p>
                                    ) : (
                                        colOrders.map((o) => (
                                            <Link
                                                key={o.id}
                                                href={`/production/stage/${key}`}
                                                className="block rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs hover:border-indigo-300 hover:shadow-sm transition"
                                            >
                                                <div className="flex items-start justify-between gap-2">
                                                    <span className="font-mono text-[11px] font-bold text-indigo-600">{o.spk_number}</span>
                                                    <StatusBadge status={o.priority} />
                                                </div>
                                                <p className="mt-1.5 text-sm font-bold text-slate-900 line-clamp-2">{o.title}</p>
                                                <p className="mt-1 text-xs text-slate-500">{o.customer?.name || 'Internal / Manual'}</p>
                                                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2 text-[11px] text-slate-500">
                                                    <span className="font-semibold text-slate-700 tabular-nums">{formatNumber(o.target_qty)} pcs</span>
                                                    <span>Due: {formatDate(o.due_date)}</span>
                                                </div>
                                            </Link>
                                        ))
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            ) : (
                <div className={`${cardCls} overflow-x-auto`}>
                    <table className="w-full">
                        <thead className="bg-slate-50/80">
                            <tr>
                                <th className={thCls}>No. SPK</th>
                                <th className={thCls}>Judul / Pelanggan</th>
                                <th className={thCls}>Tahap</th>
                                <th className={thCls}>Operator / PIC</th>
                                <th className={thCls}>Target / OK / Reject</th>
                                <th className={thCls}>Deadline</th>
                                <th className={thCls}>Status</th>
                                <th className={`${thCls} text-right`}>Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {filtered.map((o) => (
                                <tr key={o.id} className="hover:bg-slate-50/60">
                                    <td className={`${tdCls} font-mono text-xs font-bold text-indigo-600`}>{o.spk_number}</td>
                                    <td className={tdCls}>
                                        <p className="font-semibold text-slate-900">{o.title}</p>
                                        <p className="text-xs text-slate-400">{o.customer?.name || '-'}</p>
                                    </td>
                                    <td className={tdCls}>
                                        <span className="rounded-lg bg-violet-50 px-2 py-0.5 text-xs font-semibold text-violet-700">
                                            {STAGE_LABELS[o.current_stage] || o.current_stage}
                                        </span>
                                    </td>
                                    <td className={tdCls}>{o.assignee?.name || '-'}</td>
                                    <td className={`${tdCls} tabular-nums text-xs`}>
                                        <span className="font-bold text-slate-800">{o.target_qty}</span> /{' '}
                                        <span className="font-semibold text-emerald-600">{o.completed_qty}</span> /{' '}
                                        <span className="font-semibold text-rose-600">{o.reject_qty}</span>
                                    </td>
                                    <td className={`${tdCls} whitespace-nowrap`}>{formatDate(o.due_date)}</td>
                                    <td className={tdCls}><StatusBadge status={o.status} /></td>
                                    <td className={`${tdCls} text-right whitespace-nowrap`}>
                                        <Link href={`/production/spk/${o.id}/print`} className="inline-flex rounded-lg p-1.5 text-slate-500 hover:bg-slate-100" title="Cetak SPK">
                                            <Printer className="h-4 w-4" />
                                        </Link>
                                        {canManage && (
                                            <button type="button" onClick={() => setDeleting(o)} className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600">
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Buat Order Produksi (SPK) Baru">
                <form onSubmit={(e) => { e.preventDefault(); form.post('/production', { onSuccess: () => { setModalOpen(false); form.reset(); } }); }} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormField label="Hubungkan Sales Order (Opsional)" className="sm:col-span-2">
                            <select
                                className={inputCls}
                                value={form.data.sales_order_id}
                                onChange={(e) => {
                                    const so = salesOrders.find((x) => String(x.id) === e.target.value);
                                    form.setData({
                                        ...form.data,
                                        sales_order_id: e.target.value,
                                        title: form.data.title || (so ? `${so.order_number} - ${so.customer?.name || ''}` : ''),
                                        due_date: so?.due_date || form.data.due_date,
                                        priority: so?.priority || form.data.priority,
                                    });
                                }}
                            >
                                <option value="">— SPK Mandiri / Stok —</option>
                                {salesOrders.map((s) => <option key={s.id} value={s.id}>{s.order_number} — {s.customer?.name}</option>)}
                            </select>
                        </FormField>
                        <FormField label="Judul Produksi" required error={form.errors.title} className="sm:col-span-2">
                            <input className={inputCls} value={form.data.title} onChange={(e) => form.setData('title', e.target.value)} placeholder="Mis. Jersey Komunitas Sepeda Batch 1" />
                        </FormField>
                        <FormField label="Tahap Awal" required>
                            <select className={inputCls} value={form.data.current_stage} onChange={(e) => form.setData('current_stage', e.target.value)}>
                                {stageKeys.map((k) => <option key={k} value={k}>{stages[k]}</option>)}
                            </select>
                        </FormField>
                        <FormField label="Prioritas" required>
                            <select className={inputCls} value={form.data.priority} onChange={(e) => form.setData('priority', e.target.value)}>
                                <option value="normal">Normal</option>
                                <option value="urgent">Urgent</option>
                                <option value="express">Express</option>
                            </select>
                        </FormField>
                        <FormField label="Target Qty (pcs)" required>
                            <input type="number" min="1" className={inputCls} value={form.data.target_qty} onChange={(e) => form.setData('target_qty', e.target.value)} />
                        </FormField>
                        <FormField label="PIC / Operator">
                            <select className={inputCls} value={form.data.assigned_to} onChange={(e) => form.setData('assigned_to', e.target.value)}>
                                <option value="">— Belum Ditentukan —</option>
                                {employees.map((e) => <option key={e.id} value={e.id}>{e.name} ({e.division})</option>)}
                            </select>
                        </FormField>
                        <FormField label="Tanggal Mulai">
                            <input type="date" className={inputCls} value={form.data.start_date} onChange={(e) => form.setData('start_date', e.target.value)} />
                        </FormField>
                        <FormField label="Deadline">
                            <input type="date" className={inputCls} value={form.data.due_date} onChange={(e) => form.setData('due_date', e.target.value)} />
                        </FormField>
                        <FormField label="Catatan Teknis" className="sm:col-span-2">
                            <textarea rows={2} className={inputCls} value={form.data.notes} onChange={(e) => form.setData('notes', e.target.value)} />
                        </FormField>
                    </div>
                    <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                        <button type="button" onClick={() => setModalOpen(false)} className={btnSecondary}>Batal</button>
                        <button type="submit" disabled={form.processing} className={btnPrimary}>Simpan SPK</button>
                    </div>
                </form>
            </Modal>

            <ConfirmModal
                open={Boolean(deleting)}
                onClose={() => setDeleting(null)}
                onConfirm={() => router.delete(`/production/${deleting.id}`, { onFinish: () => setDeleting(null) })}
                message={`Hapus SPK ${deleting?.spk_number}?`}
            />
        </AppLayout>
    );
}
