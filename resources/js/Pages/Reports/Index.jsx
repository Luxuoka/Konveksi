import { Head, router } from '@inertiajs/react';
import { BarChart3, Download, Printer } from 'lucide-react';
import { useState } from 'react';
import { btnPrimary, btnSecondary, cardCls, EmptyState, inputCls, PageHeader, StatCard, StatusBadge, tdCls, thCls } from '../../Components/UI';
import AppLayout from '../../Layouts/AppLayout';
import { formatDate, formatNumber, formatRupiah, STAGE_LABELS } from '../../lib/format';

const TABS = [
    { key: 'sales', label: 'Penjualan' },
    { key: 'production', label: 'Produksi' },
    { key: 'warehouse', label: 'Gudang & Mutasi' },
    { key: 'shipping', label: 'Pengiriman' },
    { key: 'finance', label: 'Keuangan' },
];

export default function ReportsIndex({ tab, filters, report }) {
    const [from, setFrom] = useState(filters.from);
    const [to, setTo] = useState(filters.to);

    const switchTab = (nextTab) => {
        router.get('/reports', { tab: nextTab, from, to }, { preserveState: true });
    };

    const applyDates = (e) => {
        e.preventDefault();
        router.get('/reports', { tab, from, to }, { preserveState: true });
    };

    return (
        <AppLayout>
            <Head title="Laporan" />
            <PageHeader
                title="Laporan Terpadu"
                subtitle="Analisa penjualan, produksi, mutasi stok, pengiriman, dan arus kas — siap cetak & export Excel (CSV)."
                actions={
                    <>
                        <a href={`/reports/export?tab=${tab}&from=${from}&to=${to}`} className={btnSecondary}>
                            <Download className="h-4 w-4" /> Export CSV
                        </a>
                        <button type="button" onClick={() => window.print()} className={btnPrimary}>
                            <Printer className="h-4 w-4" /> Cetak
                        </button>
                    </>
                }
            />

            <div className="mb-4 flex flex-wrap gap-1.5 no-print">
                {TABS.map((t) => (
                    <button
                        key={t.key}
                        type="button"
                        onClick={() => switchTab(t.key)}
                        className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                            t.key === tab
                                ? 'bg-indigo-600 text-white shadow-xs'
                                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                    >
                        {t.label}
                    </button>
                ))}
            </div>

            <form onSubmit={applyDates} className={`${cardCls} mb-5 p-4 flex flex-wrap items-end gap-3 no-print`}>
                <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">Dari Tanggal</label>
                    <input type="date" className={inputCls} value={from} onChange={(e) => setFrom(e.target.value)} />
                </div>
                <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">Sampai Tanggal</label>
                    <input type="date" className={inputCls} value={to} onChange={(e) => setTo(e.target.value)} />
                </div>
                <button type="submit" className={btnPrimary}>Tampilkan</button>
            </form>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-5">
                {(report?.summary || []).map((s, i) => (
                    <StatCard
                        key={i}
                        label={s.label}
                        value={s.type === 'currency' ? formatRupiah(s.value) : formatNumber(s.value)}
                        tone={['indigo', 'emerald', 'amber', 'sky'][i % 4]}
                    />
                ))}
            </div>

            <div className={`${cardCls} print-area overflow-hidden`}>
                {!report?.rows?.length ? (
                    <EmptyState icon={BarChart3} title="Tidak ada data pada periode ini" description="Ubah rentang tanggal atau tambahkan transaksi pada modul terkait." />
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-slate-50/80">
                                <tr>
                                    {tab === 'sales' && (
                                        <>
                                            <th className={thCls}>No. Order</th>
                                            <th className={thCls}>Tanggal</th>
                                            <th className={thCls}>Pelanggan</th>
                                            <th className={thCls}>Total</th>
                                            <th className={thCls}>Terbayar</th>
                                            <th className={thCls}>Status</th>
                                        </>
                                    )}
                                    {tab === 'production' && (
                                        <>
                                            <th className={thCls}>No. SPK</th>
                                            <th className={thCls}>Judul</th>
                                            <th className={thCls}>Tahap</th>
                                            <th className={thCls}>Target</th>
                                            <th className={thCls}>OK / Reject</th>
                                            <th className={thCls}>Status</th>
                                        </>
                                    )}
                                    {tab === 'warehouse' && (
                                        <>
                                            <th className={thCls}>No. Mutasi</th>
                                            <th className={thCls}>Tanggal</th>
                                            <th className={thCls}>Item</th>
                                            <th className={thCls}>Arah</th>
                                            <th className={thCls}>Perubahan</th>
                                            <th className={thCls}>Saldo Akhir</th>
                                        </>
                                    )}
                                    {tab === 'shipping' && (
                                        <>
                                            <th className={thCls}>No. DO</th>
                                            <th className={thCls}>Surat Jalan</th>
                                            <th className={thCls}>Tgl Kirim</th>
                                            <th className={thCls}>Penerima</th>
                                            <th className={thCls}>Ongkir</th>
                                            <th className={thCls}>Status</th>
                                        </>
                                    )}
                                    {tab === 'finance' && (
                                        <>
                                            <th className={thCls}>No. TRX</th>
                                            <th className={thCls}>Tanggal</th>
                                            <th className={thCls}>Tipe</th>
                                            <th className={thCls}>Keterangan</th>
                                            <th className={thCls}>Metode</th>
                                            <th className={`${thCls} text-right`}>Nominal</th>
                                        </>
                                    )}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {report.rows.map((r) => (
                                    <tr key={r.id}>
                                        {tab === 'sales' && (
                                            <>
                                                <td className={`${tdCls} font-mono text-xs font-bold`}>{r.order_number}</td>
                                                <td className={tdCls}>{formatDate(r.order_date)}</td>
                                                <td className={tdCls}>{r.customer?.name}</td>
                                                <td className={`${tdCls} tabular-nums font-semibold`}>{formatRupiah(r.total_amount)}</td>
                                                <td className={`${tdCls} tabular-nums text-emerald-600`}>{formatRupiah(r.paid_amount)}</td>
                                                <td className={tdCls}><StatusBadge status={r.status} /></td>
                                            </>
                                        )}
                                        {tab === 'production' && (
                                            <>
                                                <td className={`${tdCls} font-mono text-xs font-bold`}>{r.spk_number}</td>
                                                <td className={tdCls}>{r.title}</td>
                                                <td className={tdCls}>{STAGE_LABELS[r.current_stage] || r.current_stage}</td>
                                                <td className={`${tdCls} tabular-nums`}>{formatNumber(r.target_qty)}</td>
                                                <td className={`${tdCls} tabular-nums`}>{r.completed_qty} / {r.reject_qty}</td>
                                                <td className={tdCls}><StatusBadge status={r.status} /></td>
                                            </>
                                        )}
                                        {tab === 'warehouse' && (
                                            <>
                                                <td className={`${tdCls} font-mono text-xs`}>{r.mutation_number}</td>
                                                <td className={tdCls}>{formatDate(r.mutation_date)}</td>
                                                <td className={tdCls}>{r.material?.name || r.finished_good?.item_name || '-'}</td>
                                                <td className={tdCls}><StatusBadge status={r.direction} /></td>
                                                <td className={`${tdCls} tabular-nums font-bold`}>{formatNumber(r.qty_change)}</td>
                                                <td className={`${tdCls} tabular-nums`}>{formatNumber(r.qty_after)}</td>
                                            </>
                                        )}
                                        {tab === 'shipping' && (
                                            <>
                                                <td className={`${tdCls} font-mono text-xs font-bold`}>{r.do_number}</td>
                                                <td className={`${tdCls} font-mono text-xs`}>{r.surat_jalan_number}</td>
                                                <td className={tdCls}>{formatDate(r.ship_date)}</td>
                                                <td className={tdCls}>{r.recipient_name}</td>
                                                <td className={`${tdCls} tabular-nums`}>{formatRupiah(r.shipping_cost)}</td>
                                                <td className={tdCls}><StatusBadge status={r.status} /></td>
                                            </>
                                        )}
                                        {tab === 'finance' && (
                                            <>
                                                <td className={`${tdCls} font-mono text-xs`}>{r.transaction_number}</td>
                                                <td className={tdCls}>{formatDate(r.transaction_date)}</td>
                                                <td className={tdCls}><StatusBadge status={r.type} /></td>
                                                <td className={tdCls}>{r.description}</td>
                                                <td className={`${tdCls} capitalize`}>{r.method}</td>
                                                <td className={`${tdCls} text-right font-bold tabular-nums`}>{formatRupiah(r.amount)}</td>
                                            </>
                                        )}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
