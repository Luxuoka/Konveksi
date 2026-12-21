import { Head, Link, router } from '@inertiajs/react';
import { AlertTriangle, Clock, Receipt, Wallet } from 'lucide-react';
import { useState } from 'react';
import { cardCls, EmptyState, PageHeader, SearchInput, StatCard, StatusBadge, tdCls, thCls } from '../../Components/UI';
import AppLayout from '../../Layouts/AppLayout';
import { formatDate, formatRupiah } from '../../lib/format';

export default function Receivables({ receivables, aging, filters }) {
    const [search, setSearch] = useState(filters?.search || '');

    return (
        <AppLayout>
            <Head title="Keuangan — Account Receivable" />
            <PageHeader
                title="Keuangan — Account Receivable (Piutang)"
                subtitle="Daftar tagihan pelanggan belum lunas beserta analisa umur piutang (aging)."
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4 mb-5">
                <StatCard label="Total Piutang (AR)" value={formatRupiah(aging.total)} icon={Receipt} tone="indigo" />
                <StatCard label="Belum Jatuh Tempo" value={formatRupiah(aging.current)} icon={Clock} tone="emerald" />
                <StatCard label="Lewat 1–30 Hari" value={formatRupiah(aging.d30)} icon={AlertTriangle} tone="amber" />
                <StatCard label="Lewat 31–60 Hari" value={formatRupiah(aging.d60)} icon={AlertTriangle} tone="amber" />
                <StatCard label="Lewat > 60 Hari" value={formatRupiah(aging.over60)} icon={AlertTriangle} tone="rose" />
            </div>

            <div className={cardCls}>
                <div className="border-b border-slate-100 p-4">
                    <SearchInput
                        value={search}
                        onChange={(v) => {
                            setSearch(v);
                            router.get('/finance/receivables', { search: v || undefined }, { preserveState: true, replace: true });
                        }}
                        placeholder="Cari no. order atau nama pelanggan..."
                        className="max-w-md"
                    />
                </div>

                {receivables.length === 0 ? (
                    <EmptyState icon={Wallet} title="Tidak ada piutang tertunda" description="Semua tagihan pesanan pelanggan telah lunas atau belum ada pesanan masuk." />
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-slate-50/80">
                                <tr>
                                    <th className={thCls}>No. Order</th>
                                    <th className={thCls}>Pelanggan</th>
                                    <th className={thCls}>Tgl Order / Jatuh Tempo</th>
                                    <th className={thCls}>Total Tagihan</th>
                                    <th className={thCls}>Terbayar</th>
                                    <th className={thCls}>Sisa Piutang</th>
                                    <th className={thCls}>Aging</th>
                                    <th className={thCls}>Status</th>
                                    <th className={`${thCls} text-right`}>Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {receivables.map((r) => (
                                    <tr key={r.id} className="hover:bg-slate-50/60">
                                        <td className={tdCls}>
                                            <Link href={`/sales/orders/${r.id}`} className="font-bold text-indigo-600 hover:underline">{r.order_number}</Link>
                                        </td>
                                        <td className={tdCls}>
                                            <p className="font-semibold text-slate-900">{r.customer?.name}</p>
                                            <p className="text-xs text-slate-400">{r.customer?.phone || ''}</p>
                                        </td>
                                        <td className={`${tdCls} text-xs whitespace-nowrap`}>
                                            <p>{formatDate(r.order_date)}</p>
                                            <p className="text-slate-400">Due: {formatDate(r.due_date)}</p>
                                        </td>
                                        <td className={`${tdCls} tabular-nums`}>{formatRupiah(r.total_amount)}</td>
                                        <td className={`${tdCls} tabular-nums text-emerald-600`}>{formatRupiah(r.paid_amount)}</td>
                                        <td className={`${tdCls} tabular-nums font-bold text-rose-600`}>{formatRupiah(r.balance)}</td>
                                        <td className={tdCls}>
                                            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${r.days_past_due > 30 ? 'bg-rose-50 text-rose-700' : r.days_past_due > 0 ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'}`}>
                                                {r.aging_bucket}
                                            </span>
                                        </td>
                                        <td className={tdCls}><StatusBadge status={r.payment_status} /></td>
                                        <td className={`${tdCls} text-right`}>
                                            <Link href={`/sales/orders/${r.id}`} className="text-xs font-semibold text-indigo-600 hover:underline whitespace-nowrap">
                                                Catat Bayar →
                                            </Link>
                                        </td>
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
