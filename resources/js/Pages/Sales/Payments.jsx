import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { Banknote, ExternalLink, Plus, Trash2, Wallet } from 'lucide-react';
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
    StatCard,
    StatusBadge,
    tdCls,
    thCls,
} from '../../Components/UI';
import AppLayout from '../../Layouts/AppLayout';
import { can, formatDate, formatNumber, formatRupiah, todayISO } from '../../lib/format';

export default function Payments({ payments, openOrders, summary, filters }) {
    const { auth } = usePage().props;
    const canManage = can(auth?.user, 'sales', 'manage');

    const [search, setSearch] = useState(filters?.search || '');
    const [type, setType] = useState(filters?.type || '');
    const [modalOpen, setModalOpen] = useState(false);
    const [deleting, setDeleting] = useState(null);

    const form = useForm({
        sales_order_id: openOrders[0]?.id || '',
        payment_date: todayISO(),
        payment_type: 'dp',
        amount: '',
        method: 'transfer',
        reference_no: '',
        status: 'verified',
        notes: '',
        proof: null,
    });

    const applyFilter = (s, t) => {
        router.get('/sales/payments', { search: s || undefined, payment_type: t || undefined }, { preserveState: true, replace: true });
    };

    return (
        <AppLayout>
            <Head title="Payment / DP" />
            <PageHeader
                title="Sales — Payment / DP"
                subtitle="Pencatatan DP, termin, pelunasan, dan bukti transfer yang tersinkron otomatis ke Keuangan."
                actions={canManage && <button type="button" onClick={() => setModalOpen(true)} className={btnPrimary}><Plus className="h-4 w-4" /> Catat Pembayaran</button>}
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
                <StatCard label="Total Pembayaran Terverifikasi" value={formatRupiah(summary.verifiedTotal)} icon={Wallet} tone="emerald" />
                <StatCard label="Total Uang Muka (DP)" value={formatRupiah(summary.dpTotal)} icon={Banknote} tone="indigo" />
                <StatCard label="Menunggu Verifikasi" value={formatNumber(summary.pendingCount)} icon={Wallet} tone="amber" />
            </div>

            <div className={cardCls}>
                <div className="flex flex-col sm:flex-row gap-3 border-b border-slate-100 p-4">
                    <SearchInput
                        value={search}
                        onChange={(v) => { setSearch(v); applyFilter(v, type); }}
                        placeholder="Cari no. bayar, no. order, atau pelanggan..."
                        className="flex-1"
                    />
                    <select value={type} onChange={(e) => { setType(e.target.value); applyFilter(search, e.target.value); }} className={`${inputCls} sm:w-44`}>
                        <option value="">Semua Tipe</option>
                        <option value="dp">DP</option>
                        <option value="termin">Termin</option>
                        <option value="pelunasan">Pelunasan</option>
                        <option value="refund">Refund</option>
                    </select>
                </div>

                {payments.data.length === 0 ? (
                    <EmptyState
                        icon={Wallet}
                        title="Belum ada pembayaran"
                        description="Catat DP atau pelunasan pesanan pelanggan untuk memperbarui piutang dan arus kas secara otomatis."
                        action={canManage && openOrders.length > 0 && <button type="button" onClick={() => setModalOpen(true)} className={btnPrimary}><Plus className="h-4 w-4" /> Catat Pembayaran</button>}
                    />
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-slate-50/80">
                                    <tr>
                                        <th className={thCls}>No. Bayar</th>
                                        <th className={thCls}>No. Order</th>
                                        <th className={thCls}>Pelanggan</th>
                                        <th className={thCls}>Tanggal</th>
                                        <th className={thCls}>Tipe / Metode</th>
                                        <th className={thCls}>Nominal</th>
                                        <th className={thCls}>Status</th>
                                        <th className={`${thCls} text-right`}>Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {payments.data.map((p) => (
                                        <tr key={p.id} className="hover:bg-slate-50/60">
                                            <td className={`${tdCls} font-mono text-xs font-semibold text-slate-800`}>{p.payment_number}</td>
                                            <td className={tdCls}>
                                                <Link href={`/sales/orders/${p.sales_order_id}`} className="font-semibold text-indigo-600 hover:underline">
                                                    {p.sales_order?.order_number}
                                                </Link>
                                            </td>
                                            <td className={tdCls}>{p.customer?.name}</td>
                                            <td className={`${tdCls} whitespace-nowrap`}>{formatDate(p.payment_date)}</td>
                                            <td className={tdCls}>
                                                <span className="uppercase text-xs font-bold text-slate-700">{p.payment_type}</span>
                                                <span className="mx-1 text-slate-300">•</span>
                                                <span className="capitalize text-xs text-slate-500">{p.method}</span>
                                            </td>
                                            <td className={`${tdCls} font-bold tabular-nums ${p.payment_type === 'refund' ? 'text-rose-600' : 'text-emerald-600'}`}>
                                                {p.payment_type === 'refund' ? '-' : ''}{formatRupiah(p.amount)}
                                            </td>
                                            <td className={tdCls}>
                                                {canManage ? (
                                                    <select
                                                        value={p.status}
                                                        onChange={(e) => router.patch(`/sales/payments/${p.id}/status`, { status: e.target.value })}
                                                        className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium"
                                                    >
                                                        <option value="verified">Terverifikasi</option>
                                                        <option value="pending">Menunggu</option>
                                                        <option value="void">Void</option>
                                                    </select>
                                                ) : (
                                                    <StatusBadge status={p.status} />
                                                )}
                                            </td>
                                            <td className={`${tdCls} text-right whitespace-nowrap`}>
                                                {p.proof_path && (
                                                    <a href={`/storage/${p.proof_path}`} target="_blank" rel="noreferrer" className="inline-flex rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600" title="Lihat Bukti">
                                                        <ExternalLink className="h-4 w-4" />
                                                    </a>
                                                )}
                                                {canManage && (
                                                    <button type="button" onClick={() => setDeleting(p)} className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600">
                                                        <Trash2 className="h-4 w-4" />
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <Pagination paginator={payments} />
                    </>
                )}
            </div>

            <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Catat Payment / DP" size="md">
                <form onSubmit={(e) => { e.preventDefault(); form.post('/sales/payments', { forceFormData: true, onSuccess: () => { setModalOpen(false); form.reset(); } }); }} className="space-y-4">
                    <FormField label="Pilih Pesanan" required error={form.errors.sales_order_id}>
                        <select className={inputCls} value={form.data.sales_order_id} onChange={(e) => form.setData('sales_order_id', e.target.value)}>
                            <option value="">— Pilih Pesanan —</option>
                            {openOrders.map((o) => {
                                const sisa = Math.max(0, Number(o.total_amount) - Number(o.paid_amount));
                                return (
                                    <option key={o.id} value={o.id}>
                                        {o.order_number} — {o.customer?.name} (Sisa: {formatRupiah(sisa)})
                                    </option>
                                );
                            })}
                        </select>
                    </FormField>
                    <div className="grid grid-cols-2 gap-4">
                        <FormField label="Tanggal" required>
                            <input type="date" className={inputCls} value={form.data.payment_date} onChange={(e) => form.setData('payment_date', e.target.value)} />
                        </FormField>
                        <FormField label="Tipe" required>
                            <select className={inputCls} value={form.data.payment_type} onChange={(e) => form.setData('payment_type', e.target.value)}>
                                <option value="dp">DP</option>
                                <option value="termin">Termin</option>
                                <option value="pelunasan">Pelunasan</option>
                                <option value="refund">Refund</option>
                            </select>
                        </FormField>
                        <FormField label="Nominal (Rp)" required error={form.errors.amount}>
                            <input type="number" min="1" className={inputCls} value={form.data.amount} onChange={(e) => form.setData('amount', e.target.value)} />
                        </FormField>
                        <FormField label="Metode" required>
                            <select className={inputCls} value={form.data.method} onChange={(e) => form.setData('method', e.target.value)}>
                                <option value="transfer">Transfer Bank</option>
                                <option value="tunai">Tunai</option>
                                <option value="qris">QRIS</option>
                                <option value="giro">Giro / Cek</option>
                                <option value="lainnya">Lainnya</option>
                            </select>
                        </FormField>
                    </div>
                    <FormField label="No. Referensi / Rekening">
                        <input className={inputCls} value={form.data.reference_no} onChange={(e) => form.setData('reference_no', e.target.value)} />
                    </FormField>
                    <FormField label="Bukti Transfer">
                        <input type="file" accept="image/*,.pdf" className={inputCls} onChange={(e) => form.setData('proof', e.target.files?.[0] || null)} />
                    </FormField>
                    <FormField label="Catatan">
                        <textarea rows={2} className={inputCls} value={form.data.notes} onChange={(e) => form.setData('notes', e.target.value)} />
                    </FormField>
                    <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setModalOpen(false)} className={btnSecondary}>Batal</button>
                        <button type="submit" disabled={form.processing} className={btnPrimary}>Simpan Pembayaran</button>
                    </div>
                </form>
            </Modal>

            <ConfirmModal
                open={Boolean(deleting)}
                onClose={() => setDeleting(null)}
                onConfirm={() => router.delete(`/sales/payments/${deleting.id}`, { onFinish: () => setDeleting(null) })}
                message={`Hapus pembayaran ${deleting?.payment_number}? Transaksi keuangan terkait juga akan dihapus.`}
            />
        </AppLayout>
    );
}
