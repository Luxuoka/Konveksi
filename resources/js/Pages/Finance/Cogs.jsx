import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Calculator, Plus, Trash2 } from 'lucide-react';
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
    StatCard,
    tdCls,
    thCls,
} from '../../Components/UI';
import AppLayout from '../../Layouts/AppLayout';
import { can, COST_TYPE_LABELS, formatDate, formatNumber, formatRupiah, todayISO } from '../../lib/format';

export default function FinanceCogs({ costs, breakdown, totalCogs, orderMargins, productionOrders, salesOrders, filters }) {
    const { auth } = usePage().props;
    const canManage = can(auth?.user, 'finance', 'manage');

    const [costType, setCostType] = useState(filters?.costType || '');
    const [tab, setTab] = useState('costs');
    const [modalOpen, setModalOpen] = useState(false);
    const [deleting, setDeleting] = useState(null);

    const form = useForm({
        production_order_id: '',
        sales_order_id: '',
        cost_type: 'labor',
        cost_date: todayISO(),
        description: '',
        qty: 1,
        unit_cost: '',
        record_cash_out: true,
        payment_method: 'transfer',
    });

    return (
        <AppLayout>
            <Head title="Biaya Produksi / HPP" />
            <PageHeader
                title="Keuangan — Biaya Produksi / HPP"
                subtitle="Rincian biaya material, jasa printing, upah jahit/tenaga kerja, overhead, dan margin kotor per order."
                actions={canManage && <button type="button" onClick={() => setModalOpen(true)} className={btnPrimary}><Plus className="h-4 w-4" /> Tambah Biaya HPP</button>}
            />

            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-5">
                <StatCard label="Total HPP" value={formatRupiah(totalCogs)} icon={Calculator} tone="rose" />
                <StatCard label="Material" value={formatRupiah(breakdown?.material || 0)} tone="indigo" />
                <StatCard label="Jasa Printing" value={formatRupiah(breakdown?.printing || 0)} tone="violet" />
                <StatCard label="Tenaga Kerja" value={formatRupiah(breakdown?.labor || 0)} tone="amber" />
                <StatCard label="Overhead & Lain" value={formatRupiah((Number(breakdown?.overhead || 0)) + (Number(breakdown?.shipping || 0)) + (Number(breakdown?.other || 0)))} tone="slate" />
            </div>

            <div className="mb-4 inline-flex rounded-xl bg-slate-200/70 p-1">
                <button type="button" onClick={() => setTab('costs')} className={`rounded-lg px-4 py-1.5 text-sm font-semibold ${tab === 'costs' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'}`}>
                    Rincian Biaya HPP
                </button>
                <button type="button" onClick={() => setTab('margins')} className={`rounded-lg px-4 py-1.5 text-sm font-semibold ${tab === 'margins' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'}`}>
                    Margin per Order
                </button>
            </div>

            {tab === 'costs' ? (
                <div className={cardCls}>
                    <div className="border-b border-slate-100 p-4">
                        <select
                            value={costType}
                            onChange={(e) => {
                                setCostType(e.target.value);
                                router.get('/finance/cogs', { cost_type: e.target.value || undefined }, { preserveState: true, replace: true });
                            }}
                            className={`${inputCls} w-52`}
                        >
                            <option value="">Semua Komponen HPP</option>
                            {Object.entries(COST_TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                        </select>
                    </div>

                    {costs.data.length === 0 ? (
                        <EmptyState icon={Calculator} title="Belum ada biaya produksi / HPP" description="Pemakaian material dari Gudang akan masuk otomatis, atau tambahkan upah jahit/printing secara manual." />
                    ) : (
                        <>
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead className="bg-slate-50/80">
                                        <tr>
                                            <th className={thCls}>No. HPP</th>
                                            <th className={thCls}>Tanggal</th>
                                            <th className={thCls}>Komponen</th>
                                            <th className={thCls}>Keterangan</th>
                                            <th className={thCls}>Order / SPK</th>
                                            <th className={thCls}>Qty × Tarif</th>
                                            <th className={`${thCls} text-right`}>Total</th>
                                            {canManage && <th className={`${thCls} text-right`}>Aksi</th>}
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {costs.data.map((c) => (
                                            <tr key={c.id} className="hover:bg-slate-50/60">
                                                <td className={`${tdCls} font-mono text-xs`}>{c.cost_number}</td>
                                                <td className={`${tdCls} whitespace-nowrap`}>{formatDate(c.cost_date)}</td>
                                                <td className={tdCls}><span className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">{COST_TYPE_LABELS[c.cost_type] || c.cost_type}</span></td>
                                                <td className={tdCls}>{c.description}</td>
                                                <td className={`${tdCls} font-mono text-xs text-indigo-600`}>{c.production_order?.spk_number || c.sales_order?.order_number || '-'}</td>
                                                <td className={`${tdCls} tabular-nums text-xs`}>{formatNumber(c.qty)} × {formatRupiah(c.unit_cost)}</td>
                                                <td className={`${tdCls} text-right font-bold tabular-nums text-rose-600`}>{formatRupiah(c.total_cost)}</td>
                                                {canManage && (
                                                    <td className={`${tdCls} text-right`}>
                                                        {!c.material_usage_id && (
                                                            <button type="button" onClick={() => setDeleting(c)} className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600">
                                                                <Trash2 className="h-4 w-4" />
                                                            </button>
                                                        )}
                                                    </td>
                                                )}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            <Pagination paginator={costs} />
                        </>
                    )}
                </div>
            ) : (
                <div className={`${cardCls} overflow-x-auto`}>
                    <table className="w-full">
                        <thead className="bg-slate-50/80">
                            <tr>
                                <th className={thCls}>No. Order</th>
                                <th className={thCls}>Pelanggan</th>
                                <th className={`${thCls} text-right`}>Pendapatan</th>
                                <th className={`${thCls} text-right`}>Total HPP Aktual</th>
                                <th className={`${thCls} text-right`}>Laba Kotor</th>
                                <th className={`${thCls} text-right`}>Margin %</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {orderMargins.length === 0 ? (
                                <tr><td colSpan="6" className="p-8 text-center text-xs text-slate-400">Belum ada pesanan untuk analisa margin.</td></tr>
                            ) : (
                                orderMargins.map((m) => (
                                    <tr key={m.id}>
                                        <td className={`${tdCls} font-bold text-indigo-600`}>{m.order_number}</td>
                                        <td className={tdCls}>{m.customer_name || '-'}</td>
                                        <td className={`${tdCls} text-right tabular-nums`}>{formatRupiah(m.revenue)}</td>
                                        <td className={`${tdCls} text-right tabular-nums text-rose-600`}>{formatRupiah(m.cogs)}</td>
                                        <td className={`${tdCls} text-right tabular-nums font-bold ${m.gross_profit >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>{formatRupiah(m.gross_profit)}</td>
                                        <td className={`${tdCls} text-right tabular-nums font-semibold`}>{m.margin_pct}%</td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Tambah Biaya Produksi / HPP" size="md">
                <form onSubmit={(e) => { e.preventDefault(); form.post('/finance/cogs', { onSuccess: () => { setModalOpen(false); form.reset(); } }); }} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <FormField label="Komponen Biaya" required>
                            <select className={inputCls} value={form.data.cost_type} onChange={(e) => form.setData('cost_type', e.target.value)}>
                                {Object.entries(COST_TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                            </select>
                        </FormField>
                        <FormField label="Tanggal" required>
                            <input type="date" className={inputCls} value={form.data.cost_date} onChange={(e) => form.setData('cost_date', e.target.value)} />
                        </FormField>
                        <FormField label="Qty" required>
                            <input type="number" step="0.01" min="0.01" className={inputCls} value={form.data.qty} onChange={(e) => form.setData('qty', e.target.value)} />
                        </FormField>
                        <FormField label="Tarif / Biaya Satuan (Rp)" required>
                            <input type="number" min="0" className={inputCls} value={form.data.unit_cost} onChange={(e) => form.setData('unit_cost', e.target.value)} />
                        </FormField>
                    </div>
                    <FormField label="Keterangan" required error={form.errors.description}>
                        <input className={inputCls} value={form.data.description} onChange={(e) => form.setData('description', e.target.value)} placeholder="Mis. Upah borongan jahit 100 pcs" />
                    </FormField>
                    <div className="grid grid-cols-2 gap-4">
                        <FormField label="SPK Terkait (Opsional)">
                            <select className={inputCls} value={form.data.production_order_id} onChange={(e) => form.setData('production_order_id', e.target.value)}>
                                <option value="">— Umum —</option>
                                {productionOrders.map((p) => <option key={p.id} value={p.id}>{p.spk_number}</option>)}
                            </select>
                        </FormField>
                        <FormField label="Order Terkait (Opsional)">
                            <select className={inputCls} value={form.data.sales_order_id} onChange={(e) => form.setData('sales_order_id', e.target.value)}>
                                <option value="">— Umum —</option>
                                {salesOrders.map((s) => <option key={s.id} value={s.id}>{s.order_number}</option>)}
                            </select>
                        </FormField>
                    </div>
                    <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                        <input type="checkbox" checked={form.data.record_cash_out} onChange={(e) => form.setData('record_cash_out', e.target.checked)} className="rounded border-slate-300 text-indigo-600" />
                        Catat juga sebagai arus kas keluar di buku Payment
                    </label>
                    <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setModalOpen(false)} className={btnSecondary}>Batal</button>
                        <button type="submit" disabled={form.processing} className={btnPrimary}>Simpan HPP</button>
                    </div>
                </form>
            </Modal>

            <ConfirmModal
                open={Boolean(deleting)}
                onClose={() => setDeleting(null)}
                onConfirm={() => router.delete(`/finance/cogs/${deleting.id}`, { onFinish: () => setDeleting(null) })}
                message={`Hapus catatan biaya ${deleting?.cost_number}?`}
            />
        </AppLayout>
    );
}
