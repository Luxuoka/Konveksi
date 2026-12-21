import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { CheckCircle2, Play, Printer, RotateCcw, Wrench } from 'lucide-react';
import { useState } from 'react';
import {
    btnDanger,
    btnPrimary,
    btnSecondary,
    cardCls,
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
import { can, formatDate, formatDateTime, formatNumber, STAGE_LABELS } from '../../lib/format';

export default function ProductionStage({ stage, stageLabel, stages, nextStage, orders, recentLogs, employees }) {
    const { auth } = usePage().props;
    const canManage = can(auth?.user, 'production', 'manage');
    const isRework = stage === 'rework';
    const isQc = stage === 'qc';

    const [activeOrder, setActiveOrder] = useState(null);
    const [mode, setMode] = useState(null); // complete | rework | finish_rework

    const completeForm = useForm({
        qty_ok: 0,
        qty_reject: 0,
        defect_reason: '',
        operator_id: '',
        next_stage: nextStage || 'completed',
        notes: '',
    });

    const reworkForm = useForm({
        qty_reject: 1,
        defect_reason: '',
        operator_id: '',
    });

    const finishReworkForm = useForm({
        qty_ok: 0,
        outcome: 'return_qc',
        operator_id: '',
        notes: '',
    });

    const openComplete = (o) => {
        setActiveOrder(o);
        completeForm.setData({
            qty_ok: o.target_qty,
            qty_reject: 0,
            defect_reason: '',
            operator_id: o.assigned_to || '',
            next_stage: nextStage || 'completed',
            notes: '',
        });
        setMode('complete');
    };

    const openRework = (o) => {
        setActiveOrder(o);
        reworkForm.setData({ qty_reject: 1, defect_reason: '', operator_id: o.assigned_to || '' });
        setMode('rework');
    };

    const openFinishRework = (o) => {
        setActiveOrder(o);
        finishReworkForm.setData({ qty_ok: o.rework_qty || 1, outcome: 'return_qc', operator_id: o.assigned_to || '', notes: '' });
        setMode('finish_rework');
    };

    return (
        <AppLayout>
            <Head title={`Produksi — ${stageLabel}`} />
            <PageHeader
                title={`Produksi — ${stageLabel}`}
                subtitle={
                    isRework
                        ? 'Perbaikan produk cacat / reject hasil QC atau tahapan produksi lainnya.'
                        : isQc
                        ? 'Pemeriksaan kualitas akhir. Lulus QC akan otomatis masuk ke Finished Goods Gudang.'
                        : `Antrian dan penyelesaian proses ${stageLabel}.`
                }
                actions={
                    <Link href="/production" className={btnSecondary}>
                        Lihat Semua Order Aktif
                    </Link>
                }
            />

            {/* Stage Tabs */}
            <div className="mb-5 flex flex-wrap gap-1.5">
                {Object.entries(stages).map(([key, label]) => (
                    <Link
                        key={key}
                        href={`/production/stage/${key}`}
                        className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                            key === stage
                                ? 'bg-indigo-600 text-white shadow-xs'
                                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                    >
                        {label}
                    </Link>
                ))}
            </div>

            {/* Active Queue */}
            <div className={`${cardCls} mb-6 overflow-hidden`}>
                <div className="border-b border-slate-100 px-5 py-4 flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900">Antrian {stageLabel} ({orders.length})</h3>
                </div>
                {orders.length === 0 ? (
                    <EmptyState
                        icon={Wrench}
                        title={`Tidak ada tiket di tahap ${stageLabel}`}
                        description="Tiket produksi yang masuk ke tahap ini akan muncul secara otomatis."
                    />
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-slate-50/80">
                                <tr>
                                    <th className={thCls}>No. SPK</th>
                                    <th className={thCls}>Order / Pelanggan</th>
                                    <th className={thCls}>Qty Target</th>
                                    <th className={thCls}>Reject / Rework</th>
                                    <th className={thCls}>Operator</th>
                                    <th className={thCls}>Deadline</th>
                                    <th className={thCls}>Status</th>
                                    <th className={`${thCls} text-right`}>Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {orders.map((o) => (
                                    <tr key={o.id} className="hover:bg-slate-50/60">
                                        <td className={`${tdCls} font-mono text-xs font-bold text-indigo-600`}>
                                            <div>{o.spk_number}</div>
                                            <div className="mt-1"><StatusBadge status={o.priority} /></div>
                                        </td>
                                        <td className={tdCls}>
                                            <p className="font-semibold text-slate-900">{o.title}</p>
                                            <p className="text-xs text-slate-400">{o.customer?.name || '-'} {o.sales_order && `• ${o.sales_order.order_number}`}</p>
                                        </td>
                                        <td className={`${tdCls} font-bold tabular-nums`}>{formatNumber(o.target_qty)} pcs</td>
                                        <td className={`${tdCls} tabular-nums text-xs`}>
                                            <span className="text-rose-600 font-semibold">{o.reject_qty}</span> /{' '}
                                            <span className="text-amber-600 font-semibold">{o.rework_qty}</span>
                                        </td>
                                        <td className={tdCls}>{o.assignee?.name || '-'}</td>
                                        <td className={`${tdCls} whitespace-nowrap`}>{formatDate(o.due_date)}</td>
                                        <td className={tdCls}><StatusBadge status={o.status} /></td>
                                        <td className={`${tdCls} text-right whitespace-nowrap`}>
                                            <div className="inline-flex items-center gap-1.5">
                                                <Link href={`/production/spk/${o.id}/print`} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100" title="Cetak SPK">
                                                    <Printer className="h-4 w-4" />
                                                </Link>
                                                {canManage && o.status === 'queued' && (
                                                    <button
                                                        type="button"
                                                        onClick={() => router.post(`/production/${o.id}/start`, { operator_id: o.assigned_to })}
                                                        className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                                                    >
                                                        <Play className="h-3.5 w-3.5" /> Mulai
                                                    </button>
                                                )}
                                                {canManage && !isRework && (
                                                    <>
                                                        <button
                                                            type="button"
                                                            onClick={() => openComplete(o)}
                                                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                                                        >
                                                            <CheckCircle2 className="h-3.5 w-3.5" /> {isQc ? 'Lulus QC' : 'Selesai'}
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => openRework(o)}
                                                            className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-700 ring-1 ring-amber-200 hover:bg-amber-100"
                                                        >
                                                            <RotateCcw className="h-3.5 w-3.5" /> Rework
                                                        </button>
                                                    </>
                                                )}
                                                {canManage && isRework && (
                                                    <button
                                                        type="button"
                                                        onClick={() => openFinishRework(o)}
                                                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                                                    >
                                                        <CheckCircle2 className="h-3.5 w-3.5" /> Selesai Rework
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Recent Stage Logs */}
            <div className={`${cardCls} overflow-hidden`}>
                <div className="border-b border-slate-100 px-5 py-4">
                    <h3 className="text-sm font-bold text-slate-900">Riwayat Log Tahap {stageLabel}</h3>
                </div>
                {recentLogs.length === 0 ? (
                    <p className="p-6 text-center text-xs text-slate-400">Belum ada aktivitas tercatat di tahap ini.</p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-slate-50/80">
                                <tr>
                                    <th className={thCls}>Waktu</th>
                                    <th className={thCls}>SPK</th>
                                    <th className={thCls}>Operator</th>
                                    <th className={thCls}>Status</th>
                                    <th className={thCls}>Qty OK / Reject</th>
                                    <th className={thCls}>Catatan</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {recentLogs.map((l) => (
                                    <tr key={l.id}>
                                        <td className={`${tdCls} text-xs text-slate-500 whitespace-nowrap`}>{formatDateTime(l.created_at)}</td>
                                        <td className={`${tdCls} font-mono text-xs font-semibold text-slate-800`}>{l.production_order?.spk_number}</td>
                                        <td className={tdCls}>{l.operator?.name || l.user?.name || '-'}</td>
                                        <td className={tdCls}><StatusBadge status={l.status} /></td>
                                        <td className={`${tdCls} tabular-nums text-xs`}>
                                            <span className="font-semibold text-emerald-600">{l.qty_ok}</span> /{' '}
                                            <span className="font-semibold text-rose-600">{l.qty_reject}</span>
                                        </td>
                                        <td className={`${tdCls} text-xs text-slate-500`}>{l.defect_reason || l.notes || '-'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Complete Stage Modal */}
            <Modal open={mode === 'complete'} onClose={() => setMode(null)} title={`Selesaikan ${stageLabel} — ${activeOrder?.spk_number}`} size="md">
                <form onSubmit={(e) => { e.preventDefault(); completeForm.post(`/production/${activeOrder.id}/complete`, { onSuccess: () => setMode(null) }); }} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <FormField label="Qty OK / Lulus" required>
                            <input type="number" min="0" className={inputCls} value={completeForm.data.qty_ok} onChange={(e) => completeForm.setData('qty_ok', e.target.value)} />
                        </FormField>
                        <FormField label="Qty Reject">
                            <input type="number" min="0" className={inputCls} value={completeForm.data.qty_reject} onChange={(e) => completeForm.setData('qty_reject', e.target.value)} />
                        </FormField>
                        <FormField label="Operator">
                            <select className={inputCls} value={completeForm.data.operator_id} onChange={(e) => completeForm.setData('operator_id', e.target.value)}>
                                <option value="">— Opsional —</option>
                                {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
                            </select>
                        </FormField>
                        <FormField label="Lanjut ke Tahap">
                            <select className={inputCls} value={completeForm.data.next_stage} onChange={(e) => completeForm.setData('next_stage', e.target.value)}>
                                {isQc && <option value="completed">Selesai (Masuk Finished Goods)</option>}
                                {Object.entries(stages).map(([k, lbl]) => <option key={k} value={k}>{lbl}</option>)}
                            </select>
                        </FormField>
                    </div>
                    <FormField label="Catatan / Keterangan">
                        <textarea rows={2} className={inputCls} value={completeForm.data.notes} onChange={(e) => completeForm.setData('notes', e.target.value)} />
                    </FormField>
                    <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setMode(null)} className={btnSecondary}>Batal</button>
                        <button type="submit" disabled={completeForm.processing} className={btnPrimary}>Simpan & Lanjutkan</button>
                    </div>
                </form>
            </Modal>

            {/* Send to Rework Modal */}
            <Modal open={mode === 'rework'} onClose={() => setMode(null)} title={`Kirim ke Rework — ${activeOrder?.spk_number}`} size="md">
                <form onSubmit={(e) => { e.preventDefault(); reworkForm.post(`/production/${activeOrder.id}/rework`, { onSuccess: () => setMode(null) }); }} className="space-y-4">
                    <FormField label="Jumlah Reject / Perlu Rework (pcs)" required>
                        <input type="number" min="1" className={inputCls} value={reworkForm.data.qty_reject} onChange={(e) => reworkForm.setData('qty_reject', e.target.value)} />
                    </FormField>
                    <FormField label="Alasan Cacat / Kerusakan" required error={reworkForm.errors.defect_reason}>
                        <textarea rows={3} className={inputCls} value={reworkForm.data.defect_reason} onChange={(e) => reworkForm.setData('defect_reason', e.target.value)} placeholder="Mis. warna luntur, jahitan miring, noda tinta..." />
                    </FormField>
                    <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setMode(null)} className={btnSecondary}>Batal</button>
                        <button type="submit" disabled={reworkForm.processing} className={btnDanger}>Kirim ke Rework</button>
                    </div>
                </form>
            </Modal>

            {/* Finish Rework Modal */}
            <Modal open={mode === 'finish_rework'} onClose={() => setMode(null)} title={`Selesaikan Rework — ${activeOrder?.spk_number}`} size="md">
                <form onSubmit={(e) => { e.preventDefault(); finishReworkForm.post(`/production/${activeOrder.id}/rework/complete`, { onSuccess: () => setMode(null) }); }} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <FormField label="Qty Berhasil Diperbaiki" required>
                            <input type="number" min="0" className={inputCls} value={finishReworkForm.data.qty_ok} onChange={(e) => finishReworkForm.setData('qty_ok', e.target.value)} />
                        </FormField>
                        <FormField label="Hasil Akhir" required>
                            <select className={inputCls} value={finishReworkForm.data.outcome} onChange={(e) => finishReworkForm.setData('outcome', e.target.value)}>
                                <option value="return_qc">Kembali ke QC</option>
                                <option value="scrap">Afker / Scrap</option>
                            </select>
                        </FormField>
                    </div>
                    <FormField label="Catatan Perbaikan">
                        <textarea rows={2} className={inputCls} value={finishReworkForm.data.notes} onChange={(e) => finishReworkForm.setData('notes', e.target.value)} />
                    </FormField>
                    <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setMode(null)} className={btnSecondary}>Batal</button>
                        <button type="submit" disabled={finishReworkForm.processing} className={btnPrimary}>Simpan</button>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
