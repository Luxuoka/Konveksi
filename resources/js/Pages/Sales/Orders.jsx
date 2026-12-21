import { Head, Link, router, usePage } from '@inertiajs/react';
import { Eye, Factory, Pencil, Plus, Printer, ShoppingBag, Trash2 } from 'lucide-react';
import { useState } from 'react';
import {
    btnPrimary,
    cardCls,
    ConfirmModal,
    EmptyState,
    inputCls,
    PageHeader,
    Pagination,
    SearchInput,
    StatCard,
    StatusBadge,
    tdCls,
    thCls,
} from '../../Components/UI';
import AppLayout from '../../Layouts/AppLayout';
import { can, formatDate, formatNumber, formatRupiah, SERVICE_TYPE_LABELS } from '../../lib/format';

export default function Orders({ orders, summary, filters }) {
    const { auth } = usePage().props;
    const canManage = can(auth?.user, 'sales', 'manage');

    const [search, setSearch] = useState(filters?.search || '');
    const [status, setStatus] = useState(filters?.status || '');
    const [paymentStatus, setPaymentStatus] = useState(filters?.paymentStatus || '');
    const [deleting, setDeleting] = useState(null);

    const applyFilter = (s, st, ps) => {
        router.get(
            '/sales/orders',
            { search: s || undefined, status: st || undefined, payment_status: ps || undefined },
            { preserveState: true, replace: true },
        );
    };

    return (
        <AppLayout>
            <Head title="Pesanan Sales" />
            <PageHeader
                title="Sales — Pesanan"
                subtitle="Kelola order konveksi, rincian size, status pembayaran, dan kirim ke produksi."
                actions={
                    canManage && (
                        <Link href="/sales/orders/create" className={btnPrimary}>
                            <Plus className="h-4 w-4" /> Buat Pesanan
                        </Link>
                    )
                }
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-5">
                <StatCard label="Total Pesanan Aktif" value={formatNumber(summary.totalOrders)} icon={ShoppingBag} tone="indigo" />
                <StatCard label="Total Nilai Penjualan" value={formatRupiah(summary.totalValue)} icon={ShoppingBag} tone="sky" />
                <StatCard label="Total Sudah Dibayar" value={formatRupiah(summary.totalPaid)} icon={ShoppingBag} tone="emerald" />
                <StatCard label="Sedang Diproduksi" value={formatNumber(summary.inProduction)} icon={Factory} tone="violet" />
            </div>

            <div className={cardCls}>
                <div className="flex flex-col sm:flex-row gap-3 border-b border-slate-100 p-4">
                    <SearchInput
                        value={search}
                        onChange={(v) => {
                            setSearch(v);
                            applyFilter(v, status, paymentStatus);
                        }}
                        placeholder="Cari no. order atau nama pelanggan..."
                        className="flex-1"
                    />
                    <select
                        value={status}
                        onChange={(e) => {
                            setStatus(e.target.value);
                            applyFilter(search, e.target.value, paymentStatus);
                        }}
                        className={`${inputCls} sm:w-44`}
                    >
                        <option value="">Semua Status</option>
                        <option value="draft">Draft</option>
                        <option value="confirmed">Dikonfirmasi</option>
                        <option value="in_production">Proses Produksi</option>
                        <option value="qc_passed">Lulus QC</option>
                        <option value="packing">Packing</option>
                        <option value="shipped">Dikirim</option>
                        <option value="completed">Selesai</option>
                        <option value="cancelled">Dibatalkan</option>
                    </select>
                    <select
                        value={paymentStatus}
                        onChange={(e) => {
                            setPaymentStatus(e.target.value);
                            applyFilter(search, status, e.target.value);
                        }}
                        className={`${inputCls} sm:w-44`}
                    >
                        <option value="">Semua Pembayaran</option>
                        <option value="unpaid">Belum Bayar</option>
                        <option value="partial">DP / Sebagian</option>
                        <option value="paid">Lunas</option>
                    </select>
                </div>

                {orders.data.length === 0 ? (
                    <EmptyState
                        icon={ShoppingBag}
                        title="Belum ada pesanan"
                        description="Mulai buat pesanan penjualan untuk terhubung ke produksi, gudang, packing, dan keuangan."
                        action={canManage && <Link href="/sales/orders/create" className={btnPrimary}><Plus className="h-4 w-4" /> Buat Pesanan</Link>}
                    />
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-slate-50/80">
                                    <tr>
                                        <th className={thCls}>No. Order</th>
                                        <th className={thCls}>Pelanggan</th>
                                        <th className={thCls}>Tipe</th>
                                        <th className={thCls}>Tgl / Deadline</th>
                                        <th className={thCls}>Qty</th>
                                        <th className={thCls}>Total / Sisa</th>
                                        <th className={thCls}>Status Order</th>
                                        <th className={thCls}>Bayar</th>
                                        <th className={`${thCls} text-right`}>Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {orders.data.map((o) => {
                                        const qty = (o.items || []).reduce((acc, i) => acc + Number(i.qty || 0), 0);
                                        const balance = Math.max(0, Number(o.total_amount) - Number(o.paid_amount));
                                        return (
                                            <tr key={o.id} className="hover:bg-slate-50/60">
                                                <td className={tdCls}>
                                                    <Link href={`/sales/orders/${o.id}`} className="font-bold text-indigo-600 hover:underline">
                                                        {o.order_number}
                                                    </Link>
                                                    <div className="mt-0.5"><StatusBadge status={o.priority} /></div>
                                                </td>
                                                <td className={tdCls}>
                                                    <p className="font-semibold text-slate-900">{o.customer?.name}</p>
                                                    <p className="text-xs text-slate-400">{o.customer?.phone || ''}</p>
                                                </td>
                                                <td className={tdCls}>{SERVICE_TYPE_LABELS[o.service_type] || o.service_type}</td>
                                                <td className={`${tdCls} whitespace-nowrap text-xs`}>
                                                    <p className="text-slate-700">{formatDate(o.order_date)}</p>
                                                    <p className="text-slate-400">Due: {formatDate(o.due_date)}</p>
                                                </td>
                                                <td className={`${tdCls} tabular-nums font-medium`}>{formatNumber(qty)}</td>
                                                <td className={`${tdCls} tabular-nums whitespace-nowrap`}>
                                                    <p className="font-bold text-slate-900">{formatRupiah(o.total_amount)}</p>
                                                    <p className={`text-xs ${balance > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                                                        {balance > 0 ? `Sisa: ${formatRupiah(balance)}` : 'Lunas'}
                                                    </p>
                                                </td>
                                                <td className={tdCls}><StatusBadge status={o.status} /></td>
                                                <td className={tdCls}><StatusBadge status={o.payment_status} /></td>
                                                <td className={`${tdCls} text-right whitespace-nowrap`}>
                                                    <Link href={`/sales/orders/${o.id}`} className="inline-flex rounded-lg p-1.5 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600" title="Detail">
                                                        <Eye className="h-4 w-4" />
                                                    </Link>
                                                    <Link href={`/sales/orders/${o.id}/print`} className="inline-flex rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800" title="Cetak Invoice">
                                                        <Printer className="h-4 w-4" />
                                                    </Link>
                                                    {canManage && (
                                                        <>
                                                            <Link href={`/sales/orders/${o.id}/edit`} className="inline-flex rounded-lg p-1.5 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600" title="Edit">
                                                                <Pencil className="h-4 w-4" />
                                                            </Link>
                                                            <button type="button" onClick={() => setDeleting(o)} className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600" title="Hapus">
                                                                <Trash2 className="h-4 w-4" />
                                                            </button>
                                                        </>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                        <Pagination paginator={orders} />
                    </>
                )}
            </div>

            <ConfirmModal
                open={Boolean(deleting)}
                onClose={() => setDeleting(null)}
                onConfirm={() => router.delete(`/sales/orders/${deleting.id}`, { onFinish: () => setDeleting(null) })}
                message={`Hapus pesanan ${deleting?.order_number} beserta mockup dan pembayaran terkait?`}
            />
        </AppLayout>
    );
}
