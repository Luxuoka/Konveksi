import { Head, router } from '@inertiajs/react';
import { Download, Printer } from 'lucide-react';
import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { btnPrimary, btnSecondary, cardCls, inputCls, PageHeader, StatCard } from '../../Components/UI';
import AppLayout from '../../Layouts/AppLayout';
import { COST_TYPE_LABELS, formatDate, formatRupiah } from '../../lib/format';

export default function ProfitLoss({ filters, incomeByCategory, cogsByType, opexByCategory, materialPurchases, totals, monthly, categoryLabels, company }) {
    const [from, setFrom] = useState(filters.from);
    const [to, setTo] = useState(filters.to);

    const apply = (e) => {
        e.preventDefault();
        router.get('/finance/profit-loss', { from, to }, { preserveState: true });
    };

    return (
        <AppLayout>
            <Head title="Laporan Laba Rugi (Profit & Loss)" />
            <PageHeader
                title="Keuangan — Profit & Loss (Laba Rugi)"
                subtitle={`Periode ${formatDate(filters.from)} s/d ${formatDate(filters.to)}`}
                actions={
                    <>
                        <a href={`/reports/export?tab=finance&from=${from}&to=${to}`} className={btnSecondary}>
                            <Download className="h-4 w-4" /> Export CSV
                        </a>
                        <button type="button" onClick={() => window.print()} className={btnPrimary}>
                            <Printer className="h-4 w-4" /> Cetak Laporan
                        </button>
                    </>
                }
            />

            <form onSubmit={apply} className={`${cardCls} mb-5 p-4 flex flex-wrap items-end gap-3 no-print`}>
                <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">Dari Tanggal</label>
                    <input type="date" className={inputCls} value={from} onChange={(e) => setFrom(e.target.value)} />
                </div>
                <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">Sampai Tanggal</label>
                    <input type="date" className={inputCls} value={to} onChange={(e) => setTo(e.target.value)} />
                </div>
                <button type="submit" className={btnPrimary}>Terapkan Periode</button>
            </form>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
                <StatCard label="Total Pendapatan" value={formatRupiah(totals.totalIncome)} tone="emerald" />
                <StatCard label="Total HPP Produksi" value={formatRupiah(totals.totalCogs)} tone="amber" />
                <StatCard label="Laba Kotor (Gross Profit)" value={formatRupiah(totals.grossProfit)} sublabel={`Margin: ${totals.grossMargin}%`} tone="indigo" />
                <StatCard label="Laba Bersih (Net Profit)" value={formatRupiah(totals.netProfit)} sublabel={`Margin: ${totals.netMargin}%`} tone={totals.netProfit >= 0 ? 'emerald' : 'rose'} />
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-5 gap-5">
                {/* Statement Table */}
                <div className={`${cardCls} print-area xl:col-span-3 p-6 space-y-5`}>
                    <div className="border-b border-slate-200 pb-3">
                        <h2 className="text-lg font-extrabold text-slate-900">{company?.company_name || 'KonveksiPro Apparel'}</h2>
                        <p className="text-xs text-slate-500">Laporan Laba Rugi • {formatDate(filters.from)} – {formatDate(filters.to)}</p>
                    </div>

                    {/* Income */}
                    <div>
                        <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-700 mb-2">A. Pendapatan Usaha</h3>
                        <div className="space-y-1.5 text-sm">
                            {Object.keys(incomeByCategory || {}).length === 0 ? (
                                <p className="text-xs text-slate-400 italic">Belum ada pendapatan pada periode ini.</p>
                            ) : (
                                Object.entries(incomeByCategory).map(([k, v]) => (
                                    <div key={k} className="flex justify-between">
                                        <span className="text-slate-600">{categoryLabels[k] || k}</span>
                                        <span className="tabular-nums font-medium">{formatRupiah(v)}</span>
                                    </div>
                                ))
                            )}
                            <div className="flex justify-between border-t border-slate-200 pt-2 font-bold text-slate-900">
                                <span>Total Pendapatan</span>
                                <span className="tabular-nums text-emerald-600">{formatRupiah(totals.totalIncome)}</span>
                            </div>
                        </div>
                    </div>

                    {/* COGS */}
                    <div>
                        <h3 className="text-xs font-bold uppercase tracking-wider text-amber-700 mb-2">B. Harga Pokok Produksi (HPP)</h3>
                        <div className="space-y-1.5 text-sm">
                            {Object.keys(cogsByType || {}).length === 0 ? (
                                <p className="text-xs text-slate-400 italic">Belum ada HPP tercatat pada periode ini.</p>
                            ) : (
                                Object.entries(cogsByType).map(([k, v]) => (
                                    <div key={k} className="flex justify-between">
                                        <span className="text-slate-600">{COST_TYPE_LABELS[k] || k}</span>
                                        <span className="tabular-nums font-medium">{formatRupiah(v)}</span>
                                    </div>
                                ))
                            )}
                            <div className="flex justify-between border-t border-slate-200 pt-2 font-bold text-slate-900">
                                <span>Total HPP</span>
                                <span className="tabular-nums text-amber-700">({formatRupiah(totals.totalCogs)})</span>
                            </div>
                        </div>
                    </div>

                    <div className="rounded-xl bg-indigo-50 px-4 py-3 flex justify-between items-center font-extrabold text-indigo-900">
                        <span>LABA KOTOR (A − B)</span>
                        <span className="tabular-nums">{formatRupiah(totals.grossProfit)} ({totals.grossMargin}%)</span>
                    </div>

                    {/* Opex */}
                    <div>
                        <h3 className="text-xs font-bold uppercase tracking-wider text-rose-700 mb-2">C. Beban Operasional</h3>
                        <div className="space-y-1.5 text-sm">
                            {Object.keys(opexByCategory || {}).length === 0 ? (
                                <p className="text-xs text-slate-400 italic">Belum ada beban operasional pada periode ini.</p>
                            ) : (
                                Object.entries(opexByCategory).map(([k, v]) => (
                                    <div key={k} className="flex justify-between">
                                        <span className="text-slate-600">{categoryLabels[k] || k}</span>
                                        <span className="tabular-nums font-medium">{formatRupiah(v)}</span>
                                    </div>
                                ))
                            )}
                            <div className="flex justify-between border-t border-slate-200 pt-2 font-bold text-slate-900">
                                <span>Total Beban Operasional</span>
                                <span className="tabular-nums text-rose-600">({formatRupiah(totals.totalOpex)})</span>
                            </div>
                        </div>
                    </div>

                    <div className={`rounded-xl px-4 py-3.5 flex justify-between items-center font-extrabold text-base ${totals.netProfit >= 0 ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'}`}>
                        <span>LABA BERSIH</span>
                        <span className="tabular-nums">{formatRupiah(totals.netProfit)} ({totals.netMargin}%)</span>
                    </div>

                    <p className="text-[11px] text-slate-400 border-t border-slate-100 pt-3">
                        Catatan: Pembelian stok material ({formatRupiah(materialPurchases)}) dicatat sebagai persediaan gudang dan tidak
                        dihitung ganda dengan HPP — hanya material yang terpakai produksi yang masuk ke bagian B (HPP).
                    </p>
                </div>

                {/* Trend Chart */}
                <div className={`${cardCls} xl:col-span-2 p-5 no-print`}>
                    <h3 className="text-sm font-bold text-slate-900 mb-1">Perbandingan 6 Bulan Terakhir</h3>
                    <p className="text-xs text-slate-500 mb-4">Pendapatan vs HPP vs Beban vs Laba Bersih</p>
                    <div className="h-80">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={monthly}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                                <YAxis tickFormatter={(v) => (v >= 1_000_000 ? `${(v / 1_000_000).toFixed(0)}jt` : v)} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} width={45} />
                                <Tooltip formatter={(val) => formatRupiah(val)} contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                                <Legend wrapperStyle={{ fontSize: 11 }} />
                                <Bar dataKey="pendapatan" name="Pendapatan" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                                <Bar dataKey="hpp" name="HPP" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                                <Bar dataKey="laba_bersih" name="Laba Bersih" fill="#059669" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
